---
inclusion: always
---
# Product: Car-split

A family app: 5 people share 3 cars. It answers "which car is free right now, who has the others and until when, and who needs a car later". Phones first, installable (PWA), Hebrew by default with English as an option.

## Core rules
- A car's status is **derived** from bookings and the clock, never stored: in use (a booking covers now), booked soon (next booking within 2 h), available.
- **One booking flow.** A single sheet starts "Now" by default (pick a duration) and switches to "Later" (date/time, optional weekly repeat). Don't add a second "take now" path.
- The database rejects overlapping bookings of one car (`no_overlap` exclusion constraint, `[)` ranges, so back-to-back is fine). The UI shows conflicts before submit, and maps Postgres `23P01` to "Someone just booked this car for that time."
- A repeating booking (`booking_series`) is stored as normal `bookings` rows with `series_id`, so each day can be edited, returned or cancelled alone. Deleting a series removes only days that haven't started.
- "Return" ends an in-progress booking now. "Cancel" deletes one that hasn't started (with Undo).
- Times are stored UTC (`timestamptz`), shown in the device's time zone, 24-hour, snapped to 15 minutes.

## Sign-in and permissions
- **Google sign-in only.** Who may sign in = a `profiles` row with that Gmail address. The first sign-in links the Google account (`profiles.auth_user_id`); any other account is refused by the database (`CS010`) before a user is created. See `supabase/migrations/*_auth.sql`.
- **Members** read everything, book and change **their own** bookings, edit car notes and their own name/color. **Admins** (`profiles.role = 'admin'`) also edit anyone's bookings and manage members (incl. their emails) and cars. The UI hides what you can't do; RLS and triggers enforce it (`CS011`).
- Signed out, the database returns nothing (no `anon` policies). The Edge Function uses the service role.
- Locally, the login page also shows **test sign-in buttons** (dev only, `DevSignIn.tsx`): the sample family has `*.test` emails (`supabase/local.sql`). They are not in production builds.

## Next
- Planned: fuel/mileage on return, calendar export. See `docs/IMPLEMENTATION.md` (Phases 10–11).

## Docs
- `docs/PLAN.md` product plan, `docs/IMPLEMENTATION.md` phases and status, `README.md` setup and deploy.
