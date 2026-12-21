---
inclusion: always
---
# Product: Car-split

Groups of people (a family, roommates, a team) share a few cars. It answers "which car is free right now, who has the others and until when, and who needs a car later". Phones first, installable (PWA), Hebrew by default with English as an option. Generic: nothing is specific to one family.

## Core rules
- A car's status is **derived** from bookings and the clock, never stored: in use (a booking covers now), booked soon (next booking within 2 h), available.
- **One booking flow.** A single sheet whose first row, "When?", starts with "Now" (selected by default; pick a duration) followed by days (pick a start time; optional weekly repeat). Don't add a second "take now" path. Layout of the sheet: `design.md`.
- Cars are known by name and shown with `CarAvatar` (photo, emoji or initials). There is no plate number.
- **Emojis (optional).** Instead of initials, people pick an emoji for themselves (Settings → Edit, `profiles.emoji`, same in every group, shown on their person color) and admins pick one for a car plus a pale background (Group → Edit car, `cars.emoji` / `cars.emoji_color` 1–6). A photo wins over the emoji; picking one clears the other in the dialog. Members can't change a car's emoji (`guard_car_update`, CS011). Rules in `*_emoji_avatars.sql`.
- **Photos (optional).** People set their own photo (Settings → Edit, same in every group); nobody else changes it, admins included. Admins set a car's photo (Group → Edit car) and the group's photo (Group → Edit group). Without one, the initials show. Files are in the public Storage bucket `avatars` (`users/<id>/…`, `cars/<group id>/…`), shrunk in the browser to a 256 px JPEG (`src/lib/avatars.ts`); rows keep the path in `avatar_path`. Rules in `*_avatars.sql`.
- The database rejects overlapping bookings of one car (`no_overlap` exclusion constraint, `[)` ranges, so back-to-back is fine). The UI shows conflicts before submit, and maps Postgres `23P01` to "Someone just booked this car for that time."
- A repeating booking (`booking_series`) is stored as normal `bookings` rows with `series_id`, so each day can be edited, returned or cancelled alone. Deleting a series removes only days that haven't started.
- "Return" ends an in-progress booking now. "Cancel" deletes one that hasn't started (with Undo).
- Times are stored UTC (`timestamptz`), shown in the device's time zone, 24-hour, snapped to 15 minutes.

## Sign-in, groups and permissions
- **Anyone can sign in**, with Google or a 6-digit email code (Supabase OTP). The database creates their `profiles` row (id = auth user id, name from Google or the email). Setup: `docs/GOOGLE_SIGNIN.md`.
- Everything lives in a **group**: `cars`, `bookings` and `booking_series` have `group_id` (bookings and series copy it from the car by trigger). A person can be in several groups; the app shows one at a time (`useGroup()` / `useGroupId()`, switcher at the top) and remembers the last one per device. No groups yet → the welcome screen (create one, or paste an invite link).
- **Invites** are links `/join/<token>`: one live link per group, 7 days; "New link" revokes the old one (`create_invite`, `join_group`, `invite_info`). Signed out, the link is kept through sign-in (`pendingJoin.ts`).
- Role and color are **per group** (`group_members`). **Members** see their groups' cars, bookings and people, book and change **their own** bookings, edit car notes, their name and their color, and can leave. **Admins** also book for anyone in the group ("For whom?" in the booking sheet), edit, cancel or return anyone's bookings and repeating bookings, manage cars, rename the group and set its photo, make invite links, change roles, remove people and delete the group. A group always keeps an admin (`CS021`). Leaving or being removed drops your upcoming bookings in that group.
- The UI hides what you can't do; RLS and triggers enforce it (codes in `supabase/migrations/*_groups.sql`: CS011 admin only, CS020 invite expired, CS021 last admin, CS022 not in this group). Signed out, the database returns nothing (no `anon` policies). The Edge Function uses the service role and notifies only the booking's group.
- Locally, the login page also shows **test sign-in buttons** (`DevSignIn.tsx`, only under `npm run dev:local`): sample people from `supabase/local.sql` (groups Family and Work) and "New person". Email codes arrive in Mailpit (http://127.0.0.1:54324).

## Next
- Planned: fuel/mileage on return, calendar export. See `docs/IMPLEMENTATION.md` (Phases 10–11).

## Docs
- `docs/PLAN.md` product plan, `docs/IMPLEMENTATION.md` phases and status, `README.md` setup, `docs/DEPLOY.md` releases (Vercel must be linked to `Alon447/Car-split`; push migrations before merging).
