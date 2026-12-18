---
inclusion: fileMatch
fileMatchPattern: ["supabase/**", "src/**/queries.ts", "src/lib/supabase.ts"]
---
# Database

- Schema changes only as **new** files in `supabase/migrations/` (`YYYYMMDDHHMMSS_name.sql`). Never edit a migration that may already be pushed to the hosted project.
- Every new table: `enable row level security` and policies `to authenticated` built on `private.is_group_member(group_id)` / `private.is_group_admin(group_id)` (see `*_groups.sql`). Group-owned tables carry `group_id`. Only the service role should touch it → no policies.
- Functions the app calls that need extra rights: a SECURITY DEFINER function in `private` plus a thin `public` SECURITY INVOKER wrapper (like `create_group`). Grant `execute` on the private one to `authenticated`.
- New error codes: `CSxxx` with a message key in `MESSAGES` (`src/lib/query.ts`).
- Functions: `set search_path = ''`, fully qualified names (`public.bookings`). Default to SECURITY INVOKER; use DEFINER only in the `private` schema.
- Keep invariants in the database (constraints, triggers), not only in the UI: overlap, `end_at > start_at`, length checks.
- After a change: `npm run db:reset`, `npm run db:types`, then `npm run check`. The `adding-migrations` skill has the full steps and SQL checks.
- `private.settings` holds per-environment values (notify URL/secret). Local values and all sample data (accounts, groups, cars) go in `supabase/local.sql`, never in `seed.sql` (the seed can be pushed to production).
