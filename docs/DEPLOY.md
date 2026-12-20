# Deploying Car-split

## How it should work

| Piece | Where |
|---|---|
| Code (the only source of truth) | GitHub [`Alon447/Car-split`](https://github.com/Alon447/Car-split), branch `main` |
| Website | Vercel project linked to that repo: every push to `main` → production, every other branch → a preview URL |
| Database, sign-in, push sender | Supabase project `zkbqqpjkjxypbkvanxqm` (migrations pushed by hand, see below) |

Vercel builds the static app (`vite build`, `vercel.json` sends every path to `index.html`).
The app reads `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_VAPID_PUBLIC_KEY`
from the Vercel project's environment variables at build time.

## What went wrong (Dec 2026)

The Vercel project was linked to a different repo, `Alon447/car-split232` (private, one
"Initial commit" from 19 Dec, never updated). Pushes to `Alon447/Car-split` never reached Vercel,
so the site stayed on that first version. The sign that it's linked correctly: on GitHub, each
commit on `main` shows a Vercel check (✓) and the repo's **Deployments** list grows. Here it was
empty.

## Fix: point the existing Vercel project at the right repo

Reconnecting keeps the project's URL, domains and environment variables, so nothing else (Supabase
redirect URLs, installed phone apps) needs to change.

1. vercel.com → the Car-split project → **Settings → Git**.
2. **Disconnect** `Alon447/car-split232`.
3. **Connect Git Repository** → GitHub → `Alon447/Car-split`. If it isn't listed, choose
   "Adjust GitHub App permissions" and give the Vercel app access to this repo.
4. Still in **Settings → Git**: Production Branch = `main`.
5. **Settings → Environment Variables**: check the three `VITE_…` values are set for
   Production (and Preview), same values as `.env.local`.
6. Deploy: push any commit to `main`, or **Deployments → Redeploy** on the newest one.
7. Check: GitHub shows a Vercel ✓ on the commit, and the site shows the new version
   (for example Schedule opens on List).
8. Archive `Alon447/car-split232` on GitHub (Settings → Archive) so nothing is linked to it by
   mistake again. It has no code of its own: only the first commit.

If you'd rather start a fresh Vercel project instead, its URL changes: add the new URL to
Supabase → **Authentication → URL Configuration** (Site URL / Redirect URLs, see
`GOOGLE_SIGNIN.md`), set the three env vars again, and reinstall the app on phones from the new URL.

## Everyday release

1. Work on a branch; push it. Vercel posts a **preview URL** on the commit (uses the real
   Supabase project, so test with care).
2. Before merging: `npm run check` and the `checking-ui` skill (see `AGENTS.md`).
3. If the branch has new files in `supabase/migrations/`: `npx supabase db push --remote --dry-run`,
   then `npx supabase db push --remote`. Do this **before** merging, so the new app never runs on
   an old database (older app versions keep working with added columns).
4. Merge to `main` and push. Vercel deploys production in about a minute.
5. Edge Function changed? `npx supabase functions deploy notify --no-verify-jwt`.

Installed phone apps cache themselves: they switch to the new version the next time the app is
fully closed and reopened.
