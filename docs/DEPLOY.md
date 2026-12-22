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

## Stale page files after a deploy ("'text/html' is not a valid JavaScript MIME type")

**What happened (Dec 2026).** On a phone, opening a page after a release showed React Router's
"Unexpected Application Error! 'text/html' is not a valid JavaScript MIME type."

**Why.** Every page except Now is a lazy route, built into its own file with a hash in the name
(`assets/SchedulePage-AbC123.js`). Each deploy changes the hashes and the old files are gone. A copy
of the app that was already open, or cached by the PWA service worker, still asks for the old file.
`vercel.json` used to send *every* missing path to `index.html`, so Vercel answered the missing
`.js` with the HTML page (status 200, `text/html`), and the browser refused to run it as a script.

**The fix (keep both parts):**

1. `vercel.json` rewrites every path to `index.html` **except `/assets/`**
   (`"/((?!assets/).*)"`). A missing page file is now an honest 404, never HTML. Files under
   `/assets/` have hashed names, so they're also cached for a year (`immutable`).
2. `src/lib/staleChunks.ts` (called from `main.tsx`) listens for Vite's `vite:preloadError`, which
   fires when a lazy import fails, and reloads the page once so it picks up the new version.
   A 10-second guard in `sessionStorage` prevents a reload loop when the cause is something else
   (offline, a real bug).
3. Every lazy `import()` is wrapped in `loadChunk(() => import(...))` (routes in `router.tsx`, the
   booking sheets, `WelcomePage`, `CarDialog`, toasts). While the reload is on its way the import
   stays pending (the spinner or nothing shows) instead of throwing into the error screen.
4. The root route has `errorElement: <AppError />`: anything that still fails (offline, a file
   missing for good, a crash) shows a translated "This screen didn't load" + **Reload**, never React
   Router's developer page. `AppError` is not lazy on purpose.
5. The booking form and booking details load 3 s after the app starts (`BookingSheets.tsx`), so
   a release that happens later can't break the main action of an open app.

**Don't:** change the rewrite back to `"/(.*)"`, add another catch-all rewrite, remove the
`vite:preloadError` listener, add a lazy `import()` without `loadChunk`, or make `AppError` lazy.
Any new folder of built files must be excluded from the rewrite too.

**Check after a release:** open `https://<site>/assets/does-not-exist.js`; it must be a 404, not the
app's HTML.

**Check before changing `vercel.json`, the PWA settings in `vite.config.ts`, the router's lazy pages
or `staleChunks.ts`:** `node scripts/check-stale-chunks.mjs` must print `PASS`. It builds two
versions, opens the first, "deploys" the second, lets the new service worker take over and then
opens a page that wasn't loaded yet: the app must reload once onto the new version, with no error
screen.

**Second report, same day ("Failed to fetch dynamically imported module …/SchedulePage-C5hYX2JW.js").**
That file name belongs to the build *before* the fix (`6057a52`): the phone had kept the old app
open in the background, so it never ran the reload code. When the next release's service worker
took over and deleted the old cached files, the old app hit a 404 and had nothing to recover with.
Phones need to load a fixed version once (fully close and reopen the app); from then on releases
recover by themselves. To tell which version a phone runs, compare the file name in the error with
the `SchedulePage-*.js` name in the live `index-*.js`: different hash = an old copy.

**Third report (Dec 22, "Unexpected Application Error! Importing a module script failed." on tapping
New booking).** That's Safari's wording for a lazy file that didn't load. The reload from part 2 did
run, but only *after* Vite had already thrown the error, so React Router drew its error page first.
On a phone, the reload takes long enough for people to see that page (and report it). If the
reload is blocked by the 10-second guard, the page stays. The old check only looked at the page
4 seconds later and missed this. It now also fails if the error page appears even for a moment.
Parts 3–5 above are the fix.

Sources: [Vite: load error handling](https://vite.dev/guide/build#load-error-handling),
[Vercel rewrites](https://vercel.com/docs/project-configuration/vercel-json#rewrites),
[version skew explained (OpenReplay)](https://blog.openreplay.com/fix-failed-fetch-dynamic-import/).
