-- Sign-in (Google) and real permissions. Replaces the temporary open
-- `family_access` policies from the first migration.
--
-- Who may sign in: a profile row with that email (admins add family members
-- in Settings with their Google email). The first sign-in links the Google
-- account to the profile; any other account is refused here, before a user
-- is even created.
--
-- Permissions:
--   anyone signed in to the family   read everything; book, edit, return and cancel their own bookings
--   admin (profiles.role)            also edit anyone's bookings, manage members and cars
--   every member                     may edit car notes, their own name and color
-- Error codes: CS010 not part of the family, CS011 admin only.

alter table public.profiles
  add column auth_user_id uuid unique references auth.users on delete set null;

-- ---------------------------------------------------------------- helpers
-- SECURITY DEFINER so policies can call them without recursing into RLS.

create function private.current_profile_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profiles where auth_user_id = auth.uid()
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where auth_user_id = auth.uid()), false)
$$;

create function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.current_profile_id() is not null
$$;

grant usage on schema private to authenticated;
grant execute on function private.current_profile_id(), private.is_admin(), private.is_member() to authenticated;

-- ---------------------------------------------------------------- sign-in gate

create function private.link_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_profile uuid;
begin
  select id into v_profile from public.profiles
   where email = lower(new.email) and auth_user_id is null;
  if v_profile is null then
    raise exception 'not part of the family' using errcode = 'CS010';
  end if;
  update public.profiles set auth_user_id = new.id where id = v_profile;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.link_new_user();

-- Members can't promote themselves, change their email or relink accounts.
create function private.guard_profile_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- auth.role() is the caller's role from the JWT ('authenticated' for app users;
  -- service_role and direct SQL are trusted). current_user would be the owner here.
  if not private.is_admin() and auth.role() = 'authenticated' and (
    new.role is distinct from old.role or new.email is distinct from old.email or new.auth_user_id is distinct from old.auth_user_id
  ) then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function private.guard_profile_update();

-- Members may edit a car's notes; only admins change anything else.
create function private.guard_car_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() and auth.role() = 'authenticated' and (
    new.name is distinct from old.name or new.plate is distinct from old.plate
    or new.color is distinct from old.color or new.is_active is distinct from old.is_active
  ) then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  return new;
end $$;

create trigger cars_guard before update on public.cars
  for each row execute function private.guard_car_update();

-- archive_car runs as the caller, so the car guard above applies; also check up front.
create or replace function public.archive_car(p_car_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  update public.cars set is_active = false where id = p_car_id;
  delete from public.bookings where car_id = p_car_id and start_at > now();
  update public.bookings set end_at = now() where car_id = p_car_id and start_at <= now() and end_at > now();
  delete from public.booking_series where car_id = p_car_id;
end $$;

-- ---------------------------------------------------------------- policies

drop policy family_access on public.profiles;
drop policy family_access on public.cars;
drop policy family_access on public.booking_series;
drop policy family_access on public.bookings;
drop policy family_access on public.push_subscriptions;

-- profiles
create policy members_read on public.profiles for select to authenticated using (private.is_member());
create policy admin_insert on public.profiles for insert to authenticated with check (private.is_admin());
create policy own_or_admin_update on public.profiles for update to authenticated
  using (id = private.current_profile_id() or private.is_admin())
  with check (id = private.current_profile_id() or private.is_admin());
create policy admin_delete on public.profiles for delete to authenticated
  using (private.is_admin() and id <> private.current_profile_id());

-- cars
create policy members_read on public.cars for select to authenticated using (private.is_member());
create policy admin_insert on public.cars for insert to authenticated with check (private.is_admin());
create policy members_update on public.cars for update to authenticated using (private.is_member()) with check (private.is_member());
create policy admin_delete on public.cars for delete to authenticated using (private.is_admin());

-- bookings
create policy members_read on public.bookings for select to authenticated using (private.is_member());
create policy own_or_admin_write on public.bookings for insert to authenticated
  with check (user_id = private.current_profile_id() or private.is_admin());
create policy own_or_admin_update on public.bookings for update to authenticated
  using (user_id = private.current_profile_id() or private.is_admin())
  with check (user_id = private.current_profile_id() or private.is_admin());
create policy own_or_admin_delete on public.bookings for delete to authenticated
  using (user_id = private.current_profile_id() or private.is_admin());

-- repeating bookings
create policy members_read on public.booking_series for select to authenticated using (private.is_member());
create policy own_or_admin_write on public.booking_series for insert to authenticated
  with check (user_id = private.current_profile_id() or private.is_admin());
create policy own_or_admin_delete on public.booking_series for delete to authenticated
  using (user_id = private.current_profile_id() or private.is_admin());

-- each phone's notification subscription belongs to its person
create policy own_rows on public.push_subscriptions for all to authenticated
  using (profile_id = private.current_profile_id())
  with check (profile_id = private.current_profile_id());
