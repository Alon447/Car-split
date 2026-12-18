begin;
select set_config('role', 'anon', true);
do $$
declare
  c1 uuid := (select id from public.cars order by name limit 1);
  c2 uuid := (select id from public.cars order by name offset 1 limit 1);
  u uuid := (select id from public.profiles limit 1);
  r jsonb;
begin
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, u, '2030-01-01 10:00Z', '2030-01-01 12:00Z');
  -- back-to-back on the same car: allowed
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, u, '2030-01-01 12:00Z', '2030-01-01 14:00Z');
  -- overlapping on a different car: allowed
  insert into public.bookings (car_id, user_id, start_at, end_at) values (c2, u, '2030-01-01 11:00Z', '2030-01-01 13:00Z');
  raise notice 'PASS back-to-back and other-car inserts';
  begin
    insert into public.bookings (car_id, user_id, start_at, end_at) values (c1, u, '2030-01-01 11:00Z', '2030-01-01 11:30Z');
    raise notice 'FAIL overlap was accepted';
  exception when exclusion_violation then
    raise notice 'PASS overlap rejected (23P01)';
  end;
  r := public.create_series(c1, u, '{2,3}', '09:00', '17:00', '2030-01-01', '2030-01-02', 'x',
    '[{"start_at":"2030-01-01T09:00:00Z","end_at":"2030-01-01T17:00:00Z"},{"start_at":"2030-01-02T09:00:00Z","end_at":"2030-01-02T17:00:00Z"}]');
  raise notice 'series result: %', r;
  if (r->>'created')::int = 1 and jsonb_array_length(r->'skipped') = 1 then raise notice 'PASS series skipped the clashing day';
  else raise notice 'FAIL series'; end if;
  perform public.delete_series((r->>'series_id')::uuid);
  if not exists (select 1 from public.bookings where start_at = '2030-01-02T09:00:00Z') then raise notice 'PASS delete_series';
  else raise notice 'FAIL delete_series'; end if;
end $$;
rollback;
