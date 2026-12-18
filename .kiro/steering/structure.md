---
inclusion: always
---
# Structure

```
src/
  app/            Providers, router (lazy pages), layout/ (AppShell, BottomTabs, SideNav)
  components/
    base/ foundations/ application/   BoardUI (generated, don't edit)
    app/          Our shared pieces: UserAvatar, CarIcon, Section/Card, PageHeader, ChoiceChip, TimeInput, LanguageSwitch
  features/
    now/          Home: CarRow list, day chips + DayTimeline
    bookings/     queries, availability (pure status/conflict logic), series, sheets (URL state),
                  BookingForm + form/ (Now/Later/Repeat fields, CarPicker), BookingDetails, MyBookingsPage
    schedule/     DayTimeline, WeekGrid, SchedulePage
    cars/ people/ settings/
  i18n/           en.json, he.json, index (language + dir), useLang, boardui.ts (Hebrew for BoardUI labels)
  lib/            supabase, query, realtime, time, colors, push, toast, useNow, useMediaQuery
  styles/         BoardUI css + app.css (font stack, dark-mode tokens, `tap` utility, cursor rules)
supabase/
  migrations/     Ordered SQL; seed.sql (sample family); local.sql (local-only settings)
  functions/notify/   Web Push sender (Deno)
scripts/          check-i18n.mjs
docs/             PLAN.md, IMPLEMENTATION.md
.kiro/            steering/, skills/, agents/
```

- Booking sheets open over any page via URL params (`?sheet=book&car=…`, `?sheet=booking&id=…`) using `useSheet()`; they're mounted once in `AppShell` through `BookingSheets`.
- Pages other than Now are lazy routes; keep heavy components out of the Now page's import graph.
- `@/` maps to `src/`.
