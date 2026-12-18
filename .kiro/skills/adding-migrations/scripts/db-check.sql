-- Booking rules and permissions, checked against the LOCAL database. Everything rolls back.
-- Creates its own test members, so it works whatever is in the local database.
-- Run: Get-Content .kiro/skills/adding-migrations/scripts/db-check.sql -Raw | docker exec -i supabase_db_Car-split psql -U postgres
begin;

-- Throwaway test members (an admin and a member), so the check works whatever accounts
-- already exist. Inserting into auth.users runs the sign-in gate, which links them.
insert into public.profiles (name, email, role) values
  ('QA admin', 'qa-admin@check.test', 'admin'),
  ('QA member', 'qa-member@check.test', 'member');
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000a10e', 'qa-admin@check.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000da4a', 'qa-member@check.test', 'authenticated', 'authenticated');

create temp table ids as select
  (select id from public.cars where is_active order by name limit 1) as c1,
  (select id from public.cars where is_active order by name offset 1 limit 1) as c2,
  (select id from public.profiles where email = 'qa-admin@check.test') as alon,
  (select id from public.profiles where email = 'qa-member@check.test') as dana;
grant select on ids to authenticated, anon;

create function pg_temp.act_as(p_user uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

do $$
begin
  begin
    insert into auth.users (id, email, aud, role) values (gen_random_uuid(), 'stranger@gmail.com', 'authenticated', 'authenticated');
    raise notice 'FAIL a stranger could sign up';
  exception when sqlstate 'CS010' then raise notice 'PASS stranger refused at sign-in (CS010)';
  end;
  if (select auth_user_id from public.profiles where email = 'qa-admin@check.test') is not null then raise notice 'PASS first sign-in links the profile';
  else raise notice 'FAIL profile not linked'; end if;
end $$;

-- Signed out: sees nothing.
select set_config('role', 'anon', true);
do $$ begin
  if (select count(*) from public.cars) = 0 and (select count(*) from public.profiles) = 0 then raise notice 'PASS signed-out users see nothing';
  else raise notice 'FAIL signed-out users can read data'; end if;
end $$;
reset role;

-- As Alon (admin): booking rules.
select pg_temp.act_as('00000000-0000-0000-0000-00000000a10e');
do $$
declare
  c1 uuid := (select c1 from ids);
  c2 uuid := (select c2 from ids);
  u uuid := (select alon from ids);
  r jsonb;
begin
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, u, '2030-01-01 10:00Z', '2030-01-01 12:00Z');
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, u, '2030-01-01 12:00Z', '2030-01-01 14:00Z');
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c2, u, '2030-01-01 11:00Z', '2030-01-01 13:00Z');
  raise notice 'PASS back-to-back and other-car inserts';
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
  if not exists (select 1 from public.bookings where start_at = '2030-01-02T09:00:00Z') then raise notice 'PASS delete_series';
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
end $$;

-- As Dana (member): permissions.
select pg_temp.act_as('00000000-0000-0000-0000-00000000da4a');
do $$
declare
  c1 uuid := (select c1 from ids);
  n int;
begin
  if (select count(*) from public.cars) > 0 then raise notice 'PASS members can read'; else raise notice 'FAIL member sees no cars'; end if;

  update public.bookings set note = 'hijack' where user_id = (select alon from ids);
  get diagnostics n = row_count;
  if n = 0 then raise notice 'PASS member can''t edit someone else''s booking'; else raise notice 'FAIL member edited Alon''s booking'; end if;

  begin
    insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, (select alon from ids), '2031-01-01 10:00Z', '2031-01-01 11:00Z');
    raise notice 'FAIL member booked in someone else''s name';
  exception when insufficient_privilege then raise notice 'PASS member can''t book for someone else';
  end;
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, (select dana from ids), '2031-01-01 10:00Z', '2031-01-01 11:00Z');
  raise notice 'PASS member books for themselves';

  begin
    update public.profiles set role = 'admin' where id = (select dana from ids);
    raise notice 'FAIL member made themselves admin';
  exception when sqlstate 'CS011' then raise notice 'PASS member can''t make themselves admin (CS011)';
  end;
  update public.profiles set color = 3 where id = (select dana from ids);
  raise notice 'PASS member edits own color';

  update public.cars set notes = 'fuel low' where id = c1;
  begin
    update public.cars set name = 'Mine now' where id = c1;
    raise notice 'FAIL member renamed a car';
  exception when sqlstate 'CS011' then raise notice 'PASS member edits notes but can''t rename cars (CS011)';
  end;
end $$;

rollback;
