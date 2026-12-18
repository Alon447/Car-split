---
inclusion: fileMatch
fileMatchPattern: ["src/**/*.tsx", "src/styles/**/*.css"]
---
# Design

The app is a family tool you open for five seconds to see "is a car free?". Quiet, plain, fast. BoardUI's rules (AGENTS.md) apply on top of this.

## Principles
- **One primary action per place.** A car row has exactly one button that fits its state: Book (free), Return (yours), Details (someone else's). Don't add parallel paths to the same task.
- **Group, don't repeat.** Related items share one card with dividers (the car list), not a stack of identical cards.
- **Words carry the status.** "You, until 19:47" / "Free until 19:19 (Dana)". Color (dots, chips) is a second signal, never the only one.
- **Spend boldness in one place.** The only filled blue button on a screen is the main action. Everything else is secondary/ghost.
- No decoration that doesn't encode information: no gradients as decoration, no eyebrow labels, no numbered markers, no `→` on buttons.

## Copy
- Sentence case, plain verbs, the same verb through a flow (button "Book" → toast "Booked!").
- No ALL CAPS labels. No middle-dot meta strings (`A · B · C`); use commas or a second line.
- Errors say what happened and what to do; they don't apologize.

## Mechanics
- Phones first: check 360 px and 390 px. Touch targets get the `tap` utility (44 px min on touch screens only).
- **One way to pick time, everywhere** (`features/bookings/form/pickers.tsx`): `DayChips` → `TimeChips` (30 min) → `LengthPicker` (1h / 2h / 4h / until 22:00 / Other). "Other" reveals an exact end made of the same day and time chips. Now, Later and Repeat all use these. Don't add native time inputs or BoardUI `TimeField`.
- Don't move controls after a tap: a chip row scrolls to its selected chip once when it appears, never on selection.
- Colors only through BoardUI tokens. Person/car colors through `colorClasses()` (`src/lib/colors.ts`). Accent text is `text-text-accent`. Dark-mode values live in `src/styles/app.css` (Material dark theme: #121212 page, lighter = higher, #e6e6e6 / #a3a3a3 text).
- RTL: logical utilities only (`ms/me/ps/pe/start/end`). Wrap times inside sentences with `ltr()` or `formatTimeRange()` from `src/lib/time.ts`; plates and codes in `<bdi dir="ltr">`.
- Every clickable element shows the hand cursor (global rule in app.css); disabled shows not-allowed.
