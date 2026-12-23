# Launch checklist

What the app is made of, and every feature with how it was last checked (2026-12-23, production build,
desktop Chromium unless noted). `BETA-CHECKLIST.md` holds the to-do list for release and hosting; this file
says what works, and `LAUNCH_READINESS.md` whether it is ready. Re-run a row when its code changes.

## 1. Architecture map

Everything runs in the browser. The server only sends the pages, files and vehicle data.

```mermaid
flowchart LR
  Q[Customer questionnaire] -->|PDF or .json| S
  F[Saved revision .json] --> S
  U[Steps 00 to 03] --> S[(Project in the browser)]
  V[Vehicle JSON files] --> API["/api/vehicles"]
  S --> C[Calculations: src/calc]
  API --> C
  P[Pricing JSON files] --> C
  C --> Fit[Vehicle fit]
  C --> Size[Fleet size]
  Size --> Price[ROM price]
  Price --> Deck[PowerPoint]
  T[Deck template] --> Deck
  S --> J[.json file]
```

| Part | Where | Job |
|---|---|---|
| Pages | `app/` | Home, steps 00–05 (`step0`–`3`, `5`, `6`), questionnaire. `step4` sends old links to Sizing |
| Screens | `src/components/` | One folder per step, plus the shared header, tour and export menu |
| Calculations | `src/calc/` | Fit (`gates.ts`, `trafficLight.ts`), sizing (`flowMetrics.ts`, `fleet.ts`), price (`fleetSellPrice.ts`, `rom*.ts`) |
| Saved projects | `src/lib/storage.ts` | Save, undo, repair, import. Checked by `validations/schemas.ts` |
| Deck | `src/lib/pptxTemplateExport.ts`, `src/lib/pptx/` | Fills the PowerPoint template |
| Content | `src/content/` | Vehicles, prices, complexity questions, help, deck wording |

**Outside services:** the address search (OpenStreetMap, or Google with a key). Nothing else leaves the browser.

### Single points of failure

| If this fails | What the user sees | Protection |
|---|---|---|
| Browser storage cleared, or another computer | Projects are gone | *Save revision* file. There is no server copy |
| Browser storage blocked or full | Work is not saved | A warning on screen |
| A damaged saved project | One value left out | Repaired on open, with a note |
| `/api/vehicles` | No fit, sizing or price | Message with *Try again*; no price or deck is made |
| Deck template (24 MB) | No PowerPoint | Message; the `.json` still saves |
| A step crashes | That step only | *Try again* and *Go to Home*; the project is kept |
| Address search | No suggestions | The address fields take typing |

## 2. Features

**Auto** = automated tests in the repo. **Browser** = driven in the real app. ✅ passed · ⚠️ passed, see the note.

| Feature | Auto | Browser | |
|---|:-:|:-:|---|
| **Home** | | | |
| Create new project; Recent projects | ✅ | ✅ | |
| Import a revision: choose or drag in | ✅ | ✅ | Damaged, empty and wrong files are explained |
| **Header** | | | |
| Save revision, continue as the next | ✅ | ✅ | |
| Undo | ✅ | ✅ | Fixed today: quick changes went together |
| Clear (press and hold), then Undo | ✅ | ✅ | A quick click does nothing |
| Light and dark; imperial and metric | ⚠️ | ✅ | Kept after reload. Only unit conversion has tests |
| ? menu, full and per-step walkthrough | ⚠️ | ✅ | Leaves the user's project alone |
| **00 Start** | | | |
| Details; address fields | ✅ | ✅ | |
| Address search | — | — | **Not checked:** blocked on the test network |
| Import the questionnaire PDF | ✅ | ✅ | |
| **01 Intake** | | | |
| Every field is kept after reload | — | ✅ | 45 fields set, reloaded, compared |
| Loads, pick/drop moves, routes | ✅ | ✅ | |
| Limits explained beside the field | ✅ | ✅ | Fixed today: the wording was technical |
| **02 Vehicles** | | | |
| Fit for all 6 vehicles | ✅ | ✅ | Results pinned in `fitMatrix.test.ts` |
| Filters, compare, fit review | ⚠️ | ✅ | Fit has tests; the controls do not |
| Spec sheet files, all 6 | — | ✅ | |
| 3D viewer, 5 vehicles | ⚠️ | ✅ | M10 has no model. Without 3D support a message shows |
| **03 Sizing** | | | |
| Add, duplicate, delete routes; groups | ✅ | ✅ | Fixed today: two Undos could add a route twice |
| Paste routes from a spreadsheet | ✅ | ✅ | |
| Raw fleet, charging, utilization | ✅ | ✅ | |
| **04 ROM Pricing** | | | |
| Total, options, Undo | ✅ | ✅ | |
| Complexity questions, tier by hand | ✅ | ✅ | No price until the needed answers are in |
| **05 Presentation** | | | |
| Pick slides, preview, page through | ✅ | ✅ | Fixed today: no slides ticked made an empty deck |
| PowerPoint, project file, both | ✅ | ⚠️ | Contents checked; **not opened in PowerPoint** |
| **Questionnaire** | | | |
| Every answer is kept; example; PDF | ✅ | ✅ | |
| Questionnaire-only site | ✅ | ✅ | Other pages redirect; no prices are sent |

## 3. End to end

| Journey | |
|---|---|
| Customer PDF → Start → fit → size → price → deck | ✅ |
| Save a revision → open it again → same project | ✅ |
| Same fleet and total on Sizing, ROM Pricing and the deck | ✅ 5 test projects |
| Phone size, all six steps | ✅ No sideways scroll (emulated iPhone 13) |
| 400 routes, very long names, damaged data, no network | ✅ |
| Random user: 1,234 actions on the steps, 274 on the questionnaire | ✅ 0 problems |

Automated: 865 tests pass, 1 skipped · types, architecture and lint clean of errors · production build works ·
0 known package vulnerabilities.

## 4. Where tests are thin

- **Forms:** Intake and the questionnaire form run about 5% of their code in automated tests; they were checked in
  the browser. `src/calc/` runs 99%.
- **Browsers:** Chromium only. Not Safari, Firefox or a real phone.
- **PowerPoint:** no exported deck has been opened in PowerPoint itself.

## 5. Before launch

- [ ] Open one exported deck in PowerPoint. *Owner.*
- [ ] Run one real project start to finish in Safari and on a phone. *Owner.*
- [x] Address search stays (owner, 2026-12-23). It sends the typed site address to a public service.
- [ ] Make the repository private. *Owner.*
- [ ] Confirm the prices still marked as placeholders in `src/content/pricing/`, and the E7 price. *Owner.*
- [ ] Replace the questionnaire's `bastiansolutions.com` email address. *Owner.*
- [ ] In older projects, check weights, sizes and heights that were typed with decimals: some were stored ten times too large. *Owner.*
- [ ] In older projects, check round-trip distances that were already halved by hand: they are halved again. *Owner.*
