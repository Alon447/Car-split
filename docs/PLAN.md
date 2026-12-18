# Car-split: plan

> **Sign-in and members changed (18 Dec 2026):** the app is now generic. Anyone signs in with
> Google or an email code and works in groups with invite links; the email allowlist below is gone.
> See [GROUPS_PLAN.md](GROUPS_PLAN.md) and `.kiro/steering/product.md`. The booking parts still apply.

A small web app (installable on phones) for a 5-person household sharing 3 cars.
It answers three questions at a glance: which car is free right now, who has the
taken ones and until when, and who needs a car later.

---

## 1. Stack (all free)

| Concern | Choice | Notes |
|---|---|---|
| Build tool | Vite (latest) + React 19 + TypeScript | Static SPA, no server needed |
| Routing | React Router (latest, library mode) | |
| Server state | TanStack Query v5 | Caching, refetch, optimistic updates |
| UI | BoardUI free components + Tailwind CSS v4 | BoardUI copies source into `src/components`, built on React Aria (accessible, RTL-ready) |
| Icons | `@remixicon/react` | Installed by BoardUI |
| Dates | `@internationalized/date` (used by React Aria date pickers) + `date-fns` for formatting | |
| Validation | `zod` | Form and API input validation |
| i18n | `i18next` + `react-i18next` | English and Hebrew; sets `lang`/`dir` on `<html>` |
| Fonts | Inter (Latin) + Heebo (Hebrew) | Inter has no Hebrew glyphs, so Hebrew text falls back to Heebo |
| Backend | Supabase free plan: Postgres, Auth, Realtime | 500 MB DB, 2 free projects |
| Hosting | Vercel Hobby (free, personal use) | Auto-deploy from GitHub |
| PWA | `vite-plugin-pwa` | "Add to Home Screen", app icon, offline shell |
| DB migrations & types | Supabase CLI (`supabase migration`, `supabase gen types`) | Schema lives in git |
| Keep-alive | GitHub Actions cron, every 3 days | Free Supabase projects pause after 7 days of low activity |

Why a Vite SPA and not Next.js: all data access goes straight from the browser to
Supabase, protected by Row Level Security. There is no server code to write, so a
static site is simpler and deploys anywhere.

---

## 2. Roles and rules

- **Member**: any of the 5 people. Can see everything, and create, edit, end or cancel **their own** bookings.
- **Admin**: you, plus anyone else you choose. Can also edit or cancel anyone's booking and manage cars and members.
- **Until Phase 9 there is no sign-in.** A "Who are you?" picker remembers the person on each device (see IMPLEMENTATION.md).
- **Final target: sign-in is Google only.** Anyone can press the button, but only emails on the family **allowlist** (`allowed_emails` table) get an account. A database trigger rejects every other Google account.
- **No double-booking.** The database rejects a booking that overlaps another booking of the same car.
- A car's status is **calculated from bookings**, not toggled by hand:
  - **Available**: no booking covers the current time.
  - **In use**: a booking covers the current time. Shows who has it and until when.
  - **Available, booked soon**: free now, but a booking starts within the next 2 hours. Shows when it is needed back.
- **Return early** sets the booking's end to now, which frees the car immediately.
- **Cancel** deletes a booking that hasn't started yet. A booking that has started can only be ended (returned).
- Times are stored in UTC (`timestamptz`) and shown in the device's local time zone.

---

## 3. Pages and navigation

Mobile-first. A bottom tab bar holds 4 tabs, plus a floating **+ Book** button
on every tab. On desktop the same tabs move to a BoardUI sidebar.

```
/login                 Sign in (email + 6-digit code)
/                      Now           (tab 1)
/schedule              Schedule      (tab 2)
/my                    My bookings   (tab 3)
/settings              Settings      (tab 4)
/book                  New booking   (sheet/modal, opened from "+" or a slot)
/bookings/:id          Booking details (sheet/modal)
/cars/:id              Car details
/settings/cars         Manage cars   (admin)
/settings/members      Manage members (admin)
```

### 3.1 Login `/login`
- App logo, one **Continue with Google** button, and an EN / עב language switch.
- Uses Supabase `signInWithOAuth({ provider: 'google' })` and returns to `/`.
- The first sign-in creates the profile, with name and avatar taken from Google and the role taken from the allowlist.
- An email that isn't on the allowlist gets the message "This Google account isn't part of the family. Ask an admin to add you."
- The session persists, so people sign in once per device.

### 3.2 Now `/` (home)
The screen people open 90% of the time.

- **3 car cards**, one per car:
  - Car name, plate, color dot.
  - Status badge: `Available` (green), `In use` (red), `Booked soon` (yellow).
  - The line under the badge depends on the status:
    - In use: "Dana · until 18:30"
    - Booked soon: "Free until 16:00 (Yossi)"
    - Available: "Free all day", or "Free until tomorrow 08:00"
  - Actions:
    - Available: **Take now** opens the quick sheet (below).
    - In use by me: **Return** and **Extend**.
    - In use by someone else: no action. Tapping the card opens the car details.
- **My next booking**: one card ("Tomorrow 08:00–12:00, Mazda"), or hidden if there is none.
- **Today's timeline (compact)**: one row per car with blocks for today's bookings.
- Updates live through Supabase Realtime. When someone else books, the cards change without a refresh.

**Take now quick sheet**
- Chips: `1h` · `2h` · `4h` · `Until tonight (22:00)` · `Custom…`
- Optional note ("to grandma's").
- If the chosen end time runs into the next booking of that car, a warning appears: "Yossi needs it at 16:00. End at 16:00 instead?" with **Use 16:00** and **Pick another car** buttons.
- **Confirm** creates a booking with start = now.

### 3.3 New booking `/book`
The flow is time first, car second, because people think "I need a car Tuesday morning" before they think about which car.

1. **When**: date, start time, end time (BoardUI date picker + time fields). Quick chips: `Today`, `Tomorrow`, `+1h/+2h/+4h`.
2. **Which car**: all 3 cars are listed for the chosen window:
   - Free: selectable.
   - Conflict: disabled, with a reason ("Taken by Dana 09:00–11:00").
   - If no car is free: "No car is free for this whole window" plus a suggestion of the closest free window.
3. **Note** (optional).
4. **Book** saves the booking, shows a toast, and returns to the previous tab.

Opening `/book` from an empty slot in the Schedule prefills the car and time.

### 3.4 Schedule `/schedule`
- **Day view (default)**: a timeline with one row per car (3 rows) and hours on the horizontal axis. Booking blocks are colored by person and labeled with their name. A "now" line marks the current time.
- **Week view**: 7 days × 3 cars, each cell showing small blocks.
- Header: date navigation (`‹ Today ›`) and a Day/Week segmented control.
- Tapping a block opens the booking details. Tapping an empty area opens New booking, prefilled.
- **Filter by person** (avatar chips).

### 3.5 Booking details `/bookings/:id` (sheet)
- Car, person, start–end, note, created at.
- My booking, not started: **Edit**, **Cancel booking**.
- My booking, in progress: **Return now**, **Extend** (+30m / +1h / custom, with the same conflict check).
- Someone else's booking: read-only. Admins also get Edit and Cancel.

### 3.6 My bookings `/my`
- Sections: **Now** (in progress), **Upcoming**, **Past** (last 30 days, collapsed).
- Swipe or overflow menu: Edit / Cancel / Return.

### 3.7 Car details `/cars/:id`
- Name, plate, color, free-text notes ("fuel low", "service on 3/2").
- Current status and the upcoming bookings for this car.
- Anyone can edit the notes. Admins can also edit the name, plate and color.

### 3.8 Settings `/settings`
- **Profile**: display name, personal color (used for booking blocks).
- **Language**: English / עברית.
- **Appearance**: light/dark (BoardUI theme toggle).
- **Install app** hint (Add to Home Screen instructions).
- Admin only:
  - **Cars**: add, edit, archive.
  - **Members**: allowlist emails (add/remove), change role.
- **Sign out**.

---

## 4. Main flows

```
First launch
  open URL → /login → Continue with Google → Now → (prompt: install app)

"Can I take a car right now?"
  Now → see green card → Take now → 2h → Confirm → card turns red "You · until 15:30"

"I need a car Tuesday 8–12"
  + Book → Tue 08:00–12:00 → Mazda free, Toyota taken (Dana) → pick Mazda → Book

"I'm back early"
  Now → my red card → Return → card turns green

"Who has the Toyota?"
  Now → Toyota card shows "Yossi · until 20:00"

Conflict (two people booking at the same moment)
  second insert fails on the DB constraint → toast "Someone just booked this car
  for that time" → the car list refreshes with the new conflict shown
```

---

## 4a. Languages and RTL

- Two locales: `en` (LTR) and `he` (RTL). The first visit follows the browser language. After that, the choice is saved in `localStorage` and in `profiles.locale`, so it follows the user to every device.
- When the language changes, `<html lang dir>` updates and React Aria's `I18nProvider` gets the new locale, so date pickers, menus and keyboard navigation flip direction.
- **Layout rule:** only logical Tailwind utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s`), never `ml/mr/pl/pr/left/right`. BoardUI components already follow this.
- **Directional icons** (back arrow, chevrons) mirror with the `rtl:` variant (`rtl:-scale-x-100`). Icons that aren't directional, like a car or a clock, don't mirror.
- **Timeline:** in Hebrew, time runs right to left, so 08:00 is on the right. The grid uses logical positioning (`inset-inline-start`), which gives this automatically.
- **Times, dates and numbers** are formatted with `Intl.DateTimeFormat` for the active locale, using a 24-hour clock in both languages. Plates and times sit in LTR-isolated spans (`<bdi dir="ltr">`) so they don't scramble inside Hebrew sentences.
- **Translations** live in `src/i18n/en.json` and `src/i18n/he.json`. Keys are typed so a missing key fails the TypeScript check.
- Car names and notes are user content and are shown as entered.

---

## 5. Database (Supabase Postgres)

```sql
-- extensions
create extension if not exists btree_gist;

-- who may sign in (managed by admins)
create table allowed_emails (
  email      text primary key check (email = lower(email)),
  role       text not null default 'member' check (role in ('admin','member')),
  created_at timestamptz not null default now()
);

-- people
create table profiles (
  id           uuid primary key references auth.users on delete cascade,
  email        text not null unique,
  display_name text not null,
  avatar_url   text,
  color        text not null default '#3b82f6',
  role         text not null default 'member' check (role in ('admin','member')),
  locale       text not null default 'en' check (locale in ('en','he')),
  created_at   timestamptz not null default now()
);

-- cars
create table cars (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  plate      text,
  color      text not null default '#64748b',
  notes      text,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- bookings
create table bookings (
  id         uuid primary key default gen_random_uuid(),
  car_id     uuid not null references cars on delete cascade,
  user_id    uuid not null references profiles on delete cascade,
  start_at   timestamptz not null,
  end_at     timestamptz not null,
  note       text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at),
  constraint no_overlap exclude using gist (
    car_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
);
create index on bookings (start_at);
create index on bookings (user_id, start_at);
```

Supporting pieces:
- **Trigger** on `auth.users` insert:
  1. Rejects the sign-up if the lowercased email is not in `allowed_emails`. Supabase returns an error to the app, which shows the "not part of the family" message.
  2. Creates the `profiles` row with name and avatar from the Google metadata and the role from `allowed_emails`.
- `allowed_emails` RLS: admins only.
- **Trigger** keeps `updated_at` current.
- **Helper** `is_admin()` (security definer) used by RLS policies.
- **RLS policies**
  - `profiles`: all authenticated users can read. Users update their own row (not `role`). Admins update any row.
  - `cars`: authenticated users read. Admins insert, update and delete. Members may update `notes` only, through an RPC `update_car_notes(car_id, notes)`.
  - `bookings`: authenticated users read. Insert only with `user_id = auth.uid()`. Update and delete if own or admin. Members can't move `start_at` of an in-progress booking.
- **Realtime** enabled on `bookings` and `cars`.
- **Auth settings**: Google provider enabled. Email/password is disabled. Sign-ups stay enabled because the allowlist trigger is the gate.

---

## 6. Project structure

```
car-split/
├─ docs/PLAN.md
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/0001_init.sql
│  └─ seed.sql                  # 3 cars for local dev
├─ .github/workflows/keepalive.yml
├─ public/                      # PWA icons, manifest assets
├─ src/
│  ├─ main.tsx
│  ├─ app/
│  │  ├─ router.tsx
│  │  ├─ providers.tsx          # QueryClient, auth, theme
│  │  └─ layout/                # AppShell, BottomTabs, Sidebar, FAB
│  ├─ components/
│  │  ├─ base/ …                # BoardUI components (generated by CLI)
│  │  └─ app/                   # CarCard, StatusBadge, Timeline, BookingSheet …
│  ├─ features/
│  │  ├─ auth/                  # useSession, RequireAuth, LoginPage
│  │  ├─ cars/                  # queries, CarDetailsPage, ManageCarsPage
│  │  ├─ bookings/              # queries, mutations, availability logic, pages
│  │  └─ settings/
│  ├─ i18n/                     # index.ts, en.json, he.json
│  ├─ lib/
│  │  ├─ supabase.ts            # client
│  │  ├─ database.types.ts      # generated by `supabase gen types`
│  │  ├─ time.ts                # rounding, ranges, formatting
│  │  └─ realtime.ts            # subscribe → invalidate queries
│  ├─ styles/                   # BoardUI theme.css, typography.css, globals.css
│  └─ utils/cx.ts               # BoardUI class merge helper
├─ .env.example                 # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
├─ index.html
├─ vite.config.ts
└─ package.json
```

Only the Supabase **publishable (anon) key** goes in the frontend. It is safe to
expose because RLS protects the data. The service-role key is never used in the app.

---

## 7. Implementation phases

| # | Phase | Done when |
|---|---|---|
| 1 | **Scaffold**: Vite + React + TS, Tailwind v4, BoardUI init, router, i18n (EN/HE + RTL), app shell with tabs | App runs locally. Switching to Hebrew flips the layout. |
| 2 | **Database**: migration (tables, allowlist, constraint, RLS, triggers, realtime), seed 3 cars, generated types | Migration applies cleanly. An overlapping insert is rejected. |
| 3 | **Auth**: Google sign-in, allowlist rejection message, session handling, route guard | You sign in with Google and see your name. A non-family account is refused. |
| 4 | **Now page**: car cards with derived status, Take now, Return, live updates | Booking on one phone updates the other |
| 5 | **New booking + details**: time-first flow, availability per car, conflict handling, edit/cancel/extend | All flows in §4 work |
| 6 | **Schedule**: day timeline, week view, tap-to-book | |
| 7 | **My bookings, car details, settings** (profile, theme, admin cars/members) | |
| 8 | **PWA + deploy**: manifest, icons, Vercel project, Supabase prod settings, keep-alive workflow | Installed on all 5 phones |

Recurring bookings ("Sun–Thu the Mazda is Dana's") were added to v1. See IMPLEMENTATION.md.

Later ideas (not in v1): push notifications, swap requests, fuel/mileage logging.

---

## 8. Setup you'll need to do (all free)

**Before phase 2/3**
1. **Supabase project**: create it (region: Frankfurt, `eu-central-1`, the closest to Israel) and save the database password. Copy the **Project URL** and **publishable/anon key** into `.env.local`. Never share the service-role key.
2. **Google OAuth client** ([Supabase Google guide](https://supabase.com/docs/guides/auth/social-login/auth-google)):
   - In Google Cloud Console, create a project, then configure the **OAuth consent screen**: External, app name "Car-split", scopes `email`, `profile`, `openid`. Publish it, or add the 5 emails as test users.
   - Create credentials: **OAuth client ID** → Web application.
     - Authorized JavaScript origins: `http://localhost:5173` (add the Vercel URL later).
     - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
   - In the Supabase dashboard, go to Authentication → Sign In / Providers → Google and paste the client ID and secret.
3. **Supabase redirect URLs**: under Authentication → URL Configuration, set the Site URL to `http://localhost:5173` and add it to the allowed redirect URLs (add the Vercel URL later).
4. **Supabase CLI login**: run `npx supabase login` and `npx supabase link --project-ref <ref>` (both interactive). These let migrations be pushed from the repo.
5. **Data**: the 5 family Gmail addresses (who is admin) and the 3 cars (name, plate, color).

**Before phase 8**
6. **GitHub** repo (the `origin` remote) and a repository secret for the keep-alive job.
7. **Vercel**: sign in with GitHub, import the repo, and add the two `VITE_` env vars.
