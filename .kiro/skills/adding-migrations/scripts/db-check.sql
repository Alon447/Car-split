-- Booking rules, groups and permissions, checked against the LOCAL database. Everything rolls back.
-- Creates its own throwaway accounts and group, so it works whatever is in the local database.
-- Run: Get-Content .kiro/skills/adding-migrations/scripts/db-check.sql -Raw | docker exec -i supabase_db_Car-split psql -U postgres
begin;
set client_min_messages = notice;

-- A = admin of the test group, B = joins with the link, C = outsider.
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'qa-a@check.test', 'authenticated', 'authenticated', '{"full_name":"QA Admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'qa-b@check.test', 'authenticated', 'authenticated', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'qa-c@check.test', 'authenticated', 'authenticated', '{}');

create temp table ids (k text primary key, v uuid);
grant all on ids to authenticated, anon;

create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.id(p_key text) returns uuid language sql as $$ select v from ids where k = p_key $$;

do $$ begin
  if (select name from public.profiles where id = '00000000-0000-0000-0000-00000000000a') = 'QA Admin'
     and (select name from public.profiles where id = '00000000-0000-0000-0000-00000000000b') = 'qa-b'
  then raise notice 'PASS first sign-in creates a profile (Google name, else email)';
  else raise notice 'FAIL profile not created'; end if;
end $$;

-- Signed out: sees nothing.
select set_config('role', 'anon', true);
do $$ begin
  if (select count(*) from public.cars) = 0 and (select count(*) from public.profiles) = 0 and (select count(*) from public.groups) = 0
  then raise notice 'PASS signed-out users see nothing';
  else raise notice 'FAIL signed-out users can read data'; end if;
end $$;
reset role;

-- A creates a group with two cars and an invite link.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
do $$
declare
  g uuid := public.create_group('QA group');
begin
  insert into ids values ('g', g);
  if (select role from public.group_members where group_id = g and profile_id = auth.uid()) = 'admin'
  then raise notice 'PASS creating a group makes you its admin';
  else raise notice 'FAIL creator is not admin'; end if;
  insert into public.cars (group_id, name) values (g, 'QA car 1'), (g, 'QA car 2');
  insert into ids select 'c1', id from public.cars where group_id = g and name = 'QA car 1';
  insert into ids select 'c2', id from public.cars where group_id = g and name = 'QA car 2';
  update public.cars set emoji = '🚙', emoji_color = 2 where id = pg_temp.id('c2');
  if (select emoji || emoji_color from public.cars where id = pg_temp.id('c2')) = '🚙2'
  then raise notice 'PASS admin sets a car''s emoji and color';
  else raise notice 'FAIL car emoji not saved'; end if;
  begin
    update public.cars set emoji_color = 9 where id = pg_temp.id('c2');
    raise notice 'FAIL an unknown car color was accepted';
  exception when check_violation then raise notice 'PASS unknown car color rejected';
  end;
  insert into ids values ('t1', (public.create_invite(g)->>'token')::uuid);
end $$;

-- C (outsider): sees nothing of the group, can't add to it, can't use the admin tools.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
do $$ begin
  if (select count(*) from public.groups where id = pg_temp.id('g')) = 0 and (select count(*) from public.cars where group_id = pg_temp.id('g')) = 0
     and (select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000a') = 0
  then raise notice 'PASS other groups are invisible';
  else raise notice 'FAIL an outsider sees the group'; end if;
  begin
    insert into public.cars (group_id, name) values (pg_temp.id('g'), 'sneaky');
    raise notice 'FAIL outsider added a car';
  exception when insufficient_privilege then raise notice 'PASS outsider can''t add a car';
  end;
  begin
    perform public.create_invite(pg_temp.id('g'));
    raise notice 'FAIL outsider made an invite';
  exception when sqlstate 'CS011' then raise notice 'PASS only admins make invite links (CS011)';
  end;
  if (public.invite_info(pg_temp.id('t1')::text)->>'group_name') = 'QA group' and (public.invite_info(pg_temp.id('t1')::text)->>'valid')::boolean
  then raise notice 'PASS invite_info shows the group to the link holder';
  else raise notice 'FAIL invite_info'; end if;
  if public.invite_info('not-a-token') is null then raise notice 'PASS a garbled link finds nothing';
  else raise notice 'FAIL garbled link'; end if;
end $$;

-- B joins with the link.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
do $$ begin
  perform public.join_group(pg_temp.id('t1')::text);
  perform public.join_group(pg_temp.id('t1')::text); -- twice is fine
  if (select count(*) from public.group_members where group_id = pg_temp.id('g') and profile_id = auth.uid()) = 1
     and (select count(*) from public.cars where group_id = pg_temp.id('g')) = 2
  then raise notice 'PASS joining with the link (twice is harmless)';
  else raise notice 'FAIL join'; end if;
  if (select count(distinct color) from public.group_members where group_id = pg_temp.id('g')) = 2
  then raise notice 'PASS new members get a color nobody in the group has';
  else raise notice 'FAIL colors clash'; end if;
end $$;

-- A resets the link; the old one stops working. An expired link doesn't work either.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
do $$ begin
  insert into ids values ('t2', (public.create_invite(pg_temp.id('g'))->>'token')::uuid);
end $$;
reset role;
update public.group_invites set expires_at = now() - interval '1 minute' where token = (select v from ids where k = 't2');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
do $$ begin
  begin
    perform public.join_group(pg_temp.id('t1')::text);
    raise notice 'FAIL a reset link still works';
  exception when sqlstate 'CS020' then raise notice 'PASS a reset link is refused (CS020)';
  end;
  begin
    perform public.join_group(pg_temp.id('t2')::text);
    raise notice 'FAIL an expired link still works';
  exception when sqlstate 'CS020' then raise notice 'PASS an expired link is refused (CS020)';
  end;
end $$;

-- As A (admin): booking rules.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
do $$
declare
  c1 uuid := pg_temp.id('c1');
  c2 uuid := pg_temp.id('c2');
  u uuid := auth.uid();
  r jsonb;
begin
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, u, '2030-01-01 10:00Z', '2030-01-01 12:00Z');
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, u, '2030-01-01 12:00Z', '2030-01-01 14:00Z');
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c2, u, '2030-01-01 11:00Z', '2030-01-01 13:00Z');
  if (select bool_and(group_id = pg_temp.id('g')) from public.bookings where car_id in (c1, c2))
  then raise notice 'PASS back-to-back and other-car inserts, group taken from the car';
  else raise notice 'FAIL booking group'; end if;
  begin
    insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, u, '2030-01-01 11:00Z', '2030-01-01 11:30Z');
    raise notice 'FAIL overlap was accepted';
  exception when exclusion_violation then raise notice 'PASS overlap rejected (23P01)';
  end;
  r := public.create_series(c1, u, '{2,3}', '09:00', '17:00', '2030-01-01', '2030-01-02', 'x',
    '[{"start_at":"2030-01-01T09:00:00Z","end_at":"2030-01-01T17:00:00Z"},{"start_at":"2030-01-02T09:00:00Z","end_at":"2030-01-02T17:00:00Z"}]');
  if (r->>'created')::int = 1 and jsonb_array_length(r->'skipped') = 1 then raise notice 'PASS series skipped the clashing day';
  else raise notice 'FAIL series %', r; end if;
  perform public.delete_series((r->>'series_id')::uuid);
  if not exists (select 1 from public.bookings where car_id = c1 and start_at = '2030-01-02T09:00:00Z') then raise notice 'PASS delete_series';
  else raise notice 'FAIL delete_series'; end if;

  begin
    insert into public.bookings (car_id, user_id, start_at, end_at) values (c2, u, now() - interval '1 hour', now() + interval '1 hour');
    raise notice 'FAIL booking in the past was accepted';
  exception when sqlstate 'CS001' then raise notice 'PASS start in the past rejected (CS001)';
  end;
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c2, u, now() + interval '1 day', now() + interval '1 day 2 hours');
  begin
    update public.bookings set start_at = now() - interval '2 hours' where car_id = c2 and start_at > now() and start_at < now() + interval '2 days';
    raise notice 'FAIL moving a booking into the past was accepted';
  exception when sqlstate 'CS001' then raise notice 'PASS moving start into the past rejected (CS001)';
  end;
  begin
    insert into public.bookings (car_id, user_id, start_at, end_at) values (c2, u, now() + interval '30 days', now() + interval '50 days');
    raise notice 'FAIL a 20-day booking was accepted';
  exception when check_violation then raise notice 'PASS longer than 14 days rejected';
  end;
  begin
    insert into public.bookings (car_id, user_id, start_at, end_at) values (c2, '00000000-0000-0000-0000-00000000000c', '2030-02-01 10:00Z', '2030-02-01 11:00Z');
    raise notice 'FAIL booked a car for someone outside the group';
  exception when sqlstate 'CS022' then raise notice 'PASS can''t book for someone outside the group (CS022)';
  end;
  begin
    delete from public.group_members where group_id = pg_temp.id('g') and profile_id = u;
    raise notice 'FAIL the last admin left';
  exception when sqlstate 'CS021' then raise notice 'PASS the last admin can''t leave (CS021)';
  end;
end $$;

-- As B (member): permissions.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
do $$
declare
  c1 uuid := pg_temp.id('c1');
  n int;
begin
  update public.bookings set note = 'hijack' where user_id = '00000000-0000-0000-0000-00000000000a';
  get diagnostics n = row_count;
  if n = 0 then raise notice 'PASS member can''t edit someone else''s booking'; else raise notice 'FAIL member edited the admin''s booking'; end if;
  begin
    insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, '00000000-0000-0000-0000-00000000000a', '2031-01-01 10:00Z', '2031-01-01 11:00Z');
    raise notice 'FAIL member booked in someone else''s name';
  exception when insufficient_privilege then raise notice 'PASS member can''t book for someone else';
  end;
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, auth.uid(), '2031-01-01 10:00Z', '2031-01-01 11:00Z');
  raise notice 'PASS member books for themselves';
  begin
    update public.group_members set role = 'admin' where group_id = pg_temp.id('g') and profile_id = auth.uid();
    raise notice 'FAIL member made themselves admin';
  exception when sqlstate 'CS011' then raise notice 'PASS member can''t make themselves admin (CS011)';
  end;
  update public.group_members set color = 4 where group_id = pg_temp.id('g') and profile_id = auth.uid();
  update public.profiles set name = 'QA B' where id = auth.uid();
  raise notice 'PASS member edits own name and color';
  update public.cars set notes = 'fuel low' where id = c1;
  begin
    update public.cars set name = 'Mine now' where id = c1;
    raise notice 'FAIL member renamed a car';
  exception when sqlstate 'CS011' then raise notice 'PASS member edits notes but can''t rename cars (CS011)';
  end;
  begin
    update public.cars set emoji = '🏎️', emoji_color = 3 where id = c1;
    raise notice 'FAIL member changed a car''s emoji';
  exception when sqlstate 'CS011' then raise notice 'PASS member can''t change a car''s emoji or color (CS011)';
  end;
  update public.profiles set emoji = '🦊' where id = auth.uid();
  if (select emoji from public.profiles where id = auth.uid()) = '🦊'
  then raise notice 'PASS member sets their own emoji';
  else raise notice 'FAIL own emoji not saved'; end if;
  update public.profiles set emoji = '🐼' where id = '00000000-0000-0000-0000-00000000000a';
  get diagnostics n = row_count;
  if n = 0 then raise notice 'PASS member can''t change someone else''s emoji'; else raise notice 'FAIL member changed another person''s emoji'; end if;
  update public.groups set name = 'Mine' where id = pg_temp.id('g');
  get diagnostics n = row_count;
  if n = 0 then raise notice 'PASS member can''t rename the group'; else raise notice 'FAIL member renamed the group'; end if;

  -- Leaving drops your upcoming bookings in the group.
  delete from public.group_members where group_id = pg_temp.id('g') and profile_id = auth.uid();
end $$;
reset role;
do $$ begin
  if not exists (select 1 from public.bookings where user_id = '00000000-0000-0000-0000-00000000000b')
  then raise notice 'PASS leaving a group drops your upcoming bookings there';
  else raise notice 'FAIL bookings left behind'; end if;
end $$;

-- A deletes the group: everything in it goes.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
do $$ begin
  delete from public.groups where id = pg_temp.id('g');
  if not exists (select 1 from public.cars where group_id = pg_temp.id('g')) then raise notice 'PASS admin deletes the group';
  else raise notice 'FAIL group not deleted'; end if;
end $$;
reset role;
do $$ begin
  if not exists (select 1 from public.bookings where group_id = (select v from ids where k = 'g'))
  then raise notice 'PASS deleting a group removes its bookings';
  else raise notice 'FAIL bookings of a deleted group remain'; end if;
end $$;

rollback;
