---
name: checking-ui
description: Visually checks Car-split screens on phone sizes in Hebrew/English and light/dark, and runs the touch-only booking flows. Use after any UI change, before saying UI work is done, or when asked whether something works or looks right on mobile.
---
# Checking the UI

Needs: Docker DB (`npm run db:start`), the **local** dev server (`npm run dev:local`, port 5174; plain `npm run dev` uses the real Supabase project), and Edge installed (or `BROWSER=chrome`). The scripts **replace bookings, groups and test accounts in the local DB**, so they only ever talk to port 5174.

## 1. Touch flows (does it work?)
Run from the repo root, once per language:
```
node .kiro/skills/checking-ui/scripts/touch-flows.mjs 360 en
node .kiro/skills/checking-ui/scripts/touch-flows.mjs 390 he
```
Every line must say `PASS`. `OFFSCREEN` means a sheet or popup leaves the screen. Fix it. The tap-target list shows controls under 44 px. New ones need the `tap` class.

Then the sign-in and group flows, with several accounts at once (switch group, invite link, join, reset link, create a group, email code via Mailpit):
```
node .kiro/skills/checking-ui/scripts/group-flows.mjs 360 en
node .kiro/skills/checking-ui/scripts/group-flows.mjs 390 he
```

And a family week: four phones at once in the sample "Family" group (live updates between phones, two people booking the same slot, who may change what, a weekly booking blocking others, admin cancel + Undo, ~100 bookings over two weeks):
```
node .kiro/skills/checking-ui/scripts/family-flows.mjs 360 en
node .kiro/skills/checking-ui/scripts/family-flows.mjs 390 he
```

If you changed a flow's labels or steps, update the script's selectors in the same change.

## 2. Screens (does it look right?)
```
node .kiro/skills/checking-ui/scripts/screens.mjs light 360,390 en
node .kiro/skills/checking-ui/scripts/screens.mjs dark 390 he
```
Every screen must print `fits`. Then **open the PNGs in `.dev/shots/`** (read them as images) and review them against `.kiro/steering/design.md`:
- Hebrew mirrors (start/end), times read in order ("16:34–18:45", not reversed).
- One filled primary button per screen, words carry the status, no truncated key info.
- Dark mode: no low-contrast grey on grey, borders visible, chips readable.

## 3. Report
Say what you ran, the PASS/FAIL lines, and what you saw in the screenshots, including anything you couldn't check (real iPhone install, keyboard, notch).

For a one-off screen or a flow the scripts don't cover, copy the pattern in `scripts/touch-flows.mjs` (Playwright with `isMobile`, `hasTouch`, `page.tap`).
