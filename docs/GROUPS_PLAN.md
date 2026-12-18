# Plan: from one family to groups anyone can create

**Status: done (G1–G7, 18 Dec 2026).** Checks: `db-check.sql` (31 PASS), `touch-flows.mjs` and
`group-flows.mjs` in English and Hebrew. Small differences from the plan below: a new group goes
straight to the Now page, where admins get "Add a car" (no `/groups/new` page; "New group" is a dialog
in the group switcher), and invite links are made by admins only.

Before: the app served one family: a fixed list of people (an email allowlist) and their cars.
The goal: **anyone signs in, creates a group (a family, roommates, a team), invites people
with a link, and shares that group's cars.** Everything inside a group works as it does now.

Decisions (18 Dec 2026):
- Sign-in: **Google and email code** (6-digit code by email). Everyone needs an account.
- Invites: **a shareable link that expires after 7 days**. Admins can reset it at any time, which kills older copies.
- One person can be in **several groups** and switch between them.
- No real data exists yet (the hosted project is empty), so the schema can be reshaped freely.

---

## 1. Sign-in

| Method | User sees | Your one-time setup | Cost |
|---|---|---|---|
| Google | "Continue with Google", one tap | Google Cloud OAuth client (README) | Free. Basic sign-in (`openid`, `email`, `profile`) needs no Google review and has no user cap ([Google](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview)). |
| Email code | Type email → get a 6-digit code → type it | A free email sender connected to Supabase: [Brevo](https://www.brevo.com/free-smtp-server/), 300 emails/day free, no own domain needed | Free. Supabase's built-in sender is only for testing: [2 emails/hour, team members only](https://supabase.com/docs/guides/auth/rate-limits). |

- Both create the same kind of account. Signing in with Google and with an email code using the same address lands on the same account (Supabase links them by verified email).
- A **profile** is created automatically on first sign-in: name from Google, or the part of the email before `@` (editable).
- Locally, the dev-only test buttons stay, so the app can be tested without Google or email.

## 2. Data model

```
profiles        id = auth user id, name, locale                       one per person
groups          id, name, created_by, created_at
group_members   group_id, profile_id, role (admin|member), color 1–8   a person's role and color per group
group_invites   id, group_id, token, created_by, expires_at, revoked_at
cars            + group_id
bookings        + group_id (copied from the car by a trigger, for fast RLS and realtime filters)
booking_series  + group_id
push_subscriptions  per person; a booking notifies that group's other members
```

- **Removed:** the email allowlist (`profiles.email`, the sign-in gate). Anyone may sign in; they see only the groups they belong to.
- **Kept:** every booking rule (no overlaps, no past times, 14-day limit, weekly repeats, return/extend).
- Color is per group, picked automatically (least used of the 8), so two people in one group never share a color.

### Permissions (RLS)

| Who | Can |
|---|---|
| Anyone signed in | Edit their own name and language. Create a group. Join a group with a valid link. |
| Group member | Read that group's cars, bookings and members. Book, edit, return and cancel their own bookings. Edit car notes. Leave the group. |
| Group admin | Also edit anyone's bookings in the group, manage cars, rename the group, create or reset the invite link, remove members, make others admin, delete the group. |

- Helpers: `is_group_member(group_id)`, `is_group_admin(group_id)` (security definer).
- A group always keeps at least one admin: the last admin can't leave or step down. They can delete the group instead.
- Removing a member deletes their future bookings in that group; past ones stay for history.

### Database functions

| Function | Does |
|---|---|
| `create_group(name)` | Creates the group and makes the caller its admin |
| `create_invite(group_id)` | Admin: revokes the current link and returns a new token (7 days) |
| `invite_info(token)` | Group name and inviter's name for the join page (works before joining) |
| `join_group(token)` | Adds the caller as a member if the token is valid; already a member → no-op |
| `leave_group(group_id)`, `remove_member(group_id, profile_id)`, `set_role(…)` | With the last-admin rule |

Error codes for friendly messages: CS020 invite expired or reset, CS021 last admin, CS022 not a member.

## 3. Screens and flows

```
/login            Google button, or "Continue with email" → email → 6-digit code
/join/:token      "Dana invited you to Cohen family" → Join (signs you in first if needed)
/groups/new       Group name → create → straight to "add your cars"
/                 Now page of the current group
/schedule /my /cars/:id      as today, scoped to the current group
/settings         Me: name, language, theme, notifications, sign out
/group            Group: name, invite link, members and roles, cars, leave / delete
```

- **First sign-in, no groups:** a welcome screen with two choices: "Create a group" or "I have an invite link". Nothing else to do there.
- **Group switcher:** the group name at the top (phone header, desktop sidebar) opens a menu listing your groups and "New group". The last group used is remembered per device.
- **Invite link:** the Group page shows the link with **Share** (the phone's share sheet, e.g. WhatsApp, via the Web Share API) and **Copy**, the expiry date, and **Reset link**.
- **Join page:** shows the group and who invited you. Signed out → sign in, then return to the same link (the token is kept in session storage). Expired or reset → "This invite link has expired. Ask {name} for a new one."
- **Navigation:** the tabs become Now, Schedule, My bookings, Group. Personal settings move to the avatar menu.
- **Notifications** stay per person and cover all their groups. Messages name the group when you're in more than one.

## 4. Build order

| # | Phase | Done when |
|---|---|---|
| G1 | Database: new tables, group columns, RLS, functions; squash the unpushed migrations into a clean set | db-check passes: two groups can't see each other, invite expiry and reset, last-admin rule, plus every existing booking rule |
| G2 | Sign-in: email code flow + Google, automatic profile, keep dev test buttons | Sign in with an email code locally (Mailpit shows the code); new users get a profile |
| G3 | Group context and switcher, welcome screen, create group, add cars | A new user creates a group and adds a car without help |
| G4 | Invites: create, share, copy, reset; join page incl. the signed-out path | A second browser (another account) joins with the link; an expired or reset link is refused |
| G5 | Group page: members, roles, remove, leave, delete; personal settings split | Admin and member see the right controls; the database refuses the rest |
| G6 | Scope every query, realtime channel and notification to the current group | Switching groups shows only that group's data; a booking in group A doesn't notify group B |
| G7 | Tests, docs, Kiro steering/skills, commit | Touch flows in Hebrew and English: create group, invite and join with two accounts, book. `npm run check` passes |

Each phase ends with `npm run check`, the database checks, and the `checking-ui` touch flows.

## 5. What you need to do

1. **Google** (once, free): `docs/GOOGLE_SIGNIN.md`, steps 1–9.
2. **Email codes** (once, free): `docs/GOOGLE_SIGNIN.md` → "Email codes" (Brevo SMTP, rate limit, code template).
3. `npx supabase db push`, then deploy to Vercel (README).
