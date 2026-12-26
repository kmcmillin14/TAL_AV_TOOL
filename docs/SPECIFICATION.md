# TAL Fleet Calculator — Specification

The functional spec ("what the app does"). For architectural rules ("how it's built"), see `ARCHITECTURE.md`. For decision history, see `docs/CHANGELOG.md`.

---

## Look (owner, 2026-12-24)

- **Type:** Toyota Type for everything, figures included; labels in normal case. Seven sizes (`--fs-*`), 12 px smallest.
- **Scroll bars:** slim, rounded, in the theme's greys, no arrows (`globals.css`); the browser's own controls follow the theme (`color-scheme`).
- **Corners:** small marks, controls and cards (`--r-*`). Every dropdown shows the same arrow, and the bottom bar
  reaches both window edges.

---

## Workflow — seven steps (owner, 2026-11-18; the Simulation branch — `main` has six, see below)

One project moves left to right through seven steps. Each step has one job and hands the next
one figure; no step requires the one before it to be finished (partial projects stay valid).

| # | Ribbon label | Job | Route | Was |
|---|---|---|---|---|
| 00 | Start | Import or create | `step0` | unchanged |
| 01 | Intake | Load, transfer, environment, economics inputs | `step1` | unchanged |
| 02 | Vehicle library | Which vehicles qualify; requirements met | `step2` | unchanged (gains *Requirements met*) |
| 03 | Sizing | How many vehicles — the **estimate** | `step3` | unchanged (gains *04 Verification*) |
| 04 | Simulation | Can they keep up, and how they operate — **verified or suggested** | `step4` | the un-numbered `simulate` page + the Dashboard's operations tiles |
| 05 | ROM Pricing | What it costs and what it returns | `step5` | Step 4 *ROM Configuration* + the Dashboard's financial tiles |
| 06 | Presentation | The customer presentation and the files to take away | `step6` | the Dashboard's export bar |

**Routes follow the ribbon number** (`app/projects/[id]/stepN`). Old addresses redirect:
`/simulate` → `/step4`. `/step4` and `/step5` now mean Simulation and Pricing; stored projects
hold no URLs, so only browser bookmarks are affected. The stored flag `step4Complete` keeps its
name for file compatibility and still means *Pricing reviewed*.

**What moves where (the Dashboard is retired):**

| Dashboard content | New home |
|---|---|
| Financials hero (ROM CAPEX, net benefit, payback, labor offset, annual OPEX, TCO, cost / move), ROM pricing, payback and TCO charts, CAPEX chart | **06 Presentation**, beside the Investment and payback slide (*Financial detail* dialog) — moved from 05 Pricing 2026-12-10 |
| Economic inputs edited only through the drivers rail — **maintenance % of CAPEX** and **service life** | **06 Presentation**, *Inputs on this slide* under the Investment and payback slide (2026-12-16) |
| Fleet & flow hero, operation map, *What the fleet does*, utilization, availability / charging gauges, battery state of charge and runtime, redundancy, *How the fleet is calculated* | **04 Simulation**, its first stage, **Overview** (`RomOperations`) — the static estimate. It opens there until a layout is drawn, then on Layout; the stage strip moves between them. Estimate beside simulated after a run comes with the Results stage. |
| The opening claim (*N vehicles. $X – $Y. Pays back in N years.*) | **Retired (2026-12-10).** The Investment and payback slide title carries the claim. |
| Requirements met | **02 Vehicle library**, a *Requirements met by the sized fleet* disclosure below the cards once Sizing assigns vehicles |
| Methodology and assumptions panels | Each with the figures it explains: *Operations* assumptions (now including target utilization) in 04, *Economics* on 06 Presentation's Investment and payback slide — where operators, labor rate, operating days, maintenance % and service life are edited in place |
| Export (Presentation .pptx, project file .json, or both) | **05 ROM Pricing** and **06 Presentation** |
| **Scenario drivers** (rail, Baseline / Scenario toggle, *Scenario vs baseline*, `src/lib/scenario.ts`) | **Removed (owner, 2026-11-18).** The baseline inputs they could edit live in Step 1 (operators, shifts, labor rate), Step 3 (target utilization) and 05 Pricing (maintenance, service life). Throughput boost had no baseline; a what-if on volume is now an edit to the flows in Sizing. |

**Upstream → downstream (one figure each):**

- **01 → 02, 03, 04:** loads (payload types), transfer, environment; economics inputs to 05.
- **02 → 03, 04:** the qualified vehicles; Simulation offers only vehicles that carry the payloads.
- **03 → 04:** flows (stations, moves per hour, vehicle), the static fleet per type, charging,
  target utilization. 04 opens on this estimate.
- **04 → 03, 05:** the fleet state per type (*Estimated / Verified / Suggested N / Not verified*,
  `fleetCheck`), and a raised count only when **Use N** is pressed (raise-only, `appliedFleet`).
  Sizing shows the state on its total; Pricing prices `computeFleetModel`, which already includes
  an applied count.
- **05 → 06:** the priced fleet model; the deck and the JSON revision both read the
  same `computeFleetModel`, so 05 and 06 can never disagree.

**Export (06):** the step opens on the **customer presentation** — its sections listed in deck
order with the slide list inline, a pricing-gate notice when the quote is withheld, and **Export**
as the one primary action (*Persistent header — Save revision*, below). The deck gains a *Fleet size verification* line on its sizing slide (state and count),
so a verified fleet says so to the customer.

---

### Simulation lives on its own branch (owner, 2026-12-10)

`main` — what ships — has **no Simulation**: no step, pages, engine or editor. Simulation continues on
`feature/simulation-v2` as the next revision, and this document's Simulation sections (*Workflow — seven
steps*, *Step 04 — Simulation*, *Later revisions — simulation*) describe that branch, not `main`.

On `main`:

- **Six steps.** The ribbon numbers by position: Start 00, Intake 01, Vehicle library 02, Sizing 03,
  **ROM Pricing 04, Presentation 05** (routes keep their ids — Pricing is still `step5`; `src/lib/features.ts`).
  Every eyebrow reads *Step NN / 05*; the help, its step figure and the walkthrough follow.
- An old `/step4` link opens **Pricing**. Sizing's *Continue* goes to ROM Pricing; ROM Pricing's *Back* to Sizing.
- **Sizing's *Operations* section is hidden** (owner, 2026-12-23; `SHOW_OPERATIONS` in `src/lib/features.ts`) — the
  operation map, utilization, battery and redundancy. Sizing shows 01 Material flows and 02 Shift coverage; Operations would be 03.
- The fleet is always the Fleet Engine's: no *simulated* term in the build-up, the tiles, the PDF
  or the deck, and the deck never says *verified by a simulation*.
- **Projects from the Simulation branch still load, save and export unchanged** — their layout, settings,
  last run and applied fleet are kept in the project (the schema still reads them) but not shown or
  applied. A flow measured on a Simulation layout keeps its distance and lift height read-only in Sizing.

### Public vehicle data carries no prices

The questionnaire-only deployment (`QUESTIONNAIRE_ONLY`, served without sign-in) answers `/api/vehicles`
with every price removed — `calc.priceRange` and `calc.msrp` (`withoutPricing`,
`src/lib/vehicleLibrary.ts`). The signed-in app keeps the full records (Pricing needs them).

## Opening page (owner, 2026-12-12)

The root route (`app/page.tsx`) is the first screen: the brand bar (with the light/dark toggle), the ribbon on its *Home* tab, then the headline *TAL Autonomous Vehicle
Sales Tool*, one line on what the tool does, and the two actions as wide buttons. Beside them, the **steps animation** (`StepsAnimation`, owner 2026-12-12; revised 2026-12-23): one
2D drawing that says what the tool is for in about 44 s, a picture and one line per step, played once on load:

| Step | Line | Picture |
|---|---|---|
| Intake | *Describe the site* | a rack aisle, its load, aisle width and lift height measured |
| Vehicles | *See which vehicles fit* | the six library vehicles; the CB18 is ticked and comes forward as the rest leave |
| Sizing | *Size the fleet* | the site from above, one card per material flow: pallets per hour (28, 24, 16), then its distance (400, 400, 350 ft) as its routes draw; then the vehicles that takes (1.7 + 1.5 + 0.8) as its CB18s start work; then *4.0 + charging & buffer = 5 × CB18* |
| ROM Pricing | *Build the estimate* | vehicles + software + services, and the range counting up |
| Presentation | *Present it to the customer* | a cover slide |

The slide's TAL logo then grows out of it to fill the frame and stays. While a step plays, its tab lights in the ribbon.
The CB18s work like a real site, not in loops: two-way main aisle, keeping right, dead-end rack and line-side aisles, dock
lanes, drawn as one connected network. Each repeats one fixed route, out loaded and back empty: it drives body first, turns 90° in the aisle, backs in, takes or
leaves the pallet and drives out, as in the 3D viewer. Start times are set so no two meet. The figures are the Sizing
calculation's own (CB18, medium layout, 14 ft lift at the racking, 16 h/day, 85% target). No replay button; after 30 s with no mouse, key, touch or scroll activity it replays itself
(not with reduced motion, which plays it as fades only). Figures are illustrative. On a phone the animation is hidden.

**Home in the ribbon (2026-12-23).** The opening page comes before the project, so it is the ribbon's first tab: a house, no number.
It is on every page (`StepRibbon`), so any step can get back to it without *Clear*; the project stays saved. On the opening
page, a step's tab opens the project last worked on at that step (a blank one if there is none).
The red progress line runs over Home too once the user is past it.

1. **Create new project** (primary) — opens Step 00 Project Setup on a blank project
   (`findOrCreateEntryProject`, which reuses a project only if nothing at all is filled in, named or not).
   Step 00 is unchanged: details, then its three ways in.
2. **Import previous revision** (outlined, down-arrow icon; was *Upload*, 2026-12-12) — a saved revision (`.json`, from *Save revision*) to keep
   iterating. It opens the **vehicle library (Step 02)** with fit verdicts, so a revision is re-checked
   against current vehicle data first. `.json` only: a questionnaire `.pdf` is refused with a pointer to
   Step 00's *Import intake form*. A file can also be **dropped anywhere on the page** (2026-12-23): the button turns
   into a dashed *Drop to import* target (`useProjectImport`, shared with Step 00). The Rev field is left as uploaded. Parsing is shared with Step 00
   (`importProjectFile`, `src/lib/projectImport.ts`, 25 MB limit).

**Recent projects (2026-12-23).** Under the two actions, the projects in this browser (`recentProjects`), last changed first:
three, then *Show all*. Each shows customer · project, REV, the time (today) or date, and *Saved as file* or *In this
browser only* (`revisionSavedAt`: changes since the last download or import). A click opens its Step 00. A cleared project
reads *Cleared: restore* until it is restored; new work typed into it first sets the old project aside as its own entry.

**Saving, and what must never lose work (2026-12-23).**
- Forms save **only the fields changed in them** (`src/lib/formPatch.ts`) and take in edits made in the header or another
  window, unless someone is typing in them right then. If two windows change the same field or list, the later save wins.
- A save first takes in what another tab wrote. A rejected value is dropped alone: in `flows` and `loads` its row keeps the
  stored value; the questionnaire draft reopens without it.
- Leaving a page (close, reload, back) takes focus off the box being typed in, so it saves, then writes.
- `getStorageError` is the one warning (`.storage-warn`, every page) when the browser can't store changes, or when damaged
  projects were replaced by the backup (`tal:projects-backup`, taken when a page opens and closes).

**Clear** (header, any step) returns here; the page shows *Project cleared* with **Undo** (and
Cmd/Ctrl+Z), which restores the project and opens its Step 00. Intake's *Back to start* also lands here.

## Step 00 — Project Setup / Entry

The entry screen (`app/projects/[id]/step0/page.tsx`), reached from the opening page's *Create new
project*. The page fills the viewport
(`.step0-fill`) and has two parts: a **project title block** and the **three entry cards**.

**Project details (owner, 2026-12-12; was a drawing-style title block)** — the project details shown once,
as one full-width row: the **project name** and the **customer** under it in the wide first cell, then
three labelled cells — **Revision**, **Opportunity** (with the OPP/LEAD prefix) and **TAL engineer**. Fields
are typed in place (no box until hover or focus) in the body font. Empty fields show their placeholder.
Under 880 px the name takes its own row over the three cells; on a phone every cell stacks.
Each field saves on change via `updateProject`; `versionNumber` is saved as project metadata, the rest as
form fields. **On Step 00 the persistent header hides its meta line** (Rev / Opp / Customer / Project /
TAL Engineer) so the details appear once; every other step shows and edits them in the header, which
mirrors the same saved values (`subscribeProjects`). The header meta line shares the brand's row,
centred on the page whatever is typed: long names are cut with an ellipsis (hover shows the whole name), never
wrapped. At 1340 px and below it takes its own row, still centred (owner, 2026-12-23).

**Ways in (owner, 2026-12-12; retitled 2026-12-14).** Below the title block, the heading **Choose a starting
path** over two cards side by side, each an icon, a title, a one-line subtitle and its buttons:

1. **Qualify Vehicle Type** (*App evaluates vehicle type against site information*) — two buttons, because the site answers arrive one of two ways:
   - **Answer questions** (filled) opens **Step 01 Intake** to answer the site and load questions; the
     vehicle library follows with fit verdicts.
   - **Import questionnaire** (outlined, download icon) takes a completed customer questionnaire or a saved
     project (`.pdf` with embedded JSON, or `.json`; parsed via `parseProjectPdf` / `importProjectFromJson`)
     and lands on the **vehicle library (Step 02)** with fit verdicts from the imported facts.
     **Drag and drop** does the same: a file dragged anywhere over Project Setup turns this card into a
     dashed *Drop to import* target, and dropping it imports like the button (2026-12-15). No extra hint
     text — the frame appears only while a file is being dragged.
2. **Select Vehicle Type** (*You already know the right vehicle type*) — **Open library** opens the **vehicle library (Step 02)** as plain cards,
   then Sizing. It opens `step2?fit=off`: no evaluation bars, verdicts, tally or compatibility panels
   **even if Intake has answers** — one line *Fit verdicts hidden on the fleet-sizing path · Show fit*
   restores them. Reaching the library any other way shows verdicts whenever Intake has answers.

The two cards fill the rest of the window, and on a desktop their icon, title and buttons grow with the card's height (container query) so a large screen is not a small icon in an empty box. The cards themselves are not clickable; only their buttons are. A card highlights (accent border, slight lift) on hover or while one of its buttons has keyboard focus. Each button's accessible name says where
it goes. Every step stays reachable from the ribbon; nothing is required to move on. (Was three cards —
typed answers, imported questionnaire and known vehicle — merged 2026-12-12 because the first two lead to
the same result.)

**Step 02 naming (owner, 2026-12-12):** the ribbon calls the step **02 Vehicles** on every path; the
page heading says which mode it is in — **Vehicle fit** when verdicts show, **Vehicle library** when
they don't (no Intake answers, or the *Select Vehicle Type* path). Step 01 keeps the name
*Intake*. Cards fill the window's remaining height (280 px min).

Below 880 px the cards stack.

Imports use the wrapped `{schemaVersion, project}` envelope (legacy unwrapped accepted); every import
mints a fresh project id.
**Import pop-up (owner, 2026-12-24, `ImportDialog`):** choosing or dropping a file on Home or Start opens a pop-up: a turning ring while
the file loads (0.9 s at least), then a mark for the result and which job the file is: revision, customer, project and the date it was last saved. *Open project*
goes to the vehicle library; nothing opens by itself. A file that can't be read says why, with *Choose another file*. The
revision, customer and project are the file's own (a questionnaire PDF without a revision shows no revision row; a broken `.json` says it is damaged or isn't a saved revision); when details typed on Start win over them, the pop-up says so. Closing it while the
file loads cancels the import; closing it after stays on the page, with the project in Recent projects. Undo waits while it is open.
On Start, a project that holds only its header details takes the import itself (same id, one undo), and details typed there win
over the file's; one with answers is left alone and the import becomes its own project (2026-12-23). Values the file holds that are
not valid are left out and named in the pop-up (*Loaded, Except…*). A `.json` with no project field is
refused. A step opened for a project that is not in this browser says
so, with *Go to Home*.

### 06 Presentation (2026-12-10 — replaces *06 Export*)

The last step is where the apps engineer **reviews what the customer will see, slide by slide, then
exports it**. Pricing stays Step 05; this step follows it.

- **Slide list (left):** the deck's sections in deck order (`PPTX_SECTIONS`), then one *Product
  overview* per fleet vehicle. Each row has an include checkbox and a status: **Ready**, or **Needs
  input** with what is missing and a link to the step that fixes it (no requirements → Step 1; no
  vehicles assigned or no flows → Sizing; prices withheld → Pricing). **Every slide has a box** (owner,
  2026-12-10) — Cover, Thank you and each appendix slide included — with *All* / *None* at the top;
  the .pptx and the PDF carry only what is ticked (`PptxSelection.appendix`, keys `APPENDIX_SLIDES`;
  the cycle-math pages share one box). Template sections that carry no project data (Company & approach, Services & support, Why
  TAL) read *TAL standard slides, used as is*.
- **Preview (right):** the selected slide drawn on screen in the deck's anatomy — title (the slide's
  claim), eyebrow, tiles and/or table, caption — from the **same content builders the PowerPoint
  fillers use** (`src/lib/pptx/slideContent.ts`), so the preview cannot drift from the export. It
  updates as soon as an answer changes. Not a picture of the .pptx (option A, owner 2026-12-10).
- **Export (bottom bar):** the deck carries the ticked slides only. PowerPoint is the only presentation export.
- **Page through the slides** (owner, 2026-12-10): *Previous · n / N · Next* under the preview, the
  ← / → (Page Up / Down) keys when not typing in a field, and the **mouse wheel over the slide** (one
  slide per scroll gesture; a slide whose table overflows scrolls itself first; not on phones). The list
  keeps the current slide in view.
- **The appendix is previewed** (owner, 2026-12-10): after Thank you, in deck order and numbered A1,
  A2… as exported — screening verdicts, the sizing derivations, methodology (pages of 4 stages), cycle
  math, cost detail and, when a chassis is priced, *ROM sell price — internal
  detail* (unticked by default). Drawn from the same builders as the PowerPoint appendix, so the
  preview matches the deck one for one.
- **Template slides show as pictures** (owner, 2026-12-10): Cover, Company & Approach, the product
  overviews, Services & Support, Why TAL and Thank you are pictures of the TAL template's own slides,
  rendered with LibreOffice in Toyota Type by `npm run render:template` (→ `public/templates/slides/`).
  Re-run it whenever the template changes. A multi-slide section pages through its slides (*slide n of
  N*) before Next moves on; the Cover and Thank you list the fields filled from the project. The PDF
  prints every picture. (Rendered ahead of time because the app has no server: LibreOffice can't run
  in the browser.)
- **Fits the window** (owner, 2026-12-10): on desktop the step needs no page scroll — the slide
  list scrolls inside itself, the slide scales to the room it has (width or height, whichever runs
  out first, kept 16:9), and one bottom bar holds *Back to ROM Pricing* and *Export*. A phone
  stacks and scrolls.
- **Return on investment lives here** (owner, 2026-12-10; moved from 05 Pricing). Beside the
  **Investment and payback** slide preview, *Inputs on this slide* (a rail to the right) edits what drives them — operators
  displaced (Step 1's operators per shift × shifts), fully-burdened labor rate, operating days per
  year, maintenance % of CAPEX, service life — and the slide redraws. The financial detail (KPI row,
  ROM pricing table, CAPEX chart) opens from *Financial detail* in a dialog. **CAPEX is the Pricing summary's total**
  (`computeFleetModel` → `rom.pricing` totals = the sell-price band), so Pricing, the deck and ROI
  quote one number.

### Persistent header — Save revision

The hero bar stays compact and identical on every step. It **saves**; it does not export (2026-12-23). The former icon
export menu is gone: exports live on **ROM Pricing** and **Presentation**.

- **Save revision** (`SaveRevisionButton`, a labelled button in the header)
  opens a small panel: the revision name, prefilled from REV and editable, and the file name it will have. **Save** writes
  REV and downloads the project file (`.json`), the one Home's *Import previous revision* opens.
- **Then: Continue as the next revision, or stay.** The panel offers `nextRevision` (v1.0 → v1.1, B → C), so further
  edits don't carry a revision name already sent. Nothing changes REV without that click; a name with nothing to count
  offers only *Stay*.
- **Export** (`ExportMenu`, the same button at the foot of ROM Pricing and Presentation; owner, 2026-12-23): **Presentation
  (.pptx)**, **Project file (.json)** or **Both**. These are the tool's only exports. Presentation exports the slides ticked
  there; ROM Pricing exports the default deck. With no slide ticked, only the project file is offered. The project file is the one *Save revision* writes, under the current REV: the `{schemaVersion, project}` envelope, without the undo copy.
  The internal Excel model is gone.
- The `.pdf` **import** path is unchanged (it reads the questionnaire's branded PDF); `exportProjectPdf` survives as the
  builder behind that round-trip's tests.

- **Autosave chip** — beside the app name, driven by the existing `saveStatus`
  state: **`✓ Saved`** (green) · **`⚠ Save failed`** (bad),
  always visible on desktop.

Undo, theme, help, and clear-all remain quiet icon buttons. Cmd/Ctrl+Z triggers app Undo when focus is NOT in a text input/textarea/select/contentEditable (native text undo wins inside fields). Typing within 1.5 seconds undoes as one change; each added or removed row (route, load, option) is a change of its own.

**Clear — press and hold (owner, 2026-12-10).** Clear has no confirm dialog: the user **presses and holds**
it (pointer, or Space/Enter) for 0.9 s while a red fill sweeps across the button; letting go early cancels,
and a quick click shows a *Press and hold to clear* hint. On completion every field of the project resets
(`clearProject`, which keeps one undo snapshot) and the app **returns to the opening page** (owner, 2026-12-12; was Step 00). A toast there
reads *Project cleared* with an **Undo** button; **Cmd/Ctrl+Z** does the same while focus is outside a text
field. Undo restores the whole project in one step.

**Theme toggle** (`ThemeToggle`, header and questionnaire bar; adapted from Prestige UI's theme-toggle):
an eclipse icon — a sun with rays in light mode, the moon's shadow over a full disc in dark. Switching
sweeps the page like the sky: dark comes down from the top (dusk), light rises from the bottom (dawn),
via a view transition where the browser supports one (an instant swap otherwise, and under reduced
motion). The theme stays the `data-theme` attribute, saved per browser. CSS only; no fonts or packages added.

---

## Customer Questionnaire

A standalone, customer-facing route at `/questionnaire` (no project fields or step road, no SSO) that sales
engineers or customers fill out before a site visit. It is designed to seed a TAL Fleet
Calculator project without requiring the customer to access the main application.

**Architecture.** The questionnaire shares only the project Zod schema and enums with the
main app — it imports no storage, calc engine, or step internals. This keeps the split clean:
the questionnaire can be deployed as a separate artifact if needed.

**Header and look (2026-12-15).** The questionnaire wears the main app's header bar — the same
logo block (title *AV Questionnaire*, today's date beneath), Imperial / Metric switch, light /
dark toggle, an **Export** menu (*Questionnaire .pdf* — validates, PDF with the answers
embedded; *Save answers .json* — the same import envelope, no validation) and the
press-and-hold **Clear** — without the project fields or the step road. The form runs full
width with the same field, control and spacing styles as Step 1; no questionnaire-only
overrides.

**Layout.** The form is organized into 10 sections (15 until the 2026-12-15 fold) across three tiers ("Getting started",
"Your application", "Project details") with a sticky **section scroller** (the same component
pattern as Step 1: progress meter + click-to-scroll + active-section highlight). Its panel shows
how complete the answers are (see Step 1, *Completeness*). Labels use
plain customer language; sections reveal follow-up fields conditionally (RFQ→number/date,
budget→range, CAD→notes, forklift/lift-table→transfer height, network→IT contact,
WMS→vendor), shown as indented rows under their parent.

**Section list (folded 2026-12-15; order in *Questionnaire: order, follow-ups and the example*).**
Sections with one or two questions were folded into the neighbour they belong with; every
question is still asked. Before the fold (2026-09-14 → 2026-12-15) the list was 15 sections:
General Info · Why & today · What you're moving · How it's moved · General Site Info ·
Throughput & flows · Operating schedule · Certifications · Automation interlocks · Software ·
Installation · Commercial · TAL / Toyota · Vehicles · Anything else.

Four grouping decisions behind that order:

- *Where it runs* and *Site readiness* were one subject split in two — aisle widths and
  temperature in one section, facility size and CAD several sections later. Merged into
  **General Site Info**.
- The old *Certifications & controls* mixed three unrelated topics. Split into
  **Certifications** (certs + hazard zone), **Automation interlocks** (the equipment the
  fleet must wait on or talk to), and **Software** (barcode, WMS and its interface).
- **RFQ** moved from Commercial to General Info: whether there is an RFQ is submission
  routing, and a customer answers it in the same breath as who they are.
- **Vehicles you're interested in** moved from position 02 to near the end — asking which
  truck a customer wants before understanding the application invites anchoring on the
  wrong one.

Section numbers are **derived from the `SECTIONS` list**, not hardcoded in the markup: anchor
ids are semantic (`q-sec-site`, `q-sec-certs`, …) and the heading number, the nav rail and
the validation messages all read `SECTIONS[].num`. Reordering the list renumbers all three
together.

**The PDF mirrors these sections.** `pdfQuestionnaire.ts` prints the same 10 section names in
the same order, so a returned questionnaire can be checked line-for-line against what was
asked. Conditional follow-ups print indented under their parent row.

**What it captures.** The form collects all project-level Step 1 inputs plus a rich set of
opportunity and sales context:

- A **visual vehicle-interest picker** — image cards for the TAL vehicles (name, category,
  typical load, max capacity), multi-select, stored as `vehiclesOfInterest` (with a free-text
  "other / not listed" fallback)
- Where loads are picked up and set down (`pickContext` / `dropContext`), and peak vs. average
  throughput (`peakThroughputPerHour` / `requiredThroughputPerHour`)

- Vehicle in mind, RFQ flag + number + due date, CAD availability
- Project stage, budget status and range, decision date and target go-live date
- Project drivers (cost reduction, throughput, labor availability, safety, quality, etc.)
- Current process description and volume growth / seasonality notes
- Site readiness: facility size, number of dock doors, IT/network contact, existing automation,
  and whether a facility walkthrough has been completed
- Specialty applications of interest: trailer loading/unloading, high-reach, freezer/cold
  storage, outdoor, hazardous materials, cleanroom, custom integration, etc.
- Customer contact name + email, TAL representative name + email, OEM dealer and rep

**Complexity questions (owner, 2026-12-15).** Its *Automation interlocks*, *Software* and *Installation*
sections use the intake's question rows (`QRow`, `src/components/QuestionList.tsx`): question left,
answer right, follow-ups indented beneath. The questionnaire asks every complexity question too,
in the customer's words and in the positive, on the same keys as the intake and Pricing: *Track what
is stored in each location?* (`storageTrackingRequired`; how many locations), *Test copy of the WMS
available?* (`pricingAnswers.wmsTestCopy`), *How many pick-up and drop-off points?*
(`pickDropLocationCount`), other pick/drop styles and load checks at pick-up, how much pedestrian
traffic, where forklifts meet the vehicles, how other AGV fleets share the site (follow-ups of the
shared-traffic chips), the **highest pick-up and set-down heights** (`pickHeightFt` / `dropHeightFt` —
the lift gate's inputs, which the questionnaire had never asked; found by the guard test), and a new
**Installation** section: *Has your team run AGVs or AMRs before?*
(`hasAgvExperience`), *Existing, operating building?* (brownfield; production stopped or running
during install) and *Installation limited to certain times?* The option lists are read from
`complexity-questions.json` (labels only — no points reach the customer), so they can't drift.
Answers with no project field of their own travel in `pricingAnswers`, so an import fills every
complexity answer. Fleet size stays *from Sizing* — the questionnaire has no sizing engine. The PDF
prints every one of them.

**What is intentionally deferred.** Per-flow rows (the `flows` array) and multi-load entry
are not captured in the questionnaire. The applications engineer adds flows in Step 3 after
importing the questionnaire response; the questionnaire seeds project-level inputs only.

**Output.** The questionnaire produces a TAL-branded PDF — TAL logo in the top-right on every
page, customer and TAL contact blocks, and a page footer — with the completed project data
embedded as a JSON attachment in the same `{ schemaVersion, exportedAt, project }` envelope
that Step 00 already imports. A plain `.json` download is offered as a fallback for customers
whose PDF viewers do not support attachments.

**Field treatment.** All opportunity and sales fields are **optional and informational** — they
are printed in the questionnaire PDF and round-trip through import into the main app's own
PDF export (Section 8 — Opportunity & Contact), but they do **not** affect gate evaluation,
traffic-light status, or fleet sizing.

### Change-log additions (2026-08-07)

The 13-section questionnaire was extended with new fields across six sections:

- **§01 — Submitter routing.** `submissionType` (`'partner' | 'internal' | 'dealer'`) is
  **required** on the questionnaire form (the only required field). Selecting a type reveals
  a cluster of follow-up fields: partner → `partnerCompanyName` + `partnerRepContact`;
  internal → `internalAccountId`; dealer → `dealershipName` + `dealerRep`.
- **§03 — Multi-select load types.** `unitLoadTypes` (string array) replaces the singular
  radio; `typicalUnitType` is kept in sync as the first selection (legacy mirror for gates
  and calc). Both round-trip through the envelope.
- **§04 — Dwell / charging / lift.** New informational fields: `dwellTimeMin`,
  `chargingStrategyPreference`, `topOfRollerHeightFt`, `maxLiftHeightFt`.
- **§05 — Aisle split + environment.** Drive-aisle (`driveAisleWidthFt`) and racking-aisle
  (`rackingAisleWidthFt`) replace the single aisle input; `minAisleWidthFt` is
  retired (2026-12-22) and converted when an older project is read. `sharedTrafficTypes` (multi-select),
  `guidanceType`, VNA guidance note, ramp fields (`rampRequired` / `maxRampGrade` — now
  collected from customers, conditional on Outdoor), and the temperature range (asked for Refrigerated or Freezer only, 2026-12-26).
- **§06 — CAD single home.** CAD availability (`cadAvailable`) consolidated to §06; the
  earlier duplicate in §09 removed.
- **§07 — Per-flow distance type.** `distanceType` (`'one_way' | 'round_trip'`) added to
  `flowSchema`; intake only — the sizing engine always works in one-way feet.
- **§09 — Hazard / barcode / WMS cluster.** `hazardZoneClassification` (required when
  ATEX/IECEx is selected; gating enforced on the questionnaire form only, not in the app
  calc), `restApiAvailable`, `barcodeScanningRequired`, `wmsInterfaceType`,
  `taggingScanMethod`.
- **§12 — Existing automation + headcount.** `hasExistingAutomation` toggle reveals
  `existingAutomationInterop`; `currentHeadcount`.

**Flagged answer in the section list.** The section list shows a red asterisk on General info
while *How are you submitting?* (`submissionType`) is blank. It flags, never blocks — see
*Field markers* below. Every field is optional.

**Dual export.** The questionnaire offers two downloads: a TAL-branded PDF (project JSON
embedded as attachment) and a plain `.json` file using the same `{ schemaVersion, exportedAt,
project }` envelope. Both import identically via Step 00.

All new fields are optional in the project schema and are **ignored by gates and calc** —
they are informational intake only, printed in the questionnaire PDF and preserved through
import/export round-trips. See `docs/questionnaire-interop.md` for the mirror rules and
field inventory.

---

## Step 1 — Application Questionnaire

Thirteen flat sections became **three labeled tiers** (2026-06-10) so an applications
engineer can see which answers move the Step 2 traffic lights:

1. **VEHICLE QUALIFICATION** — every field the gate engine reads:
   01 *What are you moving?* — the **load table shared with the questionnaire**
   (`src/components/LoadTable.tsx`, 2026-12-18; see *Your loads*): one row per load with its type,
   weight, pallet size and L×W×H; then **pallet entry**, asked once under the table
   when any row is a pallet (it used to sit inside the first load's card; **stacking** moved to 02 on 2026-12-26). A new project
   starts with no rows; a legacy project's singular load fields seed the first, 02 *How is it transferred?* (one **Transfer type**, then
   **Pick-off from** and **Drop-off at** — each a location dropdown with its height; see
   *Pick-off / drop-off* below),
   03 *General Site Info* (temp min/max, outdoor, freezer, ramp grade + ramp distance,
   drive and rack aisle widths, floor condition, dust/moisture, **facility size**,
   **shared traffic**), 04 *Certifications* (soft gate).
2. **FLEET SIZING & ECONOMICS** — 05 schedule, 06 throughput & distance, 07 labor.
3. **PROPOSAL DETAILS** — 08 dealer & contact (facility, TAL
   engineer, proposal date, OEM dealer, dealership, rep), 09 timeline (install date),
   10 notes. Nothing here feeds a gate or a price.

**Intake covers qualification AND the complexity score (owner, 2026-12-15 — reverses the 2026-12-10
"complexity questions live on Pricing only").** Step 1 is now two parts, then sizing and proposal detail
(12 sections, numbered by position):

1. **Part A · Vehicle qualification** — 01 load · 02 transfer · 03 site · 04 certifications: every
   field the gate engine reads. Ramp grade and length stay
   under *Ramps on site?*.
2. **Part B · Software & installation** — 05 *Software* and 06 *Installation*: the questions of
   `src/content/pricing/complexity-questions.json`, asked as a **questionnaire** (owner, 2026-12-15) — no
   points, scores, tiers or gauges; those stay on Pricing's configure card. Rendered by
   `QuestionList` (`src/components/QuestionList.tsx`) from the same list Pricing scores, writing the same
   fields, so the two can't disagree. Layout is an engineering form: one row per question, the question
   in a fixed 300 px label column and its answer beside it (No / Yes, choice chips — round for pick-one,
   square for choose-any — or a number with its unit), every control one height, a hairline per row;
   follow-ups appear as indented rows on a light band under the answer that reveals them, their answers
   on the same vertical line. On a phone the label sits above its answer. A question whose answer Part A
   already asks (ramps, stacking) is left out — one question, asked once; fleet size (from Sizing) and
   custom load (from Part A's load types) aren't asked. Facility size, pick/drop location count and
   shared traffic moved here from Part A (they score, they don't qualify).
3. **Fleet sizing** — 07 schedule · 08 throughput & distance (the shared flow list) · 09 labor.
4. **Proposal details** — 10 dealer & contact · 11 timeline · 12 notes (with the WMS and other-AGV
   vendor names). Nothing here feeds a gate, the fleet or a price, so these start **collapsed**.

**One project schema, one field per fact.** Part B and the Pricing matrix read and write the same
project fields (`src/lib/complexityMatrix.ts`); answers with no project field of their own live in
`project.pricingAnswers`. **Every field has a job**, derived — never hand-listed — in
`src/lib/intakeFields.ts`: *Qualification* (what the gates read, found by probing `GATES` over
`appRequirementsFromProject`), *Software complexity* / *Installation complexity* (the answer bindings
of the question list), *Sizing* (the sizing sections' fields), else *Proposal-only*. A guard test
(`intakeCoverage.test.ts`) fails when a qualification or complexity field has no question on the
customer questionnaire or on the intake.

**Where an answer came from** is kept per field in `project.answerSources`
(`questionnaire` | `intake` | `pricing`): an imported questionnaire marks every answer it carries, the
intake marks the fields it changes, Pricing marks the ones answered there. Pricing shows it on each
row (see Step 05, *Complexity matrix*). A Yes/No that reads one value of a shared list (the three
traffic questions on `sharedTrafficTypes`, the PLC question on `interlocks`) is credited per value
(`sharedTrafficTypes=Pedestrians`), so answering one doesn't re-credit its siblings. A Part B question
asked in Part A is not repeated in Part B.

**Pricing inputs are marked `*required`.** Every label whose field feeds a complexity point
table carries the same red `*` used for qualification-required fields, with a legend on the
Fleet Sizing & Economics tier band. The marker's `title` spells out the distinct
consequence: a blank pricing input doesn't fail a gate, it silently scores as "simple" and
widens the quoted range.

**Only Proposal details start collapsed (2026-12-15; was: no section starts collapsed).** Every section
whose answers feed a gate, the fleet or a price starts open; the three Proposal-details sections feed
none and start collapsed. The guard test in `src/lib/__tests__/sections.test.ts` asserts exactly that.

**Step 1 mirrors the questionnaire's grouping (2026-09-14).** The same three regroupings were
applied here so an engineer transcribing a returned questionnaire answers one section per
section rather than hunting across the form: *Environment & site* + *Site details* merged
into **03 General Site Info**, and *Integration* split into **08 Automation interlocks** and
**09 Software & integration**. `sharedTrafficTypes` moved with it into General Site Info,
matching where the questionnaire asks it. (Both halves later moved to Pricing — see above.)
Anchor ids are unchanged.

**Tri-state discipline:** any optional input counted by `pricingInputConfidence` must stay
`undefined` until answered — never seeded with a concrete default. `wmsRequired` was seeded
`false` in both `storage.ts`'s `defaultFields()` and the form's `defaultValues`, so a
brand-new project reported it as a confirmed pricing input nobody had touched. Yes/No
toggles for these fields must test `=== true` / `=== false` so unset renders with neither
option selected.

**Rule (2026-09-11): an input that moves a gate or a price is Tier 1/2 and starts
EXPANDED.** Tier 3 is only for fields no calculation reads. Sections 08 and 09 were Tier 3
— collapsed and badged *"Advanced · proposal only"*, under a tier hint promising *"pricing
fields arrive in a future revision"* — while already holding the biggest pricing drivers in
the app (`facilitySizeSqFt` +4, `sharedTrafficTypes` +3/+6, `wmsRequired` +5,
`pickDropLocationCount` up to +5, and more). An engineer could quote a project having never
seen them. A guard test in `src/lib/__tests__/sections.test.ts` prevents either section
regressing to `startCollapsed`/`notMatched`.

**Rule (2026-09-11): Step 1 contains every field that moves a calculated output** — gate,
fleet size, or price. The engineer owns the quote, so they must be able to fill or correct
anything that changes it. The bolded fields above were added when an audit of
`src/calc/gates.ts` and the complexity point tables found six such inputs with no field in
Step 1 — `pickHeightFt`/`dropHeightFt` (a **hard** gate) and `palletEntryType` had no field
in *either* form, reachable only by hand-editing JSON, while `facilitySizeSqFt`,
`sharedTrafficTypes` and `barcodeScanningRequired` were questionnaire-only.

**Pallet entry (2026-09-14).** The questionnaire asked "Stringer pallet?" and "Bottom board
present?" as two Yes/No toggles that described one thing and fed nothing. Both were replaced
by the single `palletEntryType` select Step 1 already had, so the questionnaire now answers
the Pallet Entry soft gate. `palletHasStringer` / `palletHasBottomBoard` stay in the schema
as `@deprecated` for round-tripping; `effectivePalletEntryType` (`src/lib/palletEntry.ts`)
derives the gate input, reading `palletHasStringer` as a fallback for older projects and
ignoring `palletHasBottomBoard` (bottom boards occur on both constructions, so it identifies
neither).

This is deliberately **not** a mirror of the customer questionnaire — the two forms have
different jobs. The questionnaire is a cold-capture instrument for a customer (budget,
contacts, current process, project stage); Step 1 is the engineer's working surface.
Where both ask the same thing they must use the identical schema key; where they diverge,
`src/lib/questionnaire/questionnaireExport.ts` reconciles on import (`bastianRep ||
talRepName`, `desiredInstallDate || targetGoLiveDate`) and every consumer reads the
canonical key first.

**Completeness** (owner, 2026-12-26; replaces *N / total fit checks answered* here and *N of 10 sections started* on
the questionnaire). Both rails are one component, `src/components/SectionRail.tsx`: *Complete N%* with a bar, and for
each section a ring that fills, green with a tick when done (no figure beside it; screen readers hear its %). A section without key questions (Certifications, Labor,
proposal details; General info, Commercial, Anything else) fills from its few main questions (`mainFields`, `ringProgress`); those don't count in
*Complete N%*.
- **One list** (`src/lib/completeness.ts`): the intake's `requiredFields`, the complexity questions Pricing scores
  (Yes/No and numbers; follow-ups never count) and one flow's distance and moves an hour. Each question counts once overall.
- With several loads, type, weight and each dimension count as answered only when every load has them.
- Pallet entry counts only with a standard pallet, or before a load type is picked. Stacking counts only where it is asked: a forklift moving a load that can stack.
- *Not sure* counts as answered on the questionnaire. In the app it stays open, because the fit check or the price still
  needs the answer. Overall averages count as a flow on the questionnaire; the import, or opening an older project, turns them into one
  (`averagesToFlow`, storage.ts), at the peak rate when one is given, and uses them up, so a flow the user deletes doesn't come back.
- The section badges (*Complete*, *Partial*, *Not started*, *Optional*) read the same counts.
- Once anything is answered, Intake's panel adds "X compatible · Y incompatible" and **See the library**
  (`fitSummary`, the library's own verdicts; review vehicles are in neither count). On a phone that line is hidden.
- Informational: nothing is required to advance.

**Canonical vocabularies** (`src/lib/constants/enums.ts` — single source of truth,
asserted against the vehicle JSONs by `src/lib/__tests__/enumAlignment.test.ts`):
- `TRANSFER_METHODS = ['Lift', 'Pin', 'Conveyor', 'Custom', 'Powered Conveyor Cart']`
  — identical to the union of vehicle `transferMethods[].method`.
- Every vehicle `payloadTypes` entry appears in `TYPICAL_UNIT_TYPES` (the form may
  offer extra types — Roll, Coil, Other — for which "no vehicle applies" is the
  correct matrix answer).
- Every vehicle certification token appears in `CERTIFICATIONS`.

**Save-drop warnings** — when the keystroke autosave's salvage parse drops an out-of-range field (e.g. `shiftsPerDay` 4 > max 3), storage emits a save-drop event and the form shows "Not saved — \<zod message\>" inline under that field (via the form's existing error slot); the warning clears when the field next changes.

### Multiple loads (matrix-only)

A project may declare up to 4 **loads** (`loads: LoadSpec[]`), each with its own
`unitType`, optional L×W×H, and optional `weightLbs` (a single load falls back to the project
`maxLoadWeightLbs`; beside other loads a blank is unanswered). Loads exist **only to evaluate the Step 2 matrix** (and print in
the PDF) — flows never reference a load and Step 3 is untouched: vehicle assignment
remains entirely the applications engineer's choice. The load-coupled gates
(payload type and weight, hard; load size, soft) run once per load; rollup (owner, 2026-12-18 — a mixed fleet
splits the loads, e.g. an ML2 on totes and a CB18 on heavy pallets): passes **none** → RED; passes
**at least one** → judged on the loads it takes (GREEN unless something it takes asks for review), and
the card says how many under the verdict (*1 of 3 loads*). A load it doesn't take shows grey (*Not
carried*), not red, and its soft reviews (load size) don't count. (Before 2026-12-18, *some* → YELLOW.) With a single load, results are identical to the pre-loads model.
Legacy singular fields (`typicalUnitType`, `loadLengthIn/Width/Height`, pallet fields)
stay in the schema; `loads[0]` mirrors into them on save, and projects without `loads`
synthesize one load from them on read (`effectiveLoads`).

### Step 1 flows (shared with Step 3)

Section 06 (*Throughput & distance*) is a **flow-row list that edits the same
`flows[]` array Step 3 uses** — Origin · Destination · Distance (one-way) ·
Moves/hr per row, plus add/duplicate/remove. **No vehicle column**: vehicles are
assigned only in Step 3 (hard rule — never auto-selected). New rows carry flow
defaults (`routeLayout 'medium'`, `liftHeightFt 0`). Porting Step 1 ↔ Step 3 is
therefore live in both directions; the old Step 3 "seed from Step 1" button is
removed. A project with only `requiredThroughputPerHour`/`avgDistanceFt` and zero flows gets one flow when it is
imported or read (round-trip distance ÷ 2), so Intake and Sizing both have it.

### A new project starts blank (owner, 2026-12-24)

No customer answer is filled in for the user, on the intake or the questionnaire: shifts, hours, breaks, operators,
ramp grade and length, a new flow's distance and moves (a stored 0 shows as an empty box), and the proposal date
(`proposalDate`). A follow-up box opens only after its question is answered: a pick-off or drop-off height after its
location, the volume boxes after *Overall averages* or *Each move* is chosen. A value already stored always shows.

The fleet still needs a schedule, so a blank one is sized at 1 shift × 8 h × 6 days: *Charging* says so under the
empty boxes, and the deck's Schedule row reads *(assumed)*. TAL's own settings stay preset: 90% target utilization,
*Medium* route speed, *None* on pricing options, *Opp*.

### Tier-2 → downstream porting (derived defaults, never locks)

Step 1 sizing data seeds downstream values only while the user hasn't overridden them:
- `shiftsPerDay × hoursPerShift` → `dailyOpHr` (Fleet Engine charging + ROM energy).
- `operatorsPerShift × shiftsPerDay` → ROM "Operators displaced" default.
- `breaksPerShift`/`breakDurationMin` → ROM effective op-hours.
- `operatingDaysPattern` → ROM `operatingDaysPerYear` default via
  `defaultOperatingDaysPerYear`: Mon–Fri 260 · Mon–Sat 312 · Mon–Sun 364 ·
  Custom = selected days × 52 · unset 312. Editable override always wins. Also drives the
  charging model's days-per-week / weekend reset (`consecutiveOperatingDays`) and is
  inline-editable on the Step 3 Charging section (an **Operating days** selector).
- The legacy `chargeRegime` / per-vehicle `chargeMethods` fields remain in the schema but no
  longer affect the fleet number under charging v2 (charger assumed always available); the
  Step 3 Recharge-window and Charge-method controls were removed.

---

## Fleet Engine (Step 3)

**Fit note (owner, 2026-12-10).** Above the engine, one note names each flow whose vehicle is RED at this
site (`src/lib/roadStatus.ts` — the library's requirements and gates; the list folds when there are
several) with a link to the library. With no site answers and vehicles assigned it reads *Vehicles were
chosen without a site fit check · Check compatibility*. Sizing never swaps a vehicle itself; answering
Intake later re-judges both pages at once, because every figure is derived from the current inputs.

The sizing calculation lives in **one scrolling page** (`app/projects/[id]/step3`, *Fleet sizing*), top to
bottom at full width (owner, 2026-12-26): the **total**, **01 Material flows** and **02 Shift coverage**, sharing
a single live recompute. There is no side menu.

**Total fleet** (`FleetTotal`, sticky on wide screens): the fleet sold (*N vehicles*) over one quiet line, and one
bar per vehicle type with a block per vehicle: black **moving loads** (`baseFleet`), red stripes **covering
charging** (`chargingDelta`), grey **room to spare** (`utilizationDelta`). They add up to the count. A single type
shows its bar only; with several, each row has the vehicle and its count, and bars are to scale. Over 40 vehicles
in a type, the blocks become a proportional bar. While flows wait for an answer it reads *N vehicles so far* and
says in amber what is missing (`flowMissing`).

**Waterfall (per vehicle group `g`, one per `vehicleId`):** (⌈ ⌉ ignores rounding dust: 7.000000000000001 is 7, `wholeVehicles`)
`fleetSold = max(⌈groupRaw⌉, ⌈groupRaw ÷ (A × U)⌉)` — ONE constraint, rounded up exactly ONCE (v4, 2026-10-09). Reported as three stages that **add exactly**: `baseFleet + chargingDelta + utilizationDelta = fleetSold`, where `chargingDelta = max(baseFleet, ⌈raw ÷ A⌉) − baseFleet` and `utilizationDelta` is the remainder. Charging is costed FIRST so it stays a pure platform property that does not move when the utilization dial moves. The binding constraint (Charging / Target utilization) is surfaced next to the total. Project **TOTAL** = `Σ fleetSold`.

### Section 01 — Material flows
The material-flow table that produces the **base fleet** (`groupRaw`, `baseFleet = ⌈groupRaw⌉`) —
pure engineering, no multipliers. Fully specified in **Step 3 — Material Flows** below.

### Section 02 — Shift coverage
*Vehicles added so the work still gets done while others charge.* Charging and target utilization are both in the
math; on screen they are one section (`ShiftCoverage`), built like Material flows: its settings sit in the header, in
the style of *Site traffic*, and the rows below. On a phone the settings stack at full width.
- **Schedule** — three joined dropdowns: shifts (1–3), hours each (4–12, by the half hour), days a week (5–7). A saved figure off the list (7.75 h, typed on the intake form) stays shown. Each shows its name until filled in; the note under the table then says what the fleet is sized at.
- **Target utilization** — *80% · 90% · 95% · Custom* (Custom turns into its box: 50–100%). The note under the table: *the share of their available time vehicles spend working. The rest is room to spare. 90% is the standard.*
- **One row per vehicle type** — Moving loads, Time available (*69% of 24 h*), Covering charging, Room to spare,
  Vehicles. *Show the math* opens the battery's two times (runs on a charge, full recharge), the two sums, each with
  its worked panel, and how busy this fleet is. A platform with estimated battery data is marked beside its name.

### Charging model (hours-based)
Pure calc in `src/calc/fleet.ts`. Battery facts are the two cutsheet hours per vehicle —
`calc.runTimeHr` (hours of operation per full charge) and `calc.chargeTimeMin` — taken at
face value: no DOD or charge-efficiency derates (a measured runtime and charge time already
contain them). One uniform assumption for all vehicles: *a vehicle charges whenever it is
not working* (charge method is display-only).

Charging availability per vehicle type is built from the PHYSICAL battery spec
(v4, 2026-10-09 — `chargingAvailability` in `src/calc/fleet.ts`):

    usable kWh = voltageV × ratedAh / 1000 × usableCapacityPct
    R  = usable / avgPowerDrawKw          Ch = usable / chargerPowerKw
    d  = chargerPowerKw / (chargerPowerKw + avgPowerDrawKw)     duty ratio
    z  = min(1, (24 − H) / Ch)                                  off-shift charge
    A  = min(1, [z·R + (H − z·R)·d] / H)        H = min(24, shifts × hours)

**Capacity cancels out of the duty ratio** — it is a current ratio, so the figure that
dominates 24/7 sizing is immune to capacity and usable-% error; only the free-hours term
`z·R` is exposed. At `H = 24` there is no off-shift, `z = 0`, and `A` collapses to exactly
`d`, so one expression covers both regimes v3 split across `A_cap` and `A_energy`.

`A_energy` was deleted as provably dominated: `A_energy = d × (24 + Ch/C)/H ≥ d` for all
`H ≤ 24`, so it could only ever bind when the uncapped break credit inflated `A_cap` past
`d`. **Breaks and `consecutiveOpDays` left the charging model entirely** — breaks existed
only to compensate for a term `A_cap` omitted (the vehicle starts the staffed window on its
overnight charge), and the day-off reset was worth under 2 points. Days now drive
cycles/year and battery life instead.

`A` is the duration-weighted AVERAGE over the staffed window, which is correct because
**charging is staggered across the fleet** and **one charger per vehicle** is assumed
(owner decisions, 2026-10-09). Run in lockstep the honest figure is the bare `dutyRatio`,
which is 11–16% more fleet — so `dutyRatio` is carried on `ChargingResult` and displayed
beside availability rather than hidden. Then `fleetWithCharging = max(baseFleet, ⌈groupRaw/A⌉)`
(reported stage). Like vehicles pool (per type).
A day off recharges to 100% (a reset, not banking), so the binding case is surviving the
consecutive operating days. See `docs/superpowers/specs/2026-07-18-charging-hours-model-v3-design.md`.

### Target utilization model
The engineer sets a **target utilization** — the fraction of available time the fleet should run at.
Default **90%** (owner decision 2026-10-09; was 80%). The throughput the engineer enters is **peak**,
not average, so the fleet already carries a spike allowance — a further 20% headroom let it sustain
126% of the stated peak, the same insurance bought twice. At 90% the headroom covers what peak
demand does not: maintenance, availability and operational friction. Known tension, left
deliberately: capacity behaves like an M/M/c queue, so past ~85% blocking/wait climbs non-linearly —
but that is a CONGESTION effect belonging in the route layout factor, not in fleet count. Revisit
the two together, never one alone. It is
stored as **`targetUtilization`** — what the engineer sets IS what is stored (v4,
2026-10-09; `DEFAULT_TARGET_UTILIZATION = 0.90` in `src/calc/types.ts`). The inverse
"buffer multiplier" is retired: the same field used to appear on screen under three
names — *target utilization*, *buffer* and *headroom* — so one vocabulary now runs end to
end, and **"headroom" names only the +N vehicles, never the dial**. Legacy `bufferPct` is
converted on read by `migrateLegacyFields` in `storage.ts`, so a saved project keeps its
fleet. Utilization is of **AVAILABLE working time, not clock time**: a vehicle on a charger
cannot answer a demand spike, so charging downtime is not usable slack. The calc applies
it once: `fleetSold = max(⌈groupRaw⌉, ⌈groupRaw ÷ (A × U)⌉)`. 
*(Default changed from a 10% buffer / 91% utilization to 80%
utilization on 2026-07-16 — the old default was aggressive by AMR standards.)*

---

## Step 3 — Material Flows

### Purpose

Step 3 decomposes the facility's material movement into discrete **flows** (origin → destination pairs) and derives, live as the user types, the cycle time and raw fractional vehicle demand per flow, plus per-vehicle aggregate `baseFleet`. Step 3's output is a pure-engineering number with **no safety multipliers**; the Charging and Fleet (buffer) sub-tabs layer on top, each with named scope so the proposal team can defend every multiplier individually.

### Pipeline overview

```
Step 3:  per-flow cycle → per-flow rawVehicles → per-group baseFleet (ceil of sum)
Step 4:  baseFleet → +chargingDelta (from the physical battery spec)
Step 5:  fleetSold = max(⌈raw⌉, ⌈raw ÷ (A × U)⌉) = base + charging + headroom
```

Each stage models a distinct cause: Step 3 is engineering, Step 4 is physics, Step 5 is policy. There is no productivity factor η and no congestion multiplier. Each cause is paid exactly once: `raw ÷ (A × U)` is a definition — one vehicle delivers `A × U` of work per staffed hour — not a stack of multipliers.

### Per-flow inputs

- `origin` — free text (e.g. "Dock A")
- `destination` — free text (e.g. "Storage 1")
- `distanceFt` — **one-way** distance in feet. 0 means not given: the flow **waits** — no cycle, no demand, not in the fleet (owner, 2026-12-26). ROM Pricing, Presentation and the deck read only the sized flows (`sizedFlows`); while any flow waits, Pricing shows *so far* and the affected slides *Needs input*. The cycle multiplies by 2: vehicle travels loaded out and empty back.
- `thruPerHr` — cycles per hour, ≥ 0. One cycle = one full round-trip pick-and-place.
- `turns` — `'few' | 'some' | 'many'` (0–2, 3–6, 7+ turns and stops). With the distance, the vehicle and the traffic it sets the **average speed** (below). New and imported flows start at `some`.
- `traffic` — `'clear' | 'shared' | 'busy'`, only where this route differs from the site's `siteTraffic`.
- `avgSpeedFps` — an average speed typed by hand; wins over the route, and never counts above the vehicle's top speed. Cleared when the vehicle changes.
- `routeLayout` — `'low' | 'medium' | 'high'`, 30 / 50 / 70% of top speed: the pace chosen before 2026-12-26. **A flow without `turns` keeps it**, so a saved project's speeds do not move until its turns are chosen.
- `liftHeightFt` — total vertical travel of the load per cycle, feet, ≥ 0. 0 when transfer method does not lift. Engineer enters the per-cycle total (e.g., 4 ft for a single Floor→Height delivery; 8 ft for Height-Height = 4 up + 4 down).
- `vehicleId` — id of a vehicle from `src/content/vehicles/*.json`
- `transferMethodIdx` — index into `vehicle.transferMethods[]`; defaults to 0. Surfaced in the UI as a dedicated **Transfer** column whose options are scoped to the selected vehicle.
- `loadSec`, `unloadSec` — seconds to take / set the load at this station, where they differ from the attachment's. Cleared when the vehicle or attachment changes.
- `pickWaitSec`, `dropWaitSec` — additional waiting at each end; 0 when absent.
- `floorLevel` — nothing to lift: a height of 0 is the answer, not a blank. Typing a height clears it.
- `transferSecOverride` (older projects) — one typed time for both whole stops. Read once on load: `loadSec = unloadSec = max(0, typed ÷ 2 − 10)`, so the trip takes as long as was typed (20 s at least).

### Vehicle JSON additions for Step 3

Vehicles with a lift-capable transfer method gain two fields:

- `calc.liftSpeedFps` — vertical lift speed in feet per second (e.g., 0.5 fps for a standard mast).
- `transferMethods[i].lifts: true` — flag identifying which transfer methods derive their cycle time from height. Vehicles without any lifting transfer method omit both.

In the current library, the lifting transfer methods are the `Lift` appliances on **CB18, ML2, E7, and 8HBC40A**, each flagged `lifts: true`. CB18 (0.65), E7 (0.0328 — 10 mm/s rise, Oppent data sheet Rev.BS), and 8HBC40A (0.6) declare a `liftSpeedFps`; ML2's lift appliance uses an estimated `liftSpeedFps` (0.5) pending a real value. `transferMethods[i].attachment` is the name Sizing shows (*Forks*, *Lift table*, *Pin*, *Towed cart*, *Conveyor cart*); `method` stays the name the fit check matches on. `alsoServes` on the vehicle names transfers only the fit check passes (the CB18's `Conveyor`: it works at one with its forks). Non-lifting methods — Pin, Conveyor, Custom, Powered Conveyor Cart — omit the flag and add 0 lift time.

### Constants

- `DRIVE_UP_SEC = 5`, `PULL_AWAY_SEC = 5` — at every stop, for every vehicle; shown, not editable. `loadTimeSec` / `unloadTimeSec` are the load alone.
- `TURN_COUNTS = { few: 2, some: 4, many: 8 }`; `TRAFFIC_FACTORS = { clear: 0.8, shared: 0.6, busy: 0.45 }` — starting figures until TAL confirms measured ones.
- Acceleration and braking come from `calc.sim` (2.3 ft/s² when absent); turning speed too (half of top speed when absent).
- `ROUTE_LAYOUT_FACTORS = { low: 0.3, medium: 0.5, high: 0.7 }` — older flows only.
- `T_hr = 3600` — seconds per hour.
- `DEFAULT_BUFFER_PCT = 0.111` (= 90% target utilization) — used in Step 5, declared in `src/calc/types.ts` for cross-step visibility.

### Per-flow derived

```
route speed(top) = distanceFt ÷ Σ straights                       // turns + 1 equal straights: speed up, cruise, slow for each turn
averageSpeed     = avgSpeedFps  (set by hand, ≤ top)
                 | routeLayout share × top                         // no turns given (older flow)
                 | route speed(top) × TRAFFIC_FACTORS[traffic ?? siteTraffic]
travelLoadedSec  = distanceFt ÷ averageSpeed loaded
travelEmptySec   = distanceFt ÷ averageSpeed empty
pickSec          = 5 + (loadSec ?? transfer.loadTimeSec) + 5 + pickWaitSec
dropSec          = 5 + (unloadSec ?? transfer.unloadTimeSec) + 5 + dropWaitSec
liftTimeSec      = (transfer.lifts && vehicle.calc.liftSpeedFps > 0)
                   ? liftHeightFt / vehicle.calc.liftSpeedFps
                   : 0

cycleSeconds     = travelLoadedSec + travelEmptySec + pickSec + dropSec + liftTimeSec

rawVehicles      = thruPerHr × cycleSeconds / 3600
```

`distanceFt` is **one-way**; the cycle includes the empty return trip (both at the average speed).

`liftTimeSec` is 0 for non-lifting transfers (Pin, Conveyor, Custom, Powered Conveyor Cart). For lifting transfers (`Lift`), the engineer enters the per-cycle total `liftHeightFt`; the vehicle's `liftSpeedFps` does the conversion.

`rawVehicles` is fractional. `0.94` means this flow alone consumes 94 % of one vehicle's hour; `1.72` means a single vehicle cannot serve it — vehicles must pool.

### Per-group derived (per unique `vehicleId`)

```
groupRaw    = Σ rawVehicles  over flows with this vehicleId
baseFleet   = ceil(groupRaw)
headroom    = baseFleet > 0 ? (baseFleet − groupRaw) / baseFleet : null
baseThru    = Σ thruPerHr
avgCycleSec = baseThru > 0 ? Σ(thruPerHr × cycleSeconds) / baseThru : null
```

`baseFleet` is Step 3's output: the integer number of vehicles of this type required to pool-serve all assigned flows, **before** charging or buffer.

### Project totals

```
totalFlows     = flows.length
totalThru      = Σ thruPerHr across all flows
totalRawFleet  = Σ groupRaw across groups
totalBaseFleet = Σ baseFleet across groups
```

### Charging & buffer

Built as the Charging and Fleet sub-tabs of the Fleet Engine — see the **Fleet Engine (Step 3)**
section above for the hours-based charging model (`chargingDelta`) and the buffer waterfall.

### Hard gates per flow

Step 3 imposes **no** per-flow hard gates. Step 2 already qualifies the vehicle library against the project-wide `maxLoadWeightLbs`; engineers picking a vehicle here have already seen that qualification matrix. Per-flow weight is not collected.

### UI behavior

- Table is fully inline-editable. Every keystroke writes to storage (using the same `watch()` save pattern from Step 1).
- The table is centered on the page (`margin-inline: auto`).
- Columns, in this order (owner): `Group · # · Vehicle · Transfer · Avg. Speed · Origin · Destination · Distance, one way · Throughput /hr · Cycle · Demand · actions`. One header row, light row lines, no column borders except beside Group; figures align right under their headers.
- **Missing answers stand out.** Once a row has any content, its missing vehicle, distance or moves show in amber (*Add distance*) and its Demand reads *Waiting*. An untouched row stays quiet.
- *Paste or import* is a link in the section's header; **Add flow** and **Add group** sit under the table. Each row has **fleet-math** (Σ), **duplicate** and **delete**.
- **Fleet-math derivation panels (all three tiers).** A "show the math" button opens a
  `DerivationPanel` (anchored popover) rendering a pure `Derivation` from `src/lib/derivation.ts`
  — each step as *label · symbolic form (what it means) · substituted form → result*. The model is
  built once and rendered both here and in the PPTX. **Raw** (`cycleDerivation`): travel out/back =
  `distance ÷ average speed`, pick up / drop off = drive up + load + pull away (+ waiting), lift = `height ÷ lift speed`,
  **Cycle time** = the sum, **Vehicle count** = `throughput × cycle ÷ 3600`. **Charging**
  (`chargingDerivation`): usable Ah = `rated × DOD`, runtime = `usable ÷ draw`, recharge, then
  **Availability** (`min(1, [z·R + (H−z·R)·d] / H)`: hours on the overnight charge, then the duty ratio `d`, over the
  staffed hours `H`) and **Extra vehicles** = `⌈demand ÷ availability⌉ −
  base`. **Buffer** (`bufferDerivation`): `(base + charging) × (1 + buffer)`, rounded up = fleet.
  Triggers live on each flow row and in Shift coverage's *Show the math* via the shared `DerivTrigger`;
  values come from the engine outputs so they stay live. Disabled when the figure is undefined.
- **Drag to reorder.** A grip handle in the `#` gutter drags a flow to a new position (insertion line shows where it lands). Dropping onto another group's rows — or onto a group's cell — moves the flow into that group, so drag doubles as the regroup gesture.
- **First flow (2026-12-22)** — with no flows or groups, the table and its toolbar give way to one starter:
  *Start with your first flow*, a large red **Add flow**, and links to import from a spreadsheet or set up a group.
- **Import flows** — an inline paste panel (no modal) above the flow table, under the flow toolbar: paste spreadsheet rows (TSV/CSV, header auto-detect: `origin`/`from` · `destination`/`to` · `distance` [km, m, cm, mm, yd, mi and in convert to ft] · `moves`/`thru`/`rate` · `lift`/`height`; each column converts by its own heading, `m`/`metres` included; semicolons work; `12,5` and moves *per day*, cycle times and rows over the limits are skipped with the reason; moves per minute or second become per hour; headerless input assumes origin, destination, distance, thru[, lift] order) → preview + skipped-row reasons → "Add N flows". A project holds 500 routes: the panel says how many still fit. Parser is pure (`src/lib/flowImport.ts`).
- **Number boxes** (`NumberBox`) keep what is typed as typed; leaving the box brings it to the nearest limit. Limits: a route 100,000 ft, 10,000 moves an hour, a lift or pick/drop height 100 ft, a transfer 3,600 s (`schemas.ts`). A stored route past one is set to it, with a note. Boxes that show a rounded or formatted figure (`UnitInput`, money, counts) use `TypedInput`: what is typed stays until the box is left, and the exact figure is stored.
- **A value that is not saved** is named under the header on every step (Intake says it at the field).
- **Undo delete** — deleting a flow shows a 5 s "Flow deleted — Undo" toast (`aria-live polite`) that restores it at its original index. It goes away when the header's Undo has already restored the flow.
- **Keyboard reorder** — the drag handle is a focusable button; ArrowUp/ArrowDown moves the flow (crossing a boundary adopts the neighbor's group).
- **Transfer** — one cell in words that opens its pop-up: *Lift to 12 ft, 58 s*, else the attachment and seconds; amber *add height* when a lifting attachment has none. The pop-up: **Attachment** (when there is a choice); **Pick up** and **Drop off** side by side with *Drive up* 5 s and *Pull away* 5 s (shown only), *Take or set the load* (from the vehicle and attachment, editable) and *Additional waiting time*; one *Lift to* per trip, or *Floor level*; *Total each trip*.
- **Avg. Speed** — the speed itself (*4.9 ft/s*), shown as soon as a vehicle is picked. With no distance yet it is an estimate over a typical route (`TYPICAL_ROUTE_FT` = 200): *about 4.4 ft/s*; the flow still waits for its distance and counts toward nothing. The pop-up leads with the speed, which can be typed over, then what sets it: *How many turns and stops?* and the **Traffic** (from the site unless changed here). A flow from an older project says what it was set at until its turns are chosen.
- **Site traffic** — *Clear / Shared / Busy* above the table, for every flow. Blank, it follows the answers: *None* sharing the routes → clear; pedestrians *Constant or shared aisles* → busy; else shared. Hidden while every flow is an older one, which it does not affect.
- The phone's flow sheet opens the same fields, and has *Move up*, *Move down* and *Duplicate*. The list's group heading has the × that deletes the group.
- **Cycle** renders as whole seconds (e.g. `234s`) — a button that opens the click-through breakdown popover. The popover leads with a **full-width labeled composition bar** (travel / transfer / lift, each segment proportional to its seconds with a small label + seconds). The 4-px in-cell anatomy bar is removed. **Demand** renders fractional `rawVehicles` to 2 dp (e.g. `2.34 vehicles`); the integer `⌈baseFleet⌉` appears only in the summary box.
- Distance shown in m when the unit toggle is metric, ft in imperial. **Storage always imperial** per ARCHITECTURE.md §3.
- The Vehicle cell renders the vehicle's `heroImage` thumbnail, falling back to a deterministic per-vehicle color dot (hash → palette) on image error.

### Groups (organizational zones)

Groups are named, organizational zones (e.g. "ASRS", "Dock") — they structure the table visually but do **not** change fleet sizing: demand still pools **per `vehicleId`** across the whole project (`⌈Σ raw CB18⌉`, `⌈Σ raw ML2⌉`). A CB18 used in two different groups shares one pool.

- **Group is the table's first column** (2026-12-26). A flow without a group shows *+ Group*: name a new one, pick one of the project's, and tick *Also the N rows below* to take the rest of the ungrouped rows with it. The tool suggests no names.
- Group names live at the project level in `flowGroups: string[]` (ordered; Zod `.default([])`). The effective group list is `flowGroups ∪ distinct flow.sectionName` so legacy projects that only carry `sectionName` still display.
- Each flow references its group via the existing `flow.sectionName` (no flow-schema change).
- **Add group** sits under the table beside **Add flow** (and as *set up a group first* on the starter). It adds a group with its first row, its name ready to type over. The name is a text box in the cell, stored on blur or Enter.
- A group is **one cell beside all its rows**: name · *3 flows, 40 moves/hr* · *2.62 vehicles* (`Σ rawVehicles`, not rounded, as groups share vehicles; moves count the flows the fleet is sized for) · **+** and **×**, shown on hover, focus and touch. Until a flow is filled in it shows only the flow count. An emptied group keeps a row with **Add flow**. A stronger line separates groups. Phones and small tablets (900 px and under) show the list, with the same name and totals over each group. Groups have no colours (a saved `flowGroupColors` is ignored on load).
- **Import** reads a *Group*, *Area* or *Zone* column when the pasted rows have a header.
- Flows with no `sectionName` come after the groups.
- Deleting a group (× in its cell) un-assigns its member flows (`sectionName → undefined`); it does not delete the flows.

### Headroom color thresholds (display only)

- ≥ 30 % — green (comfortable)
- 15–30 % — green
- 5–15 % — yellow (tight)
- < 5 %   — red (no margin — likely needs another vehicle or workload re-balance)

### Acceptance criteria

1. Adding the 8 rows from the verification table (with `routeLayout = 'medium'` (factor 0.5), `liftHeightFt = 0`, default transfer method) produces:
   - CB18: `groupRaw ≈ 9.99`, `baseFleet = 10`.
   - ML2:  `groupRaw ≈ 2.81`, `baseFleet = 3`.
2. Editing any flow field instantly re-derives all downstream numbers — no save button, no page reload.
3. Every vehicle is selectable in every row's dropdown. Step 2's traffic-light matrix already qualifies vehicles against project-wide weight.
4. Reloading the page restores all flows and computed values.
5. Calc engine (`src/calc/flowMetrics.ts`) has zero React, fetch, or localStorage imports.
6. All Vitest cases for cycle / raw / group / project pass.
7. A flow with a lifting transfer method and `liftHeightFt = 10` against a vehicle with `liftSpeedFps = 0.5` adds exactly 20 s to its `cycleSeconds` (independent of `routeLayout`, since lift time is not derated).
8. Changing an older flow (no `turns`) from `routeLayout = 'medium'` to `'high'` (factor 0.5 → 0.7) reduces travel time by ~29% (`(0.7-0.5)/0.7 = 28.6%`).

### Verification table (test data)

Vehicles: **CB18** (Lift, sL = 9.84 fps, sU = 9.84 fps, load+unload = 10s) · **ML2** (Conveyor, sL = 5.9 fps, sU = 5.9 fps, load+unload = 6s). All rows: `routeLayout = 'medium'` (factor 0.5), `liftHeightFt = 0`. *(Empty speed now equals loaded — AGVs run a programmed speed; per the cutsheet correction. Handling times here are representative fixture values; the JSON per-accessory times are estimates — see `VEHICLE-DATA-PROVENANCE.md`.)*

| Row | Vehicle | Distance (ft) | Thru/hr | cycle (s) | rawVehicles |
|-----|---------|-----:|-----:|--------:|-----------:|
| 1   | CB18    |  590 |   45 | 269.84  | 3.373 |
| 2   | CB18    |  394 |   30 | 190.16  | 1.585 |
| 3   | ML2     |  295 |   15 | 226.00  | 0.942 |
| 4   | CB18    |  722 |   38 | 323.50  | 3.415 |
| 5   | CB18    |  476 |   25 | 223.50  | 1.552 |
| 6   | CB18    |  312 |   22 | 156.83  | 0.958 |
| 7   | ML2     |  197 |   28 | 159.56  | 1.241 |
| 8   | ML2     |  246 |   18 | 192.78  | 0.964 |

| Group | groupRaw | baseFleet | headroom |
|-------|---------:|----------:|---------:|
| CB18 (1, 2, 4, 5, 6) | 10.883 | **11** | (11 − 10.883) / 11 ≈ 1.1% |
| ML2  (3, 7, 8)       | 3.147 | **4** | (4 − 3.147) / 4 ≈ 21.3% |

Project totals: `totalFlows = 8`, `totalThru = 221`, `totalRawFleet ≈ 14.03`, `totalBaseFleet = 15`.
Each cycle includes 20 s of driving up and pulling away (2026-12-26). Empty travel uses the loaded speed: the cutsheets give one automated speed.

---

## Step 04 — Simulation (fleet size verification; optional) — on `feature/simulation-v2` only, not in `main`

> **2026-11-18:** this page becomes ribbon step **04** at `step4` (was the un-numbered `simulate`
> page) and gains the Dashboard's operations tiles as its opening *Operations* view — see
> *Workflow — seven steps* above. It stays optional: skipping it leaves the fleet *Estimated*.

**One window and the guide (owner, 2026-11-21; replaces the stage strip of 2026-11-18/19).** The step fits
the window and never scrolls: a one-line head (title, validation status, ⋯), then the
map on the left and one panel on the right. The panel opens with the **guide** — every step as one line
(one mark: its number, or a tick when done; its status) — then the open step's content, and ends with
**one** button, **Next: ‹step›** (after Results, or when the next step cannot open, **Next: Pricing**) — red
only once the open step is done or optional; until then the step's own action is the red one. Any
step opens with a click; the order is shown, never locked. Only long lists scroll, inside the panel.
Vehicles is a step of its own (the vehicle types, their payloads and counts — no longer a row above the
map). Sizing's static estimate (the former Overview) shows only after a run, under Results ("Estimate —
Sizing's static model"); a phone gets that estimate and Next: Pricing. Plan:
the one-window workspace (artifact *Simulation Workspace Plan*); next come the drill-downs on selection and
the split of Layout into Highways and Pick and drop points.

**Six steps in one sidebar (owner, 2026-11-26; replaces the seven-step guide above).** The page is one
sidebar on the left (about 300 px) and the map across the rest. The sidebar is two cards, clearly apart:
the **steps** (tinted; always in view, one line each — icon, name, status — and the one **Next**) and the
**detail** (white): the open step's sub-tasks, its sentence while it is not done, and its content — or the
selected item's card, in its simplest form (name, one chip, three numbers; picture and settings under one
**More**). Long lists (points, routes, connections, material flows) sit in folds. The steps read as the
app's step bar, in one symmetric grid — number · name · status · progress dot (green done, amber started, grey
not yet), every dot in one column — under a head (*Steps · 4 of 6 done*, **«** opposite). The open step is
white with a red bar and number; its sub-steps sit nested under it on a leading line, numbered 3.1, 3.2 …,
with the same status and dot columns. Its one sentence of what to do heads the detail card while it is not
done. **Data** takes the map's place, full width,
as a dashboard in the app's own style (the check tiles, owner 2026-11-27: each leads with its scale from fail
to good — the same bands as the sidebar's checks — with the figure on the marker, a one-word grade beside the
check's name (*Good* · *Passes* · *Fails* · *Spare*), the scale's end words under it, and the detail small
below): a one-line head (the verdict and fleet, the checks line, *‹ Back to
the map* and *Full screen*), tabs — **Overview** (the three check tiles and average speed, the run line; then moves hour by
hour across two thirds, where the time went and battery over the run stacked beside it — one card per check; together at most
400px tall) · **Material flows** · **Vehicles** (by type, by vehicle) · **Locations**
(per location, B56.5 clearance — one line per place and reason, with its segment count) · **Battery** ·
**Setup** (assumptions and vehicle data, Sizing's estimate, fallbacks used) — and cards (a title, one line of
context, then the chart or table). The cards fill the height left and charts grow with them; a table is only as tall as its rows,
and a long table or list scrolls inside its card with its header held, never the page. The sample note sits in the page head. Nothing
scrolls at 1280×720 and up with its folds closed. The sidebar lists each step with its icon, name and status, the open step's
sub-tasks one level down on leading lines and its one sentence, and the one **Next** at its foot; **«**
collapses it to an icon rail (names and status on hover; remembered in this browser). The head is the
title and **⋯** only — the validation status button is gone (Flows holds the list; a blocker turns the step
amber). The site drawing is optional, so it is a **Site drawing** button on the map's tool bar (load, scale,
opacity; *‹ Done* returns), not a step. The bar shows only the tools the open step uses — Route in Routes,
Location in Pick & drop locations, Lasso throughout (every tool keeps its key). One name per thing: **pick and
drop locations** — *locations* for short (owner, 2026-11-26; were *points*, and before that stations or
endpoints; the data keeps `points`), **routes** (the **Route** tool, was Path), **Flows** in the steps (Sizing keeps *material flows*).
**Routes and locations in either order:** a route drawn after points joins every unconnected point within
40 ft by a spur, as if the point had been placed after it (`connectLoose`); the sidebar suggests Routes
first, and neither step blocks the other.

| Step | Opens | Status line | Done (green) when |
|---|---|---|---|
| **Pallets & vehicles** — sub-tasks **Pallet sizes**, **Vehicle types** | Step 1's loads with **Confirm payloads** (`simSettings.payloadsConfirmed`: a fingerprint of the loads), then the run's vehicle types with their payloads and counts | *Ready* / *1 to do* | vehicle types set and pallet sizes confirmed (optional when Step 1 has no loads — the run uses each vehicle's own) |
| **Routes** | The map with the **Route** tool armed; the examples while the layout is empty | *None drawn* / *2 loose ends* / *Not all reached* / *12 connected* | routes drawn, no loose ends, every flow has a route |
| **Pick & drop locations** — sub-tasks **From Sizing**, **Chargers & parking** | The station tray on the map; with nothing selected, Chargers & parking (placed against the **suggested count**) and the points list | *Ready* / *1 to do* | every Sizing station placed, and a charger or parking spot for every vehicle plus the suggested chargers |
| **Flows** | Validation (blockers first), then the material flows on the layout — each row: from → to, moves per hour, vehicle, distance on the map | *16 of 16 linked* | every flow linked and no blocker other than chargers |
| **Simulate** | The run on the map | *Not ready* / *Can run* / *Ready* | — (*Ready* when every step above is green) |
| **Data** | The run's data, and Sizing's estimate beside it | the fleet state (*Verified*, *Suggested 7*, …) | — |

- **Station tray (Layout; owner plan, 2026-11-21).** Sizing's stations not on the map yet — every flow's
  origin and destination name — wait as chips at the foot of the map (`StationTray`). Drag a chip onto the
  map to place it where it is released, or press it and then click the map; it snaps like a point (onto a
  route within reach) and takes the Sizing name, so its flows link by it. Its type is suggested from the
  name (*conveyor*, *infeed* → conveyor; else stand) and changed in the inspector after. The tray goes when
  every station is placed; more positions for one name come from the inspector's Copy or Repeat. It
  replaces the *Place on routes* card.
- **Flows on the map** show for the selected station(s) or flow only; the map's **Flows** button shows
  every flow. (They used to be on by default and crossed the whole map.)
- *Suggested chargers* = ⌈Σ over types of fleet × (1 − availability)⌉, at least 1 — the vehicles the
  static charging model has on a charger at once (`suggestedChargers`, `src/calc/fleet.ts`).
- Simulate and Results need a runnable layout; pressed while it is not, they open Connect. A new
  blocker while in them drops back to Flows (where the validation list is). The head's validation status opens Flows. When the next
  stage cannot open, **Next** goes on to Pricing instead (verification is optional), so there is always
  one way forward. Validation's *Place them* (Sizing flows not on the layout) opens Layout.
- **Two cards (owner, 2026-11-22):** the right column is the **checklist** (tinted: the steps, their progress
  and the one Next) and, below it, the **detail** (white: the open step's content, or the drill-down of what
  is selected). Only the detail card scrolls, inside itself; the page never does.
- **Drill-down cards (owner, 2026-11-22 — Flighty-style; artifact *Drill-down Cards*):** what is selected
  opens as a card in the detail card. Top to bottom: **‹ Back** to the step's list (clears the selection;
  Duplicate and Delete beside it), the **name** big with **one status chip** — the card's only colour —
  a line of context, a **picture** where there is one, **three big-number tiles** (dashed tiles are typed
  into in place), then **folds** that open on request, one at a time (opening one closes the other).
  Closed, every card fits the detail card without scrolling at 1280×720 and up; only an opened fold may
  scroll it. While a card is open the checklist drops its one sentence and the sample note is hidden (both
  return with Back). Nothing is removed: every field the inspector had is in a tile or a fold.
  | Card | Chip | Picture | Tiles | Folds |
  |---|---|---|---|---|
  | Station | *Connected* / *Needs a route* | — | moves/h · height (typed) · material flows | Material flows (each as a pick → drop bar with rate and distance; *Add material flow to*) · Settings · Advanced (incl. Repeat) |
  | Rack | *In reach* / *Out of reach* / *Needs a route* | top beam against the lowest reach of the vehicles that work it | long × high · positions · material flows | as Station |
  | Highway | B56.5: *Full speed* / *Slowed* / *Blocked* | its stops along it, in order (`highwayStops`: on the centre line or on a spur) | width (typed) · length · stops; **Add pick / drop point here** arms placing a point | Stops · Settings · Advanced |
  | Route | B56.5 | — | length · lanes · tightest clearance | Settings · Advanced |
  | Material flow | *Routed* / *No route* / *Not on the map* | pick → drop with each end's height | moves/h (typed) · distance on the map · lift | Vehicle (and Unlink) |
  | Object | — | — | width · depth · rotation (typed) | Settings |
  | Charger | *Connected* / *Needs a route* | — | after a run (while the layout matches it): docks/day · charging h/day · wait min/day (`chargerStats`, saved with the last run); before one: placed · suggested | Settings · Advanced |
  | Vehicle (run; while followed) | its state, in the map legend's colour | the leg it is on — empty from where it set off to the pick, or loaded from the pick to the drop — filled as it drives, with distance to go and *arrives in about …* (distance ÷ cruise speed) | battery (amber below the charge threshold, red at the minimum) · moves · working % | So far (where its time went, driven, charge trips, lowest battery) · This order (material flow, raised, waited for a vehicle, under way) |
  When it is not simply driving, one line says why: *Waiting for cb18-4* (head-on on a single lane), *Queued
  for Rack 3*, *Charging · 71% · done about 14:20*, *Needs a charge · no charger free*, *Parked at P1 · no
  orders waiting*. Back on the vehicle card stops following and returns to the fleet. In the Chargers step a selected charger
  opens its card (Back returns to the chargers list).
- **Simulate fits (owner, 2026-11-22):** Simulate's detail card is the fleet (its word when it is not right-sized — *Undersized*, *Oversized*, … — a right-sized fleet says only *✓ 6 is the right size* under its type; was *Right-sized*,
  *Undersized* … — and each type's stepper), the **three checks as one line each** (mark, figure, goal:
  *1 · Orders per hour 55.8 of 56*, *2 · Utilization 92% ≤ 90%*, *3 · Battery · lowest 64% keeps up*) and
  the Assumptions row. A check opens, one at a time, to its detail and its own setting — the target for
  utilization, shift coverage for battery. The full tiles (with average speed) head Data; the sample note
  shows in Data, not Simulate. No scrolling at 1280×720 and up.
- **Right size (owner, 2026-11-22):** after a run the simulation finds, per vehicle type (others held), the
  smallest count that passes all three checks: down from a count that passes, up from one that does not,
  starting at about what the failing check needs (`nextRightSize`, `src/calc/sim/rightSize.ts`; at most 8
  runs; none found up to +20 or on gridlock says so). The fleet card shows the search, then *Right size: N*
  with **Try N** (sets the stepper and reruns) or *✓ N is the right size*.
- **Off-shift rotation (owner, 2026-11-22):** off-shift, a parked vehicle more than 5 pts below its full charge
  (`maxSocPct`) takes the charger of a vehicle at full charge, which moves to a free parking spot (none free:
  no rotation — a direct swap was tried, 2026-11-22, and gridlocks: the two meet head-on on the single-lane
  spurs with nowhere to step aside). Only a full vehicle gives way, so none trade chargers all night.
- **Graded checks (owner, 2026-11-22; `src/calc/sim/grades.ts`):** each check lands in a band — green, amber
  (*tight*: it passes, labelled tight), red (fails); utilization also has blue *spare*. Every scale runs failing
  on the left to good on the right (owner, 2026-11-27): utilization's scale is green up to its target, so
  *spare* colours the grade (blue chip and marker) but has no band of its own.
  | Check | Green | Amber (tight) | Red |
  |---|---|---|---|
  | 1 · Orders | ≤ 0.5 pts short of the demand | ≤ 3 pts short | more, or a growing backlog |
  | 2 · Utilization | at or under the target (*spare* below target − 15 pts) | ≤ 5 pts over | more, or over 100% |
  | 3 · Battery | morning sag ≤ 2 pts, charger wait ≤ 1% | sag ≤ 5, wait ≤ 2%, or within 5 pts of the floor | sag > 5, wait > 2%, or the floor reached |
  Verdict: any red *Falls short*; else *Meets*. An amber check passes everywhere a pass counts — the fleet's word
  stays **Right-sized** (owner, 2026-11-22: one word — *Right-sized*, *Undersized*, *Oversized*; the amber shows in that
  check's colour and marker only), Sizing's Verified (its line says one check has no spare capacity), the right-size search, one fewer
  and Use N. Simulate shows each check's scale (its bands, and a marker where the run landed). **Every scale runs
  the same way (owner, 2026-11-27; was green left, 2026-11-22): red left, green right — further right is better**, and each line shows the figure its scale
  measures, so the marker moves with the number — *1 · Orders 0.4% short* (*3,122 / 3,136* beside it: the run's
  simulated deliveries against the demand; per hour in its fold), *2 · Utilization 92%* (≤ 90%), *3 · Battery drop 0% by morning* (charge lost, in %) (the lowest charge in its fold). When the floor, the chargers'
  queue or nearing the floor set the battery's grade, its line says so in place of *by morning*.
- **Words (owner, 2026-11-22):** a pick → drop move is a **material flow** everywhere a person reads it —
  Sizing, Simulation, help and the deck (code keeps `flow`).
- **Progress (owner, 2026-11-22):** each step's mark is green when done, amber when started, grey when not;
  all green before Simulate means ready to simulate. The guide opens on the first step that is not done.
  The open step shows its sub-tasks and one sentence of what to do (the guide's only prose). Validation's fix buttons open the
  stage that fixes them (a missing charger → Chargers).

> **Status:** being built — engine, data model, page, layout editor and run view done (Milestones 1–4; the run view was pulled forward from Milestone 5 with the proof-of-concept features). Branch `feature/fleet-simulation`; full design in
> `docs/superpowers/specs/2026-11-10-fleet-simulation-design-v2.md`, plan in
> `docs/superpowers/plans/2026-11-10-fleet-simulation.md`. This section states the behaviour
> the branch must deliver; it moves to "shipped" when Milestone 9 is approved.

An optional page (`app/projects/[id]/simulate/`), reached from Sizing, that runs the
**engineer-drawn layout**, the project's **flows** and the library **vehicles** through time and
answers: *does the Step 3 fleet hold the throughput on this layout — and if not, where does it
break?* It is ROM-level validation, not a fleet-manager simulator or a layout design tool. The
step ribbon is unchanged.

- **Nothing is invented.** Routes, points, areas, chargers, parking and objects are drawn by the
  engineer; vehicle figures come only from the vehicle JSON; missing data is flagged and its
  fallback named. No layout → no simulation (Run disabled, no numbers).
- **Layout mode:** optional background drawing (PDF page or image, scaled by two clicks and a
  typed length), points with an equipment type and a role (Pick / Drop / Pick & drop), routes
  with direction and lane type, rounded corners from `turningRadiusFt`, arcs and splines, racking
  and floor-lane areas, fixed objects, and flows created by connecting a Pick point to a Drop
  point. Everything is drawn to true scale in feet.
- **One flow list.** Flows created in Simulate are the same `flows[]` Sizing uses, linked to
  points (`fromPointId`, `toPointId`); a linked flow's distance comes from the layout and is
  read-only in Sizing.
- **ANSI/ITSDF B56.5 clearance:** the swept envelope of the vehicle or payload (whichever is
  wider) is measured against objects and opposing traffic; below the low-speed clearance a
  segment is blocked, between the low- and full-speed clearances its speed is capped below
  1.2 m/s. Clearance values are engineer-editable assumptions.
- **Run mode:** one verdict row per vehicle type — fleet stepper, *Meets / Tight / Falls short /
  Gridlock*, moves/h vs target, wait, busy % — beside "Engine sized N" from the Fleet Engine.
  Demand % and fleet per type are the only on-screen controls; everything else is in a
  right-hand inspector (Summary → Settings → Advanced, every field with a source chip and reset)
  and an Assumptions view.
- **Same formulas, one source:** charging availability, payload/lift gates and the engine cycle
  are imported from `src/calc/fleet.ts`, `src/calc/gates.ts` and `src/calc/flowMetrics.ts`. All
  simulation code lives in `src/calc/sim/` (pure).
- **Reproducible:** same inputs and seed give identical results; playback speed never changes
  them. Gridlock is reported, never hidden.
- **Verdict is utilization-based**, measured against the project's own target utilization
  (Step 3, default 90%): *Meets* needs ≥ 98% of moves delivered and utilization at or under the
  target. B56.5 clearance: 6 in per side below 1.2 m/s, 0.5 m per side at or above, shared
  between two vehicles on a bidirectional segment.
- **Never changes the sized fleet or the ROM price by itself.** A raise-only **Use N in
  pricing** action lets the engineer apply a higher simulated fleet; pricing never drops below
  the Fleet Engine's figure, and every surface labels it "simulated (engine N)".
- **Background drawing** travels in the exported revision file, never in browser storage.
- **Data (built, Milestone 2).** Projects gain optional `simLayout` (points, segments, drawing),
  `simSettings` (fleet per type, demand %, seed, replications, overrides, B56.5 clearance rule) and
  per-flow `fromPointId` / `toPointId` / `distanceSource` / `hourlyProfile` / `batchSize` /
  `priority` — all optional with no defaults, so existing projects load and export unchanged. Each
  vehicle JSON carries a `calc.sim` block (every value `null` until sourced; reverse speed and
  accel/decel from the UVT exports, cross-checked against the cutsheets, 2026-12-11; CB18 overall
  length 10.12 ft = body + 48 in forks) and transfer methods may state an `orientation`. Each
  vehicle's `specs.vehicleWeightLbs` (unit weight without battery, from the cutsheet) shows as
  *Vehicle weight* in the spec sheet's Physical group. The Performance group shows *Speed (reverse)*
  (`calc.sim.reverseSpeedFps`) and *Direction of travel* (`calc.sim.travelDirection`: bi →
  "Fully bi-directional" (either way at full speed), limited → "Limited bi-directional" (either way,
  reverse slower than forward), single → "Single direction" (one way only), unset → "—"). From the
  cutsheets (owner, 2026-12-14): CB18 and M10 limited, ML2 and E7 fully bi-directional; 8HBC40A and
  8TB50A limited, 0.3 m/s reverse (owner — their cutsheets don't say). The cutsheets give no acceleration or deceleration figures.
  Below it, *Pick & drop orientation* (`calc.sim.pickDropOrientation`): forward → "Forward" (body first
  into the pick/drop point), reverse → "Reverse" (load end first), both → "Both", unset → "—". Owner,
  2026-12-14: CB18, 8HBC40A and 8TB50A Reverse; M10, ML2 and E7 Both. Back of card (spec sheet) only.
  Every vehicle's *Max ramp grade* (`specs.maxRampGrade`) is 3% (owner, 2026-12-14: one rated grade for
  the whole current library; was CB18 10%, M10 7%, ML2 5%). The Ramp gate reads it: within → pass, slope
  not given → review, steeper → fail.
  The spec sheet's *Navigation* row shows a readable label for `display.navigationType`: lidar_slam →
  "LiDAR SLAM", natural → "LiDAR natural features", camera → "Camera", laser_triangulation → "Laser
  triangulation (reflectors)", qr → "QR / floor codes", magnetic → "Magnetic tape", hybrid → "Hybrid". All six current vehicles are LiDAR natural features, per their cutsheets.
  How the simulation uses direction of travel is still to be planned.
- **Page (built, Milestone 3).** Sizing's page head has a **Simulate** button that opens
  `/projects/[id]/simulate`. The page keeps the persistent header with Sizing current, a **Back to
  Sizing** link and a **Run** button. Run stays disabled — and the canvas names the next step —
  until the project has routes (*Draw the routes to simulate*), a scale on any loaded drawing
  (*Set the drawing's scale*) and at least one flow the engine would run — linked from a Pick point
  to a Drop point that routes connect, with a vehicle and moves per hour (*Create a flow*). The
  button and the engine share one rule (`flowExclusion` in `src/calc/sim/engine.ts`, read by
  `src/calc/sim/readiness.ts`), so Run never offers a run that simulates nothing. Until the run view
  exists (Milestone 5) Run stays disabled even when ready. Below 700 px the page says *Open on a
  desktop to edit the layout*.
- **Layout editor, first half (built, Milestone 4a).** Toolbar *Select (V) · Points (P) · Routes (R) ·
  Flows (F) · Direction (D)*, Undo/Redo (⌘Z / ⌘⇧Z, many steps; typing in one field is one step).
  - *Drawing card:* load a PDF page (page picker while the file is loaded) or PNG/JPG; *Set scale* =
    click both ends of a known dimension, type its length (ft, or m in metric); what was already
    drawn is rescaled with it. Extents read out. Unscaled drawing → Run waits. The image lives in
    memory and the exported file only; after a reload the card asks to re-select the file (same
    file → its scale is kept).
  - *Points:* palette Stand · Conveyor · Machine · Dock (flow points, with role Pick / Drop /
    Pick & drop) and Charger · Parking (vehicle points), the approved icons and role colours
    (`--sim-pick`, `--sim-drop`). Placed on a route, a point joins it. A point off every route reads
    *Not connected* and is listed in the panel (acceptance 10).
  - *Routes:* click point to point (or onto a route, which splits it with a junction; or empty floor,
    which adds a junction); Esc ends. New routes are two-way, two-lane.
  - *Direction:* click a route to step two-way → one-way → other way → single-lane. Chevrons are
    spaced in screen pixels, legible at every zoom; legend in the corner (acceptance 12).
  - *Flows:* click a Pick point, then a Drop point; anything else is refused with a message
    (acceptance 11). The flow joins the project's `flows[]` with its points linked; moves/h and
    vehicle are set in the panel. Sizing flows not on the layout are listed under *Link to points*,
    with a one-click link when their origin and destination names match a Pick and a Drop point.
  - *Linked flows in Sizing:* distance = route distance on the layout, lift height = pick height +
    drop height; both read-only in Sizing (marked *from layout*) and re-measured on every layout
    edit. **This moves the Sizing fleet, and so the quote, for a flow the engineer links.**
  - The panel (right) edits the selected point (name, equipment, role, transfer height), route
    (direction, lanes) or flow (moves/h, vehicle; *Unlink from points*). Delete removes a point or
    route; on a flow it unlinks it (Sizing keeps the flow). Help (?) opens a Simulate section.
- **Look and features follow the CB18 proof of concept (owner, 2026-11-11),** on TAL fonts and
  tokens, with apple-ui-design as the guiding principle (clarity, deference, one primary action,
  details one click away). The canvas follows the app's light/dark theme (`--scene-*`, `--lane`,
  `--tape` tokens).
  - *Canvas:* aisle lanes in true feet — each route's width is its envelope (the wider of the
    vehicle and the pallet from the Sizing loads) plus the B56.5 full-speed clearance each side; a
    two-way, two-lane route holds two envelopes with one shared clearance between them — with amber floor tape — dashed
    two-way, solid with arrowheads one-way, ticks for single-lane; point tiles with name pills;
    amber dots at intersections; rounded corners where the vehicle turns.
  - *Floating tools:* Select V · Route R · One-way D · Place P · Flow F · Scale S, Undo/Redo; routes
    snap by one rule (`snapDraw`, `src/calc/sim/layoutEdit.ts`) shared by the crosshair, the click
    and a dragged point. **The click lands where the crosshair is drawn**: in the Route and Place
    tools the system cursor is hidden and a + is drawn at the landing spot, snaps included. The
    rule: an existing point within 22 screen px (joined — a ring marks it), else a route within
    12 px (split and joined — a diamond), else open floor — straight (horizontal or vertical from
    the last point) when the cursor is within 12 px of straight or Shift is held, any angle
    otherwise; onto a fixed object's aisle line half a lane off the face so the lane keeps its
    B56.5 clearance (a square marks it; only where a straight line stays straight); lined up with
    any existing point's x or y within 12 px (a dashed guide); else on the grid — whole feet, finer
    as you zoom in (6 in, 3 in, 1 in), so the landing spot is within about 4 px of the cursor.
    Routes are drawn by clicking point to point or by pressing, dragging and releasing; right-click,
    Enter, Esc or a double-click ends the chain. Reaches are real screen pixels at any canvas zoom
    and any page zoom: the canvas converts pointer positions for the app's `html { zoom: 0.8 }`
    (`localPx`, `LayoutCanvas.tsx`). The Place tool uses
    the same rule. Dragging one point (Select) snaps the same way, and dropping it on another point
    joins them (`mergePoints`; flows linked to it follow) with a live length; a Route options bar sets **Bidirectional / One-way** and
    **Two lanes / Single lane** for new routes (one-way routes are stored single-lane); Enter or double-click finishes; hint pill
    and messages on the canvas; Flows / B56.5 / Fit top right.
  - *Side cards:* Drawing & scale · **Place on routes** (superseded 2026-11-21 by Layout's station tray:
    see the stage strip; chargers and parking are the Chargers stage) · Selected · **Ready to run?** (replaced by Validation, 2026-11-12) (red / amber / blue
    checklist: routes, scale, not connected, flows left off, no route, a home per vehicle, chargers).
  - *Flows — from Sizing* table: Sizing distance, distance on the layout, Δ, and the Fleet Engine;
    **Use layout distances** links name-matched flows after a confirmation showing Fleet Engine
    before → after (it moves the quote).
  - *Tabs (owner, 2026-11-16: "data in a tab — Layout · Sim · Data", "on the right side", "no
    redundant info from sim to data"; replaces Run / Edit layout):* the map always fills the left; the
    side panel's tabs are **Layout · Sim · Data**. **Layout** is the editing panel, its own
    **Edit · Flows · Validation** in a smaller row under them. **Sim** plays the run on the map and
    shows the fleet being tested — each type's stepper, coloured green / yellow / red with one word
    (Right-sized, Undersized, Oversized, Gridlock), with Use N in pricing and Reset to engine — and
    under it the **hero summary**, stacked (owner, 2026-11-17): Checks (n of 3 pass), Orders per hour,
    Utilization, Battery, Average speed. **Data** (a wider panel) has the rest: the run's conditions,
    variability, and the charts and tables. Nothing shows in both. Sim and Data share one run and are offered once validation has no red item
    (disabled, with the first blocker as the reason, until then). The Validation button shows on
    Layout.
  - *Route arrows (owner, 2026-11-16):* routes draw the same full arrows as paths — one-way one row,
    two lanes a row each way, one shared lane double-headed.
  - *Head (apple-ui-design pass):* the tabs above; Assumptions; a ⋯ menu holds **Load sample**
    (offered only on a project with no flows, so it can never change a real quote; its flows are
    prefixed `sample-` and removed by "Clear and draw your own") and **Clear layout…**. Back to Sizing
    is a link beside the step label.
  - *Quiet chrome:* icon-only tools (name and key on hover); the hint fades 4 s after a tool change;
    the legend shows only with One-way or the B56.5 overlay; crowded names shorten (C1, P2…) with the
    full name on hover; Place on routes folds to "All N placed ✓"; the flows table shows "On the
    layout" and Δ only when a link would change a distance. Type scale 11 / 13 / 15 / 30, spacing
    4 / 8 / 16 / 24, two shadow levels, targets 36–44 px; stronger tape and lanes in light mode.
- **Second half of the editor:** curves (bend handle, spline), Repeat ×N with names, copy/paste,
  Shift-drag box select, fixed objects (walls, columns), footprints to scale, nodes editable from
  the panel (position x / y in the display unit; a junction can be turned into a pick, drop, charger
  or parking point), the B56.5 overlay with
  callouts and one-click single-lane; undo keeps only what each step changed.
- **Run mode:**
  - *Verdict row* per vehicle type: picture, fleet stepper (stored as `simSettings.fleet`, default the
    Fleet Engine's figure), Meets / Tight / Falls short / Gridlock from a full shift run off-screen,
    moves/h vs target, wait, busy; Engine sized N, Reset to engine; **Check variability** (10 seeds:
    ranges and "met in k/10").
  - *Playback* of the same run: Play/Pause (Space), ×1/×10/×100, Run shift, Run 24 h, Restart, clock,
    state legend with live counts (vehicles travelling / at pick or drop / waiting / charging / idle, and
    orders waiting); Follow a vehicle; labels on/off. Vehicles to true scale with the pallet when loaded,
    a state dot and "id · SOC %"; red halos where vehicles waited; a pulsing ring at a gridlock.
  - *Flows (sidebar, owner 2026-12-07):* each flow's colour, *from → to*, and its moves over the last
    simulated hour vs its rate (a bar; engine `flowPerHour`: this hour's moves plus the previous hour's share
    still in the window, the first hour scaled up after 10 min, *warming* until an hour has run). A
    vehicle's load takes its flow's colour — the flow's Step 3 group colour, else the palette by order
    (`flowColorMap`); with no Step 1 load size the colour outlines the vehicle (no pallet made up). Tap a
    flow to highlight it: its pick-to-drop route is drawn and vehicles on other work dim; tap again to clear.
  - The run drives the layout with corners rounded and the B56.5 rule applied (slowed / blocked);
    the payload from Step 1 loads sets the loaded envelope (`src/calc/sim/runInputs.ts`).
  - *Details (one click):* engine vs simulated per flow, time split, battery, Hour by hour (moves vs
    target, orders waiting), Locations (visits, occupied, max queue, wait), B56.5 effect, Assumptions
    (pace, safety, demand, arrivals, seed; shift from Step 1) with the vehicle data and every
    fallback the engine used.
  - Run details open collapsed with a one-line summary ("4 flows · all within 2% of target");
    variability is a "Met in k/10" chip that opens to the ranges. Assumptions (pace, safety, demand,
    arrivals, seed) are saved with the project (`simSettings`).
  - Nothing in the run changes the sized fleet or the quote by itself (see Milestone 5).
  - *Site traffic (owner, 2026-11-12, option 1; simulation only):* one **Site traffic** percentage
    under Assumptions (Traffic, beside Following gap), 0–50% in 5% steps, default 0. It stands in for
    what the simulation does not draw — forklifts, people, cross traffic — by slowing every vehicle's
    travel speeds (loaded, empty, turning, reversing) by that share; acceleration, braking, lift and
    handling times are unchanged. It is a run input (the result key) and shows in the run's conditions
    line and the Assumptions summary when set. Sizing and the price never see it.
- **Racks (Milestone 7a, owner 2026-11-16/17; sketch agreed first).**
  - *An endpoint:* a rack is one point (type **Rack**, Pick / Drop / Pick & drop like a stand) whose
    position is the middle of its **served face** — where the vehicle stops in the aisle. Flows link
    to the rack as a whole; each move goes to one of its positions. Single-deep only (owner).
  - *Drawing:* Endpoint tool → **Rack**, drag out a rectangle. The long side nearest a path is the
    served side (one click flips it); it joins that path like any endpoint. While dragging — and while
    dragging a selected rack's end handle to make it longer — a label reads **"N long × L high =
    T positions"** and the pallets fill in. Typing a **total** in the rack bar snaps the length to the
    fewest bays that hold at least that many.
  - *Pallet:* confirmed per rack — the simulation vehicles' payload (a Step 1 load), preselected and
    marked with its source; if none is chosen, the rack asks ("Choose the pallet", red until set).
    **Face picked up:** Short or Long (with its length) — the side facing the aisle.
  - *Position size, from those (editable, Reset back):* width = face + 4 in; height = load height +
    5 in beam + 6 in lift-off; depth = the pallet's other side. Bay = pallets per bay × width + 4 in.
    Positions long = bays × pallets per bay; levels set in the bar.
  - *Checks:* the top beam ((levels − 1) × height) above a flow's vehicle reach (`maxLiftHeightFt`)
    refuses that flow (red, reason shown; acceptance 18); no pallet chosen, and a rack drawn shallower
    than its pallet, warn.
  - *In the run:* each move at a rack goes to the next position in turn (levels and bays cycled), adding
    the lift to that level and the travel along the aisle to its bay and back; one vehicle at the rack
    at a time (its zone). Stock and slot policy (FIFO, fill %) and floor lanes come next.
  - *Kept for later:* both sides served by one rack (draw two), rotation other than square, floor lanes.
  - *In the aisle (owner check, 2026-11-17):* a rack drawn beside a path (its face within 12 ft of the
    centre line) has its endpoint **in the aisle**, on the centre line where the vehicle stops, and its
    face set off by the gap (`offsetFt`) — no spur; others queue behind it in the aisle. Further away it
    joins by a spur from its face. Sizing's lift for a rack is its positions' average level height.
  - *Ordered queue (owner, 2026-11-18):* a vehicle never claims — or keeps — a stop in the lane while
    another vehicle is ahead of it on its path before that stop; it follows behind and claims once the
    one ahead has gone past. A stop it held for an earlier route is let go when it re-routes. (Fixes the
    deadlock of two stops in series on one one-way lane: the vehicle bound for the far stop no longer
    holds it while queued behind one working the near stop.) Stops on dead-end spurs keep the spur rule.
    Next: an aisle lock for dead-end and two-way single-lane aisles (one vehicle in, others wait at the
    gate).
- **Example sites (owner, 2026-11-17).** An empty Simulate page offers **Small · Medium · Large** sites
  with racking (2 CB18 · 4 racks; 6 CB18 · 8 racks; 12 CB18 · 16 racks; one rack per one-way aisle,
  a one-way loop round them, docks in and out, chargers and parking; CB18 putaway and retrieval sized
  by the Fleet Engine to that fleet), and the proof-of-concept site; the ⋯ menu offers the same. The small site's run
  agrees with the static count; the medium and large runs find it one short — the case a simulation is
  for. They are offered where a layout starts (owner, 2026-11-22): **Layout › Drawing** reads *or start
  from an example — Small · Medium · Large* while the layout is empty, and the page head's **⋯** offers
  every example at all times (owner, 2026-11-17): on a project with no flows the example loads in place ("Clear and draw your own" removes it); otherwise it opens in a
  **new project** of its own ("Example — medium site"), so this project's layout, flows and quote are
  never touched.
- **Data full screen (owner, 2026-11-17).** The Data tab has a **Full screen** button: the data fills the
  screen (the map steps aside, still playing); the button or Esc brings it back. Where the browser
  refuses full screen, the data still fills the page.
- **Run details, completed (Milestone 5).**
  - *Follow a vehicle* (acceptance 15): its job legs are drawn — dashed empty leg from where it is to
    its pick, solid loaded leg to the drop (from where it is once loaded), rings on both ends; a key
    beside the Follow menu (`jobLegs`, `src/calc/sim/engine.ts`).
  - *Tables with Copy CSV* (acceptance 16): Flows, **Vehicles** (by type, and by vehicle with a
    totals row — moves, moves/h, busy, time split, battery, charge trips) and Locations. Each table's
    CSV is the rows it shows (`DataTable`, `toCsv` in `src/lib/utils/csv.ts`). Per-vehicle moves and
    time add up exactly to the type's (`SimResults.vehicles`). Repositioning at a pick/drop counts
    as "Pick / drop", so time shares add to 100%.
  - *Hour by hour* is drawn with the app's shared chart kit, now `src/components/charts/ChartKit.tsx`
    (moved from `components/rom`, which Simulate may not import): bars for moves delivered, the
    target dashed, the most orders waiting each hour on the right axis.
  - *Example site:* an empty Simulate page on a project with no flows offers **Open the example
    site** on the canvas (the same sample as ⋯ → Load sample).
- **Inspector and Assumptions (built, Milestone 6).**
  - *One field registry* (`src/lib/simFields.ts`) lists every assumption the simulation reads. Each
    entry has a label, unit, group, level (Settings or Advanced) and a one-line help text from
    `SIM_FIELD_HELP` in `src/content/help.ts`. The inspector, the Assumptions view and the
    enumeration test all read it (acceptance 35).
  - *Sources:* `JSON` (the vehicle file), `Step 1` (shift, read-only), `Drawn` (a site fact measured
    onto the layout — a point's transfer height; not an override, never counted), `Default` (the
    simulation's own default, or the engine's fallback when the vehicle file has no value) and
    `Override` (a per-project value changing an assumption). Overrides are stored in one place: vehicle values in `simSettings.overrides`
    (`vehicleId.field`), run assumptions in `simSettings`, the B56.5 rule in `simSettings.clearance`,
    and point and route assumptions on the point or route itself.
  - *Overrides change the simulation only.* The Fleet Engine, Sizing and the quote never read them;
    only "Use N in pricing" moves a quote.
  - *Every field* shows its value and unit, a source chip, a reset (↺) when overridden, and its
    one-line help. An overridden field has a dot. Points and routes with an overridden assumption
    show a dot on the map. **Simulate** shows one row, *Assumptions · 3 changed ›*, under the fleet, that
    opens the Assumptions view (acceptance 36; owner, 2026-11-22: it moved from the page head to the
    step where the run is set up).
  - *Inspector:* a header with the object's name, Duplicate and Delete; a summary card with the few
    numbers that matter (a point: type and role, routes, flows and moves/h, height; a route: length,
    direction, lanes, tightest clearance; an object: size and rotation; a flow: from → to, moves/h,
    distance, vehicle); a **Settings** section (open) and an **Advanced** section (one click, with a
    count of its overrides): handshake time, approach direction as four arrows or "Along route",
    footprint, position; a route's curve and B56.5 card. With nothing selected: the layout's totals
    (points, routes and their length, flows on the layout, objects). Clicking a vehicle type in Run (its picture or name) opens its values: speeds, motion,
    size, charging. Every assumption is within two clicks of its object (acceptance 34).
  - *Assumptions view:* a side drawer (not a modal; Esc closes) with every field grouped Vehicle ·
    Motion · Traffic · Handling · Charging · Demand · Safety · Run. It has a **Changed only** filter
    and **Reset all**. It opens from Simulate's row, from Data's run-setup line (the chip *Assumptions ·
    2 changed*), and focused on a vehicle type from that type's tile. It replaces the inputs that were in Run details › Assumptions; that disclosure keeps the
    vehicle data and the fallbacks used.
  - *Same in Layout and Run.* No modal dialogs except the destructive confirmations (acceptance 37).
  - *Drawing, taken as ideas from a comparable layout tool (owner, 2026-11-11; no vendor code or
    assets):*
    - **Two-way street look.** A two-way, two-lane route is drawn as a street: the aisle band, a
      dashed centre line and one travel path per direction, each with its own arrows, traffic
      keeping right. A two-way single-lane route is one path with arrows alternating both ways; a
      one-way route is one path with arrows one way. When the aisle is too narrow on screen for two
      paths, only the centre line is drawn.
    - **Direction on the aisle.** The selected route shows a badge beside its middle with its
      direction and length; clicking the badge steps two-way → one-way → the other way (key D does
      the same). This replaces the separate One-way tool; lanes (two / single) stay in the panel and
      the Route options.
    - **Stations connect themselves.** With the Place tool, a point placed on open floor within
      40 ft of a route is joined to it by a short two-way, single-lane spur to the nearest spot on
      that route (`placeWithSpur`, `spurTarget`); the dashed preview shows the spur before the
      click. Shift places it without a spur. A click on a route still places the point on it.
    - **Zoom control** (fit, −, %, +) in the canvas corner, in Layout and Run; 100% is 4 px per ft.
    - **Hand tool (H)** pans; holding Space pans in any tool.
    - **Badges:** the selected object shows its size (W × H); the selected route its length.
  - *Vehicle artwork in Run:* each vehicle with a top-down image (`display.topImage` in its JSON —
    ML2, M10, 8TB50A, 8HBC40A, CB18; owner artwork in `public/images/sprites/`, load end facing left)
    is drawn from it at its true length × width and turned to its heading, with the state dot and the
    pallet (when loaded) on top. A vehicle without one (eBase7) keeps the plain outline.
- **Quality-of-life pass on the editor (owner, 2026-11-12; apple-ui-design as the lens, TAL font and
  colours kept).** No feature is removed; things are folded, moved or derived.
  - *Full-height workspace.* Below the page head (one row: title, **Run**, Assumptions, ⋯) the editor
    fills the window: the canvas on the left, one right panel with two tabs, **Layout** and
    **Flows**. The sample banner sits at the top of the panel. The flows table that sat under the
    canvas is the **Flows** tab, as a list: from → to, then vehicle · moves/h · distance (with
    "layout" or "not placed"), and the layout distance with its Δ when a link is pending; the
    Fleet Engine line and **Use layout distances** (with its before → after confirmation) stay at
    its foot. There is no Run tab — Run stays the page head's one red button (one action, asked once).
  - *Selection first.* The Layout tab shows the selected object's inspector at the top. Drawing,
    Place on routes sit below it as folded sections, each with a one-word status (e.g. "Scaled",
    "3 to place"); Place on routes opens by itself while names are left to place.
  - *Compact rows.* Each assumption is one row: label on the left, value on the right with the unit
    inside the box, the reset (↺) beside it when overridden or drawn. The source is a small word
    under the label (JSON · Step 1 · Drawn · Default · Override); an override has the accent dot.
    The one-line help, and the "Not set — fallback" note, move into an ⓘ beside the label (hover or
    focus). Same row in the inspector and the Assumptions drawer.
  - *Colour.* Red (the TAL accent) is for Run and destructive actions only. Selection, the active
    tool, snaps, badges and toggles use a quiet blue (`--sim-sel`), distinct from the Pick blue.
  - *Nothing floats over the drawing but the tools.* The tool hint is a status line under the
    canvas (and each tool's tooltip), not a pill over it. The Flows and B56.5 toggles join the
    zoom control in the canvas corner; the separate Fit button goes (the zoom control's Fit stays).
  - *Navigator.* With nothing selected, the Layout tab shows the layout totals and two short lists —
    Stations (named points, chargers, parking) and Routes (from → to, length) — each row selects its
    object and centres the view on it.
  - *Keyboard.* Arrow keys nudge the selected points or object 1 ft (Shift: 10 ft; one undo step
    per run of nudges); Delete removes the selection; Tab / Shift-Tab steps through the stations,
    selecting and centring each, once the canvas has focus (a click on it). Keys go to the editor only when no field or control has focus.
  - *Validation (owner, 2026-11-12; replaces the step strip and the Ready to run? section).* The
    checks (`readinessChecks`) run live as the layout changes. The page head shows them as one
    button beside Run — **✓ Valid**, or **2 blockers · 3 warnings** — and Run is enabled only while
    nothing is red. The button opens the side panel's **Validation** tab: blockers first, then
    warnings and notes, one row per thing (each loose point is its own row). Clicking a row selects
    what it is about and centres the view on it; a row's fix button picks the tool that fixes it
    (Draw route · Place charger · Link flow · Scale · Open Flows).
  - *Utilization, measured (owner, 2026-11-16).* Busy time (travelling, handling, repositioning,
    waiting in traffic) ÷ the shift's working time not spent charging. Work done off-shift — a backlog
    worked off after hours — counts as busy but adds no capacity (overtime), and a move finished more
    than 30 min after the end of the shift it was ordered in is late (not counted as delivered) — after
    the day's last shift too (2026-11-27; it had counted every off-shift finish late); orders still unfinished at the end scale the busy
    time up in proportion. So a fleet that is too small reads over 100% ("over capacity by X%").
    Colours: **green** at or under the target with no room for one fewer; **amber** "Low — N−1 would
    run at about X%" (one fewer would still be at or under the target); **red** over the target ("over
    target by X pts") or over capacity. Tiles share the width evenly.
  - *Fleet managers (owner, 2026-11-12).* When the vehicles the flows use have different fleet managers
    (`fleetSoftware`), Validation adds an information note naming each; the simulation assumes one
    traffic control for all vehicles (a mixed fleet needs zone interlocks or a coordinating layer). It
    changes nothing in the run.
  - *Where highways connect (owner, 2026-11-16).* Two highways join where their centre lines cross,
    where one's end sits on the other's centre line (a T) or where their ends meet (a corner) — the
    rule `withHighways` routes by. Each highway keeps its own band and outline (owner: "keep highways
    separate"); a **dot** marks each connection (no arrows where two overlap) (`highwayConnections`).
    Highways are straight; a corner is two highways meeting at a dot, and the run rounds it at the
    turning radius. An end joined to
    nothing gets a **red cap**; one that stops within reach of another highway (its half-widths + 6 ft)
    gets an **amber cap** — one click joins them, extending a highway straight along its own line (this
    one's, else the other's that also stops short; else to the nearest spot). Validation warns when the
    highways form separate networks. Fit includes the highways.
  - *The aisle look (owner, 2026-11-16).* A highway is one band at its real width with its direction
    shown by arrows inside it, evenly spaced from end to end (one row one-way; one row per half, keeping
    right, two-way; ⇄ markers on a single-lane two-way). Its derived routes carry no markings of their
    own. A **⇄ badge** in the middle changes its direction in one click (two-way → start → end → end →
    start; all of a multi-selection it belongs to). The band's edge turns amber where B56.5 slows it and
    red where it is blocked. Routes lose their centre tape (kept only as the selection line). **Ctrl-
    (⌘-) click** adds to or takes from the selection like Shift. The Drawing card has an **opacity**
    slider for the background drawing (`background.opacity`, 5–100%).
  - *Lane arrows (owner, 2026-11-16).* Arrows sit on one grid along each lane's axis, so a straight
    highway made of several routes is marked evenly end to end, whatever its junctions; curves are
    spaced along themselves; a short one-way route still shows one.
  - *Run tiles (owner, 2026-11-13).* Left to right: the **Verdict** (hero — the outcome, its three
    checks stacked, what sets the fleet), the fleet tile (photo, stepper, Use N in pricing), **1 · Orders
    per hour**, **2 · Utilization** (⋮: target utilization, simulation only; typical 80–85% for
    opportunity-charged fleets; amber **Low — N−1 would run at about X%** when the same work on one
    vehicle fewer stays at or under the target — an estimate; the one-fewer run decides Oversized), **3 · Battery** (lowest charge in the first shift, the first day and
    the week, and whether it keeps up; ⋮: shift coverage — days a week, shifts a day, shift length,
    simulation only, from Step 1), and **Average speed** across the fleet while moving (feet driven ÷
    seconds moving). Full screen sits with the zoom controls. The verdict run is always a week.
  - *Three sizing checks (owner, 2026-11-13).* A fleet is **right-sized** only if it passes all three;
    the Verdict tile names the outcome and lists them (✓/✗); the tiles carry their number.
    1. **Orders** — 98% of generated moves delivered or under way, and no growing backlog.
    2. **Utilization** — at or under the target. Over the target fails. The target starts at Sizing's
       and is changed on the tile for the simulation only (`simSettings.targetUtilization`).
    3. **Battery keeps up** — judged once the run covers two days (the verdict run is a week). Charge
       may fall from day to day through the working week; it fails only when a vehicle drops below
       the level at which it must charge (lowest level + 10%), when — with off-shift time or days
       off — the fleet is not back by next week's first morning, or when vehicles wait for a free
       charger more than 2% of their staffed time. Round the clock, staying above the charge level is
       the test.
    - **Right-sized at N** (all pass) · **Undersized at N** (any fails; "<check> sets the fleet → about
      M": orders N × demand ÷ moves done, utilization N × needed ÷ target, battery N + 1 — the largest)
      · **Oversized by 1** (one fewer passes all three too — the one-fewer run now runs whenever the
      fleet passes, over the same run length) · Gridlock · Not run. The run's verdict word underneath
      (Sizing's chip, Use N in pricing) is Meets only when all three pass; "Tight" is no longer given.
  - *The staffed day, run length and charging (owner, 2026-11-13).*
    - **Shift length** and **Shifts per day** come from Step 1 and can be changed in Assumptions for
      the simulation only (shown as overrides). Shifts run back to back from midnight; outside the
      staffed hours no orders arrive and the fleet charges. Rates and utilization are per staffed
      hour (off-shift waiting is not idle time).
    - **Days a week** (from Step 1's operating days; Mon–Fri when not set): the days after them each
      week have no orders. The verdict run is a week (a few seconds for the sample); **Run week**
      plays one.
    - **Charging rules:** a vehicle without a mission belongs on a charger — an idle one at parking
      takes a free charger (checked every 10 s); below the charge threshold (lowest level + 10%) a
      vehicle charges and stays on the charger, taking no work, until it reaches the charge-until level
      (+30%); one that must charge and finds every charger taken moves a full, idle vehicle off a charger
      to a free parking spot.
    - **Battery chart** (Run details): each type's average and lowest charge every 5 minutes against
      the charge threshold.
    - **Over-utilized:** when the fleet is too small (moves short of the demand), the Utilization tile
      shows the utilization the work needs — measured utilization × demand ÷ moves done — as its real
      figure (e.g. **249%**, red), labelled "over by 149%", with about how many vehicles would reach the
      target (fleet × needed ÷ target).
  - *Static calc as the baseline; the deciding headline (owner, 2026-11-12).* Run starts from Step 3's
    static calculation — the Fleet Engine's fleet per type — and tests it; the stepper tests other
    counts. One row of 05 Dashboard tiles decides it (it replaces the per-type rows), for all types
    placed, the static calc beside the simulated. The first, wide tile holds each type's photo, name
    and fleet stepper (and Use N in pricing; with several types, each type's verdict chip): **Testing the static calc · 3 vehicles** (or **Testing 4 · Static calc 3**),
    **Utilization** (busy ÷ time not charging, against the static calc's expectation at its fleet and
    the target), **Moves per hour** of those needed, **Battery** (lowest charge, charges, the static
    calc's hours per charge), **Average wait** and the **Verdict**. Each is coloured against its goal
    (utilization at or under target; at least 98% of the moves; lowest charge 30% or more).
    `runHeadline` (src/calc/sim/headline.ts); the static utilization is `staticUtilization` (shared
    with the Step 4 KPI detail).
  - *Path editor (owner, 2026-11-16; supersedes the tool list above where they differ).* Routes and
    aisles are one idea — a **vehicle path** (stored as a highway; nothing new is stored). The tool bar
    is **Path (P) · Endpoint (E) · Lasso (L) · Undo · Redo**.
    - *Path:* drag from one end to the other. Every path end shows as a connection point while the
      tool is on; an end snaps to another path's end, onto another path (along the drawn line), lines
      up with other ends (dashed guide) or lands on the grid. Angles snap to **0°, 45° and 90°**;
      Shift draws any angle. A label shows the length and angle while dragging. A new path is **one
      lane, two-way** at its suggested width; options come after drawing, not before.
    - *Endpoint:* the old Place tool (pick, drop, conveyor, dock, charger, parking, object) —
      unchanged.
    - *Lasso:* a click selects (Ctrl/Shift-click adds); a loop selects several; dragging a selected
      path moves it. Any path end can be dragged without selecting first — it turns in 45° steps
      about the other end (Shift: any angle), and ends that meet there move with it so a corner stays
      joined. A placed endpoint is dragged as before.
    - *Selection bar:* above the selected path(s): direction **⇄ / → / ←** (arrows drawn along the
      path) · **1 lane | 2 lanes** · length · delete. **2 lanes** is two-way with one lane each way;
      **1 lane** is a shared lane (two-way) or one-way. Changing the lane count — here, with the grip or
      in the inspector — sets the suggested width for it; a typed width stays. Changing direction
      (here, D or the inspector) changes only the direction: the lanes and width stay, so stepping
      round comes back as it was (one-way drives one lane). A click on an end, without dragging,
      changes nothing; a corner moves as one or not at all (no end shorter than 2 ft). A **grip** on each long edge of a single
      selected path drags it out to two lanes or in to one.
    - *Marks:* one-way — arrows one way the full length; two-way, two lanes — paired opposite arrows
      with a double centre line (no passing); two-way, one lane — double-headed arrows. The badge on
      the band is gone (the selection bar and D change direction).
    - *Moving between tools:* while drawing a path or placing an endpoint, a **click** (no drag) on
      something already drawn selects it and returns to Lasso; **Enter** returns to Lasso keeping the
      selection; **Esc** returns to Lasso and clears it.
    - *Kept, off the bar:* Scale is started from the Drawing card (S still works); Flow linking from
      the Flows tab's **Link on the map** and a point's **Add flow to…** (F still works); Space or the
      middle button pans (H still works); R still draws a free route; V is Lasso.
  - *Lasso (owner, 2026-11-13; Milestone 7).* **Lasso (L)**: draw a loop; every highway it touches —
    crosses or encloses — is selected; with none, the points inside it; Shift adds to the selection.
    Shift-click a highway adds or removes it (the Shift-drag box is replaced by the loop — path
    editor). Several highways show their **overall length**, how many are
    one-way, their width (or Mixed) and the worst B56.5 status, and change together: direction, lanes,
    width, **Use suggested** (each to its own suggested width); dragging one of them, the arrow keys and
    D move or turn them all; Delete removes them.
  - *Full screen (owner, 2026-11-12).* A button in the page head (beside Assumptions) fills the screen
    with the Simulate page — head, vehicles, the editor or Run, and its windows; Esc or the button
    leaves it. On a desktop only.
  - *Simulation vehicles (owner, 2026-11-12; replaces the vehicle switcher; simulation only).* The
    page head shows the vehicle types the simulation runs — one chip each, with its photo, name and
    **static → simulated** fleet count (e.g. **CB18 AGF · 3 → 4**) — and **+ Vehicle**, in Layout and Run.
    - *+ Vehicle* opens a window of vehicle cards — photo, name, Step 2 compatibility (Compatible ·
      Review required · Not checked), Sizing's vehicles tagged **Sizing**. Red vehicles are shown greyed
      with the requirement they fail and cannot be added. Several can be ticked and added at once.
    - *A type* (click its chip) carries one **payload**: one of Step 1's loads, or **Custom** L × W × H
      (simulation only; Step 1 is not changed). A loaded vehicle's envelope — lanes, corners, B56.5 and
      the run — is the larger of the vehicle and its own payload. The chip's window also shows the
      **static calc** (the Fleet Engine for the flows as simulated) beside the **simulated** count (the
      stepper; Reset to engine), and **Remove**.
    - *Prefill:* with no change made, the types are Sizing's vehicles in the order its flows use them,
      each carrying Step 1's largest load (the widest — the one that sizes the aisles); nothing is stored until a type, payload or flow vehicle is
      changed (`simSettings.vehicles`), so Sizing's changes keep flowing in until then. With no
      vehicle in Sizing the list starts empty — **+ Vehicle** — so the simulation can come first.
    - *Per flow:* the flow inspector's Vehicle lists only the types, starting from Sizing's vehicle
      for the flow ("Sizing: CB18 AGF" when different; `simSettings.flowVehicle`). A flow whose Sizing
      vehicle was removed from the types runs as the first type. A flow with no vehicle in Sizing runs
      as the first type only while no flow has one (simulate first); otherwise it stays out, as in
      Sizing — and choosing one in the inspector gives it its first vehicle in Sizing (it is filled in,
      not overridden). A flow moved to another vehicle takes that vehicle's default transfer method.
      The Flows tab shows each flow's simulation vehicle, tagged *sim only* when it differs.
    - *Sizing → Simulation → Price:* Sizing's flows are never changed. While every flow runs on its
      Sizing vehicle, the run speaks for Sizing (verdict chip, **Use N in pricing**). Otherwise Run
      reads "Simulated vehicles differ from Sizing — the price uses Sizing's", shows the Fleet Engine
      figure for the flows as simulated, saves no verdict and offers no Use N in pricing; "Reset to
      engine" clears only its own vehicles' steppers. A stored switch from the earlier switcher
      (`vehicleAs`) becomes a one-type list. The run's inputs key includes the payloads of the vehicles
      the flows use, once the types are stored; an unused type does not mark a result stale.
  - *Easier flow linking (owner, 2026-11-12).*
    - With the Flow tool, clicking a **Pick** lights up every Drop it can link to and dims the rest;
      clicking a **Drop** first does the same for Picks (the flow still runs Pick → Drop); a **Pick &
      drop** point lights both. A dimmed point says why on hover and on click: *End a flow at a Drop
      point* · *Start a flow at a Pick point* · *Already linked* · *No route — check one-way routes and
      connections* (`flowTargets`, built on `flowRefusal`, the rule the engine and validation use).
    - Hovering a lit point draws the path the flow will take along the routes, with its length.
    - A click links it; **Shift-click** links it and keeps the start, so one Pick can feed several
      Drops in a row. Esc, a right-click, a click on the start again or on empty floor stops.
    - A flow linked with a plain click (the last of a chain, or from "Add flow to…") opens in the
      inspector with **Moves per hour** focused, once; Esc there returns to the canvas.
    - A Pick (or Drop) point's inspector lists **Add flow to…**: every point it can link to, nearest
      first, with the distance — one click creates the flow.
    - Name-matched Sizing flows are linked from the Flows tab (**Use layout distances**, as before).
  - *Highways (Milestone 7, owner, 2026-11-12).* An aisle drawn as one object rather than as
    route lines.
    - *Stored:* only the rectangle — centre, length, width, angle (ft, degrees) — its direction
      (two-way, one-way, the other way) and lanes (two or single, two-way only) in
      `simLayout.highways`.
    - *Derived, never stored* (`withHighways`): its centre line becomes ordinary routes for the
      run, split wherever a point sits on it (a station's spur, a route's end), where another
      highway's centre line crosses it, and at its ends (an existing point at an end is joined). The
      run, distances, validation, flow linking and the snaps all use it the same way as drawn routes.
    - *Drawing:* the **Highway** tool (W) — drag along the aisle from one end to the other; the
      ends snap like routes (points, other highways, lined-up guides; Shift keeps it square). It
      starts at the suggested width. Select it to move it (drag), drag an end to stretch or turn it,
      or type its X, Y, length, width and angle. Delete removes it; arrows nudge it.
    - *Suggested width (ANSI/ITSDF B56.5):* the envelope (the wider of vehicle and payload) plus the
      B56.5 clearance per side at full speed — two lanes: two envelopes and three clearances when
      passing vehicles share the middle one. The inspector shows the working (e.g. "48 in envelope
      + 2 × 19.7 in = 87.4 in") and **Use suggested**. A highway narrower than that runs below
      1.2 m/s (reduced 6 in clearance), and narrower than the reduced width is blocked — shown in
      the inspector and the B56.5 overlay, the same results the run uses.
    - Stations, spurs and routes join a highway like any route. Drawn routes stay for connectors.
  - *One direction (owner, 2026-11-12):* **Sizing → Simulation → Price only.** The simulation reads
    Sizing (flows, vehicles, loads) and never writes back to it; the only way it changes a quote is
    an explicit "Use … in pricing" with its before → after confirmation (D-1).
- **Simulated fleet in pricing (built, Milestone 5; D-1, raise-only).** Quoted numbers can move.
  - *Use N in pricing:* a verdict row offers it only when the stepper value **Meets** and is above
    the Fleet Engine's figure for that type. While it is offered, the run also checks one vehicle
    fewer: if N − 1 also Meets, the row offers *N − 1 also meets* (step down) instead, so the
    applied figure is always the smallest that Meets. Clicking it opens an inline confirmation
    with the pricing fleet and the ROM price before → after (from the same model Step 4, the
    Dashboard and the deck use). Confirming stores `simSettings.appliedFleet[vehicleId] =
    { fleet, key }`.
  - *Pricing:* `fleetSummary` sells `max(engine, applied)` per type (`FleetSettings.appliedFleet`).
    It is never lower than the engine. A raised group carries `engineFleetSold`, and the summary
    carries `totalEngineFleetSold`. The project's fleet settings are built in one place,
    `projectFleetSettings` (`src/lib/fleetModel.ts`), so Sizing, Step 4, the Dashboard and the
    exports all follow.
  - *Labels:* where the sold fleet is shown — the Sizing total, Step 4 fleet math, Dashboard KPI,
    the calculation trail, the PDF and the deck — a raised figure reads **"simulated (engine N)"**,
    and the build-up shows a fourth term, **+k simulated**. That term is a column in the PDF appendix
    and a tile on the deck's sizing slide, so every build-up still adds up. The binding constraint
    reads *Fleet Simulation (applied)* (`binding: 'simulation'`). If the engine later sizes as many
    or more, raise-only pricing uses the engine figure, and the applied entry reads *engine now sizes
    M — applied N not used* with Clear.
  - *Back to engine* (in the verdict row and on Sizing) clears it, and every figure returns exactly.
  - *Stale:* the key is a hash of the run's inputs (`simInputsKey`: layout, the flows linked to it and
    the vehicle data they use, loads, shift, target utilization, run assumptions, B56.5 rule; not the
    stepper, and not flows the run ignores). When they change, the
    applied fleet reads *stale — re-run* in Simulate and on Sizing, and pricing keeps using it. A
    completed run that Meets at the applied figure refreshes the key.
  - *One fleet figure (owner, 2026-11-18; replaces the Sizing verdict chip):* each completed
    full-shift run stores `simSettings.lastRun` (`key`, and per type `fleet` and `verdict`) only when
    it changed. Sizing's total carries one state, derived per vehicle type by `fleetCheck`
    (`src/calc/sim/verification.ts`) and summed by `fleetCheckSummary`:
    - **Estimated** — no run for the type; its inputs changed since (*layout changed — verify again*);
      the last run was too short to judge; or it failed with *fewer* vehicles than the static count
      (which says nothing about the static count);
    - **Verified** — the last run met all three checks at or below the static count (the detail
      names the count run when it was fewer), or a raised count is applied and current;
    - **Suggested N** — the last run met at N above the static count, not yet applied. **Use N** is
      offered only once one fewer has been run and does not meet (`lastRun.types[id].smallest`,
      written by Simulation's one-fewer check) — otherwise the row asks to confirm on Simulation, so
      Sizing never raises the quote further than needed (raise-only, as above);
    - **Not verified** — the last run fell short or gridlocked at or above the static count
      (orange; red for gridlock).
    An applied count the static calc has since caught up with is unused (raise-only) and Sizing
    offers **Clear applied N**.
    The headline shows the worst of the types (Not verified → Suggested → Estimated → Verified).
    Sizing's build-up gains a fourth section, **04 Verification**: one row per type with the static
    count, the state and its action (Use N / Back to static), and **Verify fleet size**, which opens
    the page. The page head's *Simulate* button is gone; the page is titled **Fleet size
    verification**. The run view keeps its
    inputs stable across storage refreshes, so saving a result or refocusing the window does not
    restart the run.

---

### Later revisions — simulation (owner, 2026-12-08; not built)

Agreed direction, parked for a later revision. Nothing here changes a figure the tool quotes today.

**Simpler path (Sizing → verdict in about 8 actions, no feature removed):**
1. *Optional* on 04 Simulation in the ribbon.
2. Pallet sizes confirm themselves when Step 1's loads are unchanged (a chip, not a step).
3. Sizing's lift height filled from Step 1's pick/drop heights (still editable).
4. Simulate's Flows list shows only flows falling short; *Show all* opens the rest.
5. After a run, one red **Use N in Pricing** on the fleet card.
6. **Verify** — one click runs a week off-screen and shows the verdict; playback becomes **Watch**.
7. Six sidebar steps become three — **Layout → Verify → Results**; Pallets & vehicles a head chip,
   the Flows check inline.
8. Flow problems on the map (an unlinked station's chip turns red where it sits).
9. **Use layout distances** sends measured distances back to Sizing (one source for distance).
10. Sizing's Charging and Buffer fold to one line each ("+1 for charging"), open to edit.
11. Drawing-first layout: aisles traced over the scaled site drawing, stations dropped along them.
12. An Example Project with a finished layout.
13. ? → Walkthrough starts at the open step.

**"Here's why" after Verify:** jump-to-moment links — busiest hour, longest queue, gridlock, lowest
battery — each fast-forwarding the same seeded run to that time and place, in 2D or 3D.

**3D view:** an optional 2D/3D switch on the Run map; 2D stays the working view. Built from the data
(vehicle JSON sizes and lift height, Step 1 loads, rack levels and bays); three.js loaded only when
3D opens; one instanced draw per part (10–25 draw calls whatever the fleet); per frame only vehicle
matrices; labels as HTML in Toyota Type; WebGL missing → 2D. Real vehicle models later as compressed
glTF (`display.model` in the vehicle JSON, scaled to its sizes, LODs, moving mast/forks), with the
dimension-built model as the fallback. Rack stock drawn at a fixed fill (not simulated). A presentation
mode: panels hidden, an auto-tour of the key moments. Prototype: artifact *Fleet Sim 3D*.

**Exports (all in the browser):** in this order —
1. Deck: a verdict slide (fleet, the three checks on their scales, moves/h vs target) and a layout
   slide (map + 3D still); detail in the appendix.
2. Save image (2D or 3D, high resolution).
3. Video clip of playback (`MediaRecorder`; .webm, .mp4 where supported).
5. Interactive 3D file (.html, offline, about 1 MB: engine + layout + viewer).

## Step 05 — ROM Pricing (was Step 4 — ROM Configuration)

The app shows this step as **ROM Pricing** and the last one as **Presentation** (owner, 2026-12-23); elsewhere in this
spec *Pricing* means this step.

> **2026-11-18:** now ribbon step **05** at `step5`, and it gains the Dashboard's financial tiles
> and the two economic inputs only the drivers rail could edit (maintenance %, service life) —
> see *Workflow — seven steps*.

### Investment summary (2026-12-10 — supersedes the ledger, Adders and Accessories notes below)

**Layout (2026-12-10 revision):** the summary is **one table** with fixed columns — *Item · Qty ·
Unit price · Amount · remove*. Each bucket is a tinted header row spanning the table with its
subtotal in the Amount column. Software and Professional services list their **scope** as plain lines
with no qty and no amount (owner, 2026-12-21: the bucket's total says it; *Included* on every line did
not) — Professional services: integration and commissioning, project management, start-up support,
operator training; Software: the fleet manager and, when the WMS question is Yes, the WMS connection.
The scope shows before the bucket is priced too. Selected options carry a **× remove** button (sets the
quantity to 0). Until a bucket's questions are answered its header carries a **+ Inputs for pricing**
button in the Amount column, where its price will appear, and names the answers still missing
(*Needs: Pick/drop locations, …*, from `pricingGate`). Qty is a plain number (no pill).

**Total first (2026-12-21).** *Total investment* sits top right of the header in large type (the low–high
range, compact: *$1.81M – $1.88M*), or *After … is configured* while a bucket is unpriced; the details
(prepared, fleet, *Budgetary*, inputs) run as one line under the project name. Once everything is
priced, a **cost bar** under the header shows where the money goes: one segment per bucket sized by its
midpoint, Software and Professional services hatched (the only parts with a ± range), with a legend
of each bucket's figure. The old table-foot recap (each subtotal again, then the total) is gone.

**Blank sheet (2026-12-22).** With no vehicle on a flow the same sheet shows, not filled in: every bucket and
its scope lines, *—* for amounts, *Add a vehicle to start* for the total, and **Add a vehicle** (to Sizing) as
the one red button. Inputs for pricing and options can already be answered.

**How scores and tiers work (2026-12-22).** A fold-out under the tier scales says it in four lines (answers add
points, points set the tier, the tier sets the price, Review) and lists the most points each question can add,
read from the question list (`maxScore`). Until an axis has its required answers its scale marks no tier and
its score reads *N so far*.

**What drives complexity (2026-12-21).** A separate card under the quote (its own section, not part of
the quote) lists every scoring answer
once — *Driver · Software · Professional services* — the question, what was picked (a band, an option),
and the points it adds to each axis, heaviest first, closed by each axis's score and tier
(`src/lib/complexityDrivers.ts`, read from the same tier results the quote prices with). Above the
table sit two **tier scales**, Software and Professional services — the same graphic as the configure
dialog (`TierScale`): Tier 1 / 2 / 3 with their point ranges and prices, then the Review zone, the
current tier marked with the score. Side by side; stacked when the card is narrow. On narrow widths
the Unit price column hides. Complexity tiers are named **Tier 1 / Tier 2 / Tier 3** everywhere
(formerly Light / Standard / Complex). *Additional <vehicle>* options price hardware only.

Step 05 reads as the **investment summary of a quote**: one white document, not a dashboard, using the
workspace, capped at about 1,100px and centred like a printed quote page (narrower
screens use the full width).

- **Header:** *Investment summary*, the project name, and a details block (prepared date, fleet
  size, *Budgetary*, inputs confirmed `n of m`). **One tier per bucket for the
  whole fleet** (2026-12-10): the tier is a property of the site's integration, never of the
  vehicle type, so a single-type and a mixed fleet price the same way. Each bucket's question
  pop-up (*Edit answers*) carries a small **Priced at** drop-down in its top corner, beside Close:
  *Score (Tier n)* follows the answers, or *Tier 1/2/3, manual* (saved as `romTierOverrides`; no
  reason field). A manually set tier shows a *Set manually* chip beside the bucket's tier on
  the summary.
- **Summary / Detailed** (owner, 2026-12-25), a toggle above the card: *Summary* (opens first) shows the section totals and
  the lines with a price (vehicles, options); *Detailed* adds the sub-items under each. Amounts are the same in both.
- **Four sections**, each a header with its amount, then its items **one per line**. What a section or vehicle
  covers is an indented sub-item, by name only; it rolls up into the amount above it:
  - **Hardware** — one line per assigned vehicle type, Qty = units, its *set price*; its parts
    are its sub-items.
  - **Software** (owner, 2026-12-25) — *Fleet management license* (when the fleet runs BlueBotics ANT), *T-One
    license* (when a vehicle runs on it) and *Configuration*, nothing more. Names only: **one amount** for the
    bucket, its tiered range plus the licenses at their set price. Shows the complexity tier as the three-step scale with its name
    (▮▮▯ *Tier 2 complexity*) and an **Edit answers** link (the configure card).
  - **Professional services** — Integration and commissioning (*All n vehicles*), Project
    management, Start-up support, Operator training. Every item **Qty 1**; one amount; tier scale
    and *Edit answers* as Software.
  - **Options** — only what has been added, each with a **Qty** pill like every other line, its unit
    price where it has one (*/ yr* for remote support and T-One updates) and its set price. **+ Add
    option** opens a pop-up listing every option with how it prices and its pills, **None** first and
    selected by default; picking a pill adds, changes or removes it (see *ROM options* below). Until an option is added, **+ Add option** is the red button in the Amount
    column, the same place and colour as *+ Inputs for pricing*; once one is added the options total
    takes that spot and *+ Add option* sits beside the header, like *Edit answers*.
- **Totals block** (bottom right): Hardware, Software and services, Options, then **Total
  investment** as a range. Footnote: budgetary estimate from TAL standard options; final pricing
  follows a site survey.
- **Actions carry icons:** *Edit answers* (pencil) and *Add option* (plus).
- **Not configured:** a Software / Professional services bucket whose questions are unanswered
  shows an **+ Inputs for pricing** button where its amount would be, and the total reads *Total after Software
  and Professional services are configured* (no separate banner, pills or chips).

**Set prices vs ranges.** Hardware, Licenses and Options are **set prices** (no band). Only Software and
Professional services carry the ROM band (`romBand`, ±15% since 2026-12-21, widened on the high side by
unanswered inputs), each banded and rounded to $5,000 on its own; the licenses are then added to Software
unbanded. The total range = Hardware + Options + Software +
Professional services. **Output moves:** the total range is narrower than before, which banded the
whole sum.

**ROM options** (`content/pricing/rom-options.json`, schema 3, calibration 2026-12-21). A short,
fixed list — the configure-to-order menu for a ROM; anything else is flagged for the formal quote.
Each option prices by its `kind` (`src/calc/romOptions.ts`, pure); none is scored, tiered or banded.
**vehicleQty** = the sized fleet + any *Additional* vehicles picked here; every per-vehicle option and
license follows it.

| Option | Pills (after *None*) | Priced | Quote line |
|---|---|---|---|
| Extended warranty | 2, 3, 4, 5 yr | vehicle MSRP × term rate (2.5 / 3.5 / 4.5 / 5.5%) × vehicleQty; parts only | *Extended warranty (N years)* |
| Remote support | +1 … +4 yr (year 1 included) | max(1,000 × vehicleQty, 6,000) × additional years | *Remote support (N additional years)* |
| T-One updates & L4 support | read-only: follows Remote support's years; shown only when the fleet carries T-One | 20% × T-One license (5,100) × T-One vehicles × years | *T-One updates & L4 support (N additional years)* |
| Go-Live extra shift coverage | 7, 14, 21, 28 days | (days + 2 travel days) × 1,920 + 750 flight | *Go-Live extra shift coverage – one additional resource on site (X days)* |
| Additional *vehicle* | Qty 1–5, one row per vehicle type | that vehicle's Total Hardware Price | *Additional ML2* |
| Additional training | Qty 1–5 | class price × qty (6,000 placeholder) | *Additional training* |

**Licenses** (`global-assumptions.json` → `licenses`): ANT Server 15,000 once per site (a project is one
site) when any vehicle runs BlueBotics ANT; T-One 5,100 × the T-One vehicles (`display.tOne`), including
additional ones. T-Suite / Maestro licensing is not priced yet (no Price List entries in the tool).

**MSRP and Total Hardware Price** (owner, 2026-12-21; both stripped from public vehicle data). Each
vehicle has an **MSRP** (`calc.msrp`) and a list of **hardware parts** priced on top of it
(`calc.hardwareParts`). **Total Hardware Price = MSRP + battery + vehicle charging + charger + forks +
camera, as applicable** — derived (`vehicleUnitPrice`), never stored. It is the Hardware line's unit
price and an *Additional* vehicle's price; the **extended warranty is on MSRP alone**. A part is either
priced on top (`usd`), already in the MSRP (`inMsrp`, listed so the quote says so), or still to come
(`usd: null`: counted 0). A vehicle without an MSRP is not priced.

| Vehicle | MSRP | On top of MSRP | Total Hardware Price |
|---|---|---|---|
| 8TB50A | 77,000 | battery 8,351 · vehicle charging 4,450 · charger 4,083 | 93,884 |
| 8HBC40A | 87,000 (incl. forks) | battery 8,351 · vehicle charging 4,450 · charger 4,083 | 103,884 |
| CB18 | 200,000 | battery 28,000 · vehicle charging 3,755 · charger 6,982 · forks 7,269 · camera 8,121 | 254,127 |
| M10 | 50,000 (incl. battery, vehicle charging) | charger 1,012 | 51,012 |
| ML2 | 112,500 (incl. battery, vehicle charging) | charger 1,012 | 113,512 (topper **open**) |
| E7 | 82,500 (placeholder, old midpoint) | not yet supplied | 82,500 |

On the quote each vehicle row carries **one** price — its Total Hardware Price as the Unit price, × qty in
Amount — and what it covers sits on indented lines under it: **Chassis** first (naming any parts
its MSRP includes: *Chassis, incl. battery and vehicle charging*), then battery, vehicle charging, charger, forks, camera,
**all by name only** (owner, 2026-12-25); they roll up into the vehicle's one price. **MSRP is never shown** (owner, 2026-12-25): the spec
sheet and compare view show *Total hardware price* only, and the warranty option names no rate. It stays the
extended warranty's basis in the calculation. Anything beyond the parts (e.g. an ML2 topper) is a
standard option priced on its own, or, when no standard option covers it, a review item for TAL
engineering.

Removed 2026-12-21: *24-hour go-live support* (replaced by Go-Live extra shift coverage) and the ML2's
*Conveyor interface equipment* accessory — with it the vehicle `accessories` field. **Open:** every ML2
will need a topper adder once topper sell prices are set; the warranty's operating-hour cap per term.

Selections persist as **`romOptions`** (`{ [optionId]: qty, years or days }`; additional vehicles keyed
`additionalVehicle:<vehicleId>`), replacing `romSellPriceSelectedAdderIds` and
`romSellPriceSelectedAccessoryIds`. On load, old selections migrate: 2-yr / 3-yr warranty →
Extended warranty 2 / 3 years; Enhanced remote support → Remote support +1 year (two years in all);
Extended training → Additional training 1; 2nd-shift and 24x7 support have no equivalent and are
dropped. A stored pick that is not one of the option's pills (e.g. a saved *24-hour go-live support*
or *Conveyor interface equipment*) prices nothing. A *Remote support* saved before 2026-12-21 meant
total years (2–5); it now reads as additional years (a saved 2–4 prices one year more than intended,
5 drops).

The internal sell-price build-up — Hardware + Integration + Software + Adders — distinct
from the customer-facing ROM economics on the Dashboard (`src/calc/rom.ts`, CAPEX/OPEX/
payback). Lives in `src/calc/sellPriceRom.ts` (per-vehicle) + `src/calc/fleetSellPrice.ts`
(fleet-wide aggregate) to avoid both a name collision with `rom.ts` and, per the
2026-09-09 owner correction below, a double-counting bug.

**Quotation layout (2026-09-10 redesign).** The page reads as a quote, not a receipt.
`RomFleetSellPrice.tsx` is a thin orchestrator over three stacked surfaces:

1. **`RomQuotation.tsx`** — four priced categories, each a header row carrying its subtotal
   with sub-lines indented beneath: **Hardware** (itemized per assigned vehicle type,
   `name × qty`), **Software** (one fleet-wide line), **Professional services** (one
   fleet-wide line, rendered with a descriptive "includes" list — Integration ·
   Commissioning · Startup support · Project management — and a note when it's shared
   across a fleet-manager platform), and **Adders** (the selected options, itemized).
   Closed by **Total project investment** — the figure with its ±band inline
   (2026-11-03: e.g. "$2,271,200 ±20%", asymmetric once Step 1 gaps have widened the
   high side) — then the budgetary range as the one supporting stat, with per-unit
   blended folded into a small trailing line rather than a stat of its own.
   *Professional services is ONE dollar figure* (`integrationBasePrice` × the tier multiplier,
   charged once per platform) — the four items are descriptive scope, not separately
   priced lines, so that single number must be sized to cover all four when real pricing
   lands.
2. **`RomPriceDrivers.tsx`** — one card holding everything that MOVES that total, in two
   columns: **How it scored** (the plain-English complexity axes, see below) beside
   **Options** (the adder checklist feeding the Adders category; each applies once to the
   project total, never per vehicle), with the per-vehicle tier overrides in a disclosure
   underneath. Scoring and options were separate cards until 2026-09-11, which buried the
   relationship — the quotation is the output, these are the two inputs that change it
   (tiers multiply, options add). The quotation itself deliberately carries no controls, so
   it stays clean enough to screenshot.

The per-chassis `VehicleSellPriceBlock` was **deleted** in this redesign: it repeated the
identical complexity breakdown once per vehicle type, which is noise in a mixed-chassis
fleet (see the complexity note below for why the breakdown is genuinely fleet-wide).

- **Hardware** = `vehicle Total Hardware Price × qty` — qty only, no complexity score, no
  commissioning. (2026-09-09: commissioning and Integration are the same cost bucket per the
  owner — there is no separate `baseCommissioningPerUnit`; bring-up/install cost lives
  entirely inside the Professional services base price below.)
- **Integration** and **Software** are scored independently by one shared generic tier
  scorer (`src/calc/scoreTier.ts`) against two point tables in
  `content/pricing/global-assumptions.json` (`integrationScoring` / `softwareScoring`), then
  `basePrice × multiplier[tier]`. **Base prices are global** (2026-12-21, `global-assumptions.json`):
  Professional services 90,000 × 1.0 / 1.8 / 3.0 (90K / 162K / 270K); Software 6,800 × 1.0 / 5.0 / 7.5
  (6.8K / 34K / 51K) — no longer per vehicle (`romInputs` removed). Licenses are not part of
  Software. Integration's base price includes commissioning. The tier is
  ONE per axis for the whole fleet, scored from the site's answers alone — vehicle minimum
  tiers (`integrationFloor`/`softwareFloor`) were removed 2026-12-10. An engineer can set
  either axis's tier by hand (`romTierOverrides`; legacy per-vehicle
  `romSellPriceOverrides` migrate on load to the highest tier set per axis).
- **Integration is charged once per shared fleet-manager platform, not once per vehicle
  type (2026-09-10, owner rule).** Lines are grouped by `Vehicle.display.fleetSoftware`
  (e.g. `"BlueBotics ANT"` — every vehicle in the library today ships this same platform);
  each platform group is charged exactly once, using its **highest-dollar-amount** line's
  own `integrationSellTotal` (ties broken by the higher complexity tier) — matching the goal
  of reflecting **total project cost**, not a complexity proxy — the other vehicles in that
  group ride along without a separate Integration charge. A fleet mixing platforms pays once
  **per** platform group, never shared across groups. Implemented in `aggregateFleetSellPrice`
  (`src/calc/fleetSellPrice.ts`, `integrationByPlatform` on the result) and surfaced in the
  quotation as a note under the Professional services category ("… runs the whole fleet —
  standing it up is one job, so professional services is charged once, not per vehicle
  type"). **Software is unaffected — still summed per vehicle type** in the math (software
  integration can differ by vehicle role even on a shared fleet-manager platform), though
  the quotation presents that sum as a single fleet-wide Software line.
- **Adders** — a flat, project-level checklist from `content/pricing/adders.json`
  (`romSellPriceSelectedAdderIds`, shared across the project's vehicles). **Fixed
  2026-09-09:** adders used to be added to the per-vehicle `computeSellPriceRom` call,
  so a selected adder was silently multiplied by however many vehicle types were in the
  fleet. They are now summed exactly once by `aggregateFleetSellPrice`
  (`src/calc/fleetSellPrice.ts`), in the **Fleet total** section only.
- **Total project investment** = Σ every vehicle's Hardware + Σ (once-per-platform-group)
  Professional services + Σ every vehicle's Software + Adders (once) → a **ROM band**
  (`romBand.low`/`.high` in the assumptions file, symmetric ±15% as of 2026-12-21 —
  ±20% from 2026-11-03, −10%/+25% before) applied ONCE on that
  fleet-wide sum — not summed from each vehicle's own rounded band, which would compound
  rounding error — rounded to the nearest `rounding` ($5,000 today), and shown as the
  **budgetary range** under the total.

**Unanswered inputs widen the range (2026-09-11).** An unanswered complexity input scores
ZERO points, which is indistinguishable from "this site is simple" — so a thin intake would
otherwise quote like the easiest possible project, and the error always lands in the
**under-pricing** direction. Rather than make fields required (`ARCHITECTURE.md`: no
required fields to advance), the uncertainty is priced and disclosed:

- `pricingInputConfidence(project)` (`src/lib/romComplexityFromProject.ts`) reports
  `answered / total` plus the display labels of what's missing, across the **7 pricing
  inputs whose unanswered state is actually detectable**: WMS integration, storage
  tracking, barcode scanning, ramps, AGV/AMR experience, facility size, pick/drop
  locations. It deliberately **excludes** the array-valued inputs that also score points
  (`sharedTrafficTypes`, `interlocks`, `unitLoadTypes`) — each defaults to `[]`, so empty
  is ambiguous between "answered: none apply" and "never asked", and counting them would
  report confident projects as incomplete.
- `aggregateFleetSellPrice` takes that count and widens the **high side only**, by
  `unknownInputPenalty.highPctPerUnknown` per unknown, capped at `maxHighPct`
  (placeholder: +5% each, capped at +60%). The widening is one-sided **by design** — an
  unknown can only mean MORE complexity than the zero-points default already assumed,
  never less, so the floor never moves. `bandHighPct` and `unknownInputCount` are returned
  on `FleetSellPriceTotal` so the UI can say why the range is wide.
- The quotation shows it tersely: a compact confidence strip (*"3 of 7 pricing inputs
  confirmed"*, followed by a **Configure** button for each section that still has questions — see
  *Configure rows* below; it never points back to Step 1) and
  a *"widened for N unknowns"* note on the budgetary range. **The intake forms
  deliberately carry no extra copy about this** — the consequence lives in the pricing
  step, where it's actionable, rather than cluttering the forms.
- Because the Dashboard reads the same resolver (`src/lib/fleetModel.ts`), its ROM CAPEX
  range, Payback, and TCO widen in step — the two surfaces cannot disagree.
- Answering an input **tightens the range without moving the total** unless the answer
  actually adds complexity: answering "no" to barcode scanning takes the sample fleet from
  4 unknowns ($2,310,000 – $3,725,000) to 3 ($2,310,000 – $3,595,000), total unchanged at
  $2,568,700.

**Complexity, in plain English** (`RomPriceDrivers.tsx`, 2026-09-10). Both axes score
from project-level answers plus the program's total fleet size — **nothing
vehicle-specific goes into the scoring** — so the breakdown is ONE fleet-wide result, not
the same list repeated per chassis. `resolveFleetComplexityBaseline`
(`src/lib/romSellPriceLine.ts`) returns that unfloored baseline. Each axis renders a named
tier (**Straightforward / Standard / Complex**, `tierName` in
`src/lib/romComplexityLabels.ts`) with the numeral alongside ("Standard · 2 of 3") and the multiplier applied; what drove it is
read off the matrix's scoring rows (no separate driver sentence — owner, 2026-12-10). The point
math (score, thresholds, per-trigger points, not-triggered list) sits behind a **Show
scoring detail** toggle for anyone auditing the number. A vehicle only diverges from the
baseline when its own floor raises it or an engineer overrides it — those cases are called
out by name ("CB18 AGF — professional services priced Complex (overridden)"), and the
per-vehicle tier controls live behind an **Adjust tiers per vehicle** toggle, each axis
carrying its own independent reason field.

**Complexity inputs** (`src/calc/complexityInputs.ts`, `ComplexityAnswers`) map from the
questionnaire/project schema — see `docs/CHANGELOG.md` (2026-09-09) for the full field
mapping. Two point-table axes were dropped by explicit owner decision (not silently):
per-door/elevator counting and multi-site scoring — neither field exists in the
questionnaire and none will be added. Three fields (`storageTrackingRequired`,
`hasAgvExperience`, `pickDropLocationCount`) had no schema field at all until **2026-09-10**,
when they became real, optional fields on the Step 1 intake form (§09 Integration,
`ApplicationForm.tsx`). Every optional input defaults to false/0 when unanswered — see
"Unanswered inputs widen the range" above for why that default is dangerous and how
`pricingInputConfidence` + the band widening compensate for it. Answering them is **never
required to advance** — no required fields to advance between steps (`ARCHITECTURE.md`).
(The earlier standalone "complexity may be understated" banner was replaced 2026-09-11 by
the quotation's confidence strip, which covers 7 inputs rather than 3 and ties them to the
range.)

**ALL dollar values and multipliers are placeholders** pending real pricing from the
business owner — tagged `_placeholder`/`_placeholderWarning` in the JSON content and vehicle
deltas, and shown as a standing banner in the UI/PPTX ("ROM — budgetary estimate, placeholder
pricing").

Vehicle JSON: pricing reads only `calc.msrp`; the per-vehicle `romInputs` block and the
`calc.priceRange` min/max were removed 2026-12-21. A vehicle without an MSRP is excluded from the
sell-price UI/PPTX line with a "pricing not configured" state rather than crashing.

---

## Dashboard — retired 2026-11-18 (content moved; reference)

> **2026-11-18 (owner):** the Dashboard step is retired. Its financial tiles move to **05 Pricing**,
> its operations tiles to **04 Simulation**, *Requirements met* to **02 Vehicle library**, the export
> bar to **06 Export**; the **scenario drivers are removed**. The tile behaviour below still
> describes those tiles in their new homes; the driver rail, Baseline / Scenario toggle and delta
> chips no longer apply. See *Workflow — seven steps*.

Customer-facing summary fed by the Fleet Engine `FleetSummary`. Rebuilt (2026-06-22) as an
interactive **bento dashboard**: a sticky left **driver rail** (`RomDrivers`) edits in-memory
what-if overrides (**throughput boost %**, operators, shifts, labor $, maintenance %,
buffer %, service life); a Baseline/Scenario toggle recomputes the whole dashboard live via
`computeFleetModel` (`src/lib/scenario.ts` — `applyDrivers`/`scenarioKpis`/`diffKpis`, pure,
in-memory; "Apply to baseline" persists). The **throughput boost** driver is not a project
scalar — `applyDrivers` scales every flow's moves/hr by `(1 + pct)` so the recompute sizes the
fleet up to the higher demand ("what if volume grows X%?"). Charts are themed **Recharts**
(payback, TCO, utilization, CAPEX, SoC, with tooltips/crosshairs/annotations); duty-cycle,
charging and the flow map stay bespoke. Pure series builders are unchanged, so **PPTX/Excel
exports are unaffected**. Any bento tile can be **expanded to a full-screen overlay** (maximize
icon in the tile header; Esc or backdrop click closes) for a closer look at a chart or table.

**Top summary (2026-06-23 redesign, T-Hive-inspired, TAL-formatted):** two **hero boxes** —
**Financials** (headline ROM CAPEX + net benefit, payback, labor offset, OPEX, TCO, cost/move)
and **Fleet & flow** (headline total fleet + types, flows, throughput) — each
combining like-items into one cohesive box with the headline figure large (red on the figures,
no red rules); hover any metric for its `kpiDetails` breakdown. The **Energy / day** tile
and the energy model behind it were retired 2026-10-04 (owner decision) — see **Annual OPEX** below.
No surface prints a kWh or an energy cost. In **scenario** mode each tile
shows a larger **delta chip colored by benefit** — green when the change helps, red when it
hurts (per-metric desirable direction). Below, a **gauge strip** (`RomGauge`, SVG 270° arc with
a hover definition): Utilization · Availability · Charging · **Redundancy** (the resilience
metric, renamed) — availability/charging weighted across the fleet from the charging series.

**Step 4 ledger (2026-10-09, refined 2026-10-10, collapse default fixed 2026-11-02).**
`01 Project investment` leads with the total, then four sections on one spine —
Hardware · Software · Professional services · Adders — each stating its **share
of the quote** (rounded whole; `<1%` rather than `0%` for a real but tiny
amount; blank for nothing). **Only Adders (the elective section) renders open
by default; Hardware/Software/Professional Services render closed** to their
one-line headline (name · complexity meter when applicable · amount · share%)
— the detail (per-vehicle lines, descriptive chips, the complexity breakdown)
is a click away, not forced on every page load. This was the one place the
2026-10-09 rebuild's own intent ("the score is always visible; the arithmetic
is not") hadn't reached yet — every `Category` still mounted open regardless.
The complexity point tables sit **inside the section they multiply**, not in a
separate card. A gated section reads **NOT PRICED** rather than a dimmed `$0`.
Type runs on a four-step scale declared as tokens
(`--q-type-hero|figure|body|label`). `02 Adjustments` holds the per-vehicle tier
overrides only.

**Vehicle accessories (2026-11-02).** Any vehicle JSON may declare an optional
`accessories` array (`Vehicle.accessories` in `src/lib/vehicleLibrary.ts` —
`{ id, label, amount, note? }`) — equipment specific to that chassis, priced
alongside it rather than fleet-wide. Launched with `ml2.json`'s conveyor
interface equipment (ML2 lists `Conveyor` as a transfer method but had no cost
for the physical equipment it implies). Selected via
`romSellPriceSelectedAccessoryIds` (mirrors `romSellPriceSelectedAdderIds`
exactly), rendered as the same toggle-tag control as Adders, but nested inside
Hardware's own detail panel and summed into **`hardwareTotal`**
(`src/calc/fleetSellPrice.ts`), not a separate bucket — accessories ARE
hardware. A fleet containing no vehicle with declared accessories shows nothing
extra. Amounts ship flagged as placeholders, same convention as
`content/pricing/adders.json`.

Three rules keep the ledger from re-crowding:

- **The complexity SCORE is always visible; the arithmetic is not.** A section's
  tier renders in its header as a three-segment meter (`TierMeter`, filled to
  the tier) drawn in type colours — never tinted, since it sits inches from a
  dollar figure where a red or amber chip reads as a warning about the money.
  The scale and the point table live behind a second
  disclosure inside the section, closed by default (`ComplexityAxis`).
- **No explanatory sub-prose on a working screen** (CLAUDE.md "explain through
  structure, not prose"). A section body lists what it covers and nothing else;
  the sentences that used to introduce those lists are gone, and the reasoning
  behind the pricing status moved to that row's tooltip. `RomPricingStatus` is
  **one line in every state** and still names the state, the confirmed/total
  count and the missing Step 1 fields. Each missing field name is a link
  (2026-11-03) to the Step 1 section that answers it — `FIELD_SECTION_ID`
  (`src/lib/romComplexityFromProject.ts`) derives label → section id from
  `FORM_SECTIONS.requiredFields`, so naming "what's missing" and navigating to
  it can't drift apart. Step 1 itself (`app/projects/[id]/step1/page.tsx`)
  polls for the target section on mount and scrolls to it once rendered —
  needed because the browser's own hash-scroll fires before the project has
  loaded and the form has mounted its sections.
- **Adders are tags, not checkboxes.** They are the only thing on the quotation
  a reader can change, so they are the only thing drawn as a control: a wrapping
  row of toggle tags (`aria-pressed`), a **`+` unpicked and filled accent disc
  picked** (2026-11-02; was a hollow ring unpicked), amount inline. The row
  wraps to content rather than holding a fixed three-column grid open over
  empty cells. Shared by Accessories via the same `TogglePill`.

**ROM pricing card** (`RomPricingTable.tsx`, customer-facing): leads with a **Total ROM
CAPEX** headline (range + planning midpoint), the per-vehicle-type line-item table collapsed
by default behind a `<details>` drill-down ("N vehicle types — click to expand") — same
fleet-total-first, detail-on-demand pattern as Step 4's per-vehicle blocks. **The headline
now includes Integration/Software/Adders (2026-09-10 fix)** — it used to be hardware-only
(Σ vehicle price range × qty), which silently understated the real sell price by omitting
everything Step 4's internal engine adds on top; `src/lib/fleetModel.ts` now reuses the
SAME resolver Step 4 and the PPTX export use
(`resolveAllRomSellPriceLines`/`resolveFleetSellPriceTotal`) so the Dashboard's ROM CAPEX
KPI, this card's headline, Payback, Net Benefit, Annual OPEX, and TCO all move together and
can't drift from Step 4's real total. Falls back to the old hardware-only figure when no
assigned vehicle has an MSRP. The per-vehicle-type breakdown table below
the drill-down stays **hardware-only** (a caption says so explicitly) — it will not sum to
the headline.

**Bento body:** full-width **material flow map** (industrial neutral + single red accent,
symmetric columns, throughput pills) with a **backing data table** underneath; paired money
charts (payback · TCO · pricing · CAPEX); operations (duty-cycle · utilization); **Battery —
state of charge & runtime** (SoC chart + runtime table, one card); trust (requirements ·
**Redundancy** status+bar); and one **How the fleet is calculated** card holding three
sections, **all collapsed** (owner, 2026-12-10 — Sizing's own sections already show the fleet and
its inputs, so the audit trail sits one click away): **Step by step** (`FleetMath` — each flow's real
numbers in the sample formulas: cycle-time breakdown → base → charging → buffer), **Formulas &
variables**, and the operating **Assumptions**. `kpiDetails`/walkthrough are web-only; PPTX unaffected.

**ROM pricing (range, never a point):** for each vehicle group,
`fleetSold × priceRange` → line range; summed to `totalMin`/`totalMax`; `totalMid =
(min+max)/2` used for downstream math only (never shown as "the price").

**Economic assumptions (persisted, editable, defaulted):**
- `operatorsPerShift` (from Step 1; blank counts as 0) × `shiftsPerDay` = total operators
  displaced. `fullyBurdenedRateUsdPerYear` (default 65 000),
  `annualMaintenancePctOfCapex` (0.08), `operatingDaysPerYear` (312 or derived
  from `operatingDaysPattern`). The `numberOfOperators` legacy override field is
  schema-optional and cleared by the ROI card on edit (the derived product is always
  authoritative).

**Annual OPEX = maintenance only** = `totalMid × annualMaintenancePctOfCapex`.

**Energy is not modelled (2026-10-04, owner decision).** OPEX previously carried an
energy term — Σ over groups of `voltageV × ratedAh × DOD / 1000 ÷ runTimeHr` kW ×
`dailyOpHr × operatingDaysPerYear × fleetSold × energyCostUsdPerKwh`. Every term in it
was unverified: the kW used nameplate battery capacity as a proxy for duty-cycle draw
(the M10's implied 0.09 kW is not physical), and `energyCostUsdPerKwh` was a flat 0.12
default no engineer ever entered. It moved OPEX, net benefit, TCO and cost/move on
figures the app could not defend, so it is withheld rather than estimated — the same
rule the pricing gate applies. Removed with it: the `energyCostUsdPerKwh` project
field and what-if driver, the dashboard Energy tile and `energy` KPI detail, the
Assumptions panel's Energy group, the PDF *Annual energy* row and the deck's appendix
*Energy — N kWh/day* row. **Charging and availability sizing are untouched** — that
model works in hours and power, never kWh-cost, so availability,
the SoC chart and `fleetSold` are unchanged.

**Simple ROI card (`RomEconomics`):** two editable inputs — *Operators replaced per
shift* and *Fully-burdened cost* (displayed as currency `$65,000` at rest, raw number
on focus). Local React state owns the live values; `onPatch` persists to storage
asynchronously. Computation is inline (no dependency on the parent `costs` memo):
`totalOps = localOps × shiftsPerDay`, `annualOffset = totalOps × localRate`,
`payback = capexMid / annualOffset` (— when offset = 0). OPEX is informational only
— not netted against the offset.

**Pricing gate (2026-10-02).** Professional services and Software withhold their
amount — and the project total is replaced by a Hardware subtotal — until the
inputs that decide their tier are answered. An unanswered complexity input
scores zero, which is indistinguishable from "simple", so quoting on a thin
intake under-prices the job; the owner's rule is that no number beats a bad
number. Gating inputs are chosen by score swing, not completeness, and are
defined once in `PRICING_GATE_INPUTS` (`src/lib/romComplexityFromProject.ts`).
Hardware is never gated. *Pallet stacking* is one of them while a forklift moves a load that can be stacked; *Not sure* still withholds the
price (owner, 2026-12-23). Low-swing inputs (ramps, custom load, barcode
scanning) still widen the band rather than blocking.

**Configure rows (owner, 2026-12-10; configure-to-order).** Pricing is where Software and Professional
services are configured — the page never sends the user back to the intake form. Each of the two
sections carries one **configure row** under its included items:

- **Not configured** (the section is withheld by the gate): an amber *Not configured* chip and a primary
  button **Configure Software to price** / **Configure Professional services to price**. The section
  header reads *Not priced*, and the section starts open so the row is in view.
- **Configured:** the tier name and its multiplier (*Standard tier, 1.25× base rate*) and a quiet
  **Configure** button to revise it.
- **Flags:** an answer no standard option covers adds a chip to the row instead of a price —
  amber *Engineering review: …* (custom load, a 5%+ ramp, an "Other" option) or red *Not currently
  available: …* (an option TAL doesn't offer today: drive-in rack, trailer, pin/post or cup/cap stacks).
  A flagged option keeps whatever points the list gives it; the flag says TAL engineering must confirm
  it, never that the tool priced a custom build.
- **Configure** opens the section's complexity card (below). It can also be opened from the status line
  above the sections: *Not priced: configure* **Software** *and* **Professional services** *to price*, or
  *Placeholder pricing: N of M inputs confirmed. Finish* **Software** · **Professional services**, each
  a button that opens that card. Only the sections with unanswered questions get a button.
- What the user configures today is the **complexity answers**, which set the tier; each section's
  included items stay a fixed standard bundle until the option catalogue is defined (owner, 2026-12-10).

**Complexity questions (owner, 2026-12-10).** Every question, follow-up, option and point value lives
in ONE list, `src/content/pricing/complexity-questions.json` (it mirrors the owner's *Pricing complexity
questions* sheet); the tier cut-offs stay in `global-assumptions.json`. Adding an option or changing a
point is an edit to that file only. Each question is one of: **Yes/No** (with follow-ups shown under a
Yes), **choose any** (option chips, each adding its points — *Pick/drop style*, *Load checks at
pick-up*), a **size picked as a band** (facility size: under 50K … 1M+ sq ft; pick/drop locations: under
10 … 100+) — never typed on Pricing; a band writes its lower bound to the Step 1 field and a number typed
on Step 1 shows its band — or **shown** (fleet size from
Sizing in bands 1–3, 4–5, 6–10, 11–20, 21+ — calibration 2026-12-21; custom load from Step 1). (2026-12-15: a size can be typed exactly beside its bands.) A follow-up either **replaces** the Yes points with the picked
option's (e.g. WMS connects by middleware: 6 instead of 5) or **adds** to them (each piece of equipment
the PLC waits on: +1). An unanswered follow-up leaves the Yes points standing, so follow-ups never
lower an unconfirmed score. Answers write the project's own field where Step 1 has one (WMS interface
type, scan method, interlocks, stacking type); a follow-up that Step 1 already asks as a number (ramp
grade, pallets per stack) is shown read-only *from Step 1*; *Pick/drop style* shows the Step 1 pick-up and
set-down as fixed picks and keeps the extra styles in `pricingAnswers`, with every other new answer.
Questions on the list today — Software: WMS integration (how it connects; test copy available),
Storage tracking (locations tracked), Scanning (scan type), Other AGV traffic (how the fleets share the
site), Automation interface (equipment it waits on). Professional services: Pick/drop style, Stacking or
destacking pallets (how the stack sits; pallets per stack), Load checks at pick-up, Pedestrian traffic
(how much), Manual forklift traffic (where they meet), Ramps (steepest ramp), Brownfield site (No = greenfield; production
stopped or running during install), Restricted install window (weekends only, holiday shutdowns only), Wi-Fi available, CAD layout available, Experience with AGVs / AMRs, Facility size, Pick/drop locations, Fleet size,
Custom load. **Every question is asked in the positive** (owner, 2026-12-10): *Wi-Fi available?*,
*CAD layout available?*, *Experience with AGVs / AMRs?* — where No is the answer that adds work, the
list marks it `scoresWhen: "no"`. *Restricted install window* is **pick one** (`"pick": "one"`):
the windows overlap, so only the heaviest scores.

**Recalibration (owner, 2026-12-17).** Points are set by an implementation engineer's effort, **1
point ≈ 2 engineer-days**; the per-option values and the reason for each change live in the owner's
*Pricing complexity questions* sheet (*Recalibrated* column). Site size is scored in smaller steps on
each of facility, locations and fleet, since the three overlap. Stacking *Flat* replaces the Yes points
(8 in all). An option the sheet marks *Engineering review* can also carry points (WMS *Other* 8, 4+
pallets per stack 4, ramps 5% or more 3): it is scored and flagged. *Load overhang check* is not
currently available. Tier cut-offs — Professional services: Tier 2 from 8, Tier 3 from 22; Software: Tier 2 from
5, Tier 3 from 12. Each axis also has a **review line** (Professional services 40, Software 20): a score
at or above it keeps its Tier 3 price but carries an *Engineering review* chip beside the tier, like an
option flagged for review. *Shared traffic control or hand-offs* (other AGV fleets) is flagged for
review as well as scored. Values remain under engineering review.

**Calibration (owner, 2026-12-21)** — against five real jobs (MACI, Meissner, Bayer, Ardagh, Trane;
`src/lib/__tests__/romCalibration.test.ts`). Fleet size: 1–3 vehicles 0, 4–5 2, 6–10 8, 11–20 22, 21+ 40
(the 21–40 and 41+ bands merged). Restricted install window: weekends only 4, holiday shutdowns only 5.
Tier cut-offs unchanged. The fleet bands are calibrated to price, not to the 1 point ≈ 2 engineer-days
rule; on their own, 6–10 vehicles reach Tier 2, 11–20 Tier 3, and 21+ the Professional services review
line (40).

**Complexity matrix (owner, 2026-12-10).** The gate's inputs can be answered on Pricing itself — for a
project with no intake form, the engineer works through the matrix instead of Step 1. Each tiered
section (Software, Professional services) carries its axis's **matrix**: every question on the list as
one row — its answer, its name and its points — all live, with its follow-ups under it joined by an
L-shaped rule, each option a chip showing its points (`+3`) or its flag (*Review*, *Not available*). The tier and
score stay pinned at the top of the card while the questions scroll. The card leads with the
**tier** and score on the left and the section's **priced range** on the right (*$140K – $195K*; *Not
priced yet* until the gate's answers are in). Under them the **tier scale** (2026-12-21, replaces the
gauge): equal steps *Tier 1 · Tier 2 · Tier 3* — each with its price (base × multiplier, e.g. $90K /
$162K / $270K) and its point span — plus a hatched **Review** step (TAL engineering) at the review line;
the score's step is outlined in red and carries the score. Equal widths: the scale reads as steps of
price, not as a share of a maximum score (the old */ 107* denominator is gone). When answers are still
missing, an amber note names them (*2 answers left before this is priced: …*). Then the rows, in two groups — **Questions** (answered here) and
**From the project** (fleet size from Sizing, custom load from Step 1, shown not edited) — each on the
same fixed grid, **driver · answer · band · points**, at a fixed row height, so every control, unit and
number holds one vertical line and nothing reflows as rows are answered. A yes/no driver is a
**Yes / No** switch, neither lit until answered (an unanswered row notes how the price counts it, e.g.
*counted as No*, with an amber dot); sizes are typed with thousands separators. A scoring driver's points
sit in a filled chip (`+4`); one that does not score shows what it would add. On a narrow screen the
answer and band drop under the driver. The footer holds **Confirm the rest as counted** (answers every
unanswered row as the price already counts it, so the score does not move) and **Done**. The card opens
from the section's configure row or the status line (see *Configure rows*); Escape, Done, the close button or a click outside
closes it.

- **Source on every row (owner, 2026-12-15).** Each answered row says where its answer came from —
  *From questionnaire*, *From intake* or *Answered here* (`project.answerSources`) — and stays editable;
  answering it here makes it *Answered here*. Rows never answered show no source. The tier is live as
  soon as the intake's Part B is answered.
- **One source.** A row reads and writes the same project field Step 1 does — no second copy. Answering
  *Pedestrian traffic* Yes adds *Pedestrians* to the shared-traffic answer; *Experience with AGVs / AMRs* No is
  `hasAgvExperience = false`; *Automation interface* is the *PLC Systems* interlock. Editable whether or
  not a form was uploaded (owner, 2026-12-10).
- **Unanswered stays visible.** A yes/no row never answered has neither switch lit and notes how the
  price counts it until then: always as the answer that adds no points (*counted as No*, or *counted as Yes*
  where No is the one that scores). Until a section has an answer or a point, no tier is highlighted. Pressing Yes or No answers it; **Confirm
  the rest as counted** answers every remaining row of that axis **as counted** (No, or *None* for the
  shared-traffic and interlock lists), so it never moves the score. Answering No to the last traffic
  type or interlock writes *None* — an answer, not a blank.
- **Bands take the number.** Facility size and pick/drop locations are typed as numbers (the fact, not
  a band); the row shows which band that lands in and its points. Fleet size comes from Sizing and is
  shown, not edited. Custom load follows Step 1's load types (*Other*) and links there.
- The page's status line and the gate update as rows are answered; Step 1 shows the same answers.

The gate reaches the Dashboard too: ROM CAPEX, Payback, TCO, Cost/move, Annual
OPEX and Net benefit all read "Not priced", their hover detail is suppressed
(it printed the withheld range), and the CAPEX bars, payback curve, TCO chart
and pricing table are replaced by the same notice. OPEX and Net benefit are on
that list because `annualMaintenance = capexMid x pct`, so printing them as
hard dollars would let a reader divide the withheld CAPEX back out.

**The gate rides on `FleetModel`.** `computeFleetModel` attaches `gate:
PricingGate`, so every consumer inherits it rather than re-deriving what to
hide — the Dashboard, the PPTX deck and anything else built on the model.

**The customer deck builds either way; it withholds the numbers.** The deck is
never blocked — an engineer may legitimately need the fleet, flow and schedule
slides on a thin project. Its pricing surfaces print `Not priced` instead:
the Investment and payback slide shows *Your investment range follows the site
survey* with the labor offset (no total, no payback curve — its y-axis is CAPEX), the
line-by-line appendix prints Not priced, and the cost-detail appendix withholds net benefit,
OPEX, TCO and cost-per-move. The sell-price appendix shows `$0` for the withheld categories
and a HARDWARE SUBTOTAL row in place of TOTAL — the same treatment as Step 4.
Labor offset and energy survive the gate: neither derives from CAPEX.

**Complexity is shown inside the quotation (2026-10-02).** Each priced category
that complexity multiplies — Professional services and Software — carries a tier
chip in its header (named tier, position in the scale, multiplier). A single
`Complexity → Scoring detail` disclosure above the project total expands to the
full per-axis breakdown: driver sentence, score against both thresholds, the
points awarded, and what did not trigger. The separate "What's driving this
price" card became **Options & adjustments** and now holds only the controls
(adders, per-vehicle tier overrides) — output above, input below.

**Section 04 — Methodology.** A `MethodologyPanel` (`src/components/rom/MethodologyPanel.tsx`,
content in `src/content/methodology.ts`) explains *how every number is derived*: for each calc
stage — Cycle time, Raw vehicle demand, Charging availability, Buffer, ROI/payback, OPEX — it
shows the symbolic **formula**, a **variable glossary** (symbol → plain-language definition +
unit), and a **"why this works"** rationale. It's a **collapsed accordion** (native `<details>`,
first stage open) leading the section, above the live `FleetMath` worked numbers, the Requirements
matrix, Resilience, and the Assumptions value-list. The same content is appended to the **branded
PPTX** as a Methodology appendix slide (cloned + filled — see below).

**Export:** two-part proposal PDF · project JSON · **Branded PowerPoint** (see below) ·
**editable Excel fleet model**. All build on `src/lib/fleetModel.ts` (`computeFleetModel`).

- **Proposal PDF** (`src/lib/pdfExport.ts`, pdf-lib) — a two-part document.
  *Customer-facing first:* cover, **Recommended Fleet** (total + mix), **Investment &
  Return** (CAPEX range, payback, labor offset, net benefit), Application Requirements,
  Vehicle Compatibility. *Internal Appendix:* Material Flows (per-flow cycle/raw), Fleet
  Build-Up waterfall, ROM Detail (pricing lines + OPEX + payback) — then the embedded
  re-importable `project.json` (embedded-JSON import pattern). A shared auto-paginating
  section/table renderer draws both parts.

**Branded PowerPoint (template-fill).** The `.pptx` export fills the official 35-slide TAL
deck (`public/templates/tal-rom-template.pptx`) rather than building slides from scratch —
preserving its theme, masters, and media (Toyota Type, TAL red). Client-side via **PizZip**
(`src/lib/pptxTemplateExport.ts` + `src/lib/pptx/*`).

Every filled data slide follows a shared **slide anatomy** (`src/lib/pptx/layout.ts`): **native
title** (an auto-generated claim set via `setSlideTitle`; second-person, confident, ≈ ≤ 60 chars —
e.g. "Your operation needs a fleet of 12", "Pays back in about 2.3 years"; a per-slide descriptive
fallback `FALLBACK_TITLE` is used when the figure isn't computable — never blank, never a formula)
**→ proof** (one lead: facts, a picture, a diagram or one table) **→ gray footnote caption**. The
numbered red eyebrow and short rule under the title are gone (2026-12-16, deck audit): they repeated
the title and pushed the proof down. Captions sit **after the measured content** — the frame
estimates each table row's wrapped height from its text and column width, so a note never draws over
a table. Tables are light: white header with a single TAL-red underline rule, hairline row dividers.

**The customer story — nine body slides (2026-12-16, deck audit).** Each answers one question, in
order, and leads with a figure, a picture or one clear table. Template slides used: S18 (cloned for
the new slides), S19, S21, S24, S27. **S20, S22, S23, S25, S26 and S28 are always removed**
(`RETIRED_SLIDES`); their content lives on the slides below or in the appendix.

1. **Your application** (S18) — **three labelled columns** of label → value rows, each row only when
   answered (never "—"): **What you move** (each load — type and pallet size, L × W × H, weight; up
   to 3, then *N more*; stacking; transfer; highest lift — the larger of the pick/drop heights and the
   routes' lift) · **How much, how often** (loads an hour, routes, longest route, shifts × hours) ·
   **Where it runs** (site, floor area, indoor/outdoor and temperature, floor, narrowest aisle,
   steepest ramp or *Ramps None*, standards). (2026-12-16: was six large facts, which left out the
   load, the site and the aisle.)
2. **The vehicle that fits** (S19) — per engineer-assigned chassis: photo, name, category and
   *runs N of M routes*; **capability bars** — capacity against the heaviest load and lift height
   against the highest pick/drop (black bar = what the vehicle can do, red mark = what the site
   needs); battery; and **one pill per screening check** it passes (green), or amber for one to
   confirm, red for one it fails. One chassis: photo left, details right. Two to four: columns, with the passes
   counted in one pill (*14 checks pass*) and only the rest named. The title counts only vehicles no check
   rules out (*1 of 2 vehicles fits your application*). Footer points to slide 3.
   No assignment → the slide is dropped (the tool never picks a vehicle).
3. **Every vehicle checked** (S18 clone, new) — the gate grid moved from the appendix into the story:
   one row per active check with a **Your site** column (the requirement behind it), one column per
   library vehicle (✓ / ✕ / ? to confirm / – not checked; the assigned chassis' columns lead the
   header in bold), and a **Verdict** row (*Fits* / *Review* / *Ruled out*). Everything reviewed is
   shown; nothing is hidden. Replaces the appendix gate grid. A deck table too tall for its slide is set one
   point smaller in tight rows.
4. **Your fleet** (S21) — left: **one photo per chassis with × N** and the recommended fleet in red
   (any fleet size fits; was one picture per unit). Past three chassis types the rest share one
   *N other vehicle types* entry, so the counts always add up to the fleet. Right: **What the N vehicles are doing** — one
   bar per route (the vehicles its work keeps busy, busiest first; past 6 routes the rest share one
   *N other routes* bar), then **Charging** (when it adds vehicles) and **Headroom** (the margin to the
   target utilization plus rounding up to whole vehicles). The bars add up to the fleet; the caption
   gives the share of the fleet's time spent carrying loads. The template's "STEP 03-01" label is
   removed.
5. **How loads move** (S18 clone, new) — **one row per route** (`flowMap.ts`): the origin box, an
   arrow whose weight is loads an hour (labelled *N loads/hr · distance*), the destination box, and
   the route's vehicles. Up to 8 routes (the busiest, in flow order), the rest counted in the
   caption. Canvas PNG, same picture in the preview. (2026-12-16: was a left-to-right network, hard
   to read once routes crossed.)
6. **The routes in detail** (appendix since 2026-12-23, an S18 clone; was S24) — the flow table, kept (owner, 2026-12-16): # · Route · Distance ·
   Moves/hr · Layout · Lift · Vehicle · Work (vehicles) · + Charging · Vehicles, with a TOTAL row. A
   column that is zero on every row (+ Charging) or identical on every row (Vehicle — one chassis)
   is hidden and the footer says so.
7. **What shapes the project** (S18 clone, new) — **software** and **site and integration**
   complexity side by side. Each shows its priced tier (*Tier 2 complexity*, `resolveFleetTiers`) on
   a **tier scale**: three equal bands labelled with their point ranges (*Tier 2 · 5–10 pts*), the
   priced band in red and the **score marked** (*7 points*). Below it, **What adds complexity** —
   each question that adds, heaviest first, with its points and answer (*+4 Facility size —
   500K–1M sq ft*); then **To confirm** (unanswered; a default that already counts shows *+N
   counted*) and **Answered, adds nothing**. When TAL engineering set the tier, a note says so and
   gives the tier the answers score. (2026-12-16, owner: show clearly what adds to complexity — was
   outcome lists with no points.)
8. **Investment and payback** (S27; merges the former Financials S25 and ROI S28) — priced: the
   **total range** large, a breakdown (Vehicles · Software · Professional services · Options) as a
   stacked bar with each part's figure, and the **payback chart** (`renderPaybackChartPng`) with the
   annual labor offset; title *Pays back in about N years*. Not priced (pricing gate blocked): one
   slide — *Pricing follows the site survey*, with *Site survey — sets your investment range* beside the annual labor offset, which
   survives the gate.
9. **Investment summary** (S18 clone, 2026-12-16 — was the appendix's *Investment, line by line*) —
   the Pricing step's table as standard: Hardware and each vehicle (qty, unit price, amount),
   Software, Professional services, Options and each option, and a red TOTAL INVESTMENT range. Blocked
   or unconfigured parts read *Not priced*; the slide list flags it on Pricing when prices are
   withheld.

**Appendix** (after the template's end slide, S35 — the TAL logo — which gains an *Appendix* label
beneath the logo and is dropped when no appendix slide is included). Titles are numbered **A1, A2…** in deck order so body slides and calls
can point to them: vehicle screening verdicts (why each vehicle was ruled out) · sizing derivations
(raw fleet / charging / fleet build-up) · methodology (**split over pages of 4 stages** so it never runs
off the slide) · per-flow cycle math (9 flows a page) · cost detail · **ROM sell price — internal detail**, which is **off by default** (2026-12-16): it is TAL's
internal price build-up and must be ticked on deliberately.

**Slides around the story (owner, 2026-12-23), each an S18 clone.** *Executive summary*, right after the cover:
the application, not the money — each chassis pictured with its count, the busiest six routes beside it, and a row of the
load, loads an hour, hours a day and site, each only when known. Prices have their own slides. *Project assumptions*, after the investment
summary: eight short points (price and schedule; what the customer provides), shortened from TAL's list, with a link to TAL's terms and conditions. *Project timeline*: six standard
phases with example lengths in weeks, titled *Example project schedule* and captioned as not a commitment; it never shows
a real date, even when Intake has one. That wording is
fixed in `src/content/deck-scope.json`.

**What is ticked to start (owner, 2026-12-23): a ROM deck stays short.** Services & Support is one slide; *Training,
maintenance, support* (three more) is listed but unticked. The appendix starts with *The routes in detail*, *Fleet
build-up* and *Cost model detail*; the verdicts, raw fleet, charging, method and cycle math slides start unticked, as the
internal sell price does. The terms link prints its address, so it still reads on paper.

**Cover and Thank you.** Filled from the project (rep name, project line, customer). Title, email and
phone have no project field and stay as the template's editable brackets; the slide list marks Cover
and Thank you *Needs input* when the rep name is blank.

A **Section Picker** (the slide list on 06 Presentation)
chooses which sections to include; **Product Overview slides are auto-limited to the
engineer-assigned fleet chassis** (Cleanfix always dropped). The builder removes unselected and
retired slides via OOXML (`presentation.xml` sldIdLst + rels + `[Content_Types]`). New body slides
are cloned from S18 and moved into place (`moveSlideBefore`). Cover (S1) + contact (S34) use
**bracket replacement**. All body and appendix slides compose through the shared `layout.ts` frame,
which removes the template's empty body Content Placeholder and the "STEP …" label so nothing ghosts
behind them. Detail is relocated, never
deleted. Filename: `Rev# Opp# Customer Project.pptx`. Contract: `docs/PPTX-TOKEN-CONTRACT.md`.

---

## App-wide display density

The app renders at **80% scale by default** (`html { zoom: 0.8 }` in `globals.css`) —
the density the team prefers, equivalent to setting the browser to 80% zoom while the
browser itself stays at 100%. `zoom` is used (not a transform) so viewport units and
the full-height layouts stay correct.

## Responsive behavior (mobile, added 2026-07-12)

Full review and light editing on a phone (390px); heavy data entry stays comfortable on
desktop. CSS-first via the `globals.css` `@media` ladder (480/560/600/700/900/1000/1200),
with three structural JS changes where CSS can't carry the layout.

- **Touch foundation.** `@media (hover: none)` keeps the flow-row action buttons visible
  (they're hover-revealed on desktop, else unreachable on touch); `@media (pointer: coarse)`
  enforces ≥ 40px tap targets. Inputs render ≥ 16px at ≤ 600px so iOS Safari doesn't
  auto-zoom the page on focus.
- **Hero bar ≤ 700px.** The three-column bar stacks (brand → meta → actions); the meta
  line and the step tabs scroll horizontally (swipe) instead of cramming.
- **Steps 0/1.** Entry cards go single column (already at 880px); every `fld-grid-*` field
  grid collapses to one column at ≤ 600px.
- **Fleet Engine flows ≤ 700px — phone-native list → sheet.** The table gives way to a
  scannable summary list (`FlowListMobile`): read-only group headers (name · count ·
  Σ demand · add-into-group), flow rows (index · route · vehicle · moves/hr · live demand
  · chevron), and a sticky raw-demand footer. Tapping a row (or "+ Flow") opens a
  full-screen editor (`FlowSheet`) with Cycle/Demand pinned live at the top and fields
  grouped Route / Vehicle & transfer; every select (vehicle, transfer, avg. speed) opens a
  bottom-sheet picker (`BottomSheet`/`SheetSelect` in `src/components/mobile/`). Delete is
  in the sheet header. Reorder, duplicate, and group rename/delete stay desktop-only.
  Autosave is live, so the sheet just closes on Done.
- **Dashboard ≤ 700px.** The drivers rail becomes a collapsible `<details>` (summary
  toggles on phone; forced open on desktop). KPI/gauge grids stack (existing 900/560
  rules); the page-header export actions wrap under the title. Driver inputs render 16px
  (no iOS zoom) and a full-screened chart tile goes edge-to-edge.
- **Step 2 vehicles ≤ 700px — phone-native list → sheet** (added 2026-07-15). The
  flip-card grid gives way to a scannable list (`VehicleListMobile`): thumbnail · name ·
  manufacturer · N/M checks · traffic light. Search + status segments (All / Fit / Best)
  sit inline; category & manufacturer live in a `BottomSheet`. Tapping a row opens a
  full-screen `VehicleSheet` — verdict pinned at top, then the gate-by-gate requirement
  breakdown (the desktop hover tooltip made tappable), quick specs, the full spec sheet,
  and a cutsheet link. Compare toggles from the sheet header; a sticky compare bar opens
  the (already full-screen) comparison modal. The `narrow` switch is the shared
  `useIsNarrow()` hook (`src/lib/useIsNarrow.ts`).
- **Step 1 section rail ≤ 700px.** The wrapped chip block becomes a compact, swipeable
  horizontal strip (tier dividers hidden); progress stays above it.
- **Step ribbon + bottom nav ≤ 700px** (added 2026-07-15). The header step tabs scroll
  horizontally; PersistentHeader auto-centers the current tab on step change and tints it.
  The sticky `.step-nav` puts Back | Continue on one row (bigger targets, safe-area padding)
  and hides its redundant status hint.
- **Step 3 · Charging (02) + Buffer (03) ≤ 700px** (added 2026-07-15). The wide pipeline
  tables (`charge-table` 7-col, `waterfall-table` 6-col) become stacked labeled cards:
  `<thead>` hides, each `<tr>` is a card, the vehicle/flow cell is the header, and every
  metric cell shows its column name via `data-label`. The "Total fleet" summary unsticks
  on mobile so it scrolls with content.
- **Overlays.** `FloatingPanel` caps its width to the viewport; the cycle popover gets a
  `max-width: calc(100vw − 24px)`; the Step-2 comparison modal goes full-screen ≤ 700px.

### Walkthrough and the ? menu (owner, 2026-12-23)

The header's **?** opens four items. Nothing opens on its own.

- **Watch the video** — a silent 3-minute walkthrough (`public/video/walkthrough.mp4`), from Home to the exported
  PowerPoint, in a pop-up player (`WalkthroughVideo.tsx`). The file is downloaded only when this is opened. It shows the
  example project's prices.
- **Full walkthrough** — all six steps, 18 stops, in a fresh copy of the example project. The user's own project is not
  touched. Closing it, or *Back to my project* on the last stop, returns to the page it was opened from. The copy is
  removed as soon as Home or another project opens, once no tab has it open; one left by a closed tab goes the next time
  a page opens. It is never offered as the user's last or blank project, and clearing it offers no Undo. The walkthrough
  belongs to its tab: it carries on after a reload, or from the step picked in the ribbon.
- **Show me this step** — the current step's three stops, in the user's own project. The last one offers the next step.
  Leaving by the ribbon, Home included, closes it. Inside the full walkthrough it jumps to that step's first stop.
- **Common questions** — eight short answers, one open at a time (`QUESTIONS` in `help.ts`), with *Open the full guide*.

The example (`src/content/samples/company-a-project.json`) is a finished project with made-up answers: the CB18 AGF is
green and runs every flow, the price shows a total, and no slide says *Needs input*.

One list of stops serves both (`src/content/tour.ts`); each names the `data-tour` control it points at.
`GuidedTour.tsx` rings that control and puts the card beside it, with no scrim: the page stays usable. On phones the card
sits at the bottom, or at the top when it would cover the control. A control the layout does not show gets the card without
a ring. Escape closes it while the focus is in the card, where each stop puts it; a pop-up over the page hides the card
and keeps its own Escape.

Known limitation: iOS Safari may open blob downloads (PDF/PPTX) in a viewer rather than
saving directly — the file is still retrievable via the viewer's share sheet.

## App-wide step bar (2026-12-15)

Six equal tabs under the header (`src/components/PersistentHeader.tsx`), each the step number and name in
Toyota Type, sentence case (*Presentation*). The rule along the top is the **progress line**: solid red
on the current tab, pale red on the tabs already passed (where you are in the sequence — not a claim that the
step is finished; steps are optional), none on the tabs ahead. The current tab is white and its name bold, an
open tab joined to the page. No dividers between tabs. Every tab stays clickable.

## App-wide help

*Open the full guide*, under ? → *Common questions*, opens a **full-screen Help guide**
(`src/components/HelpDrawer.tsx`) written for a first-time user. It is context-aware:
on every step it opens to that step's section, and a left rail browses an **overview**
plus all five steps (0–4). Each section has a plain-language summary, ordered
**How to use it** steps, a worked **example**, an illustrative **figure**, and tips.
Content lives as data — `HelpSection[]` in `src/content/help.ts` (`id`, `eyebrow`,
`summary`, `howTo`, optional `example`, `figure`, `tips`). Figures are lightweight
on-brand mockups drawn by `HelpMock.tsx` keyed on `figure.mock`; a real screenshot can
replace any one later via `figure.shot` (HelpMock prefers the screenshot when set).
Closes on outside-click, `Escape`, or the × in the header.

## Step 2 — Vehicle qualification matrix

**Active Requirements strip (owner, 2026-12-25, `RequirementsStrip`):** one line with no scroll bar. It shows the requirements
that fit, then *+N more*, which opens the rest below; *Show less* folds them again.

**Named *Vehicle library* (owner, 2026-12-10)** in the ribbon and page title — formerly *Compatibility*. The
step is where the library is browsed; each card carries its fit verdict. Exported documents keep their
*Vehicle Compatibility* section name.

Three-column card grid (2 at 1000 px, 1 at 600 px). Each card is one vehicle from
`src/content/vehicles/*.json`. The grid updates live as Step 1 fields change.

**Before Intake (owner, 2026-12-10).** With no live gate answered, the library is a plain catalogue:
no verdict, gate bar, result counts, requirements strip, status filter or comparison status row — specs, spec
sheet and comparison only, and one line *No site answers yet, so no fit verdicts · Answer the intake
questions to check fit*. (It used to show every vehicle as compatible, implying a check that never ran.) Verdicts
appear as soon as one gate is answered. Display only — gates, sizing and prices are unaffected.

**One requirements source.** The library judges with `appRequirementsFromProject` — the same mapping the
deck, PDF and Sizing's fit note use (it previously built its own copy, which left out declared loads and
pallet entry / stacking).

**Fit results (2026-12-23).** One control, `FitTabs`, first in the toolbar and on a phone: *All · Compatible 1 · Review 0 ·
Not Compatible 5*. It shows the counts and filters by them. It replaced the count tiles under the heading and the
toolbar's *All Results* list, which did the same job twice. The requirements strip, toolbar and cards line up with the
heading, and the page's labels are in Toyota Type.

### Card visual design

Each card has a **colored border** (1.5 px sides, 4 px top accent) that reflects the
traffic-light status at all times — not just on hover. GREEN cards get the green accent;
YELLOW amber; RED red. Hover adds a subtle glow ring. This replaces the former thin
`veh-status-bar` status strip. `min-height: 720 px`; the image area is `flex-shrink: 0`
so the hero photo holds its 16:9 proportions as the spec list grows.

Traffic-light dots are 14 px with an 8 px glow ring and 700-weight label.

### Card front face

1. **Hero image** (16:9, `flex-shrink: 0`) with TAL-Integrated logo badge or "3rd Party" pill.
2. **Name / manufacturer** + **status indicator** (`TrafficLight`): a flat semantic icon
   (check / alert-triangle / x) + colored label — GREEN Compatible / YELLOW Review Required
   / RED Not Compatible. No glow or dot. The same component renders the comparison modal's
   Status row. **Exception — "Eval in process":** while any hard gate is still unanswered
   (a skipped hard gate) and nothing fails hard, the card shows an amber **Eval in process**
   badge (caution icon) instead of the light, so a work-in-progress project doesn't read as
   a final verdict. A hard fail (RED) always shows, since it is definitive.
3. **Segmented gate bar**: **every hard gate is always shown** (answered or not) so the
   full set of hard requirements is visible at a glance, plus any soft gate currently in
   play. Color per segment: `pass` (green) · `fail` (red, hard gate) · `soft` (amber, soft
   gate miss) · `skip`/incomplete (dimmed, hard gate not yet answered). Soft gates appear
   only once evaluated (so an unselected Refrigerated/Ramp doesn't clutter the bar). Count
   shows `passed / total shown`. **Hover or focus** reveals a tooltip listing each segment
   with a status dot, name, Pass/Fail/Review/**Not set** badge, and the reason for any
   fail/review — the at-a-glance replacement for the old always-visible verdict line.
5. **Fit per load and per pick-up/drop-off — in the requirement-check hover (owner, 2026-12-18).**
   No chips, no extra table, and the spec rows still show the vehicle's own payloads and transfer
   methods. With two or more loads, each load is **one check** in the bar (its weight, payload-type and
   load-size gates fold into it) and the hover lists them under **Loads** by their form labels
   (*Pallet 1 · GMA*, *Pallet 2 · Euro*, *Tote*): Pass, Review (fits, size to review), **Not carried**
   (grey — another vehicle's job; the count *N/M* leaves it out) or, only when the vehicle takes no load,
   Fail — each with the reason. With two or more pick-up/drop-off sets the same happens under **Pick-ups and drop-offs**
   (*Floor → Selective racking*, *Conveyor → Floor*; transfer-method and lift gates fold in), grey ones
   reading **Not done**. Under the verdict a line says how much the vehicle covers when it isn't all —
   *2 of 4 loads · 1 of 2 moves*. No fleet-wide coverage line in the header (owner, 2026-12-18). One load or
   one set keeps the per-gate rows as before. The per-gate rows (named *Payload Type — Tote*) stay in the
   result for the comparison view and exports.
6. **Spec rows** (7 rows):
   - *Capacity* — `maxWeightLbs` in the active unit (no headroom ratio annotation).
   - *Lift* — reflects the vehicle's `liftClass`: a **forklift** shows its reach
     (`maxLiftHeightFt`), a **lift table** shows "Matched height", a **floor** vehicle
     shows "Floor-to-floor". See the lift / transfer gate below.
   - *Max Speed* — `speedLoadedFps` in dual-unit format: `ft/s (mph)` imperial /
     `m/s (km/h)` metric. Shown on every vehicle.
   - *Battery* — `ratedAh Ah` (amp-hours only).
   - *Battery Life* — cutsheet runtime per charge, shown verbatim as `X.X h`
     (from `VehicleCalc.runTimeHr`). Displays `—` when the value is absent.
   - *Payloads* — `payloadTypes.join(', ')`.
   - *Transfer* — every attachment's name joined (`attachment`, else `method`).
   Safety scanner details are on the back only (the full spec sheet, Software & Navigation):
   *Safety-rated scanners* (`display.safetyScannerCount`) and *Scanner coverage*
   (`display.safetyFieldDeg`, degrees); `—` when unset. Owner, 2026-12-14; `display.safetyNote` records
   the scanner named on the cutsheet and the source. Direction of travel is on the back only too.

### Questionnaire: one question per row, each fact asked once (2026-12-15)

**Layout.** Every section uses the complexity sections' row: the question in a fixed left column
(hint text under it, in grey), the answer to its right, follow-ups indented under the answer that
reveals them (`QRow` / `QRows`, src/components/QuestionList.tsx). Pick-off / drop-off renders the
same way. **The intake uses the same rows in every section** (owner, 2026-12-26), with the same wording where both
ask a question; the drive and rack aisle, ramp and stacking follow-ups open under their answer. Only lists of things
stay tables: the load list, the material flows and the vehicle picker. Short pick-one lists are
buttons (floor condition, temperature, project stage, operating days, distance type).

**Your loads.** (Both forms — the intake renders the same `LoadTable`.) A list of rows, each led by its **type as the row's label** — plain semibold text, not a pill (owner, 2026-12-18) (Pallet, Tote, Cart, Roll, Rack,
Other — numbered *Pallet 1*, *Pallet 2* when there are several of one type), then *Weight of the heaviest* (first and
bold, with a thousands comma: owner, 2026-12-26), *Pallet size*, and after a gap Length · Width · Height, and a remove button (an ✕ with no box until hover or focus). *Add a load: + Pallet · + Tote · …* adds a row of that type,
so two pallet sizes are two Pallet rows; to change a row's type, remove it and add the other.
A Pallet row's **size** (GMA · Euro · CHEP · Custom) is its own **Pallet size** column between Weight and
Length, a full-width dropdown styled like the other fields (a quiet dash on non-pallet rows; on a phone it is a
full-width line under the label, hidden on non-pallet rows); choosing a standard size fills Length · Width · Height. Custom adds a description line under the row. A Pallet row has its own **pallet size**
(GMA / Euro / CHEP fill its size via the shared `palletLoadPatch`, now in src/lib/mirrorFirstLoad.ts,
so both forms use the same sizes; Custom asks a description); an Other row asks *Describe it*.
`unitLoadTypes` is derived from the rows' types. A draft saved before rows had types is seeded
from its ticked types (`seedLoads`). Pallet entry / material show when a row needs them. **Fork questions (2026-12-26):** stacking is asked, on both forms, only for a
*Forklift* transfer (any set) of a load that can stack; *Stretch wrap over pockets?* only for *Forklift* or *Pallet truck*; *Boards across the bottom?*
the same, with a pallet. Also conditional: break length (a break), yearly cost per operator (operators), *REST API available?* (REST API
connection), Intake's WMS vendor (WMS: Yes) and other AGV vendor (other AGVs share the routes). **No longer asked (owner, 2026-12-26):** narrow aisle guidance,
charging preference, dock doors, CAD notes; older answers still open and print. An answer that
still counts in the fit or the price keeps showing (`asksStacking`, `asksStretchWrap`, `asksBottomBoards`).

**Asked once** (`src/lib/questionnaire/derivedAnswers.ts`, pure, unit-tested). Each rule writes only
when its source is answered, so an older draft's own value stands until then:

| Not asked any more | Comes from |
|---|---|
| Specialty: Trailer loading / unloading | Asked directly (*Specialty applications* → Trailer loading or unloading → *Trailer work*); a Trailer drop-off / pick-off answers Yes and locks its direction. Another location never clears a hand-ticked direction; a No does |
| Specialty: Outdoor · environment "Outdoor exposure" | Indoor or outdoor? |
| Specialty: Freezer | Temperature = Freezer |
| Will the new vehicles share routes with existing AGVs? | Who else uses the routes? → Other AGVs (and its follow-up) |
| Has your team run AGVs or AMRs before? | Yes to driverless vehicles on site today (asked only otherwise) |
| Already work with a Toyota / Raymond dealer? + name | A dealer submitting (yes; its dealership name) |
| How many pick-up and drop-off points? | Counted from the material flows when given (still editable) |

Still asked: *Very narrow aisles?* (VNA — no other answer states it; *High reach* went on 2026-12-22, as the lift
height decides it;
VNA reveals the guidance question). *Any other stop types along the routes?* shows the pick-off and
drop-off locations ticked and locked (the same union Pricing uses). Budget status moved into *More
budget detail* under the budget bands, with the exact figures.



- **Not sure.** Every Yes/No question offers *No · Yes · Not sure*. *Not sure* leaves the answer
  blank and records the question's key in `unsureAnswers` (string array, default `[]`); the PDF
  prints "Not sure" for it so the engineer knows to ask on the site visit. Choosing Yes or No
  removes it from the list; clicking the chosen button again clears it. Chosen, it shows
  neutral grey, not the accent.
- **Plain words.** Labels say what is meant: *Operators per shift, in total* / *Of those, how
  many do this task?*, *Yearly cost per operator, all-in* (help: wages plus benefits and
  overhead), *Any driverless vehicles (AGVs / AMRs) on site today?*, *How long does a load wait
  at each stop?*, *How should the vehicles charge?* (cut 2026-12-26), *How are trucks guided in the narrow
  aisles?*, *Any ramps or slopes on the routes?* / *Steepest slope* / *Longest ramp*, *Connect to
  your warehouse system (WMS)?*, *Already work with a Toyota or Raymond dealer?*, *Payback
  wanted within*. Submission channel buttons: *End User · Toyota or Raymond dealer · TAL
  employee · Partner company* (PDF: End user (runs the site) · Toyota or Raymond dealer ·
  Partner company · TAL employee).
- **Buttons for small choices.** Shifts per day: *1 · 2 · 3*. Payback: *1 · 2 · 3 · 5+ years*
  (5+ stores 5 and lights for any value ≥ 5). Budget range: *Under $250k · $250k–$500k ·
  $500k–$1M · $1M–$2.5M · $2.5M+*, each setting `budgetMin` / `budgetMax` together; *Enter exact
  figures* (open when the stored pair matches no band) keeps the two money fields.
- **One row per load type.** Each load type ticked (up to 4) gets a row — Length · Width ·
  Height · Weight, plus *Describe it* for Other — stored in `loads[]` (the same array the intake
  uses); `loads[0]` mirrors into the singular load fields (`mirrorFirstLoad`). A draft saved with
  only the singular fields seeds the first row. The pallet subtype fills the pallet row's size.
  The PDF prints one line per load when there are two or more.

### Questionnaire: order, follow-ups and the example (2026-12-15, second pass)

**Section order** follows how the customer explains the job: 01 General info ·
02 What you're moving · 03 How it's moved · 04 Volume & schedule · 05 Site · 06 Equipment & software ·
07 Installation · 08 Commercial · 09 Anything else · 10 Why & today (last: owner, 2026-12-26). Volume & schedule now comes before Site (what and how
much before where). The PDF follows the same order.

**Follow-ups stay folded until their parent is answered.** Pick-off / drop-off height shows only once a
location is chosen (and is not on the floor), on the same line as the location. *One-way or round-trip?*
shows once a distance is typed; a route's round trip is halved to the one-way leg when the project is read. *Which days?* shows for Custom operating days. *Has your team run AGVs or
AMRs before?* shows under *Any driverless vehicles on site today?* after a No (a Yes already answers it).
*Stacking type / How many high?* show after a Yes to stacking.

**Under stacking.** *Does product height vary?* (`productHeightVaries`, Yes / No / Not sure).

**Specialty applications** (How it's moved): Very narrow aisles (VNA) · Trailer loading or
unloading. VNA opened a guidance question until 2026-12-26; the trailer option (`trailerWork`) opens
*Trailer work* — Loading trailers · Unloading trailers, stored as the Trailer loading / unloading specialty
applications. A Trailer pick-off or drop-off ticks the trailer option and its direction, both locked; a
direction ticked by hand is not cleared by the pick/drop answers; unticking the trailer option stores No and
clears the directions.

**Why & today.** Drivers · how it's done today · *Yearly cost per operator* · *Operators per shift doing
this work* (`operatorsPerShift` — the figure the ROI uses, so it stays; the separate total-headcount
question `currentHeadcount` is no longer asked) · driverless vehicles on site + follow-ups. *Volume growth*
and *Seasonality* are no longer asked. Answers to the retired questions in older drafts still print on
the PDF.

**Pick-up and drop-off points** (`pickDropLocationCount`, a Pricing complexity input) is not asked on the
questionnaire: it is counted from the material flows when they are entered (derivedAnswers), otherwise
answered on Pricing. The PDF prints it when known.

**Dwell time** (`dwellTimeSec`) is no longer asked — it fed only the PDF, which still prints an older answer.

**What you're moving.** One framed table: a tinted header band (Load · Length · Width · Height · Weight),
the rows, and a footer band with *Add a load: + Pallet · + Tote · …*. An empty table says so inside the
frame. Pallet entry and pallet material (buttons) follow when a pallet row exists.

**How it's moved.** Transfer type · pick-off (with its height in line) · drop-off (same) · *Must the vehicle
stack or unstack?* (always asked — it no longer depends on the load types) · the remaining stop questions.
Pick-off / drop-off gain **Floor lane / deep storage** (a floor location, 0 ft). As a Pricing pick/drop
style it is flagged for TAL review, not priced (configure-to-order rule 3).

**Volume & schedule.** *Hours per shift* is 8 h · 10 h · 12 h · Custom (Custom opens a number box and stays
on for any other stored figure). Custom operating days list Mon–Sun as chips (`operatingDaysCustom`),
stored Mon → Sun whatever the click order.

**PLC communication** (Equipment & software). *PLC communication needed?* (`plcRequired`, Yes / No / Not
sure). Yes opens *Which protocol?* (`plcProtocols`: OPC UA · Modbus · EtherNet/IP · API · Not sure) and
*Equipment the vehicles wait on* (the `interlocks` list without PLC Systems / None). The answer is stored
the way Pricing reads it: Yes adds 'PLC Systems' to `interlocks` (the priced *Automation interface (PLC)*
question; each piece of equipment is its follow-up), No stores `['None']`. An older draft's interlocks
list answers the question.

**Stretch wrap over pockets?** (How it's moved; `stretchWrapOverPockets`, Yes / No / Not sure) replaces
*Checks needed when picking a load up*. Yes / No sets the `wrap` load check Pricing scores; pallet-pocket
detection and overhang checks are configured on Pricing, not asked here.

**Anything else — vehicles.** *Vehicle types you're considering* (chips, `vehicleTypesOfInterest`:
Automated forklift, Tugger, Unit load, Mini load, Pallet truck, Cart mover, Tunnel, VNA, Reach truck,
Stacker, Not sure). *Interested in a specific TAL vehicle?* (`specificVehicleInterest`, Yes/No/Not sure):
Yes opens the vehicle picker — compact image cards (as many 180 px columns as fit; two per row on a
phone) — and *A vehicle not listed here*. An older draft with vehicles
already picked reads as Yes unless it was answered No.

**Example.** The header's *Example* button fills the form with a fictional CB18 application (Example Beverage Co.,
`src/lib/questionnaire/exampleAnswers.ts`): pallets off a line conveyor into racking, then out to dock staging. It asks
first when the form already has answers, and opens on *Each move*. The CB18 must come out Compatible with nothing to
review, and every question the form shows must be answered (both tested, 2026-12-22). The example
must validate against the schema and need no derived answers (tested). It answers every question and every follow-up, so
*Example → Export PDF* gives a complete sample questionnaire PDF to test the import on Project Setup.
It also covers pricing (tested, 2026-12-17): every complexity question the price scores is answered,
with every follow-up of a Yes (other AGV fleets included), so no pricing input is unknown and no price
is withheld. **Pick-up and drop-off points** is asked in *Volume & schedule* under *Overall averages*;
listing *Each move* counts them from the moves instead.

### Field markers (both forms, 2026-12-15)

**Nothing is required.** Every answer on the intake and the questionnaire is optional; no
marker blocks moving on or exporting.

- **Red asterisk = flagged.** An answer TAL wants. Questionnaire only: *How are you
  submitting?*, and *Hazard zone classification* when ATEX or IECEx is ticked. When one is
  blank at Export PDF / Send to TAL engineer, a short check lists it with **Go to question**
  and **Continue anyway**. The section list shows a red asterisk on that section.
- **Fit check, said once.** The intake's Part A heading reads "Used by the fit check"; its
  fields carry no per-field mark (hover text still explains each). The intake has no unread
  site answers left, so *More site details* is gone (2026-12-22).
- **No other marks.** The grey step tags (*ROM Pricing*, *Sizing*) and the "+" beside questions with follow-ups are gone
  (owner, 2026-12-26); follow-ups simply open under their answer.
- **Section status** reads Not started · Partial · Complete · Optional — never "Required".
- **Choice buttons** are separate buttons that wrap on a narrow screen (all `.seg-toggle`s).

**Facility address (both forms).** One shared block (`src/components/AddressFields.tsx`): an
optional look-up (Google Places with a key, else OpenStreetMap) that fills **Street · City ·
State (US dropdown) · ZIP**, each editable. Stored as `facilityAddress` (the parts) and
`facilityLocation` (their one line, which the header, PDFs and deck print). A one-line location
from an older project or the header shows split into the fields (`parseAddress`, src/lib/address.ts);
what can't be placed stays in Street.

**Questionnaire General info** is three groups: *About you* (how you're submitting, name, job
title, email with a check once it looks valid, phone formatted as (555) 555-0123), *Facility*
(company, address) and *The opportunity* (project name, TAL contact, lead/opp for internal
submissions, RFQ). Inputs carry browser autofill hints (name, email, tel, organization, address).

### Card back face

The front footer button reads **Full Spec Sheet →** and flips the card to the full
technical spec sheet (`VehicleSpecSheet`) — there is no qualification tab (the front
gate-bar hover tooltip covers qualification at a glance). Header shows the vehicle name
and a ← close button; top-right **Spec sheet ⤓** link downloads the cutsheet PDF. The
sheet renders from the shared `vehicleSpecSections()` (see below).

### Vehicle comparison tool

Comparison is driven entirely from the **filter toolbar** (cards have no compare control).
A right-aligned **Compare vehicles ▾** button opens a dropdown checklist of all vehicles;
the user picks 2–4, then **Compare specs** opens a **side-by-side modal**
(`ComparisonModal`) with vehicles as columns. It shows a **Status** row (traffic light +
label) followed by the **full spec sheet** grouped into the same sections as the back-of-
card sheet (Physical, Load Capacity, Performance, Power & Charging, Environment, Software
& Navigation, Transfer, Compliance, Commercial). **Rows that differ** across the selected
vehicles are emphasized (neutral shade — identical rows are dimmed so the eye lands on the
differences; red is reserved for "Not Compatible"). For rows with a clear better direction,
the winning vehicle's cell is marked with a green **★** ("best in row"): Max payload, Max
lift height, Speed (loaded/unloaded), Max ramp grade (higher = better); Battery life
(`runTimeHr`, higher = better); Charge time, Turning radius, Total hardware price (lower = better).
A winner is only shown when ≥ 2 vehicles have a value and they aren't all equal. Direction
metadata lives on `SpecRow.compare` in `vehicleSpecSections()`. The modal closes on Escape,
the ✕ button, backdrop click, or when the selection drops below 2.

The back-of-card spec sheet and the comparison modal both render from one shared pure
source, **`vehicleSpecSections(vehicle, unitSystem)`** in `src/lib/vehicleDisplay.ts`,
which returns fixed, aligned sections/rows (single-unit formatting) so the two views can
never drift. Card front-face spec strings use the smaller per-field formatters in the same
module. Comparison is informational only — it never selects a vehicle (ARCHITECTURE.md).

### Traffic-light logic

- **GREEN** — every hard gate ANSWERED and passing, AND all soft preferences pass
  (or are skipped).
- **YELLOW** — every hard gate answered and passing AND ≥ 1 soft preference fails,
  or (multi-load) some loads pass and some fail.
- **RED** — ≥ 1 hard gate fails (beats every other status).
- **INCOMPLETE** ("In Progress", gray clock) — no hard gate fails but ≥ 1 hard gate is
  still unanswered. Shown instead of GREEN/YELLOW until qualification is complete.
- Gates are skipped (not RED) when the corresponding requirement is empty / 0 (the
  app-wide "no requirement" sentinel). Exception: `outdoor` and `freezer` are boolean —
  unchecked = no requirement, always skipped.

### Lift / transfer gate (lift class)

Each vehicle has a `liftClass` (`src/lib/vehicleLibrary.ts`):
- **forklift** — lifts a load up to any height up to `maxLiftHeightFt` (e.g. onto racking).
  CB18.
- **lift_table** — transfers within its deck range (`calc.deckHeightFt`), e.g. a stand or a
  roller top. E7/Oppent, ML2.
- **floor** — floor-to-floor only; no above-floor transfer. 8HBC (pallet truck), 8TB / M10
  (tuggers — they tow carts).

**Transfer type (Step 1, primary).** Step 1 has one **Transfer type** field
(`transferType`) — Forklift / Lift table / Pallet truck / Conveyor / Tow cart / Custom —
mapped by `TRANSFER_TYPE_SPEC` (calc/gates.ts) to both gates: the **transfer-method** gate
requires the mapped mechanism (`Lift`/`Conveyor`/`Custom`, or "tows carts" for Tow cart), and
the **lift** gate uses the mapped need — Forklift → lift-to-height (its `maxLiftHeightFt` must
cover the higher of the **pick-off and drop-off heights**; a project saved before 2026-12-15
with neither height falls back to its old single transfer height); **Lift table, and Conveyor with a
height given** → transfer at deck height: a forklift needs the reach, a lift table needs each height within its
deck range (`calc.deckHeightFt`, 1–4 ft on the E7 and ML2; **review** if a vehicle has none on file). Its deck
may move between two heights, but not from or to the floor (0 ft), and a conveyor needs both the same; **Pallet truck** → picks from the floor, so a lift table fails and any height given must be
within reach; Tow cart and Custom → no lift constraint; Custom is
always a **review**, for every vehicle (owner, 2026-12-22).

**Ramp and Refrigerated: green, yellow, red (owner, 2026-12-22).** Ramp: no ramp, or a slope within the
vehicle's rating → pass; slope not given → review; steeper → fail. Refrigerated: cold-rated → pass, else
review, and the reason says when the site is colder than the vehicle's minimum. The coldest temperature is the
customer's own answer, 35°F when blank, and Step 1 asks it beside *Refrigerated* / *Freezer*.

**The reviewed fit matrix (owner, 2026-12-22).** The owner reviewed 86 answers across the six vehicles; every
result is pinned in `src/lib/__tests__/fitMatrix.test.ts`. Beyond the rules above and below:
- **Wi-Fi** (`network`): none → fail; not answered → review.
- **Site conditions** (`site_conditions`): wash-down → fail; rough floor or dust → review.
- **Special applications** (`special_work`): very narrow aisles → fail; trailer work → review on
  the CB18, fail on the rest. A trailer that is a move's own stop is judged on that move only.
- **Pick / drop location** (`stop_type`, once per move): trailer, drive-in or pushback rack → review on the CB18,
  fail on the rest.
- **Stretch wrap** and **bottom boards** (`stretch_wrap`, `bottom_boards`; CB18 and 8HBC40A only): wrap over the pockets, or boards across the pallet bottom
  (*Yes* or *Not sure*, `bottomBoardsBlock`; read only while a load is a Standard Pallet) → review.
- **Drive aisle** (`drive_aisle`): `driveAisleWidthFt` against the widest of the vehicle, its load and its cart,
  plus 6 in each side; narrower → fail. Vehicle alone: CB18 5.19 ft, 8TB50A 4.33, 8HBC40A 3.71, E7 3.68, ML2 2.98, M10 2.22.
  Both aisles compare unrounded; a need prints rounded up and an aisle rounded down, to 0.01 ft (owner, 2026-12-23).
  A load may ride either way round, so its shorter side decides a fail; fitting only that way is a review. A towed
  cart's width (`cartWidthIn`, or a *Cart* load's) counts as given and stands in for the load on it. Runs per load.
- **Rack aisle** (`racking_aisle`, per move with a racking stop): `rackingAisleWidthFt` against
  `calc.rackingTurnFt` plus 6 in each side (CB18 12 ft, 8HBC40A 13.9 ft). Wide enough → pass; within 1 ft → review; narrower → fail,
  reading *Can drive this aisle, but can't turn to place into the rack*. Other moves are not affected.
- **Cart train** (`cart_train`, tow-cart moves, towing vehicles): loaded train weight (or carts × the load the move is tied to, else
  the heaviest)   over the pull → fail. The M10 drives under the cart: too little clear height or width → fail; a cart outside its
  size limits → review.
- **Temperature**: a coldest or warmest temperature outside the vehicle's rating → fail.
- **Load size not answered** → review. **Pallet entry *Not sure*** → review on the 8HBC40A.
- **Totes** are not carried loose by the CB18 or 8HBC40A.
- **Certifications**: not listed → fail; ISO 3691-4, ANSI B56.1 or ANSI B56.5 not listed → review. No vehicle is VDA 5050,
  and only the CB18 lists ANSI B56.1 (owner, 2026-12-26).
- **Load type Other** → review. **Ramps *Not sure*** → review. **ML2** fails a load larger than 48 × 40 × 50 in
  (`calc.maxReviewLoadIn`). **8HBC40A** reviews both pallet entry types.
- Traffic stays informational.

**Review a vehicle's fit (Step 02; owner, 2026-12-22).** Hovering the requirement checks still lists them; clicking
(*Review fit*) opens a panel with the same rows, under a count (*2 rule it out · 1 to review · 9 pass*). Each line gives the reason in a few words (*1,960 lbs short*; the hover
shows only the worst), the site's answer, the vehicle's figure, and a *Change* or *Answer* link to its
Intake section. A phone's vehicle sheet shows the same list (`src/lib/fitChecks.ts`, `FitReview.tsx`).

**One fixed order (owner, 2026-12-22).** Every vehicle lists the same checks in the same order, whatever the result
(`CHECK_GROUPS` in `src/calc/gates.ts`; `GATES`, the *Active Requirements* strip and the exports follow it):
1. **Basics** — Weight Capacity · Load Size · Payload Type · Transfer Method · Lift / Transfer
2. **Space** — Drive Aisle · Rack Aisle · Ramp
3. **Pick and drop** — Pick / Drop Location · Cart Train
4. **Pallet details** — Pallet Entry · Bottom Boards · Pallet Stacking · Stretch Wrap
5. **Site** — Operating Environment · Temperature · Site Conditions · Wi-Fi · Special Applications · Certifications

A check is listed when it applies to at least one vehicle in the library. On a vehicle it doesn't apply to, its row stays,
as *N/A*, in the hover list and *Review fit*, still showing the site's answer; the card's bar and count leave it out. So
does *No data*, a check the vehicle file has no figure for (*10/15* counts only checks with an answer).
Text beside the count says how many are left out, so they add up to every check: *10/15 · 2 N/A · 1 no data*. With several loads or moves a check is
still one row: the worst result, naming the load or move. A check that fails only on a load or move the vehicle leaves to
another reads *Some loads* / *Some moves* and counts as N/A; when no move is left that the vehicle can do, it is a fail. The verdict rules are unchanged.

**Filter by result.** *Compatible*, *Review*, *Not Compatible* (and *In Progress* while there are any) filter the vehicles
from one set of tabs (*Fit results*, above).

**Questions added for it** (Intake and questionnaire): *Boards across the bottom?* for pallets, and for a tow-cart move
the train: carts, total loaded weight, clear height and width under the cart, and the cart's size unless a *Cart* load
already gives it. Both forms ask *Drive aisle width* (the narrowest aisle
the vehicle only travels through) and, once a stop is racking, *Rack aisle width* (between rack faces, where it turns
to pick or place), and ask the coldest and warmest temperature for *Refrigerated* or *Freezer* only (2026-12-26). Choosing *Ambient* clears both; a
stored one still shows, because the fit check reads it.

Step 1 asks each of these in *General Site Info* (Wi-Fi, temperatures, floor, dust / wash-down, special applications, and
*Not sure* on ramps), so a result can always be traced and changed there. Wi-Fi moves up from Part B; it still
scores on Pricing.

**Stacking (owner, 2026-12-22).** Only a forklift (CB18) stacks or destacks: *Yes* rules out every other
vehicle; on the CB18 a flat, other or unspecified stack is a review and an interlocked one fails. *Not sure*
is a review for all. With several loads the check runs on the stackable ones only.

**Load carried (owner, 2026-12-22).** With two or more loads *and* two or more pick-up/drop-off sets, each
set asks which load it carries (`transferLoadId`; blank = any). A set tied to a load the vehicle doesn't take
is *Not done*, and a load whose every move the vehicle can't do is *Not carried*, so a vehicle needs at least
one load it can both carry and move.

**More than one pick-up and drop-off (owner, 2026-12-18).** A site often moves loads more than one way
(floor → racking at 6 ft *and* conveyor → floor). Under the block, *+ Add another pick-up and drop-off*
adds the same three questions again (transfer type, pick-off, drop-off, with heights) as **Pick-up and
drop-off 2**, 3, 4, each with *Remove*. The first set stays in the project's own fields
(`transferType`, `pickContext`, `pickHeightFt`, …); sets 2–4 live in `extraTransfers[]` (same field
names, max 3) — no mirroring, and older projects load unchanged. Step 2 checks the **transfer-method
and lift gates once per set** (`ApplicationRequirements.transfers`, set 1 evaluated exactly as before)
and rolls up like loads: none passes → *Not Compatible*; otherwise the vehicle is judged on the sets it
can do, a set it can't shows grey (*Not done*) and the card says *1 of 2 moves* under the verdict. Every set's locations count everywhere the first set's do: the Pricing *Pick/drop
style* picks, the racking and trailer answers the questionnaire derives, the questionnaire PDF, the
project PDF and the deck's lift height.

**Pick-off / drop-off (2026-12-15).** The intake and the customer questionnaire render the
same block (`src/components/PickDropHeights.tsx`): **Transfer type**, **Pick-off from**,
**Drop-off at**. Each side is a location dropdown (`PICK_DROP_LOCATIONS` in
`src/lib/pickDrop.ts`: Floor, Stack, four racking types, Conveyor, Lift table, Trailer,
Machine, Custom) with its height beneath. **Floor** sets the height to 0 and shows no box.
On a **Conveyor** location, or with a Conveyor transfer, the height is asked as **Top of
roller (TOR)**. There is no separate max-lift-height, transfer-height or top-of-roller
question: one height per side (`pickHeightFt`, `dropHeightFt`). `transferHeightFt`,
`maxLiftHeightFt` and `topOfRollerHeightFt` stay in the schema, deprecated, so older
projects and questionnaires still load; the questionnaire PDF prints them only when set. Legacy projects without `transferType` fall back to `transferMethod` +
`liftTypeNeeded` + the pick/drop heights below.

Legacy: Step 1 once captured **Pick Height** and **Drop Height** (ft above floor; both
default 0 = floor-to-floor). The `lift_height` (hard) gate fallback:
- Skips when `max(pick, drop) ≤ 0` (no above-floor transfer requested).
- **forklift**: passes when `maxLiftHeightFt ≥ max(pick, drop)`.
- **lift_table**: passes when `pick == drop` (matched height); fails any elevation change. (Projects with a
  transfer type use the deck range above.)
- **floor**: fails any above-floor transfer.

Back-compat: when pick/drop are unset, the gate falls back to the legacy single
`maxLiftHeightFt` requirement (treated as a floor→`maxLiftHeightFt` lift).

### Payload-type gate (carts)

The hard `payload_type` gate passes when the vehicle carries the unit type **directly**
(`payloadTypes`) **or** tows carts that carry it (`towsCarts && cartPayloads.includes(unitType)`).
So a Standard-Pallet project matches a pallet-cart tugger (m10, 8tb50a) — it still fails the
lift gate if a height transfer is required. The reason reads "Tows carts that carry …";
a vehicle that tows only with an option (`towingRequires`, none today) adds "(needs a …)".

**ML2 and E7 do not tow for now (owner, 2026-12-22).** Their files hold no `towsCarts`, `cartPayloads`, `Pin` method
or `Cart` payload, so a Tow cart project rules them out, and the E7 no longer fits a Tote project (it carried totes
only on carts). The 8TB50A and M10 tow. To bring it back, restore those fields (ML2 with `towingRequires: "pin
topper"`); the gates and the 3D viewer's carts read them. A saved flow that used a removed method takes the last
one the vehicle has left (`methodIndex`).

> **Vehicle data note:** `liftClass` for CB18 (forklift), E7 (lift table), and 8HBC (floor)
> is confirmed by the user; ML2 (lift table), M10 and 8TB (floor) are inferred from category
> and transfer methods — confirm against cutsheets.

---

## Step 2 — View in 3D

A vehicle whose JSON declares `display.model3d` shows a **View in 3D** button: a chip in the
bottom-right corner of the card's photo, and in the phone detail sheet (`VehicleSheet`). It opens a
viewer (`Vehicle3DViewer`) that fills the page **below the header and step ribbon** — both stay
visible; focus moves to its **×** and returns to the button; **Esc** or **×** closes it. A vehicle without
a model shows no button — nothing else changes.

- **Data** — `display.model3d = { src }` is a GLB under `public/models/`
  (CB18: `/models/cb18.glb`, converted from TAL engineering's STEP, hardware stripped,
  meshopt-compressed — 2.4 MB; a model's JSON must carry no `extras`: the converter leaves megabytes of them, and a test checks; three's inlined `MeshoptDecoder` unpacks it. Coloured and lettered to
  match TAL's renderings: deep-blue covers and fork blades, black mast, carriage and chassis, a charcoal
  top cover with a grey band, yellow e-stop boxes and sensor-arm blocks; white decals for "CAUTION:
  48 VOLTS", the Bastian Solutions logo and "NO RIDING" on both sides, "CAUTION: AUTOMATIC VEHICLE" and
  the ANT driven badge on the rear, and "CB18" on the mast-top plates (logos reused from the ML2 STEP);
  ML2:
  `/models/ml2.glb`, from STEP 1304077 exported with face/edge properties, so it carries its own face
  colours (28) and logos — one `body` node; large colour groups decimated, small ones (labels, logos,
  buttons, lights) kept at full detail — 2.6 MB, ~1.4 MB gzipped. Colours are matched to TAL's marketing
  render where the STEP differs: charcoal top deck, the render's blue, white lettering and logos, a
  near-black control panel and HMI bezel, and a pale screen over the display opening; E7:
  `/models/e7.glb`, from Oppent STEP 1049559 in its own face colours, one `body` node — the thin white
  side panels keep full detail (they break up when decimated), the rest is decimated — 2.8 MB, 1.4 MB
  gzipped; 8TB50A: `/models/8tb50a.glb`, from STEP 1263018, coloured to match photos of the truck (orange body and seat panel, black bumpers, grey battery box), one `body` node, 62k
  triangles at full detail, drawn double-sided (some label faces are wound inward) — 0.7 MB; 8HBC40A:
  `/models/8hbc40a.glb`, from STEP 1300407, which carries few colours, so parts are coloured by
  assembly and region to match the brochure (orange cowl, platform, backrest frame and forks; grey
  battery; black bumpers and scanners). Its battery is the 8TB50A's battery block, placed in the
  compartment (STEP 1300407 has only the compartment walls). Fasteners are dropped — 130k
  triangles, 1.5 MB. White and yellow markings are materials named `decal`; the scene draws them with a
  depth offset so they don't flicker against the panel they sit on). The GLB's frame: feet, Y up, fork face at x = 0, body toward +x, and up to four
  named root nodes — `body` (fixed), `car` (carriage + forks), `st2`, `st3` (inner mast stages).
  Free-lift is a mast spec, `calc.freeLiftHeightFt` (optional, feet; CB18 5.175 ft = 62.1 in).
- **Fork length (pallet truck)** — a model with `fmid`/`ftip` nodes and `display.model3d.forkLengthIn`
  (the length it is drawn at) plus `forkLengthsIn` (TAL's standard options) gets a *Fork length* choice
  in the sidebar, under *Forks* (8HBC40A: drawn at 84 in; offers 48, 72, 84, 96 in; **CB18: drawn at
  48 in; offers 42, 48, 52, 54, 60 in** — owner, 2026-12-21 — its forks, one mesh on `car`, stretch from the
  fork face, and its length to the fork face does not change). Root nodes: `body` (power
  unit), `car` (platform, backrest, battery, fork heel — lifts), `fmid` (the forks' straight run, origin
  at its body end — lifts, stretched in x), `ftip` (tips — lifts, slides) and `lw` (load-wheel arms,
  origin at their pivot on the fork, with an empty child `lw_axle` at the axle — they ride up with the
  forks and swing down so the wheels stay on the floor, as the linkage does; they slide with the tips). Choosing a length stretches `fmid` and moves `ftip`/`lw` by the
  difference; the *forks* and *overall length* labels follow (overall = `calc.lengthFt` + the
  difference). **Display only:** sizing, gates and the spec sheet still use the vehicle's stored
  dimensions (8HBC40A: 84 in forks, 11.56 ft overall). A pallet truck's dimension lines show overall length
  (not *to fork face*) and *overall height* (not *mast lowered*).
- **Compare with** — the sidebar's *Compare* lists every other vehicle with a 3D model, with its
  overall size (from `/api/vehicles`; shown once the model has loaded). Once one is chosen the category shows its short name; *None* removes it. Choosing one parks that vehicle at rest side by side
  with the first, at true scale: across the width with a gap between them (the larger of 1 ft or 30% of the
  first vehicle's width), fronts lined up (two mast trucks by their fork faces, otherwise by their front ends).
  The pair is centred on the turntable and the camera refits to it, keeping its viewing direction. A tag over
  each vehicle gives its name and overall size, *L × W × H*, from `calc.lengthFt`/`widthFt`/`heightFt` in the
  user's units. The second vehicle gets the same dimension lines as the first (length, forks, width,
  height, by the same rules), shown and hidden with *Show dimensions*; the gap leaves room for them (at
  least five dimension offsets). **It does everything the first does** (2026-12-21): one fork-height slider
  drives both, each stopping at its own maximum (the slider runs to the taller of the two), *Run a lift
  cycle* lifts both, *Load* puts its own load on it (pallet or tote, by its payload), and *Dimensions* draw
  on it. Fork length stays the first vehicle's. *None* removes it.
  With a one-way aisle shown it parks beyond the aisle's edge; two-way, it drives the passing lane. Switching vehicles replaces the
  second one; a model still loading when another is chosen is dropped. Display only.
- **Load** (2026-12-21) — the sidebar's *Load*: **None**, the **Standard** pallet (48 × 40 × 48 in) or
  tote (24 × 16 × 12 in), **each of the project's own loads** from Intake (`loads[]` with length, width and
  height — by name and size), or **Custom size** (L × W × H fields in the header's units). Length runs
  along the forks; on forks the load's back face sits at the fork face, on a top deck it is centred. A
  pallet vehicle draws a pallet base with a carton; a tote vehicle an open tote. Both vehicles carry it
  when comparing. A note flags a load that **overhangs the fork tips** (by how much, against the chosen
  fork length) or is larger than a top-deck vehicle's footprint. The aisle's envelope is the wider of the
  vehicle and the shown load. Display only: nothing is stored, and no gate or quote reads it.
- **Aisle clearance (ANSI/ITSDF B56.5)** (2026-12-21) — the sidebar's *Aisle width* (**Off / One-way /
  Two-way**, off to start) draws the aisle on
  the floor around the vehicle: its lane, a striped amber **clearance band** on each side, solid aisle edges
  and dashed lane lines, with each band's width and the total (*159.6 in aisle*) labelled at the far end. The
  rule is the owner's (D-2), in `src/calc/aisleClearance.ts` (pure; same values as the simulation's
  `B56_5_RULE`): **below 1.2 m/s, 6 in per side; at or above, 0.5 m (19.7 in) per side**, measured from the
  **envelope** — the wider of the vehicle (`calc.widthFt`) and, when it is shown, its pallet (40 in across).
  The category then shows:
  - **One-way / Two-way.** One-way: envelope + 2 clearances. **Two-way: two vehicles pass with one shared
    clearance between them** — envelope + passing envelope + 3 clearances. A second vehicle drives the
    passing lane, turned to face the other way: the **compared vehicle** when *Compare with* has one (it
    leaves its parking spot beside the first and uses its own width), otherwise a copy of this one.
  - **Full speed · N m/s / Below 1.2 m/s** — the rated loaded speed (the faster of the two vehicles,
    two-way) sets the clearance; *Below 1.2 m/s* shows the reduced 6 in aisle for a slowed zone. A vehicle
    whose top speed is already below 1.2 m/s shows only the 6 in rule.
  - **Clearance** per side, **Aisle width** (in the user's units, plus feet or metres) and the working
    (*2 × 50.3 in + 3 × 19.7 in*).
  Turning it on, or changing lanes, re-centres the turntable on everything and refits the camera so the
  whole aisle is in view. Every vehicle with a 3D model, including the ML2, shows it. Display only — the
  quote and the gates do not read it.
- **Drive route** (2026-12-22) — starts with the vehicle's dimensions hidden (*Dimensions* brings them back; leaving
  the route restores them). The sidebar's *Try it* group has *Drive route* (Off, or the turn; its radius or pick height sits under it) for a vehicle whose
  `display.model3d` declares `pivotXFt`. The vehicle runs a short route on one timeline, with a choice of turn
  (owner, 2026-12-22). Maths: `src/calc/driveRoute.ts` (pure).
  - **Pick / drop** — drive up the aisle, turn 90° on its pivot, (raise), back in, pick, drive out, (lower),
    turn back, drive away.
  - **Radius turn** — roll round a 90° corner with the pivot on an arc, carrying the load when shown. The
    radius starts at the vehicle's `turningRadiusFt` and can be typed; E7 and ML2 (0: spin in place) start at
    4 ft, marked *assumed*. A compared vehicle takes the same corner, never tighter than its own radius.
  - **180° turn** — turn round on the pivot and drive back down the same aisle.
  - **Full speed** (owner, 2026-12-23) — each route starts at the vehicle's full speed and drives on until it is back at it:
    the straights are as long as its own speed and acceleration need, plus half a second held at full speed, and never less than the
    vehicle's length plus 8 ft. CB18: 26 ft each way to reach 9.84 ft/s.
  - **On the floor:** the **pivot's path** (red), everything the **vehicle and load sweep** (grey) and the
    **B56.5 clearance** (amber): 19.7 in per side while at or above 1.2 m/s, 6 in below it and all round while
    turning. An outline of the current clearance travels with the vehicle. The static *Aisle* bands are hidden
    while a route shows.
  - **Timeline bar** above the view bar: play / pause, a scrubber, one button per leg (jumps to it), the speed
    and clearance at that moment, playback at 1× (real time) or 3×. It starts playing, except with reduced motion.
  - **Pick height** (a stacking vehicle, in the sidebar): floor, half and full lift; above the floor the load waits on a rack.
  - **Lane through the turn** (radius turn) = from the inside flank to the furthest outside corner of the
    vehicle or load round the arc, + 6 in each side.
  - **Right-angle aisle** (and the **180° turn aisle**, the same width) = swing radius of the body end + swing radius of the load end (or load) + 6 in each
    side, and never less than the straight drive needs at the speed reached. Worked from the drawn model and the
    shown load, so fork length and load size move it. Informational: no gate or quote reads it.
  - **Pivot (`pivotXFt`, ft along the model's x):** the point the vehicle turns about. CB18 1.75 (from the
    cutsheet's 4.82 ft turning radius); 8TB50A 1.90 (its fixed wheels; reproduces the 4.65 ft radius), with its
    hitch end at +x (`loadEnd: "+x"`); 8HBC40A −5.02 (load-wheel axle; cutsheet wheelbase 105.2 in + 14.65 in
    bumper to drive tire), moving with the fork length; E7 and ML2 0 (drive wheels at the centre). Drive type
    needs no field of its own: every vehicle is shown turning about this one point.
  - **Assumed:** 4 s per 90° turn (no vehicle file has a turn speed; it moves the time, not the path), 1 m/s
    round a radius turn (so 6 in clearance), and 0.5 ft/s lift where the file has none. Speeds, reverse speed and acceleration come from the vehicle file.
  - *Compare* runs both vehicles on the same clock, the second in the next aisle. A vehicle without forks
    drives onto the pick point; one that only tows (8TB50A) backs up to it. The **E7** has four pickups, chosen in
    *Accessories* (owner, 2026-12-25). Under *Lift table*, picking one plays its *Pick / drop* route: a **stand** (default; plain side frames with a ledge) or a
    **drag chain** (owner's picture: side frames with short rollers inside, a post at each front corner, drive shaft and
    motor at the back). It drives in between the frames, under the pallet, raises it clear and backs out; the pallet rests
    half the deck's rise above the lowered deck. Then its two **roller conveyor** toppers. Each station (`pickStations.ts`) fits the shown load; its size is drawn, not a product's. Starting the route shows the load; the lift tools
    leave the route. Display only: nothing is stored.
- **Carts** (2026-12-22) — the 8TB50A tows **1–5 carts** (the ML2, with its pin
  topper, once its towing is back): the sidebar's *Carts*
  set how many, the steering and the size (length, width, deck height, tow bar, in the header's units).
  Maths: `src/calc/cartTrain.ts` (pure).
  - **2 fixed + 2 swivel** — fixed wheels at the back, swivel casters in front, tow bar rigid with the cart. The
    fixed axle can only roll straight, so it trails the hitch and each cart cuts inside the one ahead.
  - **Quad steer** — the tow bar steers the front wheels and the rear ones steer equal and opposite, so front and
    rear run on the same circle and the cart stays close to the tugger's path.
  - **In a route** the swept floor and the B56.5 clearance cover the whole train. *Pick / drop* becomes **Stop**
    (alongside, then on: a train never backs up); **Radius turn** gives the **minimum aisle**: the
    narrowest pair of equal aisles meeting at a square corner that the whole train clears, drawn as walls;
    **180° turn** becomes a U-turn loop and the one aisle it fits in. Both include the B56.5 clearance at each
    moment's speed. Two **center lines** are drawn, the tugger's (solid) and the last cart's (dashed), with the
    furthest they run apart (*Last cart cuts in*). The corner radius starts at
    10 ft and can be typed. A warning shows when carts touch in the turn.
  - The carts carry the shown load (the vehicle doesn't). The *Aisle* bands take the cart's width.
  - **Assumed until TAL's cart drawings:** 60 × 48 in deck at 14 in, 24 in tow bar, wheels 6 in in from the ends,
    a 5 s stop, a pin topper (a plain stand-in at the vehicle's centre). Towing capacity is not checked. Display only.
- **Topper** (2026-12-22) — for a vehicle with `display.model3d.toppers` (the ML2 and, from 2026-12-23, the E7): the sidebar's *Accessories* (what gets added to a vehicle; owner, 2026-12-23) fits
  one of the listed tops, drawn from TAL's CAD (the E7's are drawn by us, see below), and plays its work once; *Run a transfer* (▶) plays it again. Display
  only: no gate, price or saved project reads it.
  - **Pictures** (owner, 2026-12-25) — each row shows the vehicle with that top fitted, and *None* / the standard top the
    vehicle as it comes. A conveyor's has one red arrow per lane, pointing out the end loads leave by, or two-headed when both
    ends are open (`bothEnds`; none today: every one has a stop at the far end). Not in the 3D view (owner). They are rendered from the same models (`scripts/topper-previews.mjs`) to a `.webp` beside each
    `.glb`; run it again when a topper or its vehicle's model changes. A test checks none is missing.
  - **Conveyor** (one entry per variant) — a floor conveyor stands on the side the topper hands over (`side`), one per
    lane (`loadsAtFt`), its rollers level with the topper's. The shown load rolls across and back, each way in the
    vehicle file's *Conveyor* time. *Load* warns when a load is longer than the guides' opening
    (`openingIn`); `toteIn` replaces the standard tote where that is too long. Size labels, the aisle and routes use the
    size with the topper on (`sizeFt`). An **end-transfer** one (`side: "-x"`) carries its loads in a line and rolls them
    all off over the front onto one floor conveyor, the vehicle file's time per load; its opening limits the load's width.
    Loads that share a side lane (two deep) share its floor conveyor and take the vehicle file's time each.
  - **E7 conveyors** (owner, 2026-12-23) — *Front to back* and *Side to side*, one pallet each. They stand **in place of the
    lift table**: it comes off the model, *Lift* leaves the sidebar, and a route has no stand, drag chain or lift. The *Lift table*
    is the E7's standard top, so *Accessories* lists it first, marked *Standard* and picked by default, in place of *None* (owner, 2026-12-25); picking it puts it all back. **Assumed until Oppent's drawing** (`scripts/topper-e7.py`, in the style of the ML2's): rollers at 24 in,
    42 in and 50 in between the guides (for a 48 × 40 in pallet, 48 in along the vehicle), all sizes, controls and antenna.
  - **Cart pin** — the pin drops, the ML2 backs out from under the cart, drives back in, the pin rises into the cart's
    plate and it tows the cart away and back. While the pin (drawn red) moves, the cart turns see-through
    and the camera comes in on it, unless the user has moved the view. The ML2 carries no load of its own meanwhile.
  - **Drive route** with a topper: *Pick / drop* stops where that topper works. A side conveyor pulls up **beside** its
    floor conveyor (no turn), an end-transfer one turns to **face** it at the aisle's edge, and the waiting loads roll
    aboard. The pin drives in **under** its cart, raises (2 s, assumed), backs out with it and takes it along; the
    aisle, sweep and clearance then cover the cart. The radius and 180° turns carry the loads or tow the cart. Beside a
    conveyor the aisle is the vehicle's drive-past width; the conveyor itself stands inside that clearance.
  - On the turntable an aisle or a comparison keeps the topper and puts the floor conveyor or cart away. Fitting a topper turns the size labels off (*Show dimensions* brings them back); *None* restores them.
  - **Assumed:** the floor conveyor (4 ft long, or as long as the line; 1½ in gap), the pin's travel (0.22 ft, to just under the deck; the CAD
    shows it raised only), and the cart sequence's speeds and distances.
  - **Adding one:** `scripts/topper-from-step.py` turns the STEP file into `public/models/toppers/*.glb` (its CAD's own
    ML2, sample totes and small screws left out), then one entry in the vehicle's JSON.
- **Theme** — the scene's background, floor and dimension colour come from the app's theme tokens and
  follow the light / dark switch while the viewer is open.
- **Pan** — right-drag (or a two-finger drag) pans the view; the view bar's *Pan* toggle makes a left-drag or
  one-finger drag pan instead (right-drag then turns). A camera view button re-centres the view.
- **Lift** — a slider from 0 to `calc.maxLiftHeightFt`, and *Run a lift cycle*. The carriage rises
  alone up to `calc.freeLiftHeightFt` (free-lift), then `st3` extends by the excess and `st2` by half of it.
  A lift table (E7) instead raises its `deck` node by `calc.liftStrokeFt` (E7: 100 mm, Oppent data sheet
  Rev.BS) while its `bellows` node stretches to fill the gap; the slider reads *Deck height* and a short
  stroke still takes about 2 s, so the motion is visible. `liftStrokeFt` is display-only — no gate
  reads it. A model with neither `car` nor `deck` turns and zooms but has no lift controls.
- **Controls** (2026-12-23) — drag to turn, wheel or pinch to zoom (the wheel eases). Two places: a **sidebar on the left**
  for what you look at, set up and try, and a **view bar along the bottom** for the camera (¾, side, front, rear, top,
  *Fit to screen*, *Turntable*, *Pan*). *Fit to screen* brings everything shown back into frame (a route included) without
  changing the side it is seen from. Both appear once the model has loaded; the vehicle's name and ✕ sit at the sidebar's top.
  - Sidebar: icon, category and its current choice, in three groups. **Look** — *Dimensions* and *Spec sheet* (each an on/off
    button), *Components*, *Aisle width* (noted *ANSI B56.5*). **Set up** — *Load*, *Accessories*, *Carts*, *Forks* (length). **Try it** —
    *Lift* (height slider, run a lift cycle), *Drive route*, *Compare*. A category shows only if the vehicle has it.
  - Clicking a category opens its options under it, one category at a time. The round arrow folds the sidebar to
    icons; options then open beside their icon and close on a choice that starts something moving or a click on the
    model. At 900 px and narrower it is always folded. Esc closes the open category, then the spec sheet, then the viewer.
  - **Components** (owner's lists, 2026-12-23) — from `display.model3d.parts`: name, a sentence on what it does, where each one
    sits (`atFt`, model frame, ft) and half the box around it (`halfFt`). Open, every component has a dot with its number in the
    list, faint on the vehicle's far side, and the size labels step aside. Picking one (in the list or its dot) turns the view to
    it, takes the dots away and fades the rest of the vehicle: what is inside its boxes stays solid, with its name above.
    *Show all*, picking it again or opening another category brings the vehicle back. Boxes ride the carriage or lift table
    (`on`) and follow the fork length (`forkTip`). The one a topper mounts on (`mount`) becomes the topper fitted. On a phone
    the list closes on a pick. Hidden during a route.
    The CB18's ifm camera is not in its CAD: `scripts/cb18-ifm-camera.py` draws it into the model (run again if the model is replaced).
  - The model, view bar and route timeline centre in the space the sidebar (and an open spec sheet) leave.
  - What they show: *Load* (a 48 × 40 in
  pallet on the forks for a pallet vehicle, an open 24 × 16 × 12 in tote on the top deck for a tote
  vehicle; a vehicle without a mast carries its pallet centred on the top deck), *Show dimensions* (overall length, width and height from `calc` — "to fork face" / "mast lowered"
  on a mast vehicle — drawn on the model's measured extents, in the header's Imperial / Metric units and
  relabelled live when they change, as are the fork-height readout and the spec pane). Dimensions and turntable start **on**; the load starts **off**. Camera distance, zoom limits
  and dimension markers scale with the vehicle, so a 3 ft ML2 and a 6 ft CB18 both fill the view.
- **Spec** — the side panel is the same `VehicleSpecSheet` the card's back face shows. It starts
  **collapsed**; *Spec sheet* in the sidebar opens it, and again (or Esc) folds it.
- **Loading** — three.js and the model download when the pointer or focus reaches *View in 3D*, or when the viewer opens (dynamic
  import); the card grid is unchanged in weight. Models and vehicle photos are cached for an hour (`next.config.ts`), so a replaced
  file can take that long to reach a returning visitor. Vehicle photos are PNG, at most 800 px, under 250 KB (a test checks). While it downloads the viewer shows a percentage; a model that fails
  to load or place says so (never an endless *Loading*). No WebGL → the viewer says so and shows the spec sheet. The
  scene draws a frame only while something moves (lift, camera, turntable), so an idle viewer costs
  no GPU time.

## Step 2 — Vehicle cutsheet download

Each vehicle JSON declares a `display.cutsheet` path (e.g.
`/cutsheets/cb18.pdf`). The manufacturer PDFs live in
`public/cutsheets/{id}.pdf`; the 8TB50A/8HBC40A brochure is duplicated under
each vehicle id so each card downloads with a sensible filename. When a
`VehicleCard` is flipped to its back face, a small **`Spec sheet ⤓`** link sits
in the **top-right of the back-face title**. Clicking it downloads (or opens in
a new tab) the vehicle's cutsheet; the click calls `stopPropagation()` so it
does not bubble up and flip the card back.
