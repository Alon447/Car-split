---
name: adding-translations
description: Adds or changes user-visible text in Car-split in both Hebrew and English, with correct right-to-left handling of times, plates and mixed text. Use whenever UI copy, toasts, errors or notification texts are added or reworded.
---
# Adding translations

1. Add the key to `src/i18n/en.json` **and** `src/i18n/he.json` (same path, same `{{placeholders}}`). Use it with `t("section.key")`.
2. Copy rules (from `.kiro/steering/design.md`): sentence case, plain verbs, the same verb through a flow, no ALL CAPS, no `A · B · C` strings.
3. Hebrew: natural Israeli phrasing. Use the slash form for gender (`לקח/ה`, `את/ה`). Hebrew weekday letters are `א׳ … ש׳` (`weekday.*` keys).
4. Mixed direction inside a sentence:
   - Times and ranges: pass `ltr(formatTime(…))` or `formatTimeRange(…)` from `src/lib/time.ts` as the placeholder value, never a raw `"16:00–18:00"`.
   - Plates, codes, emails: render in `<bdi dir="ltr">`.
   - `+1h`-style labels: `<bdi dir="ltr">`.
5. Text inside BoardUI components that you can't pass as a prop: add the English string and its Hebrew to `src/i18n/boardui.ts`.
6. Push notification texts: `supabase/functions/notify/messages.ts` (both languages in one function).
7. Run `npm run check:i18n`. It fails on a key missing in one language or an unused key. If a key is built at runtime (`` t(`book.${error}`) ``), add its prefix to `DYNAMIC` in `scripts/check-i18n.mjs`.
8. Look at the change in Hebrew with the `checking-ui` skill (`screens.mjs … he`).
