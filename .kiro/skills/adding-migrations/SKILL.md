---
name: adding-migrations
description: Adds or changes Car-split's Supabase database schema (tables, columns, functions, triggers, RLS, cron) safely, regenerates types and verifies the booking rules still hold. Use for any change under supabase/migrations or when a feature needs new data.
---
# Adding a migration

1. **New file only:** `supabase/migrations/<YYYYMMDDHHMMSS>_<what>.sql`, with a timestamp later than the newest file. Never edit an existing migration. The hosted project may already have it.
2. **Write it** following `.kiro/steering/database.md`:
   - `enable row level security` on every new table, plus `create policy family_access … to anon, authenticated using (true) with check (true);` (temporary until Google sign-in), or no policy when only the Edge Function (service role) may touch it.
   - Functions: `set search_path = ''` and schema-qualified names.
   - Constraints for invariants (`check`, `exclude`, FKs with the right `on delete`).
   - If the app must see live changes, `alter publication supabase_realtime add table …` and add the table to `TABLE_KEYS` in `src/lib/realtime.ts`.
3. **Apply and regenerate:**
   ```
   npm run db:reset
   npm run db:types
   ```
4. **Check the booking rules still hold** (runs as the `anon` role, rolls back):
   ```
   Get-Content .kiro/skills/adding-migrations/scripts/db-check.sql -Raw | docker exec -i supabase_db_Car-split psql -U postgres
   ```
   All lines must be `PASS`. Add a check to `db-check.sql` for any new invariant.
5. `npm run check` must pass. Then use queries via hooks in `features/*/queries.ts`.
6. **Hosted project:** tell the user to run `npx supabase db push` (they run it; it asks for the DB password). Mention any one-off SQL they also need (e.g. `private.settings` values).

Seed data goes in `supabase/seed.sql` (sample only: it can reach production with `--include-seed`). Local-only values go in `supabase/local.sql`.
