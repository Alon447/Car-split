-- Car-split schema: family members, cars, bookings, repeating bookings.
--
-- TEMPORARY ACCESS MODEL: there is no login yet. The app picks "who you are"
-- on the device, and RLS allows the anon (publishable) key full access.
-- Phase 9 (Google sign-in) replaces the `family_access` policies below.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------- tables

create table public.profiles (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) between 1 and 40),
  color      smallint not null default 1 check (color between 1 and 8),
  email      text unique check (email = lower(email)), -- used by Google sign-in later
  role       text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now()
);

create table public.cars (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) between 1 and 40),
  plate      text check (length(plate) <= 20),
  color      smallint not null default 1 check (color between 1 and 8),
  notes      text check (length(notes) <= 1000),
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- A weekly rule, e.g. Sun-Thu 07:30-17:00 from 4 Jan to 31 Mar.
-- Its days are stored as normal rows in `bookings` (series_id set), so each
-- day can be edited, returned or cancelled on its own.
create table public.booking_series (
  id         uuid primary key default gen_random_uuid(),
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

create index bookings_range_idx on public.bookings (start_at, end_at);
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
-- family's local time) and passes them as [{start_at, end_at}, ...].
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

-- Remove a car from the app: hide it and drop its future bookings.
create function public.archive_car(p_car_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  update public.cars set is_active = false where id = p_car_id;
  delete from public.bookings where car_id = p_car_id and start_at > now();
  update public.bookings set end_at = now() where car_id = p_car_id and start_at <= now() and end_at > now();
  delete from public.booking_series where car_id = p_car_id;
end $$;

-- ---------------------------------------------------------------- security

alter table public.profiles enable row level security;
alter table public.cars enable row level security;
alter table public.booking_series enable row level security;
alter table public.bookings enable row level security;

-- TEMPORARY: open to the publishable key until Google sign-in (Phase 9).
create policy family_access on public.profiles for all to anon, authenticated using (true) with check (true);
create policy family_access on public.cars for all to anon, authenticated using (true) with check (true);
create policy family_access on public.booking_series for all to anon, authenticated using (true) with check (true);
create policy family_access on public.bookings for all to anon, authenticated using (true) with check (true);

-- ---------------------------------------------------------------- realtime

alter publication supabase_realtime add table public.profiles, public.cars, public.booking_series, public.bookings;
