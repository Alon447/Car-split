-- Phone notifications (Web Push).
--
-- Flow: a new booking (trigger) or the 5-minute timer (pg_cron) makes an HTTP
-- call (pg_net) to the `notify` Edge Function, which sends the pushes.
-- The function's URL and shared secret live in private.settings, set per
-- environment (supabase/local.sql locally, README for the hosted project).

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- One row per phone/browser that turned notifications on.
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  lang       text not null default 'he' check (lang in ('en', 'he')),
  created_at timestamptz not null default now()
);
create index push_subscriptions_profile_idx on public.push_subscriptions (profile_id);

alter table public.push_subscriptions enable row level security;
-- TEMPORARY, like the other tables: replaced with "own rows only" in Phase 9.
create policy family_access on public.push_subscriptions for all to anon, authenticated using (true) with check (true);

-- Which reminders were already sent, so each goes out once.
-- RLS on with no policies: only the Edge Function (service role) uses it.
create table public.notify_log (
  booking_id uuid not null references public.bookings on delete cascade,
  kind       text not null check (kind in ('start', 'end')),
  sent_at    timestamptz not null default now(),
  primary key (booking_id, kind)
);
alter table public.notify_log enable row level security;

-- Not exposed through the API.
create schema if not exists private;
create table private.settings (
  key   text primary key,
  value text not null
);

create function private.call_notify(payload jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_url text := (select value from private.settings where key = 'notify_url');
  v_secret text := (select value from private.settings where key = 'notify_secret');
begin
  if v_url is null then
    return; -- notifications not configured in this environment
  end if;
  perform net.http_post(
    url := v_url,
    body := payload,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', coalesce(v_secret, ''))
  );
end $$;

-- A one-off booking: tell the rest of the family.
-- Days created by a repeating booking are skipped; the series sends one message.
create function private.on_booking_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.series_id is null then
    perform private.call_notify(jsonb_build_object('type', 'booking_created', 'booking_id', new.id));
  end if;
  return null;
end $$;

create trigger notify_booking_created after insert on public.bookings
  for each row execute function private.on_booking_created();

create function private.on_series_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.call_notify(jsonb_build_object('type', 'series_created', 'series_id', new.id));
  return null;
end $$;

create trigger notify_series_created after insert on public.booking_series
  for each row execute function private.on_series_created();

-- "Starts in 15 minutes" and "ends in 15 minutes" reminders.
-- Only calls the function when a reminder is actually due.
create function private.check_reminders() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.bookings b
    where (b.start_at > now() and b.start_at <= now() + interval '15 minutes'
           and not exists (select 1 from public.notify_log l where l.booking_id = b.id and l.kind = 'start'))
       or (b.start_at < now() and b.end_at > now() and b.end_at <= now() + interval '15 minutes'
           and not exists (select 1 from public.notify_log l where l.booking_id = b.id and l.kind = 'end'))
  ) then
    perform private.call_notify(jsonb_build_object('type', 'reminders'));
  end if;
end $$;

select cron.schedule('booking-reminders', '*/5 * * * *', 'select private.check_reminders()');
