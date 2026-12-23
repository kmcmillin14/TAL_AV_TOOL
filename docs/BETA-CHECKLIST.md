# Beta checklist — and the move to company Azure

Owner decision (2026-12-09): **Option A** — beta ships from `feature/fleet-simulation` with Simulation
**hidden**; Simulation continues as a second revision on its own branch. Hosting is **internal**
(company Azure). Editing continues in VS Code with GitHub Copilot (Claude Opus) and/or Claude Code.

**What goes to production (owner, 2026-12-10):** everything built so far **except Simulation** — light/dark,
the Help menu and walkthrough, Sizing's tabs and Operations section, the investment summary, pricing
tiers, the lint and security fixes. It all ships from `feature/fleet-simulation` → `main`, built with
Simulation **off**. Simulation stays on `feature/simulation-v2` only and is not part of the beta.
(The non-Simulation work is interleaved with Simulation commits over 139 commits, so a Simulation-free
copy of the code is not practical; the build switch hides it, and its pages redirect.)

Tick items as they land. **Owner** = decision or data only the owner can give. Risks and rationale for
hosting live in `docs/DEPLOYMENT-AZURE.md`; this file is the to-do list.

---

## 0. Decisions (owner)

- [x] Operations view while Simulation is hidden: **under Sizing**, section 04 (2026-12-10); its fleet
      math and assumptions fold into one collapsed card.
- [x] Lint's 84 pre-existing errors: fix, or accept for beta? — **Fixed** (2026-12-10): 0 errors.
- [ ] Feedback route in the **?** menu: an email address or a form?
- [ ] May everyone with app access see the price book? (The app runs in the browser — anyone who can
      open it can read the prices. Internal hosting + SSO limits that to staff.)
- [ ] Hosting: **App Service (Linux, Node 20+) + Easy Auth** (recommended) vs Container Apps vs SWA.
- [ ] Are any beta users on VDI / non-persistent desktops? (Projects live in browser storage; VDI wipes it.)

## 0b. Before beta — owner's list (2026-12-10)

The features the beta needs. Each starts with the owner's answer to its question, then spec → build.

- [ ] **Finish the Investment Summary UI** (Pricing's investment summary, and slide 27 of the deck;
      return on investment moved to 06 Presentation). *Owner:* what is missing or wrong today — a list or a marked-up screenshot.
  - [x] **Quote-style summary (2026-12-10, pushed):** one table — Item · Qty · Unit price · Amount —
        with Hardware, Software, Professional services and Options as tinted section rows, subtotals
        and *Total investment* in the Amount column. Capped at ~1,100px and centred; Unit price hides
        on phones.
  - [x] Hardware and Options are **set prices**; only Software and Professional services carry the
        ROM range (the total range is much narrower than before).
  - [x] Software and services lines are **Qty 1**, marked *Included*; vehicles list *Includes forks,
        battery, charger* (from the vehicle JSON).
  - [x] **ROM options list** (`rom-options.json`): extended warranty 2–5 yr, remote support 2–5 yr,
        24-hour go-live support, additional vehicle (hardware only, Qty), additional training (Qty).
        Added in a pop-up; **×** removes one in a click. Spare batteries / accessories sit here.
  - [x] Complexity shown as **Tier 1 / 2 / 3** with a three-step scale; *Edit answers* opens the
        questions.
  - [x] **One tier per bucket for the whole fleet** (no vehicle floors); a small **Priced at** drop-down
        in the question pop-up's corner sets it manually, no reason field.
  - [x] **Unpriced buckets fold to their header** until their questions are answered; the line items
        appear after.
  - [x] **Adders in one column (2026-12-10, pushed):** *+ Inputs for pricing* (Software, Professional
        services) and *+ Add option* are the same red button, same width, in the Amount column. Once an
        option is added the total takes that spot and *Add option* moves beside the header.
  - [ ] **Beta review:** option prices (placeholders), whether the list is right for a ROM, and
        whether the table reads like TAL's real quotes.
- [ ] **06 Presentation** (owner, 2026-12-10: Pricing stays 05; Export becomes Presentation).
  - [x] Slide list with include boxes and *Ready* / *Needs input* + a link to the fix.
  - [x] On-screen preview of each slide, from the same content the PowerPoint uses (option A).
  - [x] Four outputs: editable .pptx, PDF (print → Save as PDF), .xlsx, .json.
  - [x] Fix: withheld prices no longer leak into the Financials / Investment / ROI slide titles.
  - [x] S27 Investment is the Pricing summary (owner, 2026-12-10): hardware set prices, software /
        services ranges, options, total range.
  - [x] ROI moved here from Pricing (2026-12-10, pushed): *Inputs on this slide* beside the Financials
        and ROI slides — operators per shift (Step 1's answer), labor rate, operating days,
        maintenance %, service life; the slide redraws. *Financial detail* (KPIs, pricing table, CAPEX
        chart) opens in a dialog. CAPEX is the Pricing total.
        **Check:** the inputs, the wording, and the payback figures on a real project.
  - [x] **Fits the window (2026-12-10, pushed):** no page scroll on desktop — the slide scales to fit,
        the slide list scrolls inside itself, one bottom bar holds *Back to Pricing* and the exports
        (fixes the export bar hidden behind the old Back bar). Phones stack and scroll.
  - [x] **Page through the slides (2026-12-10, pushed):** Previous / Next under the preview and the
        ← / → keys; multi-slide sections step through their slides (*slide n of 9*).
  - [x] **Appendix previewed (2026-12-10, pushed):** the worked sizing (*raw fleet*, *charging*, *fleet
        build-up*) with the project's numbers, Methodology, Cycle math and ROM sell price, in deck order.
        Screening verdicts, gate grid and cost detail are exported but not previewed yet.
  - [x] **Template slides as pictures (2026-12-10, pushed):** Cover, Company & Approach, product
        overviews, Services, Why TAL and Thank you, rendered with LibreOffice in Toyota Type; the PDF
        prints them too.
  - [x] **Every slide selectable** (Cover, Thank you, each appendix slide), *All* / *None*; the mouse
        wheel over the slide pages through the deck (2026-12-10).
  - [x] Every appendix slide previewed (verdicts, gate grid, cost detail too); the bar notes: same slides in both, PDF for
        sending, PowerPoint for editing (2026-12-10).
  - [ ] **Upkeep:** re-run `npm run render:template` whenever the PowerPoint template changes (needs
        LibreOffice + Toyota Type installed; the script stops if the font is missing).
  - [ ] **Operations on the slides** (review, 2026-12-10 — *Owner:* which to do):
    - [x] Material Flow slide leads with the operation map; trimmed table (route, moves/hr, vehicle,
          vehicles); Raw / + Chg to the appendix. — **Done differently (2026-12-16):** *How loads move*
          (one row per route, arrow weight = loads/hr) comes before *The routes in detail*; the table
          hides *Vehicle* with one chassis and *+ Charging* when it is zero; cycle math is in the appendix.
    - [ ] Fleet Sizing slide: one line each for redundancy (*covers 89% of demand with one vehicle
          down*) and battery runtime vs the shift.
    - [ ] Appendix *Assumptions* slide: one charger per vehicle, fleet works through breaks, 80% depth of
          discharge.
    - [ ] Sizing's Operations section: fold the fleet & flows tiles (repeat the Total Fleet panel) and
          merge Availability + Charging into one gauge.
    - [ ] **Fix first:** utilization reads 80% (gauge), 71% (Total Fleet panel) and 85% (chart caption)
          — pick one definition and label it.
  - [ ] **Data tables exported:** which tables go in the deck appendix and the .xlsx workbook, and
        that they match the on-screen summary (items, Qty, set prices, ranges, options).
        *Deck side done (2026-12-16):* the Pricing table (items, Qty, unit price, ranges, options, total)
        is now the body slide *Investment summary*; the internal sell price is off by default. **Still
        open:** the .xlsx check.
  - [x] **Deck story (2026-12-16, pushed):** nine body slides — Your application (three labelled
        columns) · The vehicle that fits · Every vehicle checked · Your fleet (what the vehicles are
        doing) · How loads move · The routes in detail · What shapes the project (tier scale, what adds
        complexity with its points) · Investment and payback · Investment summary; appendix A1, A2…
- [x] **Clearer routes in** (owner, 2026-12-10): Start's three cards say where they open — Check
      compatibility → Intake; Import intake form → library with fit markers; Size a fleet → library
      without them. The library shows no verdicts until Intake has answers; Sizing notes any flow whose
      vehicle fails the site. The ribbon stays as it was.
      - The library now judges with the same requirements as the deck (declared loads, pallet entry and
        stacking included), so its verdicts can be stricter than before and now match the deck.
      - A road-style ribbon (status chips, optional step hatched, *ROM deck* end cap) was built and
        **not kept** — owner chose the existing ribbon (2026-12-10).
- [x] **Start shows each path** (owner, 2026-12-10): under each card, Upload / User Input / Fleet Library
      → Chassis Evaluation & Fleet Library → Fleet Sizing → Pricing → ROM. The *Size a fleet* path opens
      the library as plain cards (no evaluation bars or compatibility), with *Show fit* to bring them back.
- [x] **Example project fits its own site** (2026-12-10): every flow runs on the CB18 AGF (the M10 and
      8HBC40A failed its transfer and lift answers), so it opens with no fit note; fleet 7, not 14.
      A test checks every sample flow fits.
  - [ ] *Owner:* keep the one-vehicle demo, or add a second load (e.g. carts on the pack lines) so a
        mixed fleet fits and the deck shows more than one vehicle?
- [x] **Intake: the asterisk means "fit check"** (owner, 2026-12-11): red `*` only on questions the fit
      check reads; grey *Pricing* / *Sizing* / *Info* tags on the rest. The side rail shows "N / 11 fit
      checks answered · X compatible · Y incompatible · See the library".
- [x] **Load size check (soft)** (owner, 2026-12-11): a load over a vehicle's max L × W × H → *Review*.
  - [x] **M10**: frame + 20 in each side (118.7 × 54.6 in). **CB18**: 60 × 81 in.
  - [ ] *Owner:* load-size limits for the **8TB50A** (shows *Not set* until filled).
  - [ ] *Owner:* the **E7** limit is 47 × 47 in, so a 48 × 40 GMA pallet shows *Review* on it — confirm the
        cutsheet figure.
- [x] **Stacking on the deck and PDF** requirement tables (owner, 2026-12-11).
- [ ] **Sizing page title** says *Fleet Engine* while its tab says *Sizing*. *Owner:* rename or keep.
- [x] **PDF removed** (owner, 2026-12-23): PowerPoint is the only presentation export. Was: *PDF tuned for sending* (agreed 2026-12-10: same slides as the PowerPoint, format suited to
      sending): sharper template-slide pictures (2× or vector) and a fixed 16:9 page with bookmarks,
      instead of the browser's print dialog. Word was considered and not chosen — PowerPoint is the
      editable copy.
- [x] **Export UI with preview and selection** — done as *06 Presentation* (above): all four
      outputs, slide choice, on-screen preview; PDF through the browser's print dialog.
- [ ] **Deck wording** (`src/content/deck-scope.json`): confirm the timeline phases and give typical weeks per phase. *Owner.*
- [ ] **Vehicle data on the cards:** speeds (loaded / unloaded), acceleration, deceleration, lift speed,
      shown on the Step 2 cards and spec sheet. The fields exist for all 6 vehicles
      (`src/content/vehicles/*.json`); acceleration and deceleration are estimates today (`calc.sim.dataNote`).
      *Owner:* the cut-sheet or OEM values for each vehicle.
  - [x] Loaded / unloaded and **reverse** speed, direction of travel, vehicle weight, safety scanners,
        navigation and pick & drop orientation on the spec sheet (2026-12-11 → 12-14, from the UVT
        exports and cutsheets; E7 from Oppent's digital twin).
  - [ ] Acceleration, deceleration and lift speed are not shown yet; the 0.7 m/s² acceleration is a
        template default in every export (*provisional*).
- [ ] **Intake forms:** customers fill a form; the answers import into Step 1. Options:
  - Microsoft Forms → its Excel export → import into the app (needs a column mapping).
  - The app's own questionnaire page (`QUESTIONNAIRE_ONLY` deployment; already exports a .pdf/.json the
    app imports).
  - *Owner:* which one — and is the questionnaire public, or sign-in only?
  - [x] **The app's own questionnaire, built out (2026-12-15):** main-app look, one question per row,
        *Not sure*, typed load rows with pallet size, folded follow-ups, an *Example* button; its PDF
        drags and drops onto Project Setup to import. Microsoft Forms is not built.
- [ ] **3D vehicle views on the cards**: a rendered image per vehicle on its card, and
      the interactive 3D model in the vehicle's detail view (as the CB18 viewer demo).
      *Owner:* a 3D model or CAD file per vehicle (the CB18 model exists).
  - [x] **View in 3D** (2026-12-16, local): a card button (and the phone detail sheet) opens a
        full-screen viewer — lift, pallet, dimensions, spec sheet. CB18 converted from engineering's
        STEP; other vehicles get the button when their `display.model3d` is added.
  - [ ] Card photos rendered from the models (sharper than the current 8TB50A / 8HBC40A photos).
  - [ ] STEP files for the other five vehicles (simplified exterior, moving parts separate).
- [ ] **Tier selection logic:** how a project lands in tier 1 / 2 / 3 (today: integration points against
      thresholds 5 / 11 and software 4 / 9 in `src/content/pricing/global-assumptions.json`).
      *Owner:* the rules — what counts as a point, and the thresholds.
- [ ] **Real prices in every placeholder:** see section 3 (price book). *Owner:* the price book.
- [x] **Complexity matrix by checkboxes on Pricing** (owner, 2026-12-10): when no intake form was uploaded,
      the engineer ticks the complexity drivers directly on the Pricing step and sees the scores live.
  - [x] One checkbox (or one choice, for the bands) per driver in `global-assumptions.json`:
        integration (pedestrian / forklift traffic, ramps, custom load, fleet size band, building size band,
        pick-and-drop count band, no AGV experience) and software (WMS, storage tracking, barcode
        scanning, other AGV traffic, automation interface).
  - [x] Each row shows its points; each matrix shows its total, the tier thresholds (5 / 11 and 4 / 9) and
        the tier it lands in.
  - [x] One source per fact: a box ticks itself from the Step 1 answer when there is one, and ticking it
        writes the same project field (no second copy to keep in step).
  - **Decided (2026-12-10):** editable even when a form was uploaded — ticking changes the same field
    Step 1 shows.
- [x] **Complexity questions with follow-ups** (owner, 2026-12-10): one editable list,
      `src/content/pricing/complexity-questions.json`, mirroring the owner's *Pricing complexity
      questions* sheet (https://claude.ai/artifact/HSmAujad7mG31ex5vaCxv5). Follow-ups under each Yes,
      sizes picked as bands, every question asked in the positive, *Engineering review* and *Not
      currently available* flags.
- [ ] **Beta review — complexity points and tiers** (kept as-is for iteration): reviewers work through
      real projects in the Configure cards and note where the tier feels wrong.
  - [ ] Point value for every question, follow-up and band (all *Proposed* rows in the sheet are
        placeholders). *Owner:* set them in the sheet, mark rows Approved or Dropped.
  - [ ] Tier cut-offs: Software max is now 33 and Professional services 62, but the cut-offs are still
        4 / 9 and 5 / 11, so most real sites land in *Complex*. *Owner:* new cut-offs.
  - [ ] Number of tiers: keep three (each has a multiplier) unless the review says otherwise.
  - [ ] Pushback rack: the sheet row has no option name, so it is not in the app.

## 1. Branches and release

- [x] Push `dce0589` (docs) to `feature/fleet-simulation`.
- [x] Create `feature/simulation-v2` from `feature/fleet-simulation` — Simulation work continues there
      (the *Later revisions — simulation* section of `docs/SPECIFICATION.md`: simpler path, 3D, exports).
- [x] `main` = everything except Simulation (2026-12-10). Beta work lands on `main` (via `feature/fleet-simulation` or short branches) — in place; work has been pushed to `main` since 2026-12-11.
- [ ] Tag `v1.0.0-beta.1`.
- [ ] Keep `feature/simulation-v2` current by merging `main` into it after each beta fix. The commit that removed Simulation from `main` is recorded on that branch as already merged (`git merge -s ours`), so later merges bring fixes without deleting Simulation.

## 2. Hide Simulation for beta (code)

- [x] **Superseded 2026-12-10:** Simulation is removed from `main` (it lives on `feature/simulation-v2`);
      the switch below exists only on that branch.
- [x] One switch, `NEXT_PUBLIC_SIMULATION` (unset/`0` = hidden, `1` = shown). **Note:** `NEXT_PUBLIC_*`
      values are baked in at **build** time — set it in the build pipeline, not only in App Service settings.
- [x] Hidden: the ribbon skips 04 and renumbers; `/step4` redirects to Sizing; *Verified* / *Use N in
      Pricing* / the verdict chip disappear from Sizing and Pricing.
- [x] Operations view moves to its decided home (decision 0.1) — placed under Sizing as section 04 (the recommendation); move it if you decide otherwise.
- [x] Pricing and the deck use Sizing's estimate (*Estimated*) and never mention a simulation.
- [x] Walkthrough and FAQ skip Simulation when hidden.
- [x] Projects that carry simulation data still load, save and export unchanged (data kept, not shown).
- [x] Spec + changelog updated (docs first).

## 3. Real pricing (owner supplies the numbers; data only — no code change)

- [ ] **Price book** into the JSON files:
  - [ ] each vehicle's `calc.priceRange` (min/max USD) — `src/content/vehicles/*.json`
  - [ ] integration and software base prices, tier multipliers (1/2/3) and point thresholds —
        `src/content/pricing/global-assumptions.json`
  - [ ] option amounts (warranty / remote support per year, 24-hour go-live, training per session) —
        `src/content/pricing/rom-options.json`
  - [ ] services / labour rates, ROM band (±20% today), unknown-input widening, rounding ($5k today)
- [ ] Remove both `_placeholderWarning` notes once real.
- [ ] **Regression tests:** 2–3 past quotes the tool must reproduce within the band.
- [ ] Exports stamp *Price book rev X, dated …* (deck + workbook).
- [x] **Security:** strip pricing from the public `/api/vehicles` response (the questionnaire deployment
      serves it anonymously and it includes `priceRange` today).
- [ ] Ownership: who updates prices, how often, with what sign-off (each revision in the changelog).

## 4. Quality gates

- [ ] `npx tsc --noEmit` · `npx vitest run` (589 green on `main`, 2026-12-16 — the 812 counted
      Simulation's tests, which live on `feature/simulation-v2`) · `npm run check:arch` — clean.
      All three pass on every push (pre-push hook); tick at the beta build.
- [x] Lint per decision 0.2 — `npx eslint .` 0 errors.
- [ ] Full run-through on a real project, Start → Export, light and dark.
- [ ] Exports: deck (.pptx), workbook (.xlsx), project file (.json) save + re-import, questionnaire PDF.
- [ ] Sizing regression (`docs/analysis/sizing-regression.md`) re-run against known projects.
- [ ] Browsers: Edge, Chrome, Safari; desktop + phone.
- [ ] A project saved on today's `main` opens on the beta.
- [ ] Vehicle specs checked against current cut-sheets (`docs/VEHICLE-DATA-PROVENANCE.md`).
- [ ] Help / FAQ text reread against the beta flow.

## 5. Beta presentation

- [x] Version label **Beta** (reads *App v1.0* today) + release notes from the changelog.
- [ ] **Send feedback** in the **?** menu (decision 0.3).
- [ ] Known-issues list.
- [ ] Deck wording: *ROM, not a quote* and a validity period. *Half done:* the investment slides say
      "Budgetary estimate from TAL standard options … this is not a quote"; **no validity period yet.**
- [x] `.github/copilot-instructions.md` — the CLAUDE.md rules, so Copilot follows them.
- [ ] Font licence: confirm Toyota Type may be served from an internal site.

---

## 6. Move to company Azure

### 6a. The code (repository)

- [ ] IT creates the destination: a repo in the **company GitHub organization** (GitHub Enterprise) —
      keeps Copilot and PRs as today — or **Azure DevOps Repos**.
- [ ] Mirror everything (all branches and tags, full history):
  ```bash
  git clone --mirror https://github.com/kmcmillin14/TAL_AV_TOOL.git
  cd TAL_AV_TOOL.git
  git push --mirror <company-repo-url>
  ```
- [ ] Set the company repo's default branch to `main`; protect `main` (PR + review required).
- [ ] Each developer re-clones from the company repo, then runs once:
  ```bash
  git config core.hooksPath .githooks
  ```
- [ ] Confirm the company **Copilot Business/Enterprise** licence covers the repo and an admin has
      **Claude Opus** enabled in the Copilot model policy (billed per use — agree a budget).
- [ ] Archive the personal repo (read-only) once the company repo is the source of truth.

### 6b. Hosting (App Service — the recommended path)

- [ ] **App Service plan**: Linux, **Node 20 LTS or newer** (Next 16 / React 19 need ≥ 20).
- [ ] **Two web apps** from the same repo:
  | App | Build-time env | Serves |
  |---|---|---|
  | Main (internal, SSO) | — | the full app (`main` has no Simulation) |
  | Questionnaire (optional, public) | `QUESTIONNAIRE_ONLY=1` | only `/questionnaire` (+ `/api/vehicles` without prices, assets) |
- [ ] **Build pipeline** (GitHub Actions or Azure Pipelines): `npm ci` → `npm run build` (runs
      `prebuild`, which copies the PDF worker — skipping it breaks PDF import) → deploy. Startup command
      `npm run start` (Next honours App Service's `PORT`).
- [ ] **Deployment slots**: `staging` for each beta build; swap to production after a check.
- [ ] **Easy Auth (Entra ID)** on the main app: require sign-in; set the redirect so a deep link
      (`/projects/<id>/step3`) returns there after login.
- [ ] Optional: `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (referrer-restricted) for address autocomplete, or leave
      it unset (free-text address).
- [ ] **Application Insights** (web SDK): page views, JS errors, export failures.
- [ ] Custom domain + TLS (e.g. `fleet.<company>.com`); Front Door only if IT wants WAF.
- [ ] Verify on staging: fonts and images load behind sign-in; `/api/vehicles` works; PDF import; all
      three exports; a deep link through login; export after the session token expires.

### 6c. Users' projects (no server data to migrate — but a new address)

Projects live in each browser's storage **per web address**. Moving from a Vercel URL to the Azure URL
means projects saved on the old address **do not appear** on the new one.

- [ ] Before switching, tell beta users: **open each project on the old address → Save revision (.json)**,
      then **Import** it on the new address.
- [ ] Keep the old deployment read-only for a few weeks, then retire it (Vercel projects / previews).
- [ ] On the new address: ask the browser to keep storage (`navigator.storage.persist()`), a storage-health
      note, and a reminder to save a .json after each session (VDI users especially).

### 6d. What IT needs to answer (copy from `docs/DEPLOYMENT-AZURE.md` §7)

- [ ] Hosting choice and who owns the subscription / resource group.
- [ ] VDI / non-persistent desktop users in the beta group?
- [ ] Standalone browser, or embedded in Teams?
- [ ] Is the public questionnaire wanted on Azure too, and on which domain?
