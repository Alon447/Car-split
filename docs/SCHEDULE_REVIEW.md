# Review: the Schedule page against best practice

**Goal of the page:** see who has which car ahead of time, and find a free time to book.
This reviews the page as it is on `feature/group-upcoming` (Day, Week, Month, List; By car / By
person; person chips) and proposes changes. Status: **built**, with the proposed answers: opens on List, "By person" in
the people row, date stays below the switcher on phones, swipe in Week and Month, List by person
later. Measured after: content starts at 35% of a 360 × 740 screen in Day/Week/Month (was 42%).

## Sources

| Source | What it says (paraphrased) |
|---|---|
| [NN/g: State of mobile UX](https://www.nngroup.com/articles/state-mobile-ux/state-of-mobile-ux-2018/) | On mobile, content comes before UI chrome; keep visible controls few |
| [NN/g: Mobile sharpens usability guidelines](https://www.nngroup.com/articles/mobile-sharpens-usability-guidelines/) | Same rules as desktop, applied harder: cut secondary info on phones |
| [NN/g: Mobile faceted search with a tray](https://www.nngroup.com/articles/mobile-faceted-search/) | Filters on a separate screen make it harder to see their effect; keep them next to the results |
| [Apple HIG, segmented controls](https://codershigh.github.io/guidelines/ios/human-interface-guidelines/ui-controls/segmented-controls/index.html) | On iPhone, five segments or fewer |
| [Material 3 chips](https://m3.material.io/components/chips/specs) | Filter chips narrow content; they may sit in a horizontally scrolling row |
| [Google Calendar (Android)](https://support.google.com/calendar/answer/6110849?co=GENIE.Platform%3DAndroid&hl=en-GB) | The app opens on a list of upcoming events; Day, 3-day, Week, Month are switched from a menu |
| [Canonical: multiple calendar views](https://canonical.com/blog/solving-multiple-calendar-views) | Swiping left/right moves to the next or previous day, week or month |
| [WCAG 2.5.1 Pointer gestures](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html) | A swipe needs a single-tap alternative (our ‹ › buttons) |
| [WCAG 2.4.11 Focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) | A focused control must not be fully hidden by sticky or floating parts |
| [WAI-ARIA APG grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) | Grids that act like calendars need a clear structure for screen readers and keyboards |
| [FullCalendar: vertical resource view](https://fullcalendar.io/docs/vertical-resource-view) | People or rooms as columns belong in day and week grids, with headers that stay visible |

Content was rephrased for compliance with licensing restrictions.

## What already follows the standards

- Four views (Day, Week, Month, List) in one segmented control: within the HIG's five.
- The List view is the "upcoming events" view calendar apps lead with.
- View, date, filter and "by" are in the URL: links and reloads keep them.
- ‹ › buttons and "Today" exist, so any future swipe has a tap alternative (WCAG 2.5.1).
- Words carry the status in List and Day (names and times, not only colors).
- At the end of a page, nothing is hidden under the floating "New booking" button or the tabs
  (checked at 360 px: the last control ends above both).

## Problems found

Measured on a 360 × 740 phone, Hebrew, sample family data:

| # | Problem | Evidence | Standard |
|---|---|---|---|
| 1 | **Controls push the content down.** Day and Week have 4 control rows (views, date, By car/By person, people) before any booking | Content starts at **312 px, 42% of the screen** (Month 35%, List 27%) | NN/g content before chrome |
| 2 | **Two controls do the same kind of job.** "By person" and the person chips both narrow down to people; in Day by person, a chip just hides rows | Both rows visible together | Hick's law, fewer choices |
| 3 | **Week by car on phones shows only times**, no names (the avatar is hidden below 640 px), so you must tap to know who | WeekGrid `max-sm:hidden` | Our "words carry the status", WCAG 1.4.1 |
| 4 | **Week and Day headers scroll away.** In Week, the car or person names at the top leave the screen as soon as you scroll | No sticky header row | FullCalendar / Google keep headers in view |
| 5 | **The opening view is Day**, while the page's job is looking ahead. The Now page already shows today's timeline | Default `view=day` | Google Calendar opens on the list |
| 6 | **Screen readers get little structure in Day/Week**: blocks are buttons without a full name in Day (only a `title`), cells have no label for "Mon 21, Mazda 3" | DayTimeline uses `title`, not `aria-label` | APG grid, WCAG 4.1.2 |
| 7 | **The floating button covers rows mid-scroll.** Fine at the end of the page, but a focused row under it can be hidden | Screenshots at 390 px | WCAG 2.4.11 (minor) |
| 8 | **No swipe between weeks/months**, which calendar apps teach people to expect | Only ‹ › buttons | Canonical, common calendar apps |

## Proposal

### Phone layout: from 4 control rows to 2

```
Schedule                                   (A)
[ Day | Week | Month | List ]                       row 1: what you look at
‹  Sun 20/12 – Sat 26/12  ›  Today                 row 2: when (List: hidden)
[Everyone] [(A) You] [(D) Dana] …  [⇄ People]       row 3: who, and the by-person toggle at the end
───────────────────────────────────────────
content
```

- **Merge rows 3 and 4:** the "By person" switch becomes the last chip in the people row: a toggle
  chip "People rows" (`aria-pressed`), next to the person filter it belongs with. One row instead of
  two. Content moves up by about 56 px (42% → about 35% of the screen).
- **List: no date row** (already) and no toggle until "List by person" exists, so List starts at
  about 27%.
- Optional, bigger saving: on phones only, put the date (‹ label ›) in the header next to the
  title. design.md currently says controls that don't fit next to the title go below, so this
  needs a design.md change (question 3).

### Open on List

- Schedule opens on **List** (the next 30 days); Day, Week and Month stay one tap away. The URL
  keeps whatever the person picked, so returning keeps their view.

### Make the grids readable without tapping

- **Week by car on phones:** show the person's initial avatar (20 px) on each block instead of
  hiding it, with times wrapping after the dash, the same way Week by person shows car initials.
- **Sticky header rows** in Week (car or person names) and the hour row in Day, so you always know
  which column you're in.
- **Accessible names:** every block gets `aria-label` "Dana, Mazda 3, 06:00 to 07:15"; each Week
  cell is a `role="group"` labelled "Mon 21, Mazda 3". The List view stays the simplest way for
  screen reader users; a full APG arrow-key grid is not worth it for this app.

### Swipe, with the buttons kept

- Week and Month: swipe left/right to the next or previous period (mirrored in Hebrew), with the
  ‹ › buttons as the tap alternative. **Not in Day**, where a sideways swipe already scrolls the
  hours.

### List by person (the earlier plan)

- Keep it out for now. With the people toggle in the chip row, "List by person" would be the same
  toggle applied to List, as sections per person on phones and a board on wide screens
  (`docs/LIST_BY_PERSON_PLAN.md`). Decide after living with the changes above.

### Not changing

- The floating "New booking" button: it's the Material pattern and nothing is hidden at the end of
  the page. Rows only pass under it while scrolling.
- Month stays a calendar to jump to a day (dots on phones).

## Size

| Change | Effort |
|---|---|
| Merge "By person" into the people row, open on List | 1–2 hours |
| Week phone avatars, sticky headers, accessible names | 2–3 hours |
| Swipe in Week and Month | 2 hours |
| Touch-flow updates and screenshots (he/en, light/dark, 360/390/820/1280) | 1–2 hours |

About a day in total, no database change.

## Decisions needed

1. **Open Schedule on List** instead of Day?
2. **Merge "By person" into the people chip row** (proposed), or keep it as its own row?
3. On phones, **move the date (‹ label ›) into the header** next to "Schedule" to save another row?
4. **Swipe** between weeks and months: yes or no?
5. **List by person:** later (proposed), now, or never?
