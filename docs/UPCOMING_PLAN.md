# Plan: see the group's upcoming bookings

**Goal:** anyone in the group can look ahead at everything that's booked (all cars, all people)
and find a free time for their own booking, then book it from there.

Status: **built** on `feature/group-upcoming` with the proposed answers to the questions at the
end: a List view inside Schedule, 30 days + "Show more", repeating bookings summarized at the top,
no car filter, Schedule still opens on Day.

### Practice it follows

- An agenda (list) view sits next to the day, week and month grids. It drops the grid and gives a
  scrollable read of what's next. Month gives range, week gives detail, and the list is for
  reading ahead ([SaaSUI: calendar & scheduling UX](https://www.saasui.design/blog/saas-calendar-scheduling-ux-patterns)).
- Bookings are grouped by date in time order, so you scroll instead of changing the visible days
  ([Telerik: AgendaView](https://www.telerik.com/blogs/agendaview-mode-for-xamarin-forms-calendar)).
- Days without events are left out, as in Google Calendar's Schedule view
  ([Google Calendar help thread](https://support.google.com/calendar/thread/169825873/show-schedule-view-every-day-even-if-no-event-or-task-is-scheduled?hl=en)).
  A hint line says what a missing day means here: every car is free.
- Day headers stay at the top while their day scrolls by, so you always know which day you're reading.
- Shared calendars are for coordination: show who has what, and let people act from there. That
  is why each day has "Book" and each row opens the booking (SaaSUI, above).

Content was rephrased for compliance with licensing restrictions.

## What exists today

| Place | Shows | Limit |
|---|---|---|
| Now | Each car's status and next booking, your next booking, a day timeline | 7 days |
| Schedule, Day / Week / Month | Everyone's bookings, filter by person, prev/next without bounds | One day, week or month at a time. Month on a phone shows dots only, and single bookings can't be tapped |
| Car page | Upcoming bookings of one car | 30 days |
| My bookings | Your own bookings and repeating bookings | Only yours |

So the data is there, but nothing answers "what's coming up for the group?" as one list.
On a phone, Week shows times without names, and Month shows only dots. To plan, you page
through weeks and tap around.

Bookings can lie far ahead: one booking may start on any future date (the date picker has no
upper limit), and a repeating booking runs for up to 6 months.

## Proposal: a "List" view in Schedule

A fourth view next to Day, Week and Month: **List** ("רשימה"). It's still the schedule, so no new
tab or second place to learn, and the person filter already there applies.

```
Schedule     [Day] [Week] [Month] [List]
             (Everyone) (A You) (D Dana) ...

Repeating
  [car] Mazda 3, Dana        Sun–Thu 07:30–17:00, until Tue 31/3
  [car] Kia Picanto, Itay    Fri 08:00–14:00, until Fri 27/2

Today
  [car] Mazda 3    (D) Dana, until 17:00              In progress
  [car] Kia        (A) You, 18:00–20:00
Tomorrow
  [car] Toyota     (Y) Yossi, 09:00–13:00
Tue 22/12                                        [+ Book]
  ...
                [ Show more ]   (next 30 days)
```

- **Grouped by day.** The header is `formatDay` / `formatShortDate` ("Today", "Tomorrow",
  "Tue 22/12"). Only days that have bookings are listed, so an absent day means every car is free.
- **One row per booking**, showing the car (avatar and name) and the person (avatar and
  "You"/name) with the time. The time is shown alone, because the day is in the header.
  Bookings that run past midnight show "until Wed 08:00". Tapping a row opens the booking details,
  as everywhere else. A new `AgendaRow` handles this, because `BookingRow` shows either the car or
  the person, not both.
- **Book from the list:** each day header has a small "Book" button that opens the booking sheet
  on that day (`?sheet=book&start=…`), with the existing flow and conflict checks.
- **Repeating bookings** are summarized once at the top ("Mazda 3, Dana, Sun–Thu 07:30–17:00,
  until 31/3"). Their individual days are listed only for the coming 7 days, so a daily commute
  doesn't fill the list. This is the same rule My bookings already uses.
- **How far:** the next 30 days at first, then "Show more" adds 30 days at a time. An empty range
  says "Nothing booked in the next 30 days" and still shows "Show more".
- **Filter:** the existing person chips ("Everyone", "You", "Dana"…). A car filter is optional
  (question 4).
- **Live:** it uses the bookings query keys, so Realtime refreshes it like every other view.

### Smaller changes that come with it

- **Schedule state in the URL** (`/schedule?view=list&person=…`), so a link can open the list, and
  going back to the page or reloading keeps your view. The booking sheet's URL params already
  coexist with others.
- **Now page:** a "See all upcoming" link under "This week", opening `/schedule?view=list`.

## Data

- Reuse `useBookingsInRange(from, to)` with `from` = start of today and `to` growing by 30 days
  per "Show more". The query key changes with `to`, and `keepPreviousData` (already set) avoids
  flicker.
- To keep it light, days of repeating bookings more than 7 days ahead are filtered out **in the
  query** (`series_id is null or start_at < now + 7 days`). Without that filter, six months of a
  daily commute would come back too. A small `useUpcomingBookings(to)` hook in
  `features/bookings/queries.ts` does this.
- Repeating bookings come from `useSeriesList()` (exists), filtered to the ones that haven't ended.
- No schema change and no migration. RLS already limits everything to your groups.
- Size check: the busy-family test has about 100 bookings in two weeks, so about 200 in 30 days.
  Supabase returns up to 1000 rows per request, so this fits even after several "Show more" taps.

## Files

| File | Change |
|---|---|
| `features/schedule/AgendaList.tsx` (new) | Day groups, repeating summary, Show more |
| `features/schedule/AgendaRow.tsx` (new) | Car + person + time row |
| `features/schedule/SchedulePage.tsx` | 4th segment, URL state for view/date/person |
| `features/bookings/queries.ts` | `useUpcomingBookings` |
| `features/now/NowPage.tsx` | "See all upcoming" link |
| `i18n/en.json`, `he.json` | `schedule.list`, `schedule.repeating`, `schedule.showMore`, `schedule.nothingAhead`, `now.seeAll`, … |
| `.kiro/steering/design.md`, `docs/PLAN.md`, `docs/IMPLEMENTATION.md` | Describe the List view |
| `.kiro/skills/checking-ui/scripts/` | A List-view step in the touch flow (rows, filter, Show more, book from a day) and a screens.mjs screenshot |

About a day of work, including checks in Hebrew and English at 360/390/820/1280 px.

## Alternatives considered

| Option | Why not (for now) |
|---|---|
| A new tab "Upcoming" | A fifth bottom tab, and a second place that shows the same data as Schedule |
| An "Everyone" switch on My bookings | Mixes "mine" with "the group's"; the page's job is your own bookings |
| Make Month show names on phones | Not enough room at 360 px; it stays a calendar to jump to a day |
| A "find a free time" search | Useful later (pick car and length, get free slots), but more logic; the list already shows the gaps |

## Decisions needed

1. **Where:** a List view in Schedule (proposed), or a separate tab or page?
2. **How far:** 30 days + "Show more" (proposed), or everything ahead at once?
3. **Repeating bookings:** summary at the top + their days for the next week only (proposed), or
   every single day in the list?
4. **Car filter:** add car chips next to the person chips, or is the person filter enough?
5. **Default:** should Schedule open on List instead of Day?
