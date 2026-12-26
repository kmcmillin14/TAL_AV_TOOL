# ARCHITECTURE.md

The single source of truth for **how** the TAL Fleet Calculator is built. For **what** it does (per-step behavior, traffic-light matrix, vehicle JSON schema, calc-engine I/O), see `docs/SPECIFICATION.md` *(to be written)*. For decision history, see `docs/CHANGELOG.md`.

---

## 1. Mission

A web tool that lets TAL apps engineers and customers size AGV/AMR fleets — load specs in, qualified vehicles + flows + ROM proposal out. Anonymous, multi-user, no sign-in; each session lives in the user's browser, persisted via JSON import/export.

## 2. Stack

- **Next.js 16.5.3** (App Router, Turbopack) — React 19, TypeScript strict
- **React Hook Form 7** + **Zod 4** — form state + validation
- **Browser-only state** — `localStorage` via `src/lib/storage.ts`. No backend database.
- **Toyota Type** for everything, figures included (`public/fonts/ToyotaType-*.otf`)
- **Vercel** — static landing + per-page serverless functions

## 3. Non-negotiable rules

Each rule is followed by **why** so edge cases can be reasoned about, not just memorized.

- **Imperial-first storage.** All numeric fields stored in lbs, inches, feet, °F. Display layers can convert to metric; storage and calc layers cannot. *Why:* avoids round-trip drift and unit-ambiguity in customer-facing proposals.

- **Vehicle data lives in JSON only** — `src/content/vehicles/*.json`. Never in a database, never hardcoded in components. *Why:* the vehicle library evolves as a content edit (commit-able by anyone who can read JSON), not as a code change.

- **`src/calc/` is pure.** No React, no `fetch`, no `localStorage`, no `fs`. Inputs in → results out. *Why:* testable in isolation, portable to other contexts (a future CLI or background job), and free of hidden state.

- **No backend database.** Every user's session is a record in their browser's `localStorage`. Cross-session and cross-device persistence is the user's responsibility via JSON export/import. *Why:* anonymous multi-user, zero hosting cost, no PII to handle.

- **Hard gates are absolute (→ RED, no override).** Max load weight; payload type; transfer
  method; **lift / transfer** (by lift class — forklift reach ≥ max(pick,drop); lift table only within
  its deck range, never from the floor, and a conveyor needs pick==drop; floor only floor-to-floor); **Ramp steeper than
  the vehicle's rating**; **Stacking required** (any vehicle but a forklift);
  **a certification the vehicle doesn't list** (ISO 3691-4 and ANSI B56.5 are a review); **no Wi-Fi on the
  routes**; **wash-down**; **very narrow aisles**; **trailer, drive-in or pushback work** (any
  vehicle but a forklift); **Operating
  Environment = Outdoor** (vehicle must be outdoor-rated); **Temperature Environment = Freezer**
  (vehicle must be freezer-rated); **a site temperature outside the vehicle's rating**; **a drive aisle
  narrower than the vehicle, its load or its cart plus clearance**; **a rack aisle too
  narrow to turn and place in** (on a move with a racking stop); **a cart train heavier than the vehicle pulls, or
  carts it can't drive under**. *Why:* misqualifying on these has downstream safety/contractual
  consequences; the light must be conservative.
  > Note (2026-07-11): the numeric min/max temperature gates were retired — the
  > Temperature Environment tier (Ambient / Refrigerated / Freezer) is the single
  > temperature qualifier. Since 2026-12-22 the Refrigerated tier reads the site's coldest
  > temperature (`tempMinF`, 35°F when blank), and an entered `tempMinF` or `tempMaxF` outside the
  > vehicle's rating rules it out in any environment.

- **INCOMPLETE (→ "In Progress", never claims Compatible).** When no hard gate fails but
  ≥ 1 hard gate is still unanswered, the vehicle shows INCOMPLETE instead of GREEN/YELLOW.
  RED still wins over INCOMPLETE. *Why:* a partial project must not display "Compatible"
  for a screening that hasn't finished — GREEN is a completed, defensible verdict.
  **Rendering (2026-10-02):** INCOMPLETE is drawn in the WARN colour, the same amber as
  YELLOW, and keeps its own "In Progress" label and its own filter count — it is still a
  distinct fourth state, only its colour changed. It previously rendered in neutral grey,
  which beside a red or green peer read as "nothing to see here" rather than "someone has
  to finish this". Owner rule: every hardware gate has to be filled in, and an unfilled one
  is a review condition.

- **Pallet stacking (answer-driven severity).** *"AGV required to stack or
  destack pallets?"* — Yes / No / **Not sure**. When stacking is required, **only a
  forklift (CB18) can do it; every other vehicle fails HARD** (owner, 2026-12-22). With several loads it
  applies to the pallets, not to a tote or cart beside them. For the forklift the severity comes from the
  stack's construction, as no chassis can stack or destack an interlocked stack:
  **pin-and-post** and **cup-and-cap** fail **HARD (→ RED)** for every vehicle;
  **flat-bottom** and **other** are **SOFT (→ YELLOW)**, a site-walk review;
  stacked with the type unanswered is also SOFT, and an explicit **"Not sure"
  is SOFT too — never a pass**, because what it stands in for might be the
  interlocked case that fails hard.
  Declared `severity: 'soft'` at the spec level so an unanswered
  "Are pallets stacked?" does not mark every pre-existing project INCOMPLETE —
  the HARD verdict is returned per-answer. *Why:* stacking changes the handled
  unit, and an interlocked stack is a different product, not a heavier pallet.

- **Soft gates (→ YELLOW, never block).** **Temperature Environment = Refrigerated** (review if
  not cold-rated; the reason names a site colder than the vehicle's minimum); **a ramp whose slope isn't given** (within the rating passes,
  over it is RED — owner, 2026-12-22); **a lift table's transfer height** until its deck height is on
  file (`calc.deckHeightFt`); **load type Other**; **a Custom transfer**; **ramps "Not sure"**; **rough floor**;
  **dust**; **wrap over the pockets or boards across the pallet bottom** on a fork vehicle; **a rack aisle within
  1 ft of what the vehicle needs**; **load size or Wi-Fi left blank**; **trailer, drive-in or pushback work** on a forklift; **a missing ISO 3691-4, ANSI B56.1 or B56.5**
  (owner, 2026-12-22). *Why:* these are
  "verify / review" concerns, not absolute disqualifiers.
  **Load size (2026-12-11)** is soft too: a load larger than the vehicle's max load
  L × W × H (turning it 90° allowed) → YELLOW, "TAL to review physical fit". A blank size is a
  review too (`GateResult.unanswered`: counted, but not an active requirement, so an empty project stays a
  catalogue); a vehicle with no load-size data skips. The hard L/W/H gates removed
  2026-06-13 stay removed — an oversized load is a review, not a RED, except past a vehicle's own
  `calc.maxReviewLoadIn` (ML2: larger than a standard pallet; owner, 2026-12-22).
  > The agreed result of every gate, one answer at a time, is pinned in `src/lib/__tests__/fitMatrix.test.ts`
  > from the owner's reviewed matrix. Change a row only on the owner's word.

- **Tri-state environment fields & answer-driven severity.** Operating Environment, Temperature
  Environment, and Ramps are **tri-state**: unset → SKIPPED ("Not set", nothing pre-selected);
  the permissive answer (Indoor / Ambient / No) → green PASS; the restrictive answer is
  evaluated. **Temperature is ONE gate** (`temperature_env`) whose severity comes from the
  answer (Refrigerated = soft, Freezer = hard) — so `qualifyVehicle` groups gates by each
  **result's** severity, not the spec's. Other unset gates still SKIP per the "no requirement"
  sentinel.

  > Note (2026-06-14): ramp and certifications moved hard → soft; freezer/outdoor became the
  > Freezer / Outdoor options of Temperature- / Operating-Environment; the two temperature
  > gates were consolidated into one answer-driven gate — all at the product owner's direction.
  > See `docs/CHANGELOG.md`.

- **Two aisles, two checks (owner, 2026-12-22).** *Drive aisle*: the widest of the vehicle, its load and its cart, plus 6 in each side; narrower → RED (a load that fits only with its narrow side across → YELLOW). *Rack aisle*, only on a move with a racking stop: the vehicle may drive an aisle it can't turn and place in. Blank checks nothing. Neither reads blind spots or two-way traffic; those stay on-site verification.

- **Step 2 is informational only** — no vehicle selection happens there. *Why:* the qualified vehicle set is an *output* of the flows + calc engine in later steps, not a manual user choice.

- **Transfer methods are arrays per vehicle**, each with its own load/unload time. *Why:* one vehicle may support fork + conveyor + lift-platform with different cycle times each.

- **A vehicle's hardware price is its Total Hardware Price** — MSRP (`calc.msrp`) plus the parts priced on top of it (`calc.hardwareParts`: battery, vehicle charging, charger, forks, camera, as applicable; derived, never stored) — and hardware is a set price (Total Hardware Price × qty). The extended warranty is priced on MSRP alone. The quote's uncertainty is a ±band on Software and Professional services only. *Why (owner, 2026-12-21):* MSRP is the price this tool always quotes for a vehicle; the old min/max range was only ever averaged to a midpoint, so it was a second number with no use. A vehicle without an MSRP is not priced (left out of the quote).

- **Steps are independent and modular.** Each step's page lives at `app/projects/[id]/stepN/page.tsx`; step-specific subcomponents live at `src/components/stepN/`. A step page may import its **own** step's subcomponents plus any shared module (`src/components/PersistentHeader.tsx`, `src/lib/*`, `src/calc/*`); it must **not** import another step's internals. *Exception (2026-06-04):* the **Fleet Engine** (step 3) deliberately unifies the former Flows + Charging + Buffer steps into one page with two sections, *Material flows* and *Shift coverage* (`src/components/engine/`), because the sizing waterfall (`moving loads + covering charging + room to spare = fleet`) must flow through a single recompute. Nav steps are `0 Start · 1 Intake · 2 Compatibility · 3 Sizing · 5 Pricing · 6 Export`, numbered by position (00–05) — step id 4, **Simulation**, lives only on `feature/simulation-v2` (2026-12-10) and is not in `main`; the rest of this paragraph and the Simulation rows below describe that branch (2026-11-18: Simulation becomes a numbered step, the Dashboard is retired — its financial tiles to Pricing, its operations tiles to Simulation, its export bar to Export, its scenario drivers removed; routes follow the ribbon number, `/simulate` redirects to `/step4`. Earlier: 2026-09-10 labels shortened; each step's page carries its own fuller `<h1>`). The flows table is `src/components/step3/*`; the total and Shift coverage live in `src/components/engine/*`. Shared **mobile primitives** live in `src/components/mobile/` (peer to `PersistentHeader.tsx`) and may be imported by any step's page or subcomponents. **Simulation** (Fleet Simulation, 2026-11-10; numbered step 04 from 2026-11-18) lives at `app/projects/[id]/step4/page.tsx`; it is optional — skipping it leaves the fleet *Estimated*. Its subcomponents keep their folder, `src/components/simulate/`, and its engine is `src/calc/sim/` (pure, like the rest of `src/calc/`). It imports only shared modules — never another step's internals — and no step imports it; Sizing reads only the stored result through `src/calc/sim/verification.ts` and links to the route. `src/components/rom/` (the ROM tiles, quote and export panel) is shared since 2026-11-18 — Compatibility, Simulation, Pricing and Export all use it — so the check treats it like `mobile/`; since 2026-12-15 Step 1 also renders its complexity questions (Intake Part B). `npm run check:arch` enforces both directions.

- **One field per fact; every intake field has a job (owner, 2026-12-15).** The customer questionnaire,
  Step 1 and Pricing all read and write the same project fields. Step 1 asks both vehicle qualification
  (Part A) and the complexity score (Part B); Part B and the Pricing matrix are one shared component
  (`src/components/rom/ComplexityMatrix.tsx`) over one question list (`complexity-questions.json`). A
  field's job — Qualification, Sizing, Software complexity, Installation complexity or Proposal-only —
  is **derived** in `src/lib/intakeFields.ts` from the gates and the question list, never hand-listed,
  and a guard test requires every qualification and complexity field to be asked on both the
  questionnaire and the intake. A question that feeds nothing is folded away, never deleted.
  > Note (2026-12-15): reverses the 2026-12-10 rule that complexity questions live on Pricing only.

- **Typography: Toyota Type is the only intentional font.** Body/heading uses `var(--tal-font-family)`, numerics use `var(--tal-font-numeric)`, which is the same face. Text sizes and corners come only from the `--fs-*` (seven sizes) and `--r-*` tokens in `globals.css`; `check:arch` rejects a loose px value. The CSS variable definitions include a system-font fallback chain (`-apple-system`, `sans-serif`, etc.) for graceful degradation if the bundled font fails to load — that fallback chain is **not** a license to reference system fonts elsewhere. Never use Inter, Roboto, Arial, etc. as primary `font-family` values in components or new CSS.

## 4. Module boundaries

| Layer | May import | Must NOT import |
|---|---|---|
| `src/calc/*` | std lib, calc types | React, `fetch`, `localStorage`, `fs`, Zod schemas, app/lib code |
| `src/lib/vehicleLibrary.ts` | `fs`, `path` (server only) | React, `localStorage` |
| `src/lib/storage.ts` | `localStorage`, Zod schemas | `fs`, React |
| `src/components/*` | calc, lib, design-system | direct `fs` or `localStorage` (always go through `storage.ts`) |
| `src/components/mobile/*` | React, calc, lib, design-system | direct `fs`/`localStorage` (go through `storage.ts`) |
| `src/components/simulate/*`, `app/projects/[id]/step4/` (Simulation) | shared components (incl. the ROM tiles in `rom/`, shared since 2026-11-18), `mobile/`, calc (incl. `calc/sim/`), lib, design-system | any `stepN/`, `engine/`, `questionnaire/` internals; direct `localStorage` |
| `app/**/page.tsx` | components, lib, calc | new inline calculation code (push to `src/calc/`) |

## 5. Folder map

```
tal-fleet-calculator/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # entry redirect → the entry project's step0
│   ├── projects/[id]/step0..6/   # seven step pages (Start · Intake · Compatibility · Sizing · Simulation · Pricing · Export)
│   ├── projects/[id]/simulate/   # redirect → step4 (old address)
│   ├── questionnaire/            # standalone customer-facing questionnaire route
│   ├── api/vehicles/route.ts     # only API route; reads bundled JSON
│   └── globals.css               # all design-system CSS lives here
├── proxy.ts                      # Next 16 middleware: QUESTIONNAIRE_ONLY deployment gate (LIVE — not dead code)
├── src/
│   ├── calc/                     # pure calculation engine
│   │   └── sim/                  # Fleet Simulation engine (pure; time-stepped, seeded)
│   ├── components/               # shared UI + per-step subcomponents (stepN/, engine/, rom/, questionnaire/, simulate/)
│   │   └── mobile/               # shared phone-native primitives (BottomSheet, SheetSelect, MobileHeader)
│   ├── content/vehicles/*.json   # canonical vehicle library (6 records today)
│   ├── content/samples/*.json    # bundled sample data (Company A project, Michelin questionnaire)
│   ├── design-system/            # design tokens, Icon component
│   └── lib/                      # storage, vehicleLibrary, utils, validations; pptx/ deck builder subtree
├── scripts/                      # check-architecture gate, pdf-worker copy, help screenshots
├── public/                       # fonts, vehicle images, TAL logos
├── docs/                         # CHANGELOG, SPECIFICATION, SKILLS, WORKFLOWS, LAUNCH-CHECKLIST (features and how each was checked); superpowers/{specs,plans} (executed plans → plans/archive/)
├── ARCHITECTURE.md               # this file
└── CLAUDE.md                     # Claude Code instructions; defers to this doc
```

## 6. Audit checklist (before any non-trivial PR)

- `npm run build` passes (`tsc` strict + `next build`).
- `grep -r "from 'react'\|localStorage\|from 'fs'" src/calc/` returns **nothing** — calc layer is still pure.
- No new vehicle data lives outside `src/content/vehicles/*.json`.
- No new `font-family` reference outside `var(--tal-font-family)` / `var(--tal-font-numeric)` / their CSS-variable definitions.
- Storage and calc layers still use imperial units (`lbs`, `inches`, `feet`, `°F`).
- New step page imports stay within its own `src/components/stepN/` plus shared modules — never `src/components/step{X≠N}/`.
- `docs/CHANGELOG.md` has an entry if the change touches architecture, the data model, or a non-negotiable rule.
