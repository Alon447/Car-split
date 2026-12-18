-- Local-only settings, applied by `npm run db:reset`. Never pushed to the hosted project.
-- The database container reaches the local Edge Functions through the host.
insert into private.settings (key, value) values
  ('notify_url', 'http://host.docker.internal:54321/functions/v1/notify'),
  ('notify_secret', 'local-dev-secret')
on conflict (key) do update set value = excluded.value;

-- Local test sign-in: the sample family gets *.test emails, and the dev-only
-- "sign in as" buttons on the login page create matching password users.
update public.profiles set email = lower(name) || '@family.test' where email is null;
