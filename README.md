# Car-split

A small web app for groups sharing cars (a family, roommates, a team): see which car
is free right now, who has the others and until when, and book ahead. That includes
repeating bookings such as "Sun–Thu, the Mazda is Dana's". Anyone signs in with Google
or an email code, starts a group and invites people with a link. English and Hebrew
(right-to-left), light and dark mode, installable on phones.

Stack: Vite + React 19 + TypeScript, Tailwind CSS v4, BoardUI components,
TanStack Query, Supabase (Postgres + Realtime). See [docs/PLAN.md](docs/PLAN.md)
and [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md).

## Run it locally

Needs Node 22.12+ and Docker Desktop (running).

```powershell
npm install
npm run dev        # http://localhost:5173, using the real Supabase project (.env.local)
```

`npm run dev` works on the real data, the same as the deployed app.

For testing without touching real data, there is a local copy of Supabase in Docker:

```powershell
npm run db:start   # local Supabase in Docker; first run downloads images
npm run dev:local  # http://localhost:5174, using the local database
```

`.env.development.local` points `npm run dev:local` at the local database. It holds the
key printed by `npm run db:start`, which is the same on every machine. The UI check
scripts in `.kiro/skills/checking-ui` only ever use port 5174.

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
npx supabase db push   # creates the tables; there is no sample data in production
```


### Turn on Google sign-in

Step-by-step guide (free, about 10 minutes), including the email-code setup:
[docs/GOOGLE_SIGNIN.md](docs/GOOGLE_SIGNIN.md). After that, sign in, create your group,
add the cars, and send the invite link from the **Group** page (links work for 7 days).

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

The Vercel project must be linked to **this** repo (`Alon447/Car-split`), branch `main`.
Release steps, migrations and how to check the link: [docs/DEPLOY.md](docs/DEPLOY.md).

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

With the local database (`npm run dev:local`), the login page also shows test buttons that sign in as the
sample people (groups "Family" and "Work", from `supabase/local.sql`) or as a brand-new
person. They exist only in development builds. Local sign-in codes arrive in Mailpit:
<http://127.0.0.1:54324>.
