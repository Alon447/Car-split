# Car-split: implementation plan

## Status (18 Dec 2026)

Phases 1–8 are built and checked against the local Supabase. Phase 9 (Google sign-in) is next.

| Phase | State |
|---|---|
| 1 Scaffold, i18n EN/HE + RTL, shell | Done |
| 2 Database (migration, seed, types) | Done locally. **You:** `supabase link` + `db push --include-seed` (see README) |
| 3 Auth | Replaced by the "Who are you?" picker for now |
| 4 Now page, take/return, live updates | Done |
| 5 New booking, details, edit/cancel/extend | Done |
| 5b Repeating bookings | Done |
| 6 Schedule day/week | Done |
| 7 My bookings, car page, settings | Done |
| 8 PWA, Vercel config, keep-alive | Done. **You:** GitHub push, Vercel import, repo secrets |
| 9 Google sign-in | Done locally (tested with dev sign-in; Google itself needs the OAuth client). **You:** README → "Turn on Google sign-in" |
| Notifications (Web Push) | Done locally. **You:** hosted setup in README |
| Faster first load | Done: pages, sheets and toasts load on demand |
| Hebrew default, Undo cancel, Book again | Done |
| Photos (people, cars, groups), admins book for others | Done |
| Schedule → List: the group's upcoming bookings ([UPCOMING_PLAN.md](UPCOMING_PLAN.md)) | Done |
| 10 Fuel and mileage | Planned (below) |
| 11 Calendar | Planned (below) |

Differences from the plan below, all chosen for simplicity:
- **No zod.** The form rules are a few `if`s in `useBookingForm.ts`.
- **"Take now" and "Return" use the phone's clock**, not database RPCs. The database still blocks overlaps.
- **Admin rights:** only the seeded admin (Alon) can edit other people's bookings. Everyone can manage members and cars until login exists.
- **One repeating booking** creates at most 6 months of days.

How it was checked:
- Typecheck, lint and build pass.
- SQL checks: overlap rejected, back-to-back allowed, different cars allowed, a clashing repeat day skipped, series delete.
- Browser runs (Edge, headless), phone and desktop sizes, English and Hebrew, light and dark: take now, book, repeat, edit one day of a repeat, booking details, schedule day/week, settings.
- Realtime: a change made in the database appeared on an open page within 2.5 seconds.

This is a companion to [PLAN.md](./PLAN.md), which covers the product: pages, flows and the
database. This file covers the build order: what gets built in each phase, which files
it touches, and how we check it works before moving on.

**Changes from PLAN.md (Dec 18 review):**

- **No login yet.** The first screen is a "Who are you?" picker listing the family
  members (replaces Phase 3). The choice is saved on the device (localStorage). There is no password, so
  until Google sign-in (Phase 9) the database rules allow the publishable key to read
  and write. That is fine on your own computer, but **don't share the deployed URL
  until Phase 9 locks it down.**
- **Recurring bookings.** For example "Sun–Thu 07:30–17:00, the Mazda is Dana's, until
  31 March". Saving a series creates one normal booking per day, all linked to the series.
  Each day can then be edited, returned or cancelled on its own, like any other booking.
  Days that clash with an existing booking are skipped and listed. Deleting a series
  removes only its future days that haven't started.
- **Avatars** are Google-style: a colored circle with the person's first letter.

---

## Versions (checked on npm, 18 Dec 2026)

| Package | Version |
|---|---|
| vite / @vitejs/plugin-react | 8.4 / 6.3 |
| react / react-dom | 19.3 |
| react-router | 8.5 |
| tailwindcss / @tailwindcss/vite | 4.3 |
| @tanstack/react-query | 5.108 |
| @supabase/supabase-js | 2.120 |
| supabase (CLI, dev dependency) | 3.7 |
| react-aria-components (via BoardUI) | 1.23 |
| boardui (CLI) | 0.5 |
| i18next / react-i18next | 27.2 / 18.0 |
| zod | 4.6 |
| date-fns | 4.4 |
| vite-plugin-pwa | 2.0 |

Your Node version is 22.13.1. Vite 8 needs 22.12 or newer, so that is fine. Some BoardUI
CLI dependencies print engine warnings below Node 22.22. They are only warnings, but
updating Node to the current LTS removes them (optional).

---

## Conventions (apply to every phase)

- **Styling:** BoardUI semantic tokens only (`bg-background-primary-default`, `text-text-secondary`, …), no raw colors. Use logical spacing and positioning (`ms/me/ps/pe/start/end`) and never `ml/mr/left/right`, so RTL works without extra code.
- **Text:** every user-visible string goes through `t('key')`. Keys live in `src/i18n/en.json` and `he.json`, and the types come from `en.json`, so a typo fails the typecheck.
- **Dates:** stored as UTC `timestamptz` and shown with `Intl.DateTimeFormat` using the active locale and a 24-hour clock. Booking times snap to 15 minutes.
- **Data access:** every query is a hook in `features/*/queries.ts`, with query keys in one `queryKeys` object. Components never call `supabase` directly.
- **Server time for "now":** actions that mean "now" (Take now, Return) run as Postgres functions using `now()`, so a phone with a wrong clock can't create bad bookings.
- **Errors:** Postgres exclusion violation (`23P01`) is translated to "Someone just booked this car for that time." Other errors show a generic toast and are logged to the console.
- **Checks per phase:** `npm run typecheck`, `npm run lint` and `npm run build` must pass, plus the manual checks listed in each phase. No automated tests unless you ask for them. The availability and status logic in `features/bookings/availability.ts` is the best candidate if you want some.

---

## Phase 0: Your prerequisites

| # | Action | Needed for |
|---|---|---|
| 0.1 | Run `npx supabase login`, then `npx supabase link --project-ref zkbqqpjkjxypbkvanxqm` in the project folder. Do it after Phase 1, once `package.json` exists. | Phase 2 |
| 0.2 | In Supabase, go to **Authentication → Sign In / Providers → Email** and turn **off** "Confirm email". The free plan sends very few emails per hour, and the allowlist already controls who can register. | Phase 3 |
| 0.3 | Send me the 5 family emails (who is admin) and the 3 cars (name, plate, color). | Phase 2 seed |

---

## Phase 1: Scaffold and app shell

**Goal:** the app runs locally with navigation, light/dark mode and EN/HE switching. No data yet.

Tasks
1. Create the project in this folder with `npm create vite@latest . -- --template react-ts`, then upgrade to the versions above.
2. Add Tailwind v4 through `@tailwindcss/vite`, and add the `@/` path alias in `vite.config.ts` and `tsconfig`.
3. Run `npx boardui init`, which writes `src/styles/*` and `src/utils/cx.ts` and installs React Aria, tailwind-merge and Remix Icon.
4. Install the BoardUI parts used across the app: `button`, `chip`, `avatar`, `drawer`, `modal`, `toast`, `segmented-control`, `select`, `input`, `textarea`, `date-picker`, `time-field`, `tabs`, `switch-card`, `spinner`, `skeleton`, `theme-toggle`, `direction`, `directional-icon`.
5. Fonts: Inter, plus Heebo for Hebrew, through `@fontsource-variable/*`. Set `--font-inter` and the Hebrew fallback in the font stack.
6. i18n: `src/i18n/index.ts` sets up i18next with `en` and `he`, detects the language (localStorage, then browser), and on change updates `<html lang dir>` and wraps the app in React Aria's `I18nProvider` through BoardUI `direction`.
7. Router (`src/app/router.tsx`) with the routes from PLAN.md §3. Pages are placeholders for now.
8. `AppShell`: a bottom tab bar on mobile (Now, Schedule, My bookings, Settings), a side nav at `lg` and above, a floating **+ Book** button, and a top bar with the page title.
9. Settings placeholder holding the language switch and theme toggle, so both can be tested now.
10. Scripts: `dev`, `build`, `preview`, `typecheck`, `lint`. Add `.env.example`.

Files: `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`,
`src/app/{router,providers}.tsx`, `src/app/layout/*`, `src/i18n/*`, `src/styles/*`,
`src/components/base/**` (BoardUI), `src/pages/*` placeholders.

Done when
- `npm run dev` opens at `http://localhost:5173` and all 4 tabs navigate.
- Switching to עברית mirrors the layout: tabs reverse, back chevrons flip, text is right-aligned and Hebrew renders in Heebo.
- Dark mode works and is remembered after a reload.
- Typecheck, lint and build all pass.

---

## Phase 2: Database

**Goal:** the full schema, security rules and seed data live in git and are applied to your Supabase project.

Tasks
1. `npx supabase init`, then create `supabase/migrations/<ts>_init.sql` containing:
   - The `btree_gist` extension.
   - Tables `allowed_emails`, `profiles`, `cars`, `bookings` (PLAN.md §5) with the `no_overlap` exclusion constraint.
   - `is_admin()` helper (security definer, fixed `search_path`).
   - `handle_new_user()` trigger on `auth.users`. It rejects emails not on the allowlist and creates the profile, taking the name from the sign-up form now and from Google metadata later.
   - `set_updated_at()` trigger on `bookings`.
   - A `guard_booking_update()` trigger: members can't move `start_at` of a started booking, can't create bookings that start more than 5 minutes in the past, and can't reassign `user_id`.
   - RPCs (security invoker, so RLS still applies):
     - `take_car(car_id, end_at, note)` creates a booking with start = `now()`.
     - `return_booking(booking_id)` sets `end_at = now()` on a started booking. A booking that hasn't started yet gets an error telling the app to cancel it instead.
     - `update_car_notes(car_id, notes)` lets any member edit only the notes.
   - RLS policies per PLAN.md §5.
   - Realtime publication for `bookings` and `cars`.
2. `supabase/seed.sql`: your 3 cars and 5 allowlisted emails. This is applied once to the hosted project.
3. Push with `npx supabase db push`, then generate `src/lib/database.types.ts` with `npx supabase gen types typescript --linked`.
4. `src/lib/supabase.ts`: a typed client reading `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, with a clear error if either is missing.

Done when
- The migration applies with no errors, and the 4 tables appear in the dashboard.
- SQL checks run in the dashboard SQL editor:
  - Inserting two overlapping bookings for the same car fails with `23P01`.
  - Back-to-back bookings (10:00–12:00 and then 12:00–14:00) both succeed.
  - Overlapping bookings on **different** cars succeed.
- `database.types.ts` is generated and the app typechecks against it.

Needs from you: 0.1 and 0.3.

---

## Phase 3: Auth (email + password, for now)

**Goal:** family members can register and sign in, and everyone else is refused.

Tasks
1. `features/auth/AuthProvider.tsx` exposes `session`, `profile` and `loading` from `supabase.auth.onAuthStateChange`. It loads the profile with TanStack Query.
2. `LoginPage` uses the BoardUI `auth-card` with **Sign in** and **Create account** modes. Create account asks for name, email and password.
3. If an email isn't on the allowlist, sign-up fails in the trigger, and the app shows "This email isn't part of the family. Ask an admin to add you."
4. `RequireAuth` route guard: signed-out users go to `/login`, and a signed-in user who opens `/login` goes to `/`.
5. The profile's `locale` syncs with the language switch, so the chosen language follows the user across devices.
6. **Sign out** goes in Settings.

Done when
- An allowlisted email can register, gets in immediately and sees their name in Settings.
- A non-allowlisted email gets the family message, and no user is created.
- A reload keeps you signed in.

Needs from you: 0.2.

---

## Phase 4: Now page

**Goal:** the home screen shows the live status of all 3 cars, and you can take and return a car.

Tasks
1. Queries:
   - `useCars()`: active cars, ordered by name.
   - `useBookingsInRange(from, to)`: bookings where `start_at < to and end_at > from`, joined with the profile's name, color and avatar.
   - `useProfiles()`.
2. `lib/realtime.ts`: one channel listening for `postgres_changes` on `bookings` and `cars`. Any change invalidates the matching queries. It reconnects when the tab becomes visible again.
3. `useNow(intervalMs = 30_000)`: a ticking clock, so a status flips at the exact minute a booking starts or ends without anyone refreshing.
4. `features/bookings/availability.ts` holds pure functions:
   - `getCarStatus(carId, bookings, now)` returns `available | in_use | soon`, plus the current or next booking.
   - `findConflicts(carId, start, end, bookings)`.
   - `nextFreeWindow(...)`, used for suggestions in Phase 5.
5. `CarCard` shows the status chip, the "who · until" line, and the actions: Take now, Return, Extend.
6. **Take now** drawer (bottom sheet): duration chips, a custom end time, an optional note, and a conflict warning with a "Use 16:00" fix-up. It calls the `take_car` RPC.
7. **Return** asks for confirmation, then calls `return_booking`. Optimistic update with rollback on error.
8. A "My next booking" card, and a compact timeline of today's bookings (a simple version, completed in Phase 6).
9. Loading skeletons and an empty state ("No cars yet. An admin can add them in Settings.").

Done when
- With two browsers signed in as different users, taking a car in one turns its card red in the other within about 2 seconds.
- Return frees the car immediately.
- If you pick an end time past the next booking, you see the warning, and the fix-up works.
- Everything works in Hebrew/RTL.

---

## Phase 5: New booking + booking details

**Goal:** book a future time, then view, edit, cancel or extend the booking.

Tasks
1. `/book` as a drawer on mobile and a modal on desktop. Time first: date picker, start and end time fields (15-minute steps), and chips for Today, Tomorrow, +1h, +2h, +4h.
2. A car list for the chosen window. Free cars are selectable. Taken cars are disabled with the reason "Taken by Dana 09:00–11:00". When no car is free for the whole window, a "Nearest free window" suggestion appears.
3. zod schema: end after start, start not in the past, maximum 14 days.
4. Insert. On a `23P01` error, show a toast, refetch, and keep the form open.
5. Query params prefill the form (`/book?car=…&start=…&end=…`), which the Schedule uses.
6. `/bookings/:id` details drawer. The actions depend on ownership and state (PLAN.md §3.5): Edit (reuses the form), Cancel (alert dialog), Return now, and Extend (+30m, +1h, custom), all with conflict checks.

Done when
- Every flow in PLAN.md §4 works by hand.
- Two people booking the same slot at the same moment: one succeeds, and the other sees the friendly conflict message.

---

## Phase 6: Schedule

**Goal:** day and week views of all cars.

Tasks
1. A `Timeline` component: one row per car, an hour grid from 06:00 to 24:00 with horizontal scroll that opens on the current time, and a "now" line. Blocks are positioned with `inset-inline-start` and a width proportional to their duration, so RTL mirrors automatically.
2. Day/Week segmented control, date navigation (‹ Today ›), and person filter chips.
3. Week view: 7 columns, with a mini-timeline of each car per day.
4. Tapping a block opens the booking details. Tapping an empty slot opens `/book` prefilled, with the time rounded to 15 minutes.

Done when
- Bookings appear in the right place in both languages.
- Overlapping blocks never render, because the database prevents them.
- Tap-to-book prefills correctly.

---

## Phase 7: My bookings, car details, settings

Tasks
1. `/my`: Now, Upcoming and Past (30 days, collapsed) sections, with actions in an overflow menu.
2. `/cars/:id`: car info, status, upcoming bookings, and notes that any member can edit through the `update_car_notes` RPC.
3. `/settings`:
   - Profile: name, and a color from 8 presets.
   - Language and theme.
   - Admin only: Cars (add, edit, archive) and Members (allowlist add/remove, role change).
   - Sign out.
4. Guard admin routes in the UI. RLS is the real protection.

Done when
- A member can't see admin sections. A direct API call by a member to change a car's name is rejected by RLS.
- Color changes show up on the timeline blocks.

---

## Phase 8: PWA + deploy

Tasks
1. `vite-plugin-pwa`: a manifest in both languages (app name and short name), icons from a single SVG (via `@vite-pwa/assets-generator`), `display: standalone`, and an auto-updating service worker that caches only the app shell. Data always comes live from Supabase.
2. An "Install app" hint in Settings for iOS (Share → Add to Home Screen) and Android (the install prompt).
3. Vercel: import the GitHub repo, set the framework to Vite, add the 2 env vars, and add SPA rewrites in `vercel.json` (`/* → /index.html`).
4. Supabase Auth URL configuration: add the Vercel URL to the Site URL and the redirect URLs.
5. `.github/workflows/keepalive.yml`: a cron job every 3 days that makes a cheap REST call with the publishable key, so the project doesn't pause.

Done when
- The app is installed on a phone, opens full-screen, and works signed in.
- A push to `main` deploys automatically.
- The keepalive workflow runs green.

Needs from you: a GitHub repo push and a Vercel account.

---

## Phase 9: Google sign-in

Tasks
1. You: create the Google OAuth client and enable the provider in Supabase. The redirect URI is
   `https://zkbqqpjkjxypbkvanxqm.supabase.co/auth/v1/callback`.
2. Add a BoardUI `social-button` (Google) to the login page that calls `signInWithOAuth({ provider: 'google', options: { redirectTo: origin } })`.
3. Update the trigger so a profile's name and avatar can come from Google metadata.
4. Optionally hide email + password once everyone has switched.

Done when
- An existing member signs in with Google, lands on the same account and sees the same bookings.
- A non-family Google account is refused.

---

## Order of work and checkpoints

```
Phase 1 ──► you: 0.1, 0.3 ──► Phase 2 ──► you: 0.2 ──► Phase 3 ──► 4 ──► 5 ──► 6 ──► 7 ──► 8 ──► 9
```

I'll stop after each phase, tell you what to check, and continue when you confirm.

---

## Phase 10: Fuel and mileage (planned)

**Goal:** when a car comes back, the next driver knows how much fuel is left and whether
it needs something. Over time, you see how much each car is driven.

What the user sees
- **Return sheet:** "Return" opens a small sheet instead of a yes/no dialog. Both fields are optional, and "Return" stays one tap for people in a hurry:
  - Fuel: 5 chips, `Empty · ¼ · ½ · ¾ · Full`.
  - Odometer (km): a number field, prefilled with the last reading.
  - "Needs attention" toggle with a short note ("tyre light on").
- **Car card (Now page):** a small fuel gauge under the status, with a warning chip when fuel is ¼ or less or the car needs attention.
- **Car page:** the latest fuel, km and note, plus a history list ("Dana · Tue 18:30 · ½ · 45,210 km"), and km driven this month.
- **Notification (optional):** "Mazda 3 was returned with ¼ fuel" goes to the next person who booked the car.

Database
```sql
create table public.car_logs (
  id          uuid primary key default gen_random_uuid(),
  car_id      uuid not null references public.cars on delete cascade,
  booking_id  uuid references public.bookings on delete set null,
  user_id     uuid not null references public.profiles on delete cascade,
  fuel        smallint check (fuel between 0 and 4),          -- 0 empty … 4 full
  odometer_km integer check (odometer_km between 0 and 2000000),
  attention   text check (length(attention) <= 200),          -- null = all fine
  created_at  timestamptz not null default now()
);
create index on public.car_logs (car_id, created_at desc);
```
- A view `car_latest_log` (the latest row per car) feeds the car card without loading history.
- A check that km never goes down: warn in the form (typos happen), don't block.
- RLS: same temporary family policy, then "insert own, read all" with Phase 9.

Build steps
1. Migration + types.
2. `ReturnSheet` (replaces the AlertDialog in `CarCard` and the Return button in `BookingDetails`). It ends the booking and inserts the log row in one go.
3. Fuel gauge + warning on `CarCard`; latest values and history on `CarPage`.
4. Optional push to the next booker (reuses the `notify` function, new `type: "car_returned"`).

Size: about a day. Risk: low, everything stays optional.

---

## Phase 11: Add bookings to your calendar (planned)

**Goal:** your car bookings show up in Google Calendar or the iPhone calendar next to everything else.

Two ways to do it:

| | A. "Add to calendar" button | B. Calendar subscription (feed) |
|---|---|---|
| How | A button on each booking: Google link, or an `.ics` file for iPhone/Outlook | One private link per person, added once in Google/Apple Calendar |
| Updates | One-off copy; edits and cancels don't follow | Follows edits and cancels, including repeating bookings |
| Delay | Instant | Google refreshes subscribed calendars only every few hours (up to about a day); Apple more often |
| Work | Small, front end only | An Edge Function that serves the feed, plus a secret per person |
| Privacy | Nothing leaves the app | Anyone with the link can read that person's bookings, so it must be secret and resettable |

**Recommendation:** start with **A**. It's quick and has no privacy cost. Add **B** after
Google sign-in (Phase 9), when each person's feed can be tied to their account.

A. Details
- In `BookingDetails`, add an "Add to calendar" menu:
  - **Google Calendar**: opens `https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=YYYYMMDDTHHMMSSZ/…&details=…`.
  - **Apple / Outlook (.ics)**: downloads a one-event `.ics` file built in the browser (about 20 lines of text, no library).
- For a repeating booking, offer "this day" or "every week" (an `RRULE:FREQ=WEEKLY;BYDAY=SU,MO,…;UNTIL=…` in the `.ics`). Days edited one by one later won't follow; that is the limit of option A.
- Event title: "🚗 Mazda 3". Location: blank. Details: the note and a link back to the booking.

B. Details (later)
- `profiles.calendar_token` (random, resettable from Settings).
- Edge Function `calendar?token=…` returns `text/calendar` with that person's bookings from 30 days back to 6 months ahead, one `VEVENT` per booking (stable `UID` = booking id, so edits replace instead of duplicating).
- Settings: "Copy calendar link" plus instructions for Google ("Other calendars → From URL") and iPhone ("Settings → Calendar → Accounts → Add subscribed calendar").

Size: A is half a day; B about a day. Risk: B needs care with time zones (store and send UTC, `Z` suffix) and with keeping the token secret.
