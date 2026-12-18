-- Times must make sense no matter which screen (or API call) sends them.
-- WCAG 3.3.4 (error prevention): the UI blocks these too, but the database is the last word.
--
-- Error codes (SQLSTATE), mapped to friendly messages in src/lib/query.ts:
--   CS001  a booking can't start in the past (5 minutes of grace for slow taps)
--   CS002  a booking can't be moved to end in the past
--   CS003  a finished booking can't be changed

alter table public.bookings
  add constraint max_length check (end_at - start_at <= interval '14 days');

create function public.guard_booking_times() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.start_at < now() - interval '5 minutes' then
      raise exception 'booking starts in the past' using errcode = 'CS001';
    end if;
    return new;
  end if;

  -- UPDATE
  if old.end_at <= now() then
    raise exception 'booking already finished' using errcode = 'CS003';
  end if;
  if new.start_at is distinct from old.start_at and new.start_at < now() - interval '5 minutes' then
    raise exception 'booking starts in the past' using errcode = 'CS001';
  end if;
  -- "Return now" sets the end to now, so allow a minute of clock difference.
  if new.end_at is distinct from old.end_at and new.end_at < now() - interval '1 minute' then
    raise exception 'booking ends in the past' using errcode = 'CS002';
  end if;
  return new;
end $$;

create trigger bookings_guard_times before insert or update of start_at, end_at on public.bookings
  for each row execute function public.guard_booking_times();
