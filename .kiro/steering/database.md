---
inclusion: fileMatch
fileMatchPattern: ["supabase/**", "src/**/queries.ts", "src/lib/supabase.ts"]
---
# Database

- Schema changes only as **new** files in `supabase/migrations/` (`YYYYMMDDHHMMSS_name.sql`). Never edit a migration that may already be pushed to the hosted project.
- Every new table: `enable row level security` plus a `family_access` policy (temporary, until Google sign-in) unless only the service role should touch it (then no policies).
- Functions: `set search_path = ''`, fully qualified names (`public.bookings`). Default to SECURITY INVOKER; use DEFINER only in the `private` schema.
- Keep invariants in the database (constraints, triggers), not only in the UI: overlap, `end_at > start_at`, length checks.
- After a change: `npm run db:reset`, `npm run db:types`, then `npm run check`. The `adding-migrations` skill has the full steps and SQL checks.
- `private.settings` holds per-environment values (notify URL/secret). Local values in `supabase/local.sql`, never in `seed.sql` (the seed can be pushed to production).
