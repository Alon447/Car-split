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

## Not yet
- No login: a "Who are you?" picker stores the person per device, and RLS allows the publishable key everything (`family_access` policies). Google sign-in (Phase 9) replaces both. Don't build features that depend on real identity until then.
- Planned next: fuel/mileage on return, calendar export. See `docs/IMPLEMENTATION.md` (Phases 10–11).

## Docs
- `docs/PLAN.md` product plan, `docs/IMPLEMENTATION.md` phases and status, `README.md` setup and deploy.
