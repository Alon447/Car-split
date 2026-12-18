-- Car-split schema: people, groups, cars, bookings, repeating bookings.
--
-- Anyone can sign in (Google or an email code); a profile is created for them.
-- They create a group or join one with an invite link, and see only their groups.
-- Permissions (RLS) are in *_groups.sql.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------- people and groups

-- One per signed-in person; the id is their auth user id.
create table public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  name       text not null check (length(trim(name)) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.groups (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) between 1 and 40),
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

-- A person's place in a group: their role and their color there (1-8, see src/lib/colors.ts).
create table public.group_members (
  group_id   uuid not null references public.groups on delete cascade,
  profile_id uuid not null references public.profiles on delete cascade,
  role       text not null default 'member' check (role in ('admin', 'member')),
  color      smallint not null default 1 check (color between 1 and 8),
  joined_at  timestamptz not null default now(),
  primary key (group_id, profile_id)
);
create index group_members_profile_idx on public.group_members (profile_id);

-- A shareable join link. One live link per group: making a new one revokes the old.
create table public.group_invites (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups on delete cascade,
  token      uuid not null unique default gen_random_uuid(),
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  revoked_at timestamptz
);
create index group_invites_group_idx on public.group_invites (group_id);

-- ---------------------------------------------------------------- cars and bookings

create table public.cars (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups on delete cascade,
  name       text not null check (length(trim(name)) between 1 and 40),
  plate      text check (length(plate) <= 20),
  notes      text check (length(notes) <= 1000),
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create index cars_group_idx on public.cars (group_id);

-- A weekly rule, e.g. Sun-Thu 07:30-17:00 from 4 Jan to 31 Mar.
-- Its days are stored as normal rows in `bookings` (series_id set), so each
-- day can be edited, returned or cancelled on its own.
-- group_id is copied from the car by a trigger (*_groups.sql).
create table public.booking_series (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups on delete cascade,
  car_id     uuid not null references public.cars on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  weekdays   smallint[] not null check (cardinality(weekdays) between 1 and 7 and weekdays <@ '{0,1,2,3,4,5,6}'),
  start_time time not null,
  end_time   time not null,
  starts_on  date not null,
  ends_on    date not null check (ends_on >= starts_on),
  note       text check (length(note) <= 200),
  created_at timestamptz not null default now()
);

create table public.bookings (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups on delete cascade,
  car_id     uuid not null references public.cars on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  series_id  uuid references public.booking_series on delete set null,
  start_at   timestamptz not null,
  end_at     timestamptz not null,
  note       text check (length(note) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint end_after_start check (end_at > start_at),
  -- The core rule: one car can't have two bookings at the same time.
  -- '[)' means back-to-back bookings (10-12, 12-14) are allowed.
  constraint no_overlap exclude using gist (
    car_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
);

create index bookings_group_range_idx on public.bookings (group_id, start_at, end_at);
create index bookings_user_idx on public.bookings (user_id, start_at);
create index bookings_series_idx on public.bookings (series_id);

-- ---------------------------------------------------------------- triggers

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger bookings_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- functions
-- All are SECURITY INVOKER (the default), so RLS still applies.

-- Create a repeating booking. The app computes the exact days (in the
-- device's local time) and passes them as [{start_at, end_at}, ...].
-- Days that clash with an existing booking are skipped and returned.
create function public.create_series(
  p_car_id uuid,
  p_user_id uuid,
  p_weekdays smallint[],
  p_start_time time,
  p_end_time time,
  p_starts_on date,
  p_ends_on date,
  p_note text,
  p_slots jsonb
) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_series_id uuid;
  v_slot jsonb;
  v_created int := 0;
  v_skipped jsonb := '[]'::jsonb;
  v_rows int;
begin
  if jsonb_array_length(p_slots) > 200 then
    raise exception 'too many days' using errcode = '22023';
  end if;

  -- group_id is filled in from the car by a trigger.
  insert into public.booking_series (car_id, user_id, weekdays, start_time, end_time, starts_on, ends_on, note)
  values (p_car_id, p_user_id, p_weekdays, p_start_time, p_end_time, p_starts_on, p_ends_on, nullif(trim(p_note), ''))
  returning id into v_series_id;

  for v_slot in select * from jsonb_array_elements(p_slots) loop
    insert into public.bookings (car_id, user_id, series_id, start_at, end_at, note)
    values (p_car_id, p_user_id, v_series_id,
            (v_slot->>'start_at')::timestamptz, (v_slot->>'end_at')::timestamptz,
            nullif(trim(p_note), ''))
    on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows = 1 then
      v_created := v_created + 1;
    else
      v_skipped := v_skipped || jsonb_build_array(v_slot->>'start_at');
    end if;
  end loop;

  return jsonb_build_object('series_id', v_series_id, 'created', v_created, 'skipped', v_skipped);
end $$;

-- Delete a repeating booking: its days that haven't started are removed,
-- days in progress or finished stay as normal bookings.
create function public.delete_series(p_series_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  delete from public.bookings where series_id = p_series_id and start_at > now();
  delete from public.booking_series where id = p_series_id;
end $$;

-- ---------------------------------------------------------------- security
-- RLS on everywhere; policies in *_groups.sql. Until then nobody can read anything.

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invites enable row level security;
alter table public.cars enable row level security;
alter table public.booking_series enable row level security;
alter table public.bookings enable row level security;

-- ---------------------------------------------------------------- realtime

alter publication supabase_realtime add table
  public.profiles, public.groups, public.group_members, public.cars, public.booking_series, public.bookings;
