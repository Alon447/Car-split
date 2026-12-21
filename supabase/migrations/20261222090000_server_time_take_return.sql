-- "Take now" and "Return" use the database clock, not the phone's, so a phone whose
-- clock is off can't start a booking early or late, or end one at the wrong time.
--
-- Both are SECURITY INVOKER: RLS and the existing triggers (group, overlap, time guards)
-- apply exactly as for a normal insert or update.
--
-- New error code (mapped in src/lib/query.ts):
--   CS004  "return" on a booking that hasn't started (cancel it instead)

-- Start a booking now. The end is chosen by the person ("for 2 hours", "until 22:00").
create function public.take_car(p_car_id uuid, p_user_id uuid, p_end_at timestamptz, p_note text default null)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
begin
  if p_end_at <= now() then
    raise exception 'booking ends in the past' using errcode = 'CS002';
  end if;
  insert into public.bookings (car_id, user_id, start_at, end_at, note)
  values (p_car_id, p_user_id, now(), p_end_at, nullif(btrim(p_note), ''))
  returning id into v_id;
  return v_id;
end $$;

-- End an in-progress booking now, freeing the car.
create function public.return_booking(p_booking_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  v_start timestamptz;
begin
  -- RLS: only rows you may update come back, so someone else's booking reads as missing.
  select start_at into v_start from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'booking not found' using errcode = 'P0002';
  end if;
  if v_start > now() then
    raise exception 'booking has not started' using errcode = 'CS004';
  end if;
  -- The end must stay after the start (returned the moment it was taken).
  -- A booking that already ended is refused by guard_booking_times (CS003).
  update public.bookings
     set end_at = greatest(now(), v_start + interval '1 second')
   where id = p_booking_id;
end $$;

revoke execute on function public.take_car(uuid, uuid, timestamptz, text), public.return_booking(uuid) from public, anon;
grant execute on function public.take_car(uuid, uuid, timestamptz, text), public.return_booking(uuid) to authenticated;
