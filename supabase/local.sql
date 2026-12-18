-- Local-only data, applied by `npm run db:reset` and `npm run db:start`. Never pushed to the hosted project.
-- Safe to run again: everything uses fixed ids and "on conflict do nothing".

-- The database container reaches the local Edge Functions through the host.
insert into private.settings (key, value) values
  ('notify_url', 'http://host.docker.internal:54321/functions/v1/notify'),
  ('notify_secret', 'local-dev-secret')
on conflict (key) do update set value = excluded.value;

-- Sample accounts for the dev-only "sign in as" buttons (src/features/people/DevSignIn.tsx).
-- Email <name>@family.test, password local-dev-only. Creating the user also creates the profile.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', id::uuid, 'authenticated', 'authenticated',
  lower(name) || '@family.test', extensions.crypt('local-dev-only', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('name', name), now(), now(), '', '', '', ''
from (values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'Alon'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'Dana'),
  ('aaaaaaaa-0000-4000-8000-000000000003', 'Yossi'),
  ('aaaaaaaa-0000-4000-8000-000000000004', 'Noa'),
  ('aaaaaaaa-0000-4000-8000-000000000005', 'Itay')
) as people(id, name)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.email like '%@family.test'
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

-- Two groups, so switching and keeping groups apart can be tested:
--   Family  Alon (admin), Dana, Yossi, Noa, Itay; 3 cars
--   Work    Noa (admin), Alon; 1 car
insert into public.groups (id, name, created_by) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'Family', 'aaaaaaaa-0000-4000-8000-000000000001'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'Work', 'aaaaaaaa-0000-4000-8000-000000000004')
on conflict (id) do nothing;

insert into public.group_members (group_id, profile_id, role, color) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'admin', 6),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000002', 'member', 3),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000003', 'member', 1),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000004', 'member', 5),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000005', 'member', 7),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000004', 'admin', 1),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000001', 'member', 2)
on conflict do nothing;

-- Created a second apart, so they list in this order (the app sorts by creation).
insert into public.cars (id, group_id, name, plate, created_at) values
  ('cccccccc-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000001', 'Mazda 3', '12-345-67', now() - interval '3 seconds'),
  ('cccccccc-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000001', 'Toyota Corolla', '23-456-78', now() - interval '2 seconds'),
  ('cccccccc-0000-4000-8000-000000000003', 'bbbbbbbb-0000-4000-8000-000000000001', 'Kia Picanto', '34-567-89', now() - interval '1 second'),
  ('cccccccc-0000-4000-8000-000000000004', 'bbbbbbbb-0000-4000-8000-000000000002', 'Work van', '45-678-90', now())
on conflict (id) do nothing;
