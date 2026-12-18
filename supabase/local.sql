-- Local-only settings, applied by `npm run db:reset`. Never pushed to the hosted project.
-- The database container reaches the local Edge Functions through the host.
insert into private.settings (key, value) values
  ('notify_url', 'http://host.docker.internal:54321/functions/v1/notify'),
  ('notify_secret', 'local-dev-secret')
on conflict (key) do update set value = excluded.value;
