---
inclusion: fileMatch
fileMatchPattern: ["src/**/*.tsx", "src/styles/**/*.css", "supabase/migrations/**"]
---
# Guidelines we follow (styling, accessibility, UX)

Every rule here comes from a published source. When you make a UI decision, find the rule below and follow it. Add new rules **with their source** when you adopt one. `design.md` has the app-specific rules that build on these.

## Accessibility (WCAG 2.2, level AA)

| Rule | What it says | How we apply it |
|---|---|---|
| [1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) | Color can't be the only way information is shown. | Status is in words ("Free until 20:44"); the dot is extra. Selected chips also set `aria-pressed`. |
| [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum) | Text 4.5:1, large text 3:1. | BoardUI text tokens. Person colors use the 600/700 shades so white initials pass. Dark mode text #e6e6e6 / #a3a3a3 on #121212. |
| [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) | Controls and their states 3:1 against neighbors. | Selected chip = accent border, not just a tint. Dark-mode borders are white at 12%+. |
| [1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | Works at 320 px wide with no sideways scrolling of the page. | `checking-ui` screens.mjs checks overflow at 320–430 px. Only chip rows and the timeline scroll sideways, on purpose. |
| [2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) | Keyboard focus is always visible. | `focus-visible:ring-2 ring-border-focus-ring` on every custom control. |
| [2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) | Targets at least 24×24 px. | Met everywhere. On touch screens we go further: see Apple HIG below. |
| [3.2.2 On Input](https://www.w3.org/WAI/WCAG22/Understanding/on-input.html) | Changing a control doesn't cause an unexpected change. | Picking a chip never scrolls or moves other controls. Rows scroll to the selection only once, when they appear. |
| [3.3.1 Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html) | Errors are described in text. | Form errors appear as `role="alert"` text; server errors are toasts with a specific message (`MESSAGES` in `src/lib/query.ts`). |
| [3.3.4 Error Prevention](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html) | Check input and prevent mistakes before they're committed. | Past times aren't offered; moving a start past a custom end falls back to 2 h; the **database** rejects past starts/ends and >14-day bookings (`*_booking_time_guards.sql`, codes CS001–CS003). Cancel has Undo. |
| [4.1.2 Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html) | Controls expose their name and state. | Icon-only buttons have `aria-label`; toggles use `aria-pressed`; React Aria components handle the rest. |
| [2.3.3 / prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) | Respect "reduce motion". | BoardUI sheets and toasts already do. Don't add motion that ignores it. |

**Validation rule of thumb:** every time or value the user can enter is checked in three places: the picker doesn't offer invalid values, the form shows an error and disables submit, and the database refuses it anyway.

## Touch and platform

- [Apple HIG – Accessibility, hit targets](https://developer.apple.com/design/human-interface-guidelines/accessibility): at least 44×44 pt. We apply it on touch screens only with the `tap` utility (`src/styles/app.css`), so desktop stays compact.
- Phones: inputs use 16 px text so iOS Safari doesn't zoom (BoardUI globals.css).
- Web Push on iPhone works only for apps added to the Home Screen (iOS 16.4+). The UI says so instead of failing silently.

## Layout across phone, tablet and desktop

[Material 3 breakpoints](https://m3.material.io/foundations/layout/breakpoints) and [navigation rail](https://m3.material.io/components/navigation-rail/guidelines): navigation changes with window width, not with device.

| Width (Tailwind) | Navigation | Booking sheet | Content |
|---|---|---|---|
| < 768 (`md`), phones | Bottom tabs + floating "New booking" | Bottom sheet | One column |
| 768–1023 (`md`), tablets | Narrow rail (icon over label), "+" in the rail | Side panel | One column, wider |
| ≥ 1024 (`lg`), desktop | Sidebar with "New booking" at the top | Side panel | Now page in two columns (cars, your next booking); timeline full width |

- Mobile first: no prefix = phone, add `md:`/`lg:` for more space.
- Readable widths: forms and lists (Settings, My bookings, Group, car page) are `<Page>` (max-w-3xl, centered); the Now page and Schedule are `<Page width="wide">` (max-w-6xl).
- Don't stretch a row so its action sits far from its label. Put more columns side by side instead.
- CSS grid columns must be `minmax(0, …)` (also the one-column phone grid): a plain `1fr` column won't shrink below its longest text and pushes the page sideways ([MDN minmax](https://developer.mozilla.org/en-US/docs/Web/CSS/minmax)). The `checking-ui` touch flow checks the page fits with real bookings.
- Scroll a chip row by setting its own `scrollLeft`, never with `scrollIntoView()`, which also scrolls the sheet or page around it.
- [`scrollbar-gutter: stable`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/scrollbar-gutter) on `html` (app.css): the scrollbar's space is always reserved, so going from a short page to a long one doesn't shift the sidebar and content sideways.
- One page frame for all pages (`<Page>`): content is centered in the space next to the navigation with a max width by page type, so titles and cards line up from page to page ([Tailwind container pattern](https://thelinuxcode.com/tailwind-css-container-practical-guide-to-predictable-responsive-layouts/): fill small screens, cap large ones).

## Color

- [60-30-10 rule](https://ux360.design/60-30-10-rule/): mostly neutral, a little accent. The accent works because it's rare.
- One accent, one job per color ([WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)). The palette is defined once in `src/styles/app.css`:
  - **Neutrals** (BoardUI): page, cards, text, borders. Most of every screen.
  - **Accent blue**: primary buttons, selected chips, focus ring, the "now" line. Nothing decorative.
  - **Status**: lime = available, yellow/amber = booked soon, rose = in use. Only for car status.
  - **People 1–8** (`person-*`): avatars and timeline blocks. Hues kept away from blue, lime, yellow and rose.
  - **Car backgrounds 1–6** (`car-bg-*`, `carColorClass()`): optional pale tints behind a car's emoji or initials, picked by admins; 1 = neutral (default). Pale and away from blue, lime, yellow and rose, so a car never reads as a person (those are solid and round), a button or a status. Cars are still told apart by name.
- Never use raw palette classes in components (BoardUI rule). Add a token in `app.css` if a new role is needed.
- [Material dark theme](https://m2.material.io/design/color/dark-theme.html): dark grey #121212 page, never pure black; higher surfaces are lighter; off-white text; desaturated accents.

## Interaction and copy

- [Progressive disclosure (UXPin)](https://www.uxpin.com/studio/blog/what-is-progressive-disclosure): show what's needed for the task now, reveal optional detail on request. Why the booking sheet hides "Repeat every week" until a day is chosen and keeps the note behind "Add a note".
- [Hick's law](https://uxcel.com/blog/hicks-law-in-ux-design-simplifying-choices-for-faster-decisions): fewer choices are faster. That's why there's one booking flow (Now/Later) and one action per car row.
- [Zipcar](https://www.zipcar.com/node/54252) and other car-sharing apps: one "book" action where "now" is the default start, not a separate path.
- [Time picker UX (Eleken)](https://www.eleken.co/blog-posts/time-picker-ux): default to the next slot, offer common intervals (30 min) and durations, 24-hour clock, show a clear summary. Our pickers: day chips → time chips → length chips → summary line.
- [Anthropic frontend-design skill](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md): spend boldness in one place; structure only when it carries information; no eyebrow labels, ALL CAPS, `A · B · C` strings or rows of identical cards; plain, specific copy; the same verb from button to toast; errors explain and don't apologize.
- Right-to-left: [BoardUI RTL guide](https://www.boardui.com/rtl). Logical CSS properties, mirrored navigation, numbers and times isolated as LTR.

## Writing these files (for AI agents)

- [Claude skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices): concise SKILL.md, a specific "what + when" description, references one level deep, scripts for deterministic checks.
- [Kiro steering](https://kiro.dev/docs/steering/) and [skills](https://kiro.dev/docs/skills/): steering in `.kiro/steering` (always / fileMatch / manual / auto), skills in `.kiro/skills/<name>/SKILL.md`, agents in `.kiro/agents`.
