# Plan: List by person (people as columns)

**Question:** in Schedule → List, show one column per person, each listing that person's
upcoming bookings (car + day + hours), so you can compare everyone's coming weeks side by side.

Status: **proposal**, waiting for decisions (end of this file).

## Is it useful? What we already have

| Need | Already answered by |
|---|---|
| "What does Dana have coming up?" | List + the Dana chip (one person, 30 days and more) |
| "Who has which car this week, side by side?" | Week → By person (people as columns, 7 days) |
| "Who has which car on one day?" | Day → By person |

So the new part is **people side by side over more than a week**, as one board. That helps an
admin or a parent plan ("Dana has the Mazda every morning next week, Yossi has nothing"). For a
member planning their own booking, List (all cars by day) already answers "when is a car free".

**Verdict:** useful on tablet and desktop, where 3–5 columns fit. On a phone, side-by-side columns
don't fit, so the phone version should differ (see below).

## What others do (research)

- **Columns per person exist in time grids, not in lists.** Google Calendar has a setting to show
  calendars side by side in Day view, mainly to compare schedules and find common free time
  ([Google Calendar help](https://support.google.com/calendar/answer/6294878?co=GENIE.Platform%3DDesktop&hl=en-GB)).
  FullCalendar's "vertical resource view" puts resources (people, rooms) as columns in its day and
  week grids, while its list view stays a single list
  ([FullCalendar: vertical resource view](https://fullcalendar.io/docs/vertical-resource-view),
  [list view](https://fullcalendar.io/docs/list-view)). Our Day/Week "By person" already follows this.
- **A list per column is a board.** Kanban boards are the established pattern: fixed columns, cards in
  time order, sticky column headers when the whole board shares one scroll
  ([SVAR Kanban docs](https://docs.svar.dev/svelte/kanban/api/properties/render/)).
- **Phones:** sideways scrolling is reasonable only when people really compare column by column
  ([dev.to: responsive tables](https://dev.to/wingo-ui/responsive-table-mobile-layout-rows-to-cards-in-react-3b6b)).
  Mobile boards that do it snap one column at a time, about 85% of the screen wide, so the next
  column peeks in ([kan PR #510](https://github.com/kanbn/kan/pull/510),
  [fourfold PR #2](https://github.com/juweek/fourfold/pull/2)). A pattern guide also warns against forcing
  the desktop layout onto mobile when another one is clearer
  ([UX Patterns for Developers](https://uxpatterns.dev/patterns/data-display/calendar)).

Content was rephrased for compliance with licensing restrictions.

## Proposal: "By person" in List

The same **By car / By person** switch that Day and Week have also appears in List. "By car" is
today's list (all bookings by day). "By person" groups by person:

**Tablet and desktop (≥ 768 px): a board**

```
 (A) You          (D) Dana              (Y) Yossi
 ───────────      ───────────────       ───────────
 Repeating        Repeating             (nothing booked)
 [M3] Sun–Thu     [KP] Fri 08–14        [+ Book]? no: only "You" books
 07:30–17:00
 Tomorrow         Today
 [KP] 09–13       [M3] until 17:00
 Wed 23/12        Tue 22/12
 [TC] 17:30–21    [KP] 06:00–07:15
```

- One column per person, you first. The header (avatar + name + count, for example "Dana, 6") stays
  at the top while the page scrolls.
- In each column: that person's repeating bookings (summarized), then their bookings in time order,
  each card showing the **car**, the day ("Tomorrow", "Wed 23/12") and the hours. Tapping opens the
  booking.
- Columns are at least 15 rem wide. More people than fit means the board scrolls sideways with snap,
  the page itself never does (WCAG 1.4.10).
- Same 30 days + "Show more", same person chips (which then just pick columns).

**Phone (< 768 px): sections, not columns**

- The same content as stacked sections, one per person: a sticky header (avatar, name, count),
  their cards below. "You" first, the others collapsed to a header with their count and next
  booking ("Dana, 6, next: Today until 17:00"); tap a header to open it.
- This avoids sideways scrolling on the phone, and the person chips already jump to one person.
- Alternative (question 2): swipeable columns, 85% wide with snap, so the next person peeks in.

**Booking from it:** a "Book" button only in your own column/section header (an empty spot in
Dana's column isn't a booking for you, same rule as Day/Week by person).

## Data and code

- No new query: `useUpcomingBookings` + `useSeriesList` already return everything; group by
  `user_id` instead of by day.
- New `features/schedule/AgendaByPerson.tsx` (board + phone sections), a small `PersonCard` row
  (car + day + hours). `AgendaList` picks it when `by=person`. The `by` URL param and the switch
  already exist; the switch just also shows for List.
- i18n: column count, "next:", empty column text ("Nothing booked").
- Checks: a touch-flow step (switch in List, columns/sections per person, no page overflow at
  360 px, tablet board at 820 px), screenshots in he/en, light/dark.
- About half a day.

## Decisions needed

1. **Build it?** Yes as proposed, or skip it because Week → By person and the person chip cover it?
2. **Phone layout:** stacked sections per person (proposed), or swipeable columns with snap?
3. **On the phone, should other people's sections start collapsed** (only "You" open), or all open?
4. **Default for List:** keep "By car" (by day) as the default (proposed)?
