---
inclusion: always
---
# Structure

```
src/
  app/            Providers, router (lazy pages), layout/ (AppShell, BottomTabs, SideNav)
  components/
    base/ foundations/ application/   BoardUI (generated, don't edit)
    app/          Our shared pieces: Page (every page's frame), PageHeader, UserAvatar, CarAvatar, Section/Card, ChoiceChip, LanguageSwitch
  features/
    now/          Home: CarRow list, day chips + DayTimeline
    bookings/     queries, availability (pure status/conflict logic), series, sheets (URL state),
                  BookingForm + form/ (WhenFields, pickers, RepeatFields, CarPicker, NowClash, NoteField, SummaryLine), BookingDetails, MyBookingsPage
    schedule/     DayTimeline, WeekGrid, MonthGrid, SchedulePage
    groups/       CurrentGroup (GroupProvider, useGroup/useGroupId/useMe), queries, GroupSwitcher,
                  WelcomePage, JoinPage, GroupPage (InviteSection, MembersSection, CarsSection)
    people/       CurrentUser (session + profile), LoginPage + EmailCodeForm, DevSignIn, MemberDialog
    cars/ settings/ (personal settings only)
  i18n/           en.json, he.json, index (language + dir), useLang, boardui.ts (Hebrew for BoardUI labels)
  lib/            supabase, query, realtime, time, colors, push, toast, useNow, useMediaQuery
  styles/         BoardUI css + app.css (font stack, dark-mode tokens, `tap` utility, cursor rules)
supabase/
  migrations/     Ordered SQL; seed.sql (empty on purpose); local.sql (local-only settings + sample accounts, groups, cars)
  templates/      code.html, the sign-in code email
  functions/notify/   Web Push sender (Deno)
scripts/          check-i18n.mjs, make-icons.mjs (logo + PWA icons from assets/logo-source.png)
assets/           logo-source.png (the original logo artwork)
docs/             PLAN.md, IMPLEMENTATION.md
.kiro/            steering/, skills/, agents/
```

- Group-scoped hooks read `useGroupId()` and put it second in the query key (`["cars", groupId]`), so invalidating `["cars"]` covers every group. They only work below `AppShell`'s `GroupProvider`; `/login` and `/join/:token` are outside it.
- Booking sheets open over any page via URL params (`?sheet=book&car=…`, `?sheet=booking&id=…`) using `useSheet()`; they're mounted once in `AppShell` through `BookingSheets`.
- Pages other than Now are lazy routes; keep heavy components out of the Now page's import graph.
- `@/` maps to `src/`.
