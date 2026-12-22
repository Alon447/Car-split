---
inclusion: fileMatch
fileMatchPattern: ["src/**/*.tsx", "src/styles/**/*.css"]
---
# Design

The app is a family tool you open for five seconds to see "is a car free?". Quiet, plain, fast. BoardUI's rules (AGENTS.md) apply on top of this, and every rule here traces back to a source in `guidelines.md` (WCAG, Apple HIG, Material 3, …).

## Principles
- **One primary action per place.** A car row has exactly one button that fits its state: Book (free), Return (yours), Details (someone else's). Don't add parallel paths to the same task.
- **Group, don't repeat.** Related items share one card with dividers (the car list), not a stack of identical cards.
- **Words carry the status.** "You, until 19:47" / "Free until 19:19 (Dana)". Color (dots, chips) is a second signal, never the only one.
- **Spend boldness in one place.** The only filled blue button on a screen is the main action. Everything else is secondary/ghost.
- **Button colors by job.** Anything that deletes or removes (cancel booking, delete repeating booking, remove car, member or photo, delete group) is `variant="danger"` (red), icon-only ones too; their confirm dialogs keep `AlertDialog`'s default danger button. Return is always filled blue (`primary`), on the car row, in booking details and in its confirm dialog (`variant="default"`).
- No decoration that doesn't encode information: no gradients as decoration, no eyebrow labels, no numbered markers, no `→` on buttons.

## Copy
- Sentence case, plain verbs, the same verb through a flow (button "Book" → toast "Booked!").
- No ALL CAPS labels. No middle-dot meta strings (`A · B · C`); use commas or a second line.
- Errors say what happened and what to do; they don't apologize.

## Mechanics
- Phones first, but check all three widths: 360/390 px (phone), 820 px (tablet rail), 1280 px (desktop sidebar). Layout per width is in `guidelines.md` → Layout. Touch targets get the `tap` utility (44 px min on touch screens only).
- The selected state of any option is `ChoiceChip` (accent border + tint + `aria-pressed`). Filled blue `Button` is only for the one main action.
- **Every page is `<Page>` + `<PageHeader>`** (`components/app/Page.tsx`): one centered column, `width="wide"` (max-w-6xl) for overviews (Now, Schedule), the default narrow (max-w-3xl) for lists and forms. Never set widths on `<main>` or per page. Page-level controls that don't fit next to the title go in their own row below it (Schedule's Day/Week/Month), never squeezing the title. The second line under a title is `PageHeader`'s `subtitle`.
- **One way to pick time, everywhere** (`features/bookings/form/pickers.tsx`): `DayChips` → `TimeChips` (30 min) → `LengthPicker` (1h / 2h / 4h / until 22:00 / Other). "Other" reveals an exact end made of the same day and time chips. Don't add native time inputs or BoardUI `TimeField`.
- **The booking sheet, top to bottom:** "When?" (`Now` · Today · Tomorrow · days · Other date, one row) → start time (only for a day) → "Until when?" → "Repeat every week" (only for a day) → which car (first free car preselected) → "For whom?" (admins only; person chips, "You" first and selected) → "Add a note" (collapsed). Footer: a one-line summary ("Kia Picanto, Tomorrow 09:00–13:00") and one full-width main button; no Cancel button (the close button, Escape and swipe cancel). Optional things stay collapsed (progressive disclosure).
- **Dates** are `formatShortDate()`: weekday + day/month as numbers, "יום ראשון 20/12" / "Sun 20/12", never month names in chips or lists. "Today"/"Tomorrow" via `formatDay()`. Only the Now page's heading uses the long date.
- Don't move controls after a tap: a chip row scrolls to its selected chip once when it appears, never on selection.
- Colors only through tokens, one job each (palette in `src/styles/app.css`, rules in `guidelines.md` → Color). Person colors through `colorClasses()` (`src/lib/colors.ts`); cars are `CarAvatar` (their photo, else their emoji, else their initials "M3", on a rounded square: square so a car never looks like a person; neutral unless an admin picked one of the pale `car-bg-*` tints, never a solid person or status color); avatar emojis come only from the sets in `src/lib/emoji.ts` (cars: motor vehicles; people: faces, animals, hobbies) and stick to emojis older phones have; cars have no plate number; car status dots are `bg-car-available/soon/in-use`. Accent text is `text-text-accent`. Dark-mode values live in `src/styles/app.css` (Material dark theme: #121212 page, lighter = higher, #e6e6e6 / #a3a3a3 text).
- RTL: logical utilities only (`ms/me/ps/pe/start/end`). Wrap times inside sentences with `ltr()` or `formatTimeRange()` from `src/lib/time.ts`; codes, emails and links in `<bdi dir="ltr">`.
- Schedule opens on List and is laid out phones first (`docs/SCHEDULE_REVIEW.md`): at most three short control rows (view switcher; ‹ date › for Day/Week/Month; one people chip row that starts with the "By person" toggle in Day/Week), and on ≥ 768 px the switcher and date share a row. Week keeps its column names visible while scrolling, every block shows who (avatar) or which car (initials) on phones, and blocks and cells have spoken labels. Week and Month also move by swiping (mirrored in Hebrew; ‹ › stay as the tap alternative); Day doesn't, because a sideways swipe scrolls its hours.
- Schedule has Day (timeline), Week (days × cars), Month (calendar; dots per booking on phones, "09:00 Dana" lines on wider screens; tap a day → a sheet with that day's bookings, `?sheet=day&day=yyyy-MM-dd`, with "Book" and "Show in Day view"; Back from a booking returns to it) and List (the group's upcoming bookings by day: sticky day headers with a "Book" button, only days that have bookings, a booking that spans several days listed under each of them with only that day's part ("19:00–24:00", "All day", "00:00–19:00"), repeating bookings summarized once at the top with their days listed for the coming week, 30 days at a time + "Show more"; list width even on wide screens). The List's chip row starts with a "Past" toggle (`when=past`): finished bookings, newest day first, no "Book" on day headers, 30 days at a time + "Show earlier". Day and Week have "By car / By person" (`by=person`): rows (Day) or columns (Week) become people, you first, and each block names the car (initials on phones in Week, where the person columns show only avatars). By person, tapping an empty spot books only in your own row. The view, date, person filter and `by` are in the URL (`/schedule?view=list&person=…`). Weeks start on Sunday.
- Every clickable element shows the hand cursor (global rule in app.css); disabled shows not-allowed.
