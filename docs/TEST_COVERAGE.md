# Test coverage

2026-12-23. Production build, desktop Chromium. The feature-by-feature list is `LAUNCH-CHECKLIST.md` §2.

## Automated

865 tests pass, 1 skipped by design. `src/calc/` runs 99% of its code; the Intake and questionnaire forms about 5%, so they were
checked in the browser. Fit results for all 6 vehicles are pinned in `fitMatrix.test.ts`.

## In the browser

| Area | What was tried | Result |
|---|---|---|
| Inputs | Blank, 0, negative, decimals, `12e2`, `1250.`, `-`, 1e300, very long text, symbols, HTML | Pass |
| Units | Same project in imperial and metric, back and forth | Pass |
| Clicks | Double clicks, 25 routes added quickly, delete all, undo | Pass |
| Damaged saves | Not JSON, null, wrong shape, null rows, wrong types, null fields | Opens, with a note |
| Files | Wrong type, damaged, empty, repeated ids, figures over the limits | Pass |
| Storage | Blocked, and full | Warning; the app keeps working |
| Network | Vehicle data down, or junk | Message with *Try again*; no price |
| Size | 400 routes: Sizing opens in 1.3 s, other steps under 1 s | Pass |
| Long use | 3D viewer opened 20 times: memory flat at 10 MB | Pass |
| Random user | Last round 484 actions; all rounds 1,508 | 0 problems |
| Exports | Deck, project file, both; contents read back | Pass |

## Journeys

- Customer PDF → Start → fit → size → price → deck
- Save a revision → open it → same project
- Same fleet and total on Sizing, ROM Pricing and the deck
- Untick slides → follow a *Fix on…* link → come back → same slides
- All six steps at phone size

## Not tested

| What | Why |
|---|---|
| A deck opened in PowerPoint | Not available here; the file's contents were checked instead |
| Safari, Firefox, a real phone | Only Chromium here; phone size was emulated |
| Address search | Its service is blocked on this network |
| The company's hosting | Checked as a local production build |
| Fleet Simulation | Not part of this release |
