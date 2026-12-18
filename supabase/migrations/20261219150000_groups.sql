-- Sign-in, groups and permissions.
--
-- Anyone may sign in (Google or email code); a profile is created on the first sign-in.
-- A person sees only the groups they belong to. Joining is by invite link (7 days,
-- one live link per group; making a new one revokes the old).
--
--   member   read the group's cars, bookings and people; book, edit, return and cancel
--            their own bookings; edit car notes; change their own color; leave
--   admin    also edit anyone's bookings, manage cars, rename the group, invite,
--            remove members, change roles, delete the group
--
-- Error codes (mapped to friendly texts in src/lib/query.ts):
--   CS011 admin only   CS020 invite expired or reset   CS021 a group needs an admin
--   CS022 that person isn't in this group

-- ---------------------------------------------------------------- helpers
-- SECURITY DEFINER so policies can call them without recursing into RLS.

create function private.is_group_member(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members where group_id = p_group and profile_id = auth.uid())
$$;

create function private.is_group_admin(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members where group_id = p_group and profile_id = auth.uid() and role = 'admin')
$$;

-- People you share at least one group with (so you can see their names).
create function private.shares_group(p_profile uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.profile_id = auth.uid() and theirs.profile_id = p_profile
  )
$$;

-- The color used least in the group, so people in a group look different.
create function private.next_color(p_group uuid) returns smallint
language sql stable security definer set search_path = '' as $$
  select c::smallint from generate_series(1, 8) c
  order by (select count(*) from public.group_members m where m.group_id = p_group and m.color = c), c
  limit 1
$$;

-- Direct SQL and the service role are trusted; app users have the 'authenticated' role.
-- (current_user can't be used: inside SECURITY DEFINER it is the owner.)
create function private.is_app_user() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.role(), '') = 'authenticated'
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_group_member(uuid), private.is_group_admin(uuid),
  private.shares_group(uuid), private.next_color(uuid), private.is_app_user() to authenticated;

-- ---------------------------------------------------------------- profiles

-- Name from Google, else the part of the email before @. Editable in Settings.
create function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Me');
begin
  insert into public.profiles (id, name) values (new.id, left(v_name, 40));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.create_profile();

-- ---------------------------------------------------------------- integrity triggers

-- Bookings and repeating bookings belong to their car's group, and the person
-- booked must be in that group.
create function private.set_group_from_car() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select group_id into new.group_id from public.cars where id = new.car_id;
  if not exists (select 1 from public.group_members where group_id = new.group_id and profile_id = new.user_id) then
    raise exception 'not in this group' using errcode = 'CS022';
  end if;
  return new;
end $$;

create trigger bookings_group before insert or update of car_id, user_id, group_id on public.bookings
  for each row execute function private.set_group_from_car();
create trigger series_group before insert or update of car_id, user_id, group_id on public.booking_series
  for each row execute function private.set_group_from_car();

-- Members may edit a car's notes; only admins change anything else. A car never changes group.
create function private.guard_car_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.group_id is distinct from old.group_id then
    raise exception 'a car stays in its group' using errcode = 'CS011';
  end if;
  if private.is_app_user() and not private.is_group_admin(old.group_id) and (
    new.name is distinct from old.name or new.plate is distinct from old.plate or new.is_active is distinct from old.is_active
  ) then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  return new;
end $$;

create trigger cars_guard before update on public.cars
  for each row execute function private.guard_car_update();

-- Roles change only by admins, and a group always keeps an admin
-- (deleting the whole group is the way out for the last one).
create function private.guard_member_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.group_id <> old.group_id or new.profile_id <> old.profile_id then
      raise exception 'admin only' using errcode = 'CS011';
    end if;
    if new.role is distinct from old.role and private.is_app_user() and not private.is_group_admin(old.group_id) then
      raise exception 'admin only' using errcode = 'CS011';
    end if;
  end if;

  if private.is_app_user() and old.role = 'admin'
     and (tg_op = 'DELETE' or new.role <> 'admin')
     and exists (select 1 from public.groups where id = old.group_id) -- not when the group itself is deleted
     and not exists (select 1 from public.group_members
                     where group_id = old.group_id and role = 'admin' and profile_id <> old.profile_id) then
    raise exception 'a group needs an admin' using errcode = 'CS021';
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger group_members_guard before update or delete on public.group_members
  for each row execute function private.guard_member_change();

-- Someone left or was removed: their upcoming bookings in that group go, history stays.
create function private.on_member_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.bookings where group_id = old.group_id and user_id = old.profile_id and start_at > now();
  update public.bookings set end_at = now()
   where group_id = old.group_id and user_id = old.profile_id and start_at <= now() and end_at > now();
  delete from public.booking_series where group_id = old.group_id and user_id = old.profile_id;
  return null;
end $$;

create trigger group_members_removed after delete on public.group_members
  for each row execute function private.on_member_removed();

-- ---------------------------------------------------------------- functions
-- The work is done in private SECURITY DEFINER functions; the public wrappers
-- (SECURITY INVOKER) are what the app calls through the API.

create function private.create_group(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_group uuid;
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  insert into public.groups (name, created_by) values (trim(p_name), auth.uid()) returning id into v_group;
  insert into public.group_members (group_id, profile_id, role, color) values (v_group, auth.uid(), 'admin', 1);
  return v_group;
end $$;

-- Admin: a new invite link (7 days). Older links stop working.
create function private.create_invite(p_group uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_invite public.group_invites;
begin
  if not private.is_group_admin(p_group) then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  update public.group_invites set revoked_at = now() where group_id = p_group and revoked_at is null;
  insert into public.group_invites (group_id, created_by) values (p_group, auth.uid()) returning * into v_invite;
  return jsonb_build_object('token', v_invite.token, 'expires_at', v_invite.expires_at);
end $$;

create function private.invite_token(p_token text) returns uuid
language sql immutable set search_path = '' as $$
  select case when p_token ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then p_token::uuid end
$$;

-- For the join page: which group, who invited you, and whether the link still works.
create function private.invite_info(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'group_id', g.id,
    'group_name', g.name,
    'inviter', p.name,
    'valid', i.revoked_at is null and i.expires_at > now(),
    'is_member', private.is_group_member(g.id))
  from public.group_invites i
  join public.groups g on g.id = i.group_id
  left join public.profiles p on p.id = i.created_by
  where i.token = private.invite_token(p_token) and auth.uid() is not null
$$;

create function private.join_group(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_group uuid;
begin
  select group_id into v_group from public.group_invites
   where token = private.invite_token(p_token) and revoked_at is null and expires_at > now();
  if v_group is null or auth.uid() is null then
    raise exception 'invite expired' using errcode = 'CS020';
  end if;
  insert into public.group_members (group_id, profile_id, color)
  values (v_group, auth.uid(), private.next_color(v_group))
  on conflict do nothing;
  return v_group;
end $$;

grant execute on function private.create_group(text), private.create_invite(uuid), private.invite_token(text),
  private.invite_info(text), private.join_group(text) to authenticated;

create function public.create_group(p_name text) returns uuid
language sql set search_path = '' as $$ select private.create_group(p_name) $$;
create function public.create_invite(p_group_id uuid) returns jsonb
language sql set search_path = '' as $$ select private.create_invite(p_group_id) $$;
create function public.invite_info(p_token text) returns jsonb
language sql set search_path = '' as $$ select private.invite_info(p_token) $$;
create function public.join_group(p_token text) returns uuid
language sql set search_path = '' as $$ select private.join_group(p_token) $$;

-- Remove a car from the app: hide it and drop its future bookings. Admins only.
create function public.archive_car(p_car_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  if not private.is_group_admin((select group_id from public.cars where id = p_car_id)) then
    raise exception 'admin only' using errcode = 'CS011';
  end if;
  update public.cars set is_active = false where id = p_car_id;
  delete from public.bookings where car_id = p_car_id and start_at > now();
  update public.bookings set end_at = now() where car_id = p_car_id and start_at <= now() and end_at > now();
  delete from public.booking_series where car_id = p_car_id;
end $$;

revoke execute on function public.create_group(text), public.create_invite(uuid), public.invite_info(text),
  public.join_group(text), public.archive_car(uuid), public.create_series(uuid, uuid, smallint[], time, time, date, date, text, jsonb),
  public.delete_series(uuid) from anon;

-- ---------------------------------------------------------------- policies
-- Only signed-in users ('authenticated'); signed out, the API returns nothing.

-- profiles: yourself and the people in your groups
create policy read_shared on public.profiles for select to authenticated
  using (id = auth.uid() or private.shares_group(id));
create policy own_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- groups (created through create_group)
create policy members_read on public.groups for select to authenticated using (private.is_group_member(id));
create policy admin_update on public.groups for update to authenticated
  using (private.is_group_admin(id)) with check (private.is_group_admin(id));
create policy admin_delete on public.groups for delete to authenticated using (private.is_group_admin(id));

-- group members (added through create_group / join_group)
create policy members_read on public.group_members for select to authenticated using (private.is_group_member(group_id));
create policy own_or_admin_update on public.group_members for update to authenticated
  using (profile_id = auth.uid() or private.is_group_admin(group_id))
  with check (profile_id = auth.uid() or private.is_group_admin(group_id));
create policy own_or_admin_delete on public.group_members for delete to authenticated
  using (profile_id = auth.uid() or private.is_group_admin(group_id));

-- invites: admins see the current link (created through create_invite)
create policy admin_read on public.group_invites for select to authenticated using (private.is_group_admin(group_id));

-- cars
create policy members_read on public.cars for select to authenticated using (private.is_group_member(group_id));
create policy admin_insert on public.cars for insert to authenticated with check (private.is_group_admin(group_id));
create policy members_update on public.cars for update to authenticated
  using (private.is_group_member(group_id)) with check (private.is_group_member(group_id));
create policy admin_delete on public.cars for delete to authenticated using (private.is_group_admin(group_id));

-- bookings
create policy members_read on public.bookings for select to authenticated using (private.is_group_member(group_id));
create policy own_or_admin_insert on public.bookings for insert to authenticated
  with check (private.is_group_member(group_id) and (user_id = auth.uid() or private.is_group_admin(group_id)));
create policy own_or_admin_update on public.bookings for update to authenticated
  using (private.is_group_member(group_id) and (user_id = auth.uid() or private.is_group_admin(group_id)))
  with check (private.is_group_member(group_id) and (user_id = auth.uid() or private.is_group_admin(group_id)));
create policy own_or_admin_delete on public.bookings for delete to authenticated
  using (private.is_group_member(group_id) and (user_id = auth.uid() or private.is_group_admin(group_id)));

-- repeating bookings
create policy members_read on public.booking_series for select to authenticated using (private.is_group_member(group_id));
create policy own_or_admin_insert on public.booking_series for insert to authenticated
  with check (private.is_group_member(group_id) and (user_id = auth.uid() or private.is_group_admin(group_id)));
create policy own_or_admin_delete on public.booking_series for delete to authenticated
  using (private.is_group_member(group_id) and (user_id = auth.uid() or private.is_group_admin(group_id)));

-- each phone's notification subscription belongs to its person
create policy own_rows on public.push_subscriptions for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
