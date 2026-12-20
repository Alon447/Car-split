---
inclusion: always
---
# Tech

- Vite + React 19 + TypeScript 6 (strict), React Router (data router, `lazy` routes), TanStack Query, i18next.
- UI: BoardUI (source in `src/components/{base,foundations,application}`, installed with `npx boardui@latest add <name> --yes`; never hand-edit those files) on React Aria + Tailwind CSS v4. Icons: `@remixicon/react`.
- Backend: Supabase (Postgres, Realtime, Edge Functions on Deno, pg_cron, pg_net). Client in `src/lib/supabase.ts`, typed by `src/lib/database.types.ts` (generated).
- Hosting: Vercel (static SPA, `vercel.json` rewrites everything **except `/assets/`** to `index.html`; never make it a plain `/(.*)` catch-all, and keep `src/lib/staleChunks.ts`: see `docs/DEPLOY.md` → "Stale page files"). PWA via `vite-plugin-pwa`; `public/push-sw.js` handles Web Push.
- Node 22.12+. Windows + PowerShell on the dev machine: use `;` not `&&` in shell commands, and avoid `Get-Content`/`Set-Content` round-trips on UTF-8 files (they corrupt Hebrew and symbols). Edit files with the editor tools.

## Commands
| Command | Use |
|---|---|
| `npm run dev` | App at http://localhost:5173 on the **real (hosted) Supabase project**, the user's default. Real data: don't run test scripts or reset anything against it |
| `npm run dev:local` | App at http://localhost:5174 on the local Docker DB, with test sign-in buttons. Use this for development checks and the `checking-ui` scripts |
| `npm run db:start` / `db:stop` | Local Supabase in Docker |
| `npm run db:reset` | Rebuild local DB from migrations + seed + `supabase/local.sql` |
| `npm run db:types` | Regenerate DB types after a schema change |
| `npm run functions:serve` | Run the `notify` Edge Function locally |
| `npm run check` | Typecheck, lint, i18n check, build. Must pass before you say you're done |

`.env.development.local` points dev at the local DB; `.env.local` holds the hosted project. Never put the Supabase secret key or VAPID private key in the app or in git.

## Conventions
- Data access only through hooks in `features/*/queries.ts`; query keys from `queryKeys` in `src/lib/query.ts`. Mutations call `showError` on failure and invalidate `bookings`/`series`.
- Realtime (`src/lib/realtime.ts`) invalidates queries on any table change; don't add polling.
- Toasts: import `toast` from `@/lib/toast` (lazy), not from BoardUI directly.
- Keep files under ~200 lines; split by concern (see `features/bookings/form/`).
- No automated test suite. Verify with `npm run check` plus the `checking-ui` skill.
