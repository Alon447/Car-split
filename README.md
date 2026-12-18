# Car-split

A small web app for a family sharing cars: see which car is free right now, who
has the others and until when, and book ahead. That includes repeating bookings
such as "Sun–Thu, the Mazda is Dana's". English and Hebrew (right-to-left),
light and dark mode, installable on phones.

Stack: Vite + React 19 + TypeScript, Tailwind CSS v4, BoardUI components,
TanStack Query, Supabase (Postgres + Realtime). See [docs/PLAN.md](docs/PLAN.md)
and [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md).

## Run it locally

Needs Node 22.12+ and Docker Desktop (running).

```powershell
npm install
npm run db:start   # local Supabase in Docker; first run downloads images
npm run dev        # http://localhost:5173
```

`.env.development.local` points `npm run dev` at the local database. It holds the
key printed by `npm run db:start`, which is the same on every machine.

To test phone notifications locally, also run `npm run functions:serve` (needs
`supabase/functions/.env`, see `supabase/functions/.env.example`).

Other scripts:

| Script | What it does |
|---|---|
| `npm run db:reset` | Rebuild the local database from `supabase/migrations` + `supabase/seed.sql`, then apply `supabase/local.sql` |
| `npm run functions:serve` | Run the `notify` Edge Function locally (sends the notifications) |
| `npm run db:types` | Regenerate `src/lib/database.types.ts` after a schema change |
| `npm run db:stop` | Stop the local Supabase containers |
| `npm run typecheck` / `lint` / `build` | Checks and production build |

## Put it on your real Supabase project

The hosted project (`zkbqqpjkjxypbkvanxqm`) is still empty. Run these once in this
folder. The first two open a browser or ask for the database password, so
they have to be run by you:

```powershell
npx supabase login
npx supabase link --project-ref zkbqqpjkjxypbkvanxqm
npx supabase db push --include-seed   # creates the tables and the sample family/cars
```

To use the hosted database while developing, delete `.env.development.local`.
`npm run dev` then reads `.env.local`.

### Turn on Google sign-in

Only people whose Gmail address is in the family list can sign in. Do this once:

1. **Google Cloud Console → Google Auth Platform** (new project "Car-split"):
   - **Branding:** app name and your email. **Audience:** External, then **Publish app**
     (or add the family's Gmail addresses as test users). **Data Access:** add the `openid` scope.
   - **Clients → Create client → Web application.** Authorized JavaScript origins:
     `http://localhost:5173` and your Vercel URL. Authorized redirect URI:
     `https://zkbqqpjkjxypbkvanxqm.supabase.co/auth/v1/callback`. Copy the Client ID and secret.
2. **Supabase → Authentication → Sign In / Providers:** turn on **Google** and paste the
   ID and secret. Turn **off Email** (the app never uses it; this closes the door to
   password sign-ups).
3. **Supabase → Authentication → URL Configuration:** Site URL = your Vercel URL. Redirect URLs:
   `https://<your-vercel-url>/login` and `http://localhost:5173/login`.
4. **Make yourself the admin.** Supabase **SQL Editor** (use your own Gmail):
   ```sql
   update public.profiles set email = 'you@gmail.com', role = 'admin' where name = 'Alon';
   ```
5. Sign in with Google, then in **Settings → Family members** rename the sample people and
   give each one their Gmail address. They can sign in from then on.

If someone sees "This Google account isn't part of the family", their Gmail address
isn't on a member yet (or is spelled differently).

### Turn on notifications in the hosted project

After `db push`, run these once (the keys are already in `supabase/functions/.env`;
pick a long random `NOTIFY_SECRET` for production):

```powershell
npx supabase secrets set --env-file supabase/functions/.env
npx supabase secrets set NOTIFY_SECRET=<long-random-text>
npx supabase functions deploy notify --no-verify-jwt
```

Then, in the Supabase dashboard, open **SQL Editor** and run (same secret as above):

```sql
insert into private.settings (key, value) values
  ('notify_url', 'https://zkbqqpjkjxypbkvanxqm.supabase.co/functions/v1/notify'),
  ('notify_secret', '<long-random-text>')
on conflict (key) do update set value = excluded.value;
```

Without these steps the app works normally, just without notifications.

## Deploy (Vercel, free)

1. Push this repo to GitHub.
2. On vercel.com, choose **Add New → Project**, import the repo (framework: Vite), and add the env vars
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_VAPID_PUBLIC_KEY` (the values in `.env.local`).
3. In GitHub, go to **Settings → Secrets → Actions** and add `SUPABASE_URL` and
   `SUPABASE_PUBLISHABLE_KEY`. The `Keep Supabase awake` workflow uses them
   every 3 days so the free project doesn't pause.
4. On each phone, open the Vercel URL, then iPhone: Share → Add to Home Screen.
   Android: menu → Install app.
5. In the app, go to **Settings → Notifications** on each phone. On iPhone this only
   works from the Home Screen app (iOS 16.4 or later), not in Safari.

Locally (`npm run dev`), the login page also shows test buttons that sign in as the
sample family without Google. They exist only in development builds.
