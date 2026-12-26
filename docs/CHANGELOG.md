# Changelog

## 2026-12-26: Smoother walkthrough video

- **?** → *Watch the video*: the cursor carries on from scene to scene, highlights glide from one to the next, and screen changes fade instead of snapping. It runs 3½ minutes.

## 2026-12-26: Walkthrough video refreshed, sizing shortcut named

- Start: the *Select Vehicle Type* card says it skips the compatibility check and goes to sizing.
- **?** → *Watch the video* shows the current screens: one question per line with *Complete N%*, flow groups, the transfer and speed pop-ups, and *Shift coverage*. The upload leads straight to the compatibility check.

## 2026-12-26: Review fixes, conditional questions

- Intake: clearing a stored WMS or other AGV vendor to retype it no longer removes the box.
- Prices: professional services wait for *Pallet stacking* again while a load that can stack has no transfer type.
- Emptying *Breaks per shift* clears the break length, so a hidden value can't block an export.
- In the library, the *Pallet Stacking* and *Bottom Boards* links open Intake's transfer section, where they are asked.
- The questionnaire PDF leaves out break duration, REST API and operator cost when they weren't asked and hold no answer.

## 2026-12-26: A progress ring for every section

- Every section in the side list has a ring, on both forms. Sections without key questions (contacts, certifications, labor, commercial, notes) fill from their main questions; these don't change *Complete N%*.

## 2026-12-26: Fork questions only for forks

- *Must the vehicle stack or unstack?* is asked only when a move is by *Forklift* and a load can stack. On Intake it moved under the transfer type.
- Questionnaire: *Stretch wrap over pockets?* is asked only for *Forklift* or *Pallet truck*.
- *Boards across the bottom?* is asked only when forks move a pallet, under the transfer type.
- Asked only once they matter: break length (with a break), yearly cost per operator (with operators), *REST API available?* (when the WMS connects by REST API) and, on Intake, WMS vendor (WMS: Yes) and other AGV vendor (other AGVs on the routes).
- Questionnaire: narrow aisle guidance, charging preference, dock doors and CAD notes are no longer asked (owner). Answers in older files still open and print.
- A *Yes* or *Not sure* already given keeps showing, as it counts in the fit and the price.
- Without a forklift, a blank stacking answer no longer holds back the price.

## 2026-12-26: No temperature range for ambient sites

- Intake and the questionnaire ask *Coldest* and *Warmest temperature* only for *Refrigerated* or *Freezer*. Choosing *Ambient* clears both.
- An older project with a range stored still shows it, as the fit check uses it. Both PDFs leave the rows out when there is nothing to show.

## 2026-12-26: Review fixes, Intake and import

- A questionnaire with an average and a peak rate is now sized on the peak. One with a blank move row keeps its overall averages.
- The project PDF takes throughput and average distance (one way) from the flows, so they are no longer blank.
- "2,000 lbs" typed in a weight box is kept as 2,000 instead of cleared.
- Phones show load sizes two a line; the address folds when its column is narrow, so every box is readable.
- A section picked from the side list lands just below the header on every screen size, stays highlighted, and the last sections light up too.
- Both forms share one button row (`Pick.tsx`); load fields have one map (`LOAD_FIELDS`).

## 2026-12-26: Intake on single lines

- Every Intake section asks one question per line, the answer beside it, like the questionnaire. Follow-ups open indented under their answer.
- Loads, on both forms: *Weight of the heaviest* comes right after the load, bold and with a comma. Pallet size and the outside size follow.
- Questionnaire: *Why & how it's done today* is the last section, on screen and in the PDF.
- A project with only overall averages gets its flow when it is imported or opened, so Sizing has it too. Deleting that flow removes it for good.
- With several loads, *Load* is complete only when every load has its weight and size.
- The grey *ROM Pricing* / *Sizing* tags and the "+" circles beside questions are gone from both forms.
- The side list highlights the section you clicked or scrolled to, short ones included.
- *Add group* on a long list, and a section picked from the side list, no longer end up under the header.

## 2026-12-26: How complete, as a %

- Intake and the questionnaire show *Complete N%* with a bar, and every section has a ring that fills, green with a tick when done. It replaces *fit checks answered* and *sections started*.
- Both count the same key questions: the ones that decide the fit, the fleet size or the price. Contacts, notes and follow-ups don't count, so 100% can be reached.
- *Not sure* counts as answered on the questionnaire; in the app it stays open.
- Intake's section badges follow the same counts: a load that isn't a pallet no longer waits for pallet entry, and Installation no longer waits for ramps, stacking and Wi-Fi, which are asked above. Wi-Fi counts under General Site Info.
- A box reached near the bottom of a page scrolls clear of the bottom bar.

## 2026-12-26: Groups are a column

- Sizing's groups are the flow table's first column: one cell beside a group's rows with its name, flows, moves an hour and vehicles. The grey bands are gone.
- A flow without a group has *+ Group*: name one, pick one, or take all the ungrouped rows below too.
- *Add group* sits under the table and comes with its first row. On a phone, group names can now be edited and show the same totals.
- *Paste or import* reads a Group, Area or Zone column.
- An imported group counts like any other: *Add group* no longer reuses its name, and it keeps its place, also once emptied. The same goes for a group made on a phone.
- Phones and small tablets can duplicate a flow, move it up or down, and delete a group.
- The first click after naming a group works, an empty group takes a dropped flow anywhere on its row, and *Add group* stops adding rows at 500 flows.
- A group you just added is clearly active: its cell is highlighted, its name is ready to type over, and it scrolls into view.

## 2026-12-26: Sizing's bottom bar

- The warning icon sits beside *7 answers missing to price*, not above it. On a phone it has its own line.

## 2026-12-26: Speed first

- Avg. Speed shows as soon as a vehicle is picked: *about* the speed over a typical 200 ft route until the distance is in. The flow still waits for its distance.
- Its pop-up leads with the speed; turns and traffic sit below it.
- The ML2's *Lift* reads *Lift table*, like the E7's.
- Shift coverage is built like Material flows: the schedule and target utilization are small settings in its header, like Site traffic, with the vehicle rows below. The schedule is three dropdowns, hours by the half hour.

## 2026-12-26: Target utilization; attachment names everywhere

- Sizing asks for **Target utilization** (it was *How busy should vehicles be?*), with a line saying what it means.
- Vehicle cards, spec sheets and the deck use Sizing's attachment names: *Pin* and *Towed cart* instead of *Custom*, *Forks* instead of *Lift*.
- The deck's methodology and the assumptions list describe the new pick up, drop off and average speed; they still gave the old formula.
- Transfer and Avg. Speed pop-ups: the keyboard moves into them, and a number over the limit goes to the limit when one closes (150 ft was kept as 15 ft).
- A floor-level move from a layout no longer asks for a height, a copied questionnaire route keeps its speed, and screen readers hear each field's value.

## 2026-12-26: Transfer times and average speed

- **Transfer is one cell, one pop-up.** Attachment, then pick up and drop off side by side: drive up 5 s, take or set the load, pull away 5 s, additional waiting time. One lift per trip, or *Floor level*.
- **Quoted times move.** Every stop now includes driving up and pulling away. The CB18's load time went from 20 s to 10 s, so its trips take as long as before; every other vehicle's trip is 20 s longer, saved projects included. ML2 *Pin* and 8TB50A *Towed cart* now have a time; both were 0 s until typed.
- A transfer time typed in an older project keeps its total (20 s at least).
- **Average speed is worked out** from the vehicle, distance, turns and traffic, and the cell shows the speed. Saved projects keep the pace they had until the turns are chosen. *Site traffic* sits above the table, filled in from the questionnaire. The turn counts, traffic shares and 5 s are starting figures until TAL confirms them.
- Attachment names in Sizing: *Forks*, *Lift table*, *Pin*, *Towed cart*, *Conveyor cart*. The fit check is unchanged.
- The CB18 has no conveyor attachment: Sizing, its card and spec sheet and the deck list its forks only. A flow saved with it uses the forks.
- Sizing's pop-ups open exactly at their cell on wide screens.
- The deck's routes table shows the average speed in place of *Layout*.

## 2026-12-26: Sizing, simpler

- **The answer comes first.** One bar at the top: a block per vehicle, for moving loads, covering charging and room to spare.
- **Charging and Utilization are one section, *Shift coverage*:** the schedule, how busy vehicles should be, and one row per vehicle type. The battery figures and the sums are behind *Show the math*.
- The flows table keeps its columns and their order, without the band above them. Groups are plain grey bands like ROM Pricing's; group colours and the side menu are gone.
- **A flow without a distance now waits.** It counted as a 0 ft trip, which made the fleet too small. The missing answer shows in amber and the total says *so far*. Fleets with a blank distance change; a waiting flow's moves also stay out of the cost per move, and a vehicle with only waiting flows is not in the fleet. ROM Pricing and Presentation say so, and the deck lists only the flows it is sized for.

## 2026-12-26: Certifications; card outline

- No vehicle lists VDA 5050 any more, so a site that requires it rules every vehicle out (it was a review).
- ANSI B56.1 is a certification to choose. The CB18 lists it; it is a review on the others.
- Vehicle cards: the red outline is whole at the top right corner.

## 2026-12-25: The E7's four pickups

- 3D viewer → *Accessories* (E7): *Lift table* offers *Stand* or *Drag chain*, and picking one plays that pickup. The two roller conveyors follow.
- The plain stand is back; the station added earlier today is now called *Drag chain*.

## 2026-12-25: The E7 picks from a roller station

- 3D viewer → *Drive route* → *Pick / drop*: with its lift table, the E7 drives in between a roller station's two frames, lifts the pallet off the rollers and backs out. It replaces the plain pallet stand. Drawn from a picture, to fit the load.

## 2026-12-25: Cleared answers look cleared; keys stay in the pop-up

- Intake and questionnaire: clicking a saved answer again to clear it now also clears it on screen. It was cleared in the project but still looked picked.
- An older project's proposal date keeps its day even when opened in another time zone.
- With any pop-up open, Esc, the arrow keys and Ctrl+Z no longer reach the 3D view, the slides or the project behind it.

## 2026-12-25: Review fixes; squared switch

- The *Imperial / Metric* and *Summary / Detailed* switches have the same corners as the buttons beside them.
- Requirements strip: *+N more* recounts once Toyota Type has loaded.
- Intake: a saved pick or drop location can be set back to *Select…* (it snapped back), without leaving an empty height box.
- An older project's proposal date keeps its day east of UTC.
- Walkthrough video: Esc and the arrow keys no longer reach the 3D view or the slides behind it.

## 2026-12-25: Cleanup

- *+N more* on the requirements strip uses the app's text link; one backdrop for every native dialog; simpler thumbnail rows. No behavior change.

## 2026-12-25: A thumbnail beside each accessory

- 3D viewer → *Accessories*: each row shows the vehicle with that accessory fitted, for the ML2 and the E7.
- A conveyor's thumbnail has a red arrow per lane, showing which way loads leave.

## 2026-12-25: Walkthrough video in the ? menu

- **?** → *Watch the video*: a silent 3-minute walkthrough of the app in a pop-up player. It is downloaded only when opened.
- Questionnaire: *Export PDF* now says *PDF downloaded.* It mentioned an email that only *Send to TAL Engineer* opens.

## 2026-12-25: Scroll bars match the theme; the E7's lift table is an accessory

- Every scroll bar is slim and rounded in the app's greys, dark in dark mode.
- 3D viewer, E7: *Accessories* lists *Lift table* (Standard, picked by default) instead of *None*, beside the two conveyors.

## 2026-12-25: Three fixes from the code review

- Intake: a pick or drop height box with no location chosen stays while it is emptied and retyped.
- A new project where only 1 shift × 8 hours was typed counts as filled in: it is in Recent projects, and an import no longer fills it.
- A proposal date cleared on an older project stays cleared.

## 2026-12-25: Active Requirements without a scroll bar

- On Vehicles, the strip shows the requirements that fit, then *+N more* to open the rest. The sideways scroll bar is gone.
- The red progress line in the ribbon now runs over Home too.

## 2026-12-25: Cleanup of the last pushes

- One source each for an empty route, the pill toggle, the assumed schedule (1 shift × 8 h) and the *anything answered* check. No behaviour change.

## 2026-12-25: Summary / Detailed sits above the card

- It is now a toggle above the investment summary, styled like Imperial / Metric in the header.

## 2026-12-25: T-One on every label

- The software license reads *T-One license* on the quote and in the options, matching *T-One updates* and the spec sheet.

## 2026-12-25: Investment summary: Summary / Detailed, and no MSRP

- A **Summary / Detailed** switch above the table. Summary opens first: section totals, vehicles and options. Detailed adds
  what each covers, indented under it by name.
- Software lists only *Fleet management license*, *T-Hive license* (when it applies) and *Configuration*. Testing,
  Integration and the WMS line are gone from the list.
- MSRP is no longer shown anywhere: not on the quote, the spec sheet, compare, or the warranty option. No total moves.

## 2026-12-24: Licenses are part of Software

- The quote shows one Software amount covering Configuration, Testing, Integration and Licenses, listed by name like
  Professional services. The separate Licenses section is gone from ROM Pricing, its cost bar and the investment slides.
- No total moves: the licenses keep their set prices (`softwareRange` now includes them). The internal sell-price table in
  the appendix still lists them on their own row.

## 2026-12-24: New projects start blank

- Nothing is filled in for the user: shifts, hours, breaks, operators, ramp grade and length, a new flow's distance and
  moves, and the proposal date. Saved projects keep their values.
- Pick-off and drop-off heights show after a location is chosen; the questionnaire's volume boxes after *Overall averages*
  or *Each move* is.
- *Charging* says what a blank schedule is sized at (1 shift × 8 h × 6 days, as before); the deck marks it *(assumed)*.
- **Score change:** an unanswered *Experience with AGVs / AMRs* no longer adds 2 points. Professional services still isn't
  priced until it is answered.
- No tier is highlighted until a section has an answer.

## 2026-12-24: Import pop-up touch-ups

- The main button shows a focus ring only once the keyboard is used; Enter still works straight away.
- A questionnaire PDF no longer lists *Revision: Not given*: it has none to give.
- A broken `.json` reads *This file is damaged or isn’t a saved revision.*

## 2026-12-24: One typeface, one set of sizes

- **Toyota Type everywhere.** Labels, figures and the Start buttons no longer use a typewriter font in spaced
  capitals; labels read in normal case. The charts drawn for the PowerPoint file use Toyota Type too.
- **One set of sizes.** Seven text sizes (12 px smallest) and three corners (small marks, controls, cards) as
  tokens in `globals.css`; `check:arch` rejects a loose px value or a monospace font.
- **One dropdown arrow**, and the bottom bar reaches both window edges on every step, Presentation included.
- Looks only: no calculation, gate or price changed.

## 2026-12-24 — Import pop-up: five fixes

- It names the job in the file, and says when details typed on Start are kept instead.
- Closing it while the file loads cancels the import; before, the file was loaded anyway.
- Ctrl+Z no longer undoes the import behind the open pop-up.
- Import flows: *Cycle/min* is a rate again; a cycle time is still skipped.
- Undoing Clear brings back the slides ticked on Presentation. Starting again after Clear still begins with the default slides.

## 2026-12-24 — Cleanup of the import pop-up

- The import reports what it read once (`onRead`), pasted meters use the app's own converter, and the old note styles are gone.
  Nothing changes on screen.

## 2026-12-24 — A pop-up when a file is loaded

- Loading a questionnaire or a revision (Home, Start) opens a pop-up in place of the green box: it shows the file loading, then
  the revision, customer, project and date last saved. *Open project* goes on; it no longer opens by itself.
- Import flows: a cycle time column is skipped with the reason instead of being read as moves; a moves column beside it is used.
- Slides unticked on Presentation are ticked again after Clear or after a file fills the project.

## 2026-12-23 — Cleanup after the audit

- One source each for the total cost of ownership, the ramp answer (`rampOf`), the route limits (`FLOW_LIMITS`), the row
  clean-up of saved and opened projects (`tidyRows`) and the typed transfer time. `NumberBox` builds on `TypedInput`.
  No figures change.

## 2026-12-23 — Pre-launch audit, last round: typed numbers, limits, imports

**These can change numbers already quoted.**
- **Decimals typed in a measurement box** are kept. 1250.75 lb was stored as 12,515, because the rounded figure was put
  back on every key. Also in the height, money, facility-size and location boxes (`TypedInput`). **Check weights and sizes in
  older projects**: a wrong one can't be told apart from a real one.
- **Limits:** a transfer time is at most 3,600 seconds, a lift 100 ft, in the boxes and in opened files. A stored route past
  a limit is set to it, with a note. An endless figure made an endless fleet and price.
- **Repeated ids** in a file (routes, loads or moves copied by hand) are separated. Both routes took the last one's figures.
- **Pasted routes** convert km, cm, mm, yards, miles and inches, and moves per minute or second, by the heading. A row over
  the limits is skipped with the reason; it arrived as 0 ft and 0 moves.
- **Cost per move** counts only routes with a vehicle, as the cost does (`costPerMove`, one source for screen and deck).

**Shown wrong, no figure changes**
- **What the fleet does** shows idle time: the work is demand ÷ fleet, and the rest of the available time is headroom.
- **Step by step** names the charging formula in use.
- **Ramp** rows stay out of the slide and PDFs once the answer is No.
- **Presentation** keeps the ticked slides while the app is open; a vehicle added later is ticked.
- **Height boxes** keep to 0–100 ft.
- New: `PRE_LAUNCH_AUDIT.md`, `TEST_COVERAGE.md`, `REGRESSION_LOG.md`, `LAUNCH_READINESS.md`.

## 2026-12-23 — Launch checklist: undo, export, messages

- **Undo** takes back one added or deleted route, load or option at a time. Changes within 1.5 seconds went together.
- **Flow deleted — Undo** goes away once the header's Undo has brought the flow back. Pressing both added it twice.
- **Export** with no slides ticked offers only the project file. It made a PowerPoint file without slides.
- **Shifts, hours and breaks** out of range say what to enter.
- New: `docs/LAUNCH-CHECKLIST.md`, the architecture map and the check of every feature.

## 2026-12-23 — Owner decisions: stacking price, stops, aisles

**These can change numbers already quoted.**
- **Professional services** shows no price until *Pallet stacking* is Yes or No, while a load can be stacked.
- **Pick/drop style:** *Stack* adds 4 points; *Pushback rack* is *Not available*, like drive-in.
- **Aisle widths** compare unrounded. An aisle up to about half an inch short passed; widths now read to 0.01 ft.
- A conveyor with one height given, at 0 ft, still passes (owner's choice).

## 2026-12-23 — Pre-launch audit: fit, fleet size, saved data

**These can change numbers already quoted.**
- **Round-trip distances from the questionnaire** are halved to the one-way leg. They were sized twice, about doubling the fleet.
- **An exact demand** (7.000000000000001) no longer adds a vehicle (`wholeVehicles`).
- **Metric distances on Intake** convert once. The route and ramp boxes showed feet as meters and grew the stored figure on each visit.
- **A blank weight on a second load** is unanswered; it took the first load's weight. The deck's *heaviest load* is the heaviest.
- **An old lift answer** no longer overrides the transfer chosen now.
- **Lift table from the floor** is not compatible even while the drop is blank.
- **Temperatures** are held to both limits, also when swapped or only one is given.
- **Pallet entry side** stops counting when no load is a pallet. *Stacking* stays on screen while its answer counts.
- **A load or move ruled out by its partner** no longer leaves its size review on the vehicle.
- **Pricing:** an *Other* load on Intake scores as a custom load; stacking *Not sure* is unanswered, not a No; cost per move
  uses the unrounded moves per hour.
- **Metric capacity and reach** are rounded down, so the printed limit fits when typed back in.
- **Active requirements** on Vehicle fit cover every load and move.

**Saved data and errors**
- One damaged value no longer stops every page from opening: it is left out, with a note.
- Vehicles that fail to load say so, with *Try again*, also on a server error. That was kept as *no vehicles*, and could
  export a deck with $0 – $0.
- A step that cannot be drawn shows *Try again* and *Go to Home*; the rest of the app stays open.
- A value that could not be saved is named under the header on every step, not only on Intake.

**Typing**
- The route list on a phone rounds vehicles as the rest of Sizing does.
- *Hours per shift* on Sizing takes 10, 11 and 12, and custom utilization shows the value in use (`NumberBox`).
- Metric distances and lift heights on Sizing keep their decimals while you type.
- Changing a route's vehicle on Sizing clears the transfer time typed for the vehicle before, as on a phone.
- *Esc* drops an edit in the header and a group name. It kept or saved it.
- Questionnaire: the answer controls keep their place while you type and tab (*Hours per shift*, custom).
- Pop-ups keep the keyboard inside, close on *Esc* and give focus back (`useDialog`). Intake sections open by keyboard.
- Limits on routes: 100,000 ft, 10,000 moves an hour, 100 ft lift, 500 routes. Very long names wrap.

**Files**
- **Deck:** text such as `$&` or a pasted invisible character no longer breaks the file.
- **Pasted routes:** *metres* and `m` headings convert, each column by its own; `12,5` is not 125; semicolons work; moves
  *per day* are refused, not read as per hour. Headings such as `distance_m` and `DistanceFt` are read.
- **Project file:** leaves out the undo copy, which could hold deleted text, and carries its version.
- **Import on Start:** an opportunity number typed there keeps its type.
- **Questionnaire PDF:** a failed export says so; long names wrap; metric entries print rounded, as in the deck.

**Security**
- The customer questionnaire no longer loads the price files (`complexityQuestions.ts` is apart from `pricingContent.ts`).
- Next.js 16.5.3, pdf.js 6 and Zod 4.6 close the known vulnerabilities (`npm audit --omit=dev`: 0).
- Security headers; only Microsoft Teams may show the app inside a page.

## 2026-12-23 — Edge cases on Home and Start (review round 1)

- **Importing a questionnaire on Start fills the project you are in** and keeps the details you typed. A project that already has
  answers is never imported over.
- **A file with a bad value opens** without it, and the note names what was left out. It was refused with raw error text.
- **An unrelated `.json` is refused** instead of opening as a blank project.
- **Going to another page during an import** no longer pulls you to the imported project.
- **Project not in this browser:** every step says so the same way, with *Go to Home*.
- **Intake:** an emptied number box is blank again, not an error (*expected number, received NaN*). Unreadable text says *Enter a number*.

## 2026-12-23 — One step heading, Vehicle fit restyled, sharper intro, save fixes

- **Step heading:** *Step 02 / 05*, the title and the line under it sit in the same place on every step (`StepHead`), with
  room above and in Toyota Type. Start sat lower, and Sizing, ROM Pricing and Presentation used a second style.
- **Vehicle fit:** the counts and the *All Results* list are one set of tabs, *All · Compatible · Review · Not Compatible*,
  the same as on a phone. Requirements, filters and cards line up with the heading.
- **Intro:** uses the vehicle library's own pictures, so the CB18 is sharp. The small copies (`public/images/anim`) are gone.
- **Saving:** only *Clear* makes a project count as cleared (`clearedAt`), so erasing its one answer no longer leaves a
  second project. A cleared project set aside keeps its drawing. A damaged save with no backup is moved aside and always
  reported. Intake takes in another window's change once you leave the box you are typing in. A damaged questionnaire
  draft no longer blocks saving, and one bad height no longer drops the added moves.
- **Cleanup:** one hook for the storage warning, one list of record fields, dead styles removed. Prices and fit results are unchanged.

## 2026-12-23 — Work is never lost without warning

- **Intake and the questionnaire save only what changed**, so they no longer undo an edit made in the header or in a
  second window, and they take in edits made there.
- **Home lists recent projects** (last changed first): name, revision, when, and whether the latest changes are in a saved
  file. A cleared project stays there as *Cleared: restore*. **Create new project** is always blank.
- **One bad value** (a negative, a decimal where a whole number is needed) no longer blocks the other route or load edits or
  empties the questionnaire draft; Intake marks the box.
- **Leaving a page saves the box being typed in** (header, group names, cost assumptions). Header edits save at once.
- **Full storage** shows one clear warning on every page. A **backup** copy opens if the saved projects are ever damaged.
- The opening animation is larger and its last slide fills the frame.

## 2026-12-23 — Sizing: Operations hidden

- Section **04 Operations** (operation map, utilization, battery, redundancy) no longer shows. Fleet counts, prices and
  slides don't change. One switch brings it back: `SHOW_OPERATIONS` in `src/lib/features.ts`.
- The Target Utilization heading now says 90% standard, matching the menu and the default (it said 80%).

## 2026-12-23 — Walkthrough and example project fixes

- Escape in a pop-up no longer ends the walkthrough; its card hides while a pop-up is open.
- *Show me this step* no longer comes back after going Home.
- A second tab no longer deletes the example another tab is using, or brings a deleted one back.
- Clearing the example no longer offers an Undo that does nothing. The full walkthrough's file can't fail to load.
- Editing a long name in the header no longer runs under the buttons.

## 2026-12-23 — One Export button: PowerPoint, project file, or both

- **ROM Pricing** and **Presentation** share one **Export** button: Presentation (.pptx), Project file (.json) or Both.
- The **Internal model (.xlsx)** export and its library (`xlsx`) are removed. No figures change.

## 2026-12-23 — Deck: executive summary, assumptions, timeline; PowerPoint only

- **Executive summary** (new, after the cover): the application on one page — the vehicles and their routes, pictured, over the
  load, loads an hour, hours and site. No prices.
- **Project assumptions** (new): eight short points from TAL's list, with a link to the terms and conditions.
- **Project timeline** (new): an example schedule, six phases with example weeks, marked as not a commitment. It
  never shows a real date. The wording is in `src/content/deck-scope.json`, with the assumptions.
- **Shorter by default:** one services slide instead of four, and an appendix of three: the routes in detail (moved from the
  body), fleet build-up and cost model. Everything else is still in the list to tick.
- The **PDF** button is gone from Presentation: PowerPoint is the only presentation export. No figures change.

## 2026-12-23 — Steps renamed: ROM Pricing, Presentation

- *Pricing* is now **ROM Pricing** and *ROM Presentation* is now **Presentation**, in the tabs, page titles, buttons, tags
  and help. Names only: no figures, slides or links change.

## 2026-12-23 — ? menu: full walkthrough, this step, common questions

- **Full walkthrough** (new): 18 short stops through all six steps in the example project, pointing at the real controls.
  Your own project is untouched, and the copy is removed when it closes.
- **Show me this step** replaces the old walkthrough, which only pointed at the step tabs. **Common questions** replaces
  *FAQ*: eight short answers, with the long guide one click further.
- The example project is finished: made-up pricing answers and TAL engineer added, so it shows a total price and no slide
  needs input. The CB18 is green in it.
- The **Example project** button is gone from Start: the full walkthrough opens the same project.

## 2026-12-23 — Project bar centred on the page

- REV · OPP · CUSTOMER · PROJECT · TAL ENGINEER stays centred on the page whatever is typed. Long names are cut with an
  ellipsis (hover shows the whole name), so the header keeps one row and its height.
- *Saved ✓* moved from the buttons to beside the app name, which leaves the bar the room.

## 2026-12-23 — Drop a revision on Home; maker names say TAL

- **Import previous revision** also takes a file dropped anywhere on Home, as Start already did (`useProjectImport`, one import flow
  for both). A file that isn't a project says what to choose instead of a parser error.
- **Maker names:** CB18, ML2 and M10 read *Toyota Automated Logistics (TAL)* (was Bastian Solutions); 8TB50A and 8HBC40A read
  *Toyota Material Handling & Toyota Automated Logistics (TAL)*. The maker filter lists each maker once:
  TAL shows all five, Toyota Material Handling the two it shares.
- The opening animation's pricing scene says *Prof. Services* (was Services).
- The deck template no longer carries two hidden SharePoint links (picture descriptions on slides 7 and 12).

## 2026-12-23 — Save revision in the header; exports only on ROM Presentation

- The header's icon export menu is replaced by a labelled **Save revision** button on every step: name the revision, save
  the project file, then continue as the next one (v1.0 → v1.1) or stay. The same button is on ROM Presentation.
- The PowerPoint, PDF and workbook download from **ROM Presentation** only. After the PowerPoint, the bar suggests saving
  the revision. `PptxSectionPicker` (the header's section dialog) is removed: the slide list does its job.

## 2026-12-23 — Opening animation reworked, Home in the ribbon

- The opening animation runs at about half the pace (21 → 44 s).
- Its CB18s no longer drive in circles: a two-way main aisle, dead-end rack and line-side aisles and dock lanes, joined
  in one network, each on one fixed route.
- Sizing shows the reasoning: pallets per hour × distance = vehicles for each flow, then + charging & buffer = 5 × CB18. The
  figures are the Sizing step's own.
- The opening page is the ribbon's first tab, *Home* (a house, no number), on every page. The animation lights each step's tab as
  it plays, in place of its own strip. From Home, a step's tab opens the project last worked on.

## 2026-12-23 — CB18 ifm camera

- The CB18's 3D model has the ifm camera, under the carriage bar between the forks (owner's photo). The CAD leaves it out, so it
  is drawn, sizes by eye (`scripts/cb18-ifm-camera.py`). *Components → ifm camera* points to it; before, it lit a bracket.

## 2026-12-23 — Cantilevered load detection

- 8TB50A and 8HBC40A: the *Detection scanner* component in 3D is now *Cantilevered load detection* (owner).

## 2026-12-23 — 8TB50A and 8HBC40A height

- Height is 4.5 ft on both, was 2.69 ft (owner). 2.69 ft is the cutsheet's power unit height (32.32 in); the handle reaches
  48.81–53.54 in, and the 3D models agree. Shown on the spec sheet, compare and 3D dimensions. No fit result or price changes.

## 2026-12-23 — Components in 3D

- The 3D viewer's sidebar has *Components* (first called *Parts*): what is where on the CB18, ML2, E7, 8TB50A and 8HBC40A (owner's
  lists). Each has a numbered dot, matching the list. Picking one turns the vehicle to it and fades everything else; the dots go.
- With a topper fitted, the ML2's *Topper* and the E7's *Lift table* show the one chosen under *Accessories*.
- CB18 (owner): a flap sensor at the back of each fork, the ifm camera between the forks, and the battery compartment behind the
  side panel on the right, seen facing the forks.
- *Dimensions* and *Spec sheet* are two on/off buttons in the sidebar, in place of *Size and specs*.

## 2026-12-23 — Faster photos and 3D models

- Vehicle photos are sized for the screen: 5.2 MB → 0.6 MB for all six (they were up to 2,090 px wide). The PowerPoint deck uses the same files.
- 3D models are about half the size (CB18 4.9 → 2.4 MB): leftover data from the CAD conversion is gone, the geometry is unchanged.
- Browsers keep photos and models for an hour, and pointing at *View in 3D* starts the download.
- Measured on a 20 Mbps line: photos shown in 0.8–1.0 s (was 2.6–2.7 s); CB18 in 3D in 1.1–1.3 s (was 1.7–1.8 s).
- The camera now turns around the vehicle between views instead of passing through it.

## 2026-12-23 — E7 conveyor toppers in 3D

- The E7 has two conveyors under *Accessories*: *Front to back* and *Side to side*, one pallet each. They take the lift table's
  place, so the table and *Lift* go while one is fitted. *Run a transfer* and *Drive route* work as on the ML2.
- They are drawn by us in the style of the ML2's, sizes assumed, until Oppent's drawing is on file. Display only.
- Fixes after review: the lift table always comes back with *None*; a floor conveyor is as long as the load needs; *Load* warns
  when one is longer (or wider) than the topper; a compared forklift keeps its fork height. The standard pallet is drawn 48 in high, as labelled.

## 2026-12-23 — 3D viewer: cleanup after the sidebar

- On a phone or tablet, opening the spec sheet no longer leaves a grey block over the model. From 761 to 900 px wide the sheet
  now sits along the bottom, as on a phone (it used to cover the model's right side without the view making room).
- The sidebar's icons scroll in a short window, a route's timeline is no longer under the spec sheet on a small screen, and the
  radius note and custom load fields fit the sidebar.
- *Topper* in the sidebar is now *Accessories* (owner): what gets added to a vehicle. It has a puzzle-piece icon, and *Forks* a new one.
- Behind the scenes: one source for the panel widths, options are built only while open, and the shared unit conversion is used.

## 2026-12-23 — 3D viewer: sidebar and view bar

- The 3D viewer's toolbar and pop-ups are now a sidebar on the left: icon, category and current choice, in three groups (*Look*,
  *Set up*, *Try it*). A category opens its options under it; the arrow folds the sidebar to icons (always so on a phone).
- *Forks* and *Lift* are separate; *Aisle width* names ANSI B56.5; the turn, radius and pick height of *Drive route* moved in from its bar.
- Camera views, turntable, pan and a new *Fit to screen* have their own bar along the bottom. *Carts* has a new icon (owner's drawing). Nothing the toolbar did is gone.

## 2026-12-23 — 3D routes run to full speed

- *Drive route* in the 3D viewer starts at the vehicle's full speed and drives on until it is back at it (the CB18 used to top out at
  about 6.4 of its 9.84 ft/s and brake at the end of the path). Its straights are longer, 26 ft each way. Aisle figures are unchanged.

## 2026-12-23 — Shorter opening animation

- The opening animation runs about 21 s (was 57 s): one picture and one line per step, named as the app's tabs are. The flow
  calc, fleet check and purchase order cards are gone. It still ends on the TAL logo, which now grows out of the cover slide.
- *Size the fleet* shows pallets per hour on each route and the total that sets the fleet (68 pallets/hr → 5 × CB18). The routes
  are redrawn as one-way loops, and the CB18s turn 90° at each stop and back in.

## 2026-12-23 — 8TB50A load size

- The 8TB50A's largest load is the CB18's, 60 × 81 × 72 in (owner). *Load Size* now gives a result instead of *No data*:
  a bigger load, or one without its size, asks for a review. Cart sizes behind it are not limited, as before.

## 2026-12-23 — No data on hover only

- Like *N/A*, a check with no figure in the vehicle file no longer has a segment in the card's bar or a place in its count
  (*10/15 · 2 N/A · 1 no data*: the text beside it accounts for every check). It is listed as *No data* in the hover and *Review fit*. Verdicts are unchanged.

## 2026-12-23 — N/A off the card's bar; no data counted

- A check that doesn't apply to a vehicle no longer takes an empty segment in its bar or a place in its count. It stays
  listed as *N/A* in the hover and *Review fit*, so every vehicle still lists the same checks.
- A check with no figure in the vehicle file is a solid grey segment, counted apart: *10/16 · 1 no data*, on the card, the
  phone and *Review fit*. Verdicts are unchanged.

## 2026-12-22 — Every check visible on every vehicle; review fixes

- **Same total on every card.** A check that doesn't apply (or has no figure on file) was nearly invisible in the bar and
  left out of the total, so one site read 18/18 on one vehicle and 10/15 on the next. It is now an outlined segment and
  counted apart: *10/18 · 3 N/A*. *Review fit* shows the site's answer on those rows too. Verdicts are unchanged.
- **A red vehicle always names the check.** When every move needs a load the vehicle can't take, that load's checks now
  show as fails instead of grey *Some loads*.
- **Phone:** the result tabs wrap instead of running off the screen.
- **3D toppers:** the floor conveyor no longer rides along on a radius or 180° turn; changing the turn mid-transfer puts the
  totes back aboard (and the lane figure is right); a compared vehicle keeps its own load size; a topper or second vehicle
  that fails to load shows a message and leaves the toolbar in place.
- **Cleanup (no change in behavior):** a check missing from the display order still runs; fit filters, table metrics and
  verdict labels each have one source; *Requirements* in the vehicle step names each check once; topper models load once.

## 2026-12-22 — Shorter check explanations; deck slides that fit

- **Explanations are a few words.** "Vehicle rated 440 lbs, need 2,400 lbs (1,960 lbs short)" is now "1,960 lbs short": the
  figures are already in *Review fit*'s two columns. With several loads or moves the hover shows the worst reason only.
  Verdicts are unchanged.
- **Customer deck.** *Every vehicle checked* and the vehicle slide ran off the page once most checks were answered. A table
  too tall for its slide is now set one point smaller in tight rows; with several vehicles, passes are counted ("14 checks
  pass") and only the rest are named.
- The vehicle slide no longer says a vehicle fits when a check rules it out ("1 of 2 vehicles fits your application").
- The appendix verdicts name each check once, in the fixed order, and say *Fits / Review / Ruled out* instead of colours.
- The deck reads the same `fitChecks` list as the cards (its own copy of that logic is gone).

## 2026-12-22 — Review is amber, clear of the fail red

- In the light theme *Review* was a dark orange (`#b45309`) close to the fail red (`#b91c1c`), hardest to tell apart in the
  check bar and dots. Marks are now amber (`--warn-mark`, `#f0a800`) and review text a dark gold (`--warn`, `#8f6200`),
  everywhere the app uses them. The dark theme was already clear and is unchanged; so are the red and the green.

## 2026-12-22 — Fit checks in one fixed order; filter by result

- Every vehicle card, the phone view and *Review fit* list the **same checks in the same order**: basics first (weight,
  size, type, transfer, lift), then space, pick and drop, pallet details and site. A check that doesn't apply stays in place
  as *N/A*. The panel no longer sorts problems to the top; it counts them there.
- With several loads or moves each check is one row with its worst result, naming the load or move. The *n/n* count is
  therefore of checks, not loads. Verdicts are unchanged.
- The exports and the *Active Requirements* strip list the checks in the same order.
- **Filter by result:** *All Results* in the toolbar (Compatible · Review · Not Compatible), the same filter as the header's
  tiles. On a phone the tabs are All · Compatible · Review · Not Compatible with counts; *Fit* showed only the reviews.

## 2026-12-22 — Simpler ML2 topper names

- Conveyor toppers are named by how many loads sit side by side and which way they roll: *Single wide, side to side* ·
  *Single wide, side to side (narrow)* · *Single wide, front to back* · *Double wide, side to side* · *Double wide, side
  to side (2 deep)*. Single wides are listed first; each row shows its load count,
  and the chosen one's roller height is under the list.

## 2026-12-22 — Two more ML2 conveyors in 3D

- The ML2's **Topper** list adds *Conveyor, one narrow lane* (one 14 × 24 in tote) and *Conveyor, two deep lanes* (four
  totes, two to a lane). Totes in the same lane share a floor conveyor and leave one after the other. Display only.

## 2026-12-22 — ML2 end-transfer conveyor in 3D

- The ML2's **Topper** list adds *Conveyor, end transfer*: three totes in a line roll off over the front onto one floor
  conveyor, and back. Each row now says how many loads, which way they leave and the roller height. Display only.
- **Drive route** now shows the floor conveyor or the cart: the ML2 pulls up beside or in front of the conveyor and takes
  the totes, or drives under the cart, raises its pin and takes it along, turning aisle included.

## 2026-12-22 — ML2 toppers in 3D: conveyors and the cart pin

- The ML2's 3D view has a **Topper** tool: *Conveyor, one lane* · *Conveyor, two lanes* · *Cart pin*, from TAL's CAD.
- **Conveyors:** the tote rolls off onto a floor conveyor beside the ML2 and back again, at the vehicle file's 3 s each way.
- **Cart pin:** the pin drops, the ML2 backs out from under its cart, drives back in, raises the pin and tows the cart.
- **Display only.** Fit results, prices and the ML2's towing (still off) do not change.
- A new topper is one model file and one entry in `ml2.json`; `scripts/topper-from-step.py` makes the model from STEP.

## 2026-12-22 — The questionnaire's Example is a full CB18 application

- **Example** on the questionnaire now fills in a CB18 job (Example Beverage Co.): two filling lines to racking at
  12 ft, then out to dock staging. It replaces the Example Foods answers, which mixed in totes the CB18 can't carry and
  left newer questions blank.
- Every question on the page is answered, and the CB18 comes out Compatible. Tests fail if a new question is left out.

## 2026-12-22 — Review fixes to the fit checks

**Saved projects can change result** in the cases below; prices and fleet counts do not move.

- With no total train weight, a tugger is judged on the load its move is tied to, not the heaviest on the project.
- Answers whose question is no longer shown stop counting: the cart's size beside a *Cart* load, and *Boards across
  the bottom* without a pallet load.
- More than 20 carts can no longer be typed; it made the questionnaire's saved draft fail to reopen.
- The deck's check table shows ✗ when any load or move fails outright, not the last one's result.
- Metric widths show one decimal in feet and inches. A blank Wi-Fi or load size is no longer a cross in the fleet's
  requirement list.
- Stretch wrap and bottom boards are two checks again, each linking to its own question.
- Inside: each gate states whether it runs per load or per move; `rackingTurnFt` stores the bare turning space and the
  clearance is added by rule; saved projects run the same migrations as imports.

## 2026-12-22 — Drive aisle check counts the load and the cart

**Saved projects can change result**; prices and fleet counts do not move.

- The drive aisle is checked against the widest of the vehicle, its load and its cart, plus 6 in each side. An M10
  pulling a 48 in wide cart needs 5 ft, not 2.2 ft.
- A load can ride either way round: too narrow for its shorter side is a No; fitting only that way is a Review.
- With several loads, a vehicle is judged on the ones it can take down the aisle.
- *Change* on a load or move row in the review panel now opens the section that asks the failing answer.

## 2026-12-22 — Drive aisle and rack aisle asked and checked separately

**Saved projects can change result**; prices and fleet counts do not move.

- Intake and the questionnaire ask the same two questions, side by side: **Drive aisle width** (the narrowest aisle
  the vehicle only travels through) and, once a stop is racking, **Rack aisle width** (where it turns to pick or place).
- **Now a No:** a drive aisle narrower than the vehicle plus 6 in each side. It was information only.
- *Min Aisle Width* is retired. A width typed there becomes the drive aisle; the deck's *Narrowest aisle* is worked out.
- The questionnaire always asks the coldest and warmest temperature, not only for refrigerated and freezer sites.

## 2026-12-22 — Click a vehicle to review its fit; conflicts in the matrix resolved

**Saved projects can change result**; prices and fleet counts do not move.

- **Review fit**: click a card's requirement checks for a panel of what rules the vehicle out, what needs a review
  and what isn't answered, each with the site's answer, the vehicle's figure and a link to change it. Phones show the
  same list. The phone sheet's *Quick specs* box, which had collapsed to nothing, shows again.
- **Now a Review:** load size or Wi-Fi left blank, and pallet entry *Not sure* on the 8HBC40A.
- **Now a No:** a site temperature outside the vehicle's rating, and loose totes on the CB18 and 8HBC40A.
- **Racking aisle** is checked on moves with a racking stop: CB18 needs 12 ft and 8HBC40A 13.9 ft to turn and place.
  Up to 1 ft less is a review; below that the vehicle can drive the aisle but not place.
- **New questions**: boards across the pallet bottom, and the cart train (carts, weight, size, space underneath).
- **High reach** is no longer asked: the lift height decides it. Wrap over the pockets now affects only the CB18 and
  8HBC40A, the vehicles with forks.

## 2026-12-22 — Fit check follows the owner's reviewed matrix

86 answers × 6 vehicles, reviewed by the owner and pinned as a test. **Saved projects can change result**; prices
and fleet counts do not move.

- **Now a No:** no Wi-Fi on the routes, wash-down, very narrow aisles, high reach, and any certification a vehicle
  doesn't list (RIA R15.08, Cleanroom, Food Grade, ATEX, IECEx). Trailer, drive-in and pushback work is a No for all
  but the CB18. The ML2 is a No for loads larger than a standard pallet.
- **Now a Review:** ramps *Not sure*, rough floor, dust, wrap over the pockets, VDA 5050, load type *Other*, a
  *Custom* transfer, either pallet entry on the 8HBC40A, and loads over 72 in tall on the M10.
- **Now a fit:** totes on the CB18, 8HBC40A and E7; carts on the ML2; conveyors on the CB18; ISO 3691-4 on the CB18.
- **Lift tables**: the E7 and ML2 decks cover 1 to 4 ft and may move between two heights. A conveyor still needs both
  the same.
- **Step 1** asks Wi-Fi, floor, dust / wash-down and special applications in *General Site Info*, and ramps can be
  *Not sure*. The CB18 has a *Conveyor* method in Sizing, at the same 20 s as its *Lift* (estimate).
- The questionnaire's example no longer ticks very narrow aisles, which rule out every vehicle.

## 2026-12-22 — Fit check: rules that passed vehicles they shouldn't

- **8HBC40A** is limited to **7,054 lb**, its automated rating (was 8,000 lb, the manual one).
- **Pallet truck** moves need a vehicle that picks from the floor, within reach: the **E7 is ruled out**.
- **Same-height** moves check that the heights match and are within reach. **Conveyor** moves check the height
  too. The E7 and ML2 read *Review* on a height until their deck heights are on file (`calc.deckHeightFt`).
- **Ramp**: within the vehicle's rating is now a pass, no slope given is a review, steeper is a fail. All six
  vehicles are rated 3%.
- **Refrigerated** stays a review for every vehicle; the reason now names a site (35°F when blank) colder than
  the vehicle's minimum, as for the **M10** (50°F) and **E7** (41°F).
- **Stacking**: only the **CB18** can stack or destack. *Yes* rules out the other five; beside pallets, a tote or
  cart load isn't checked for it.
- **Load carried**: with several loads and several moves, a move can name its load. A vehicle that carries one
  load but can only do another load's move no longer passes.
- Step 1 asks the coldest and warmest temperature beside *Refrigerated* / *Freezer*. The questionnaire's example
  ramp is 3%, so the example still fits a vehicle.
- Step 1: clearing a saved load size, weight or temperature now clears it; the old number used to come back.
- **Saved projects can change result**; prices and fleet counts do not move.

## 2026-12-22 — Sizing starter, blank pricing sheet, tiers explained

- **Sizing** with no flows leads with a large *Add flow*; import and groups are links under it.
- **Pricing** shows the same sheet before any vehicle is chosen, not filled in, with *Add a vehicle* as the
  first step. It used to be one line of text.
- **How scores and tiers work**: a fold-out in *What drives complexity*, with the most points each question can
  add. A scale no longer marks Tier 1 before its questions are answered. No price moves.
- **3D viewer:** the vehicle's dimensions no longer show on their own while a route runs.

## 2026-12-22 — 3D viewer: a train's center lines and minimum aisle

- With carts, *Radius turn* and *180° turn* now draw the **tugger's and the last cart's center lines** and the
  **minimum aisle** the train can make the turn in, as walls on the floor, B56.5 clearance included.
- It replaces the curved *lane* figure for trains, which measured the turn but not the square corner of a real
  aisle or the full-speed clearance on the straights. Vehicles without carts are unchanged.

## 2026-12-22 — ML2 and E7 towing taken out for now

- Owner: ML2 and E7 towing comes later. Their **Pin** method, **Cart** payload and tow flags are out of the
  vehicle files, and the ML2 has no *Carts* button in the 3D viewer. The 8TB50A and M10 still tow.
- **Fit results move:** a *Tow cart* project now rules the ML2 and E7 out; so does a *Cart* load. The **E7 no
  longer fits a Tote project**: it carried totes only on towed carts.
- A saved flow set to a removed method uses the last one the vehicle has left, rather than losing its cycle time.

## 2026-12-22 — 3D viewer: cart trains

- **The 8TB50A and ML2 tow 1–5 carts** (toolbar: *Carts*), with **2 fixed + 2 swivel** or **quad steer** wheels
  and cart sizes you can type. Each cart follows by its wheels, and the route's swept floor covers the train.
- Drive route with carts: stop alongside, radius turn (lane width, how far the last cart cuts in) and a U-turn
  loop, with a warning when carts touch or cut the corner off. Four 60 × 48 in carts round a 10 ft corner need a 138 in lane on fixed
  wheels, 82 in with quad steer.
- Cart sizes are assumed until TAL's are on file. Display only: no gate or quote moves.

## 2026-12-22 — ML2 tows with a pin topper

- The ML2's file records that it tows only with a **pin topper** (`towingRequires`; owner), and the fit check
  says so: *Tows carts (needs a pin topper)*. Results and prices do not change; the topper's price is still open.

## 2026-12-22 — 3D viewer: the E7 picks from a stand

- *Drive route*, pick / drop: the E7 drives between the frames of a pallet stand, raises the pallet off the
  ledges and drives out with it. The stand is sized to the shown load.
- Pallets are drawn as real stringer pallets (boards and fork openings), on every vehicle.
- **Fixed:** the E7 and ML2 stopped 3 ft into the pick point, as if towing; they now drive fully onto it.

## 2026-12-22 — 3D viewer: drive route

- **New toolbar tool, *Drive route*:** the vehicle drives a short route on a timeline you can play or drag, with
  three turns: **pick / drop** (turn on the pivot, back in, pick, drive away), **radius turn** (roll round a
  corner; radius from the vehicle file, or typed) and **180° turn**. The floor shows the pivot's path, everything the vehicle and
  load sweep, and the B56.5 clearance (wide at speed, 6 in when slow). CB18 can pick at the floor, 7 ft or 14 ft.
- **Right-angle aisle** is worked out from the drawn vehicle and load (CB18 with a 48 × 40 pallet: 143.6 in).
- **Lane through the turn** for a radius turn (CB18 at 4.82 ft with that pallet: 86.4 in).
- *Compare* drives both vehicles at once, in neighbouring aisles.
- **Fixed:** on phones *View in 3D* opened behind the vehicle sheet; it now opens over it.
- Data: `display.model3d.pivotXFt` (and `loadEnd`) for the five vehicles with a model. Display only: no gate or
  quote moves. Assumed: 4 s per 90° turn, 1 m/s round a corner, and a 4 ft corner for the E7 and ML2 (they spin in place).

## 2026-12-21 — 3D viewer: payload sizes

- **Load is a toolbar pop-up:** None · Standard pallet / tote · **the project's own loads** (from Intake, by
  name and size) · **Custom size** (L × W × H). Both vehicles carry it when comparing.
- **Overhang note:** "Overhangs the fork tips by N in" against the chosen fork length; a top-deck load
  larger than the vehicle is flagged too. The B56.5 aisle widens when the load is wider than the vehicle.
- Display only: nothing is saved and no gate or quote moves.

## 2026-12-21 — CB18 fork lengths in the 3D viewer

- **CB18 offers 42, 48, 52, 54 and 60 in forks** (`display.model3d.forkLengthsIn`; drawn at 48 in) in the
  *Lift* pop-up. A mast truck's forks stretch from the fork face; the *forks* dimension follows and the
  length to the fork face stays 6.13 ft. Display only: no gate or quote reads it.

## 2026-12-21 — 3D viewer: one toolbar for everything; Compare does it all

- **The toolbar is the one place for every 3D control,** in four groups: Motion (lift cycle, *Lift* pop-up
  with the fork-height slider and fork lengths), Show (load, dimensions, *Aisle* pop-up), Compare (vehicle
  picker; the button then names the vehicle, with ✕), View (turntable, pan, camera views, Specs). The left
  panel is gone; a small name chip with ✕ stays top-left. Pop-ups open above their button; Esc or a click on
  the model closes them.
- **The compared vehicle lifts with the first** (one slider, each to its own maximum), carries its own load,
  and parks clear of a one-way aisle (two-way it still drives the passing lane).
- **Aisle** is now *Off / One-way / Two-way* in its pop-up. Display only: no quoted number or gate moves.

## 2026-12-21 — 3D viewer: B56.5 aisle clearance

- **New toolbar toggle, *Aisle clearance (B56.5)*:** draws the aisle on the floor around the vehicle —
  striped clearance bands, lane and aisle edges, widths labelled. **6 in per side below 1.2 m/s, 0.5 m
  (19.7 in) at or above**, from the wider of the vehicle and its shown pallet.
- **One-way / Two-way:** two-way shows **two vehicles passing** (a copy of this one facing the other way, or
  the compared vehicle) with one shared clearance: both envelopes + 3 clearances.
- **Full speed / Below 1.2 m/s:** the rated speed sets the clearance; the slowed option shows the 6 in aisle.
  Works on every vehicle with a model, ML2 included.
- New pure function `src/calc/aisleClearance.ts` (same rule as the simulation branch). Display only: no
  quoted number or gate moves.

## 2026-12-21 — Parts listed, not priced; tier scales in the drivers card

- **Quote, Hardware:** the parts under each vehicle (battery, vehicle charging, charger, forks, camera)
  are listed by name only — no per-part prices. Only *Chassis (MSRP)* shows a figure; everything rolls
  up into the vehicle's one Total Hardware Price. The *price to come* note is gone. No totals move.
- **What drives complexity** now opens with two tier scales (Software, Professional services): Tier 1 /
  2 / 3 with point ranges and prices, the Review zone, and the score marked — the configure dialog's
  graphic, reused.

## 2026-12-21 — Hardware parts on their own lines; complexity in its own card

- **Quote, Hardware:** each vehicle row keeps one price (its Total Hardware Price); its parts now sit on
  their own indented lines underneath (*Chassis (MSRP)*, battery, vehicle charging, charger, forks,
  camera) with per-unit prices and no amount, instead of one grey sentence.
- **MSRP is labelled *Chassis (MSRP)*** on the quote and *Chassis price (MSRP)* on the spec sheet; the
  warranty option reads *% of chassis price (MSRP)*. The data field stays `calc.msrp`.
- **8HBC40A charger: 4,083** (same as the 8TB50A), so its Total Hardware Price is **103,884** (was
  99,801 with the charger to come). Its quotes move by 4,083 per unit.
- **What drives complexity** is its own card below the quote.

## 2026-12-21 — MSRP and Total Hardware Price, per vehicle

Owner figures. Each vehicle now has an MSRP and the parts priced on top of it (`calc.hardwareParts`);
**Total Hardware Price = MSRP + battery + vehicle charging + charger + forks + camera (as applicable)**,
derived in `vehicleUnitPrice`. It prices the Hardware line and *Additional* vehicles; the **extended
warranty stays on MSRP**.

| Vehicle | MSRP (was) | Total Hardware Price (was) |
|---|---|---|
| 8TB50A | 77,000 (237,500) | 93,884 (237,500) |
| 8HBC40A | 87,000 (210,000) | 99,801 + charger TODO (210,000) |
| CB18 | 200,000 (187,500) | 254,127 (187,500) |
| M10 | 50,000 (100,000) | 51,012 (100,000) |
| ML2 | 112,500 (112,500) | 113,512 (112,500); topper open |
| E7 | 82,500 (82,500) | 82,500: not supplied yet |

- **Quotes move:** hardware, *Additional* vehicles and warranty all change with these figures (e.g. 8 ×
  CB18 hardware 1,500,000 → 2,033,016; its 3-yr warranty basis 187,500 → 200,000).
- Quote: each vehicle row's unit price is the Total Hardware Price, with *MSRP $… (incl. …) + Battery $… +
  …* under it; a part with no price yet reads *Charger: price to come*. Spec sheet / compare: new *Total
  hardware price* row beside *MSRP*.
- `display.includes` removed: the parts list now says what each vehicle includes (one source).
- CLAUDE.md / ARCHITECTURE.md hardware-price rule updated.

## 2026-12-21 — Pricing reads total-first, with the drivers of complexity

Display only — no quoted number moves.

- **Total first:** *Total investment* is top right of the summary in large type; the details run as one
  line under the project name. When everything is priced, a **cost bar** shows where the money goes
  (Software and Professional services hatched: the only ranged parts). The table-foot recap is removed.
- **No more *Included*:** Software and Professional services show only their total; their lines are plain
  scope (Professional services: integration and commissioning, project management, start-up support,
  operator training), shown before pricing too. Qty is a plain number.
- **Says what's missing:** an unpriced bucket's header names the answers it still needs.
- **What drives complexity:** a new table under the quote — each scoring answer, its points to Software
  and to Professional services, and each axis's score and tier (`src/lib/complexityDrivers.ts`).
- **Configure dialog:** the gauge is replaced by a priced tier scale (Tier 1/2/3 with their prices, plus
  the Review step) and the section's live range; the */ max* score is gone.
- WMS connection detail keeps its casing (*By REST API*, was *By rest api*).

## 2026-12-21 — MSRP is the vehicle price

Owner: "MSRP is always price for this tool." Each vehicle's `calc.priceRange` (`minUsd`/`maxUsd`) is
replaced by one `calc.msrp`, used for the Hardware line (MSRP × qty), *Additional* vehicles and the
extended warranty. The range was only ever averaged to a midpoint, so it is gone.

- **Quotes do not move:** each MSRP starts at the old midpoint (8HBC40A 210,000 · eBase7 82,500 ·
  8TB50A 237,500 · M10 100,000 · ML2 112,500 · CB18 187,500) — overwrite with real MSRPs.
- **8TB50A warranty moves:** its placeholder MSRP of 77,000 (brief's test case) is now 237,500, so its
  extended warranty is priced off the same number as its hardware.
- Every priced vehicle now has an MSRP, so the warranty's "Not priced for …" note is removed.
- Spec sheet / compare: the *Price range* row is now **MSRP** (still hidden from public vehicle data).
- `vehiclePricingMidpoint` → `vehicleUnitPrice`; `OptionVehicle.unitPrice` folded into `msrp`.
- **What the MSRP covers:** chassis, battery, automatic charger, plus forks where the vehicle has them
  (CB18, 8HBC40A). Every vehicle's `display.includes` now says so (before, only the CB18 had a list:
  *forks, battery, charger*), so each Hardware line on the quote reads *Includes chassis, battery,
  automatic charger[, forks]*. Pinned by `vehicleLibrary.includes.test.ts`.
- CLAUDE.md / ARCHITECTURE.md rule "price is a range" replaced: hardware is a set price (MSRP); the ±band
  sits on Software and Professional services.

## 2026-12-21 — ROM calibration from real proposals

Pricing recalibrated against five real jobs (MACI, Meissner, Bayer, Ardagh, Trane). **Every quoted
Software, Professional services and options figure moves.** Each change, old → new:

**Tiers and base prices** (`global-assumptions.json`)
- Professional services base: per vehicle (`romInputs.baseIntegrationSellPrice`, 33,000–61,000) →
  **90,000** for every vehicle. Multipliers unchanged (1.0 / 1.8 / 3.0) → T1 90,000 · T2 162,000 · T3 270,000.
- Software base: per vehicle (`romInputs.baseSoftwareSellPrice`, 10,000–18,000) → **6,800** for every vehicle.
- Software multipliers: 1.0 / 1.6 / 2.5 → **1.0 / 5.0 / 7.5** → T1 6,800 · T2 34,000 · T3 51,000.
- Tier thresholds unchanged (PS 8 / 22, review 40; SW 5 / 12, review 20).
- `romInputs` removed from all six vehicle JSONs, the `Vehicle` type and the schemas; a vehicle is
  priceable when it has a valid `calc.priceRange`.

**Band** — `romBand` ±20% → **±15%**. Unknown-input widening (high side only) and $5K rounding unchanged.

**Points** (`complexity-questions.json`)
- Fleet size: 1–5 → 0, 6–10 → 1, 11–20 → 4, 21–40 → 5, 41+ → 7 → **1–3 → 0, 4–5 → 2 (new
  `fleetBand4to5`), 6–10 → 8, 11–20 → 22, 21+ → 40** (21–40 and 41+ merged; `fleetBand41plus` removed).
- Restricted install window: weekends 2 → **4**, holidays 3 → **5**.

**Licenses** (new bucket, set prices) — ANT Server **15,000** once per site; T-One **5,100** × T-One
vehicles (was an unpriced *T-One* line under Software). T-Suite / Maestro: not priced (no Price List data).

**Options** (`rom-options.json` schema 2 → 3; the Add option pop-up shows pills with *None* first)
- Extended warranty: 16,000 per year × 2–5 years → **MSRP × 2.5 / 3.5 / 4.5 / 5.5% (2–5 yr) × vehicleQty**,
  parts only. New optional `calc.msrp`: 8TB50A **77,000** (from the brief's test case); other vehicles
  have none and are named as not priced.
- Remote support: 12,000 per year × 2–5 years → **+1 … +4 additional years × max(1,000 × vehicleQty, 6,000)**.
- **New:** T-One updates & L4 support — read-only, follows Remote support's years, 20% × 5,100 × T-One
  vehicles × years; shown only for a T-One fleet.
- 24-hour go-live support (36,000) → **removed**, replaced by **Go-Live extra shift coverage**: 7 / 14 /
  21 / 28 days, (days + 2) × 1,920 + 750.
- Additional *vehicle*: unchanged (Qty 1–5 at the unit hardware price); now adds to vehicleQty for
  warranty, remote support and licenses.
- Additional training: unchanged (Qty 1–5 × 6,000 placeholder class price).
- ML2 *Conveyor interface equipment* (25,000) → **removed**, with the vehicle `accessories` field.
  TODO: ML2 topper adder once topper prices are set.
- Saved projects: a legacy *Enhanced remote support* now migrates to +1 year (two in all). A
  *Remote support* saved since 2026-12-10 (total years 2–5) now reads as additional years.

Tests: `src/lib/__tests__/romCalibration.test.ts` (five job fixtures + option and license arithmetic).
The PPTX investment slides gain a Licenses row.

## 2026-12-21 — 3D viewer follows the light / dark switch

- **Fix:** switching between light and dark mode while *View in 3D* is open now recolours the scene's
  background, floor and dimension lines (before, they kept the theme the viewer opened in).

## 2026-12-18 — 3D compare: stop button; switching fix

- **Stop comparing:** a ✕ next to the *Compare with* picker returns to the single vehicle (as *None* does).
- **Fix:** switching the compared vehicle replaces it. The first release (before the dimension-lines
  update) left the old one in the scene, so vehicles stacked on top of each other.

## 2026-12-18 — 3D compare: dimension lines on both vehicles; pan

- **Compare:** the second vehicle now has the same dimension lines as the first (length, forks, width,
  height), following *Show dimensions* and the units.
- **Pan:** a *Pan* toggle in the 3D toolbar makes a drag move the view instead of turning it; right-drag
  pans at any time (now said in the hint under the vehicle name).

## 2026-12-18 — 3D viewer: compare two vehicles side by side

- **View in 3D** has a *Compare with* picker. Choose another vehicle (e.g. ML2 next to CB18) and it is
  parked side by side with the first, at true scale, fronts lined up, with a tag over each giving its name
  and overall size (L × W × H, in the chosen units). *None* removes it. Display only.

## 2026-12-18 — CB18 colours and branding match the renderings

- **CB18 3D model** recoloured to TAL's renderings: deep-blue covers and fork blades; black mast,
  carriage and chassis; charcoal top cover with the grey band around the top and rear; yellow e-stop
  boxes and sensor-arm blocks.
- **Branding added as decals:** "CAUTION: 48 VOLTS", the Bastian Solutions logo and "NO RIDING" on
  both sides; "CAUTION: AUTOMATIC VEHICLE" and the ANT driven badge on the rear; "CB18" on the
  mast-top plates. The model grows from 4.5 MB to 4.9 MB. Display only — no sizing changes.
- **Follow-up:** the rear "CAUTION: AUTOMATIC VEHICLE" lettering and ANT badge are now centred on the
  rear face (they sat about 5 in off to one side).

## 2026-12-18 — 8HBC40A load-wheel arms; 8TB50A mustard parts

- **8HBC40A:** as the forks rise, the load-wheel arms now ride up on their pivots and swing down so the
  wheels stay on the floor (before, they stayed put and looked detached under the raised forks). The
  wheels move about 4.7 in toward the body at full lift, matching the brochure's raised wheelbase.
- **8TB50A:** the STEP's mustard parts (brackets inside the front body that showed as a yellow "T",
  and a strip under the e-stop) are now dark grey.

## 2026-12-18 — 8HBC40A in 3D with fork-length options; 8TB50A battery and label fixes

- **8HBC40A model** (`public/models/8hbc40a.glb`) from STEP 1300407. The STEP has few colours, so it is
  coloured by assembly and region to match the brochure: orange cowl, platform, backrest frame and forks;
  grey battery; black bumpers and scanners. The battery is the **8TB50A's battery block**, placed in the
  compartment (this STEP has only its walls). Fasteners are dropped: 130k triangles, 1.5 MB.
- **Forks lift:** the platform, backrest, battery and forks rise together by the 6 in fork lift
  (`maxLiftHeightFt` 0.5); the load wheels stay on the floor.
- **Fork length choice** in the viewer: 48 / 72 / 84 / 96 in (`display.model3d.forkLengthsIn`; drawn at
  84 in). It stretches the forks and moves the tips and load wheels, and the forks and overall-length
  labels follow. **Display only**: no sizing number, gate or spec-sheet value changes.
- **8TB50A fixes:** the battery box is grey (the last change made it dark brown along with the bumper
  pads), and a flat white CAD label on top of the TOYOTA pillar is now the pillar's dark grey. White and
  yellow markings on every model now draw with a depth offset, so they no longer flicker against the
  panel under them.

## 2026-12-18 — E7 lift speed from Oppent's data sheet

- **E7 `liftSpeedFps` 0.5 → 0.0328 ft/s** (10 mm/s rise, Oppent data sheet Rev.BS; the sheet's lowering
  speed is 8 mm/s). **Numbers move:** an E7 flow with a lift height now adds height ÷ 0.0328 s of lift
  time — e.g. a 0.33 ft (100 mm) lift goes from 0.7 s to 10 s per cycle — so E7 cycle times, fleet counts
  and quoted figures for lifting flows can rise. Flows with no lift height are unchanged.

## 2026-12-18 — ML2 in 3D; viewer under the header with an icon toolbar

- **ML2 model** (`public/models/ml2.glb`) converted from TAL's STEP 1304077, re-exported with face
  colours: blue body, ML2 and CAUTION lettering, Bastian / ANT logos, red e-stop, lights — all from the
  STEP, then matched to TAL's marketing render where they differ (charcoal deck, render blue, white
  lettering and logos, black panel and HMI bezel, pale screen). Labels, logos and buttons keep full detail.
- **Viewer** now sits below the header and step ribbon (both stay visible) with **×** to close, instead of
  covering the page. **Dimensions and turntable start on; the load starts off.** The text buttons became one icon
  toolbar with tooltips. The scene scales camera, zoom and markers to the vehicle's size.
- **Spec pane collapsed by default**, opened from a *Specs* button at the right end of the toolbar
  (Esc folds it first). Every toolbar icon names itself in a label on hover or keyboard focus.
- **Units:** the Imperial / Metric switch now relabels the 3D dimension labels live (the fork height and
  spec pane already followed it); the scene isn't rebuilt.
- **8TB50A model** (`public/models/8tb50a.glb`) from STEP 1263018, coloured to match photos of the
  truck: Toyota orange body and seat panel, black bumpers and scanner housings, grey battery box
  (the STEP's own colours were too yellow and too light); TOYOTA / AC Powered / CAUTION lettering and
  SICK scanners kept; full detail, 0.7 MB.
- **E7 model** (`public/models/e7.glb`) from Oppent's STEP 1049559, in the STEP's own colours. Its lift
  table works in 3D: the deck rises up to 100 mm (new display-only `calc.liftStrokeFt`, from Oppent's
  data sheet Rev.BS) and the bellows stretch beneath it; *Deck height* slider and *Run a lift cycle*.
  No gate or sizing number changes. A vehicle
  without a mast (the E7) now carries its pallet on the top deck instead of out front on forks.
- **Load** follows the vehicle: a pallet on the forks for pallet vehicles, an open tote on the deck for tote
  vehicles. Internal: `setPallet` → `setLoad`. No quoted numbers or gates change.

## 2026-12-18 — Vehicle fit per load and per pick-up/drop-off, in the requirement-check hover

- **Several pick-ups and drop-offs.** Both forms add *+ Add another pick-up and drop-off* under the
  transfer questions (up to 4 sets). Sets 2–4 are stored in a new optional `extraTransfers[]`; the first
  set stays in the existing fields, so saved projects and exports load unchanged.
- **Gates:** transfer method and lift run once per set. **Mixed fleets (rule change):** a vehicle that
  takes at least one load (and one move) is judged on what it takes — an ML2 that carries only the totes
  is Compatible, not Review Required as before; it is Not Compatible only when it takes no load or no
  move. A load it doesn't carry adds no review either. **Verdicts move:** cards that were amber only
  because of an untaken load turn green; a project with 2+ moves can now turn a vehicle red that can do
  none of them. Load size now runs per load (still soft).
- **Vehicle cards:** the per-load pills are gone and the spec rows are unchanged. With 2+ loads each
  load is one check in the requirement bar, listed in its hover under *Loads* by the form's label
  (*Pallet 1 · GMA*) with Pass / Review / Fail and the reason; 2+ pick-up/drop-off sets get the same
  under *Pick-ups and drop-offs*. A load or move the vehicle doesn't take is grey (*Not carried* /
  *Not done*) and left out of the count; under the verdict a line says *2 of 4 loads · 1 of 2 moves*.
  Two pallet sizes no longer read *Standard Pallet* twice.
- Every set's locations feed the Pricing *Pick/drop style* picks, the questionnaire's racking and
  trailer answers, both PDFs and the deck's lift height.

## 2026-12-18 — Intake and questionnaire share one load table

- New `src/components/LoadTable.tsx` (and `UnitInput.tsx`, moved out of the questionnaire): one row
  per load — type as the row label, pallet size, length, width, height, weight — with *+ Pallet ·
  + Tote · …* to add. The intake's tall per-load cards are gone; it renders the same table.
- **Intake:** pallet entry and stacking are asked once under the table (they sat inside Load 1).
  A pallet size fills its dimensions in place (no form reload). A new project starts with no rows
  instead of one untyped row. Stored data is unchanged: same `loads[]`, still imperial, still mirrored
  into the singular load fields. Metric shows cm (was mm on the intake).
- CSS: `.q-load-*` → `.load-*` (shared); the old `.step1-load-*` rules are removed.

## 2026-12-18 — Questionnaire load table: quieter rows

- The load type is the row's label (semibold text) instead of a red-tinted pill, so red stays for
  what is selected. A non-pallet row shows a dash under *Pallet size*; the remove ✕ has no box until
  hover or focus. On a phone the rows get side padding.

## 2026-12-17 — Questionnaire progress: bar only

- The questionnaire's section list drops the large percentage; it shows *N of 10 sections started*
  and the bar. The intake keeps its fit-check count.

## 2026-12-17 — Complexity points: owner's second pass from the sheet

- **Points now match the sheet's Recalibrated column** (revision 43): storage locations 3/3/5/6/8,
  barcode and QR 4, gravity flow rack and machine 4, stacking Yes and Flat 8 (Flat still replaces),
  4+ pallets per stack 4 + review, ramps 3 (5%+ also review), brownfield 4, pick/drop 50–99 4, fleet
  11–20 4 / 21–40 5 / 41+ 7, WMS *Other* 8 + review.
- **Load overhang check is not currently available** (flagged on the quote, no points).
- **Output moves:** scores rise; tier thresholds unchanged. Michelin sample: professional services
  19 (Tier 2), software 18 (Tier 3, was 13).

## 2026-12-17 — Questionnaire example covers every pricing question

- **New question:** *Pick-up and drop-off points* in *Volume & schedule* (Overall averages). It gates
  the professional-services price, and before this it could only come from listing each move.
- **Example answers** now fill it (18), add other AGV traffic with its follow-up (separate areas), and
  store the install window as one pick. New test `exampleCoverage.test.ts`: the example leaves no
  pricing input unknown, no price withheld, and every complexity question and follow-up answered.

## 2026-12-17 — Complexity scoring recalibrated

- **Points recalibrated** in `complexity-questions.json` (1 point ≈ 2 engineer-days), from the owner's
  *Pricing complexity questions* sheet: WMS without a test copy 3, few storage locations 2 and many
  3–4, separate AGV areas 2, elevators 3, selective racking 2, machine 3, constant pedestrians 3,
  forklift crossings 2 / shared aisles 3, production running 3, no CAD 2; facility, location and
  fleet bands flattened (top bands 4 / 5 / 5) so site size is not counted three times.
- **Stacking Flat replaces** the Yes points (4 in all, was 3 + 3). **Install window is pick one**
  (`pick: "one"` on a choose-any question; only the heaviest pick scores; the questionnaire asks it
  as a single choice).
- **Thresholds** — Professional services Tier 2 8 / Tier 3 22 (was 5 / 11); Software 5 / 12 (was
  4 / 9). New **review line** (`thresholds.review`: 40 / 20): `scoreTier` returns `needsReview`, shown
  as an *Engineering review* chip beside the tier; the price is unchanged. Shared traffic control is
  flagged for review.
- **Output moves:** most real projects drop a tier on Professional services (the Michelin sample goes
  17 → Tier 2, was 16 → Tier 3), so quoted integration prices fall for them.

## 2026-12-16 — View in 3D: smaller model, visible progress

- **CB18 model 11.5 MB → 4.5 MB** (2.3 MB over the wire): meshopt compression, same geometry.
- **Loading shows a percentage**, and a model that fails after download says so instead of loading
  forever (owner report: stuck on *Loading the 3D model…*).

## 2026-12-16 — Sizing: Total fleet card, one utilization figure

- **Calc** — new pure `fleetTotals(fleet)` in `src/calc/fleet.ts`: fleet-wide raw demand and
  utilization of *available* time (raw ÷ Σ sold × availability). The Total fleet card's *Show the
  math* now shows this (was raw ÷ sold, the definition retired in v4) and Pricing's utilization
  gauge reads it instead of its own copy — the gauge's figure is unchanged.
- **Cleanup** — the card's three stages (strip, bar, legend) come from one list; it takes the flows
  and derives moves/hour and the flow count itself.
- **Review fixes** — *Sized for …* counts only flows with a vehicle (the ones the fleet is sized
  for); each vehicle row is a labelled group for screen readers; the card stops being sticky where it
  stacks (≤ 760 px) and is never taller than the space under the header.

## 2026-12-16 — Sizing: Total fleet card shows the fleet as vehicle blocks

- **One block per vehicle**, one strip per vehicle type: solid = Base fleet, striped = Charging,
  dashed = Buffer & Utilization. Each row ends with the type's sold count, so the rows add
  up to the headline (the old breakdown showed the pre-charging count and did not).
- **Fixed** — the build-up read `raw + charging × headroom`; the stages add.
- **Quieter inputs** — moves/hour and material flows are one line under the headline; raw demand,
  raw ÷ sold and the overhead multiple fold under *Show the math*. No calculation changed.

## 2026-12-16 — View in 3D on the vehicle cards (CB18)

- **View in 3D** — a chip on the vehicle card's photo, bottom-right (and a button in the phone detail sheet), opens a full-screen 3D viewer: turn,
  zoom, lift the forks through free-lift and the mast stages, put a pallet on, show dimensions, and
  read the spec sheet alongside.
- **CB18 model** — converted from TAL engineering's STEP (SolidWorks): screws, nuts, chains and
  hoses removed, mast split into its stages, ~11 MB (`public/models/cb18.glb`). Its size matches the
  cut-sheet within about an inch.
- **Data** — new optional `display.model3d { src }` and `calc.freeLiftHeightFt` (a mast spec, feet)
  in the vehicle JSON; only the CB18 has them so far. Vehicles without them are unchanged. three.js
  loads only when the viewer opens.
- **Cleanup** — the viewer draws only while something moves; dimension labels use the spec sheet's
  wording (`9.59 ft`, not inches); its buttons are the app's standard `.btn`; the card's hidden face is
  `inert` instead of per-control `tabIndex` juggling.
- **Review fixes** — the viewer is a native modal dialog: focus moves in, stays in, and returns to
  *View in 3D* on close. The fork-height slider stays where it is dragged while the mast catches up.
  Dragging the model stops a camera-view glide instead of fighting it.

## 2026-12-16 — ROM deck: clearer application, fleet, routes and complexity; investment summary in the body

- **Your application** — three labelled columns (*What you move* · *How much, how often* · *Where it
  runs*) of label → value rows: each load with its size and weight, transfer, highest lift, loads an
  hour, routes, longest route, schedule, site, floor area, environment, floor, narrowest aisle, ramps
  and standards. Was six big facts that left most of this out.
- **Your fleet** — one photo per chassis with *× N* (a large fleet no longer fills the slide with
  pictures) beside **What the N vehicles are doing**: one bar per route, then charging and headroom,
  adding up to the fleet. The tile strip is gone; its figures are the bars and the caption.
- **How loads move** — one row per route: origin → arrow (weight = loads an hour, labelled with loads
  and distance) → destination, and the route's vehicles. Replaces the network diagram.
- **What shapes the project** — each tier on a point scale (three bands with their ranges, the score
  marked), and **What adds complexity** listed with each question's points and answer, heaviest first;
  then what's to confirm and what adds nothing. A tier set by TAL engineering is noted.
- **Investment summary** — the line-by-line investment table is now a standard body slide after
  Investment and payback (was appendix *Investment — line by line*; that appendix entry is gone).
- **Fix** — an empty table cell no longer defaults to 18 pt, which made rows with blanks taller than
  measured and pushed the caption onto the table.
- **Review fixes** — *Your fleet* folds a fourth chassis type onward into *N other vehicle types* (the
  counts add up to the fleet); the route diagram's caption points to the project file when the table
  can't hold every route; an unpriced *Investment and payback* no longer carries a payback title, and
  says the vehicles' pricing isn't configured when vehicles are assigned (was "Assign vehicles…").
- Removed the unused KPI tile code (`metricTile`, the frame's `tiles`). Figures are unchanged.

## 2026-12-16 — ROM deck: an eight-slide customer story, and the audit fixes

- **Story.** The body is eight slides, each answering one question: *Your application* (six big facts, was a
  table) · *The vehicle that fits* (photo, capacity and lift bars against your heaviest load and highest pick,
  a green pill per check passed) · *Every vehicle checked* (**new** — the gate grid with a *Your site* column
  and a verdict row, moved out of the appendix) · *Your fleet* (the fleet drawn as vehicles, with workload,
  % busy and charging in plain figures) · *How loads move* (**new** route diagram, line weight = loads/hr) ·
  *The routes in detail* (the flow table, kept) · *What shapes the project* (**new** — software and site
  complexity tiers and every question reviewed: Adds / no impact / To confirm, no points) · *Investment and
  payback* (Financials S25 and ROI S28 merged into S27). S25 and S28 are retired; the line-by-line
  investment table moves to the appendix.
- **Fixes.** The *ROM sell price — internal detail* appendix is **off by default** (it showed TAL's hardware
  price in a deck whose customer slides said *Not priced*). Captions sit below the measured table height
  (no more notes over tables); methodology splits over pages; the "STEP 03-01" leftover is removed; the
  end slide is labelled *Appendix* and dropped when there is no appendix; appendix titles are numbered A1, A2…; eyebrows and
  rules are gone; zero-value tiles and all-zero columns are hidden. Cover and Thank you show *Needs input*
  in the slide list when the rep name is blank.
- Figures are unchanged — only what is shown and where.

## 2026-12-15 — Questionnaire: pallet size is its own column

- *Your loads* gains a **Pallet size** column between Load and Length. The size dropdown is full width and
  matches the other fields instead of sitting in a small box beside the pill. Non-pallet rows leave it blank;
  on a phone it is its own line. Choosing GMA / Euro / CHEP still fills the size fields. No data or output changes.

## 2026-12-15 — Step bar: clearer tabs and progress line

- Tab names are 14 px Toyota Type in sentence case (were 11 px grey capitals); tabs ahead are no longer faded.
- Progress line: solid red on the current tab, pale red on passed tabs, none ahead (passed tabs were the same red
  as the current one, so skipped steps looked finished). The current tab is white with a bold name.
- Dividers between tabs removed. "ROM Presentation" → "ROM presentation" in the bar. No data or output changes.

## 2026-12-15 — Step bar: guide-path redesign reverted

- The guide-path step bar (0001a41) is reverted at the owner's request; the six equal tabs with the red top rule
  are back. No data or output changes.

## 2026-12-15 — Project Setup: drag and drop a questionnaire to import

- Drag a questionnaire PDF (or a saved .json) anywhere over Project Setup: the *Qualify Vehicle Type* card shows
  a dashed *Drop to import* frame, and dropping imports it exactly like *Import questionnaire*. A file dropped
  elsewhere on the page imports too, instead of the browser opening it in the tab.

## 2026-12-15 — Questionnaire: dwell-time question removed

- *How long does a load wait at each stop?* is no longer asked. It fed only the PDF (not the fleet math or Pricing);
  older answers still print there.

## 2026-12-15 — Questionnaire: two questions removed

- *How many pick-up and drop-off points?* is no longer asked. It is a Pricing complexity input: it is still counted
  from the material flows when entered, otherwise the engineer answers it on Pricing.
- *Seasonality* is no longer asked (it fed only the PDF). Older answers to either still print on the PDF.

## 2026-12-15 — Questionnaire example answers every question

- The *Example* answers now cover every question and follow-up (three loads, stacking, trailer, VNA guidance, PLC
  with protocol and equipment, WMS, scanning, storage, install, budget, dates, specific TAL vehicle). *Example →
  Export PDF* gives a full sample PDF for testing the Project Setup import; checked end to end in the browser.

## 2026-12-15 — Questionnaire: trailer work folded into Specialty applications

- *Very narrow aisles or high lifts?* is now **Specialty applications**: VNA · High reach · Trailer loading or
  unloading. Trailer opens *Trailer work* (Loading · Unloading); VNA keeps its guidance follow-up.
- The separate trailer Yes/No under stacking is gone (same answer, one place). *Does product height vary?* stays
  under stacking. Stored fields and outputs are unchanged.

## 2026-12-15 — Questionnaire: PLC communication and stretch-wrap questions

- *Equipment the vehicles must talk to or wait on* is now *PLC communication needed?* (Yes / No / Not sure). Yes
  opens *Which protocol?* (OPC UA, Modbus, EtherNet/IP, API, Not sure — new field) and the equipment list as a
  second follow-up, matching how Pricing scores it (PLC interface, then equipment it waits on). No records "None".
- *Checks needed when picking a load up* is replaced by *Stretch wrap over pockets?* (Yes / No / Not sure), which
  sets the priced stretch-wrap check. Pocket-detection and overhang checks are no longer asked on the
  questionnaire; they stay configurable on Pricing.
- Pricing inputs unchanged in shape: the questionnaire still writes `interlocks` and `pricingAnswers.loadChecks`.
  The PDF prints the PLC answer, protocols and equipment, and the stretch-wrap answer.

## 2026-12-15 — Questionnaire: trailer and product-height questions

- Under the stacking question in *How it's moved*: *Does product height vary?* (new, Yes / No / Not sure) and
  *Does your project require trailer loading or unloading?* (Yes / No / Not sure; Yes opens *Which?* —
  Loading · Unloading). A Trailer pick-off or drop-off answers Yes and locks its direction.
- Behaviour change: trailer work was only read from the pick-off / drop-off, and choosing another location cleared
  it. Now a direction ticked by hand stays until the customer answers No. Outputs that read the trailer specialty
  (qualification, PDF) see the hand-ticked answer. The PDF prints both new answers.

## 2026-12-15 — Questionnaire: reordered, folded follow-ups, Example button

- **Example button** in the header fills the form with a fictional example (asks first if you have answers).
- **Order:** Volume & schedule now comes before Site; Seasonality moved under peak throughput; the AGV-experience
  question moved under "driverless vehicles on site" (shown after a No); stacking moved to *How it's moved* and is
  always asked.
- **Follow-ups stay folded** until their parent is answered: pick/drop height (now on the location's line),
  one-way/round-trip (after a distance), which days (Custom days).
- **Hours per shift:** 8 · 10 · 12 · Custom. **Custom days:** Mon–Sun chips.
- **Floor lane / deep storage** added as a pick-off / drop-off (floor, 0 ft). On Pricing it is a pick/drop style
  flagged for TAL review, not priced.
- **Loads** are one framed table with header and footer bands; pallet entry and material are buttons.
- **Operators:** one question, *Operators per shift doing this work*, under the yearly cost (the ROI input).
  The total-headcount and volume-growth questions are no longer asked; older answers still print on the PDF.
- **Vehicles:** vehicle-type chips, then *Interested in a specific TAL vehicle?* — Yes shows the picker with images,
  now compact cards (all six in one row on a desktop, two per row on a phone).
- Output change: the questionnaire PDF follows the new order and prints the vehicle types and specific-vehicle answer.

## 2026-12-15 — Load rows show their type as a pill

- Each load row now leads with its type as a pill instead of a dropdown, numbered when there are several of one
  type (*Pallet 1*, *Pallet 2*). The *+ Pallet · + Tote · …* buttons set the type; remove a row to change it.
- A pallet's size (GMA, Euro, CHEP, Custom) sits in line with its pill instead of on a second line.

## 2026-12-15 — Questionnaire: one question per row, each fact asked once, typed load rows

- **One question per row in every section**, like the complexity sections: question left, answer right,
  follow-ups indented. Hints sit under the question. Short pick-one lists are buttons.
- **Loads are rows, each with its own type.** *+ Pallet · + Tote · …* adds a typed row; two pallet sizes are two
  rows, each with its own pallet size. The load-type checkboxes are gone (the types are read from the rows).
- **Seven repeated questions removed or derived:** trailer / outdoor / freezer specialty (from pick-off, drop-off,
  indoor/outdoor, temperature), "Outdoor exposure", "share routes with existing AGVs" (Other AGVs in shared
  traffic), AGV experience (when vehicles are on site), the dealer relationship (when a dealer submits), and the
  pick/drop point count (from the flows). Budget status moved behind *More budget detail*.
- **Same pallet sizes on both forms.** The questionnaire's CHEP height was 5.7 in; it now uses the intake's
  5.9 in (one shared helper).
- No schema change. Fields no longer asked keep printing on the PDF for older answers.

## 2026-12-15 — Questionnaire: Not sure, plain words, fewer sections, buttons, one row per load

- **Not sure** is now a third answer on every Yes/No question. The answer stays blank, the question is listed in
  the new `unsureAnswers` field, and the PDF prints "Not sure".
- **Plain words** replace jargon labels (e.g. *Yearly cost per operator, all-in* for "fully burdened rate",
  *How long does a load wait at each stop?* for "dwell / queue time"). Submission channel buttons read
  *End User · Toyota or Raymond dealer · TAL employee · Partner company*.
- **15 sections → 10.** Certifications folds into *Site*, the operating schedule into *Volume & schedule*,
  interlocks into *Equipment & software*, TAL / Toyota into *Commercial*, vehicles into *Anything else*.
  No question removed. The PDF uses the same 10 headings.
- **Buttons, not numbers**, for shifts per day (1/2/3), payback (1/2/3/5+ years) and budget (five bands;
  exact figures one click away).
- **One size-and-weight row per load type** ticked, stored in `loads[]` like the intake; the first row still
  fills the single load fields the fit check reads. Older drafts' single size seeds the first row.
- Schema: new optional `unsureAnswers: string[]` (default `[]`). Nothing else in the model moves; no quoted
  number or gate result changes.

## 2026-12-15 — Easier forms: flagged answers, split address, grouped General info

- **Nothing blocks.** The questionnaire's red asterisk now *flags* an answer (how you're submitting; hazard zone
  for ATEX / IECEx). Export PDF and Send to TAL engineer no longer stop: a short check lists the blank ones with
  *Go to question* or *Continue anyway*. The section list shows a red asterisk instead of "Required".
- **Intake markers.** The 11 red fit-check stars are gone — Part A's heading says "Used by the fit check" once.
  Ramps now shows its Pricing tag. Untouched sections read "Not started", not "Required". The follow-up "+" is grey.
- **Address, both forms.** A look-up fills Street, City, State (dropdown) and ZIP, all editable; the one-line
  location the header and documents print is built from them. Older one-line locations open split into the fields.
- **Questionnaire General info** is grouped into About you, Facility and The opportunity, with an email field
  (✓ when valid), a phone field (new — formats US numbers) and browser autofill on name, email, phone, company
  and address.
- **Choice buttons** are separate and wrap on a phone instead of squeezing into one strip — app-wide.

## 2026-12-15 — The questionnaire looks and works like the main app

- **Same header.** The customer questionnaire now uses the main app's header bar: logo with *AV Questionnaire*
  and the date, the Imperial / Metric pill, the light / dark toggle, an **Export** menu and the press-and-hold
  **Clear** (a quick click no longer clears after a confirm box — hold it, like in the app).
- **Export menu** offers *Questionnaire (.pdf)*, as before, and *Save answers (.json)*, new: the answers in the
  import format, without the PDF's required-field check.
- **Same page style.** The form runs full width like Step 1, and the questionnaire-only spacing and control-height
  overrides are gone, so fields, toggles and chips look the same on both. The date is no longer repeated
  above the title.

## 2026-12-15 — Pick-off and drop-off asked the same way on both forms

- **One block, both forms.** The intake (Part A) and the customer questionnaire now render the same
  *Transfer type · Pick-off from · Drop-off at* block. Each side is a location dropdown (Floor, Stack,
  racking, Conveyor, Lift table, Trailer, Machine, Custom) with its height under it. Floor means 0 ft and
  shows no height box; a Conveyor location or a Conveyor transfer asks **Top of roller (TOR)**.
- **One height per side.** The separate *Max lift height*, *Transfer height* and *Top-of-roller height*
  questions are gone. A forklift transfer now has to reach the higher of the pick-off and drop-off heights.
  Projects saved before today that have only a transfer height qualify exactly as before; a project with
  both is now judged on its pick-off / drop-off heights.
- **The intake now asks where loads are picked off and dropped off** (the questionnaire already did); those
  answers also feed the complexity score's pick/drop context.
- The questionnaire PDF labels the heights the same way and prints the old fields only when an older
  questionnaire carries them.

## 2026-12-15 — Intake Part B and the questionnaire read as questionnaires

- **Part B no longer looks like the Pricing sheet**: no points, score, tier or gauge. Each question is one row —
  question on the left in a fixed column, answer (No / Yes, choice chips or a number) on the right, every control
  one height — and follow-ups appear as indented rows under the answer that reveals them, their answers on the
  same line. Questions Part A already asks (ramps, stacking) are no longer repeated in Part B.
- **The customer questionnaire's Automation interlocks, Software and Installation sections use the same rows**,
  replacing the two-column grid whose follow-ups made the columns uneven. A five-option answer wraps as round
  chips instead of overflowing. The WMS test-copy follow-up reads No / Yes like every other toggle.

## 2026-12-15 — Intake asks the complexity questions too; one field per fact

- **Owner decision:** Step 01 Intake covers vehicle qualification **and** the complexity score
  (Software, Professional services). Reverses the 2026-12-10 rule "complexity questions live on Pricing only".
- **Intake has two parts.** *Part A · Vehicle qualification* (load, transfer, site, certifications) and
  *Part B · Software & installation* — the Pricing matrix's own questions, from the same component and the
  same `complexity-questions.json`, with each section's live score and tier. Then *Fleet sizing* and
  *Proposal details* (now collapsed: nothing there feeds a gate, the fleet or a price). Facility size,
  pick/drop location count and shared traffic moved from Part A to Part B; aisle width, temperature range,
  floor and dust/moisture moved behind *More site details*. Nothing was removed.
- **Customer questionnaire asks the highest pick-up and set-down heights** — the lift gate's inputs; the new guard
  test found the questionnaire never asked them, so an imported questionnaire left the lift gate unanswered.
- **Customer questionnaire asks every complexity question**: storage tracking (+ locations), WMS test
  copy, pick/drop point count, other pick/drop styles, load checks, pedestrian level, where forklifts meet,
  how AGV fleets share, AGV experience, brownfield (+ production during install), install window. Option
  lists come from `complexity-questions.json` (no points shown). The PDF prints them; the JSON carries them
  (`pricingAnswers` included), so an import fills every complexity answer.
- **Pricing shows each answer's source** — *From questionnaire*, *From intake* or *Answered here* — on every
  matrix row, still editable. New optional project field `answerSources` (per field, and per value for the
  shared traffic / interlock lists). A cleared stored answer on the questionnaire no longer blocks export.
- **Every field has a job**, derived in `src/lib/intakeFields.ts` (Qualification · Sizing · Software
  complexity · Installation complexity · Proposal-only). Guard test: every qualification and complexity
  field is asked on both the questionnaire and the intake. End-to-end tests: imported questionnaire and
  hand-filled intake reach the same fit verdicts and complexity tiers.
- **What moves:** no point value, threshold or gate changed. A project's quoted Software / Professional
  services tier moves only when a newly asked question is answered. Questionnaire PDFs gain rows.

## 2026-12-14 — Opening animation: results hold, CB18s back in square

- **Each finished scene holds about 2 s** (site information, vehicle fit, flow calc, fleet count, fleet check, quote,
  purchase order); before, most left within a second of finishing. Motion between scenes is unchanged. The routes
  scene runs about 4 s longer. The animation now runs about 57 s (was about 42 s).
- **CB18s are 25% slower** (about 1.5 vehicle lengths a second, was about 2) and keep moving through the holds.
- **CB18s stop square at every pick and drop point.** The routes are redrawn so each pick and drop leg is square to
  its station with at least 30 units of straight track (two were diagonal, the rest 5–16 units); after the pivot the
  vehicle locks to that leg's direction and backs straight in. The *Wrap* label sits above the wrap station.

## 2026-12-14 — Navigation shown as a readable label

- The spec sheet's Navigation row shows *LiDAR SLAM*, *LiDAR natural features*, *Camera*, *Laser triangulation
  (reflectors)*, *QR / floor codes*, *Magnetic tape* or *Hybrid* instead of the stored code (was `lidar_slam`).
  Camera and laser triangulation are new options; no vehicle uses them yet.
- CB18, M10 and ML2 changed from LiDAR SLAM to **LiDAR natural features**, matching their cutsheets ("Natural
  feature(s) via 2D LiDAR"); all six vehicles now show LiDAR natural features.

## 2026-12-14 — Card front and spec sheet trimmed

- The **Travel** row is off the front of the vehicle card; direction of travel stays on the back (spec sheet).
- The **Safety scanner** name row is off the spec sheet; Safety-rated scanners and Scanner coverage stay. The
  cutsheet's scanner wording is kept in each vehicle's `safetyNote`.

## 2026-12-14 — Max ramp grade 3% for every vehicle

- All six vehicles are rated 3% max ramp grade (owner). CB18 was 10%, M10 7%, ML2 5%; the others were already 3%.
  The Ramp gate's verdict doesn't change (a ramp on site is always a soft YELLOW review); only the "rated X%" text
  and spec sheet value move.

## 2026-12-14 — Pick & drop orientation on the spec sheet

- New **Pick & drop orientation** row (Forward, Reverse or Both) under Direction of travel on the full spec sheet
  (back of card only): CB18, 8HBC40A and 8TB50A Reverse; M10, ML2 and E7 Both (owner).

## 2026-12-14 — Safety scanners on the spec sheet

- The full spec sheet (back of each vehicle card) shows **Safety scanner**, **Safety-rated scanners** and **Scanner
  coverage** under Software & Navigation. Scanner names from the cutsheets; count and coverage from the owner:
  E7 2 · 360°, 8HBC40A 2 · 270°, 8TB50A 2 · 270°, M10 2 · 360°, CB18 5 · 360°, ML2 2 · 360°. Not on the card front.

## 2026-12-14 — Vehicle cards show direction of travel

- Each vehicle card has a **Travel** row under Max Speed (Fully bi-directional, Limited bi-directional or Single
  direction), the same label the full spec sheet uses.

## 2026-12-14 — Direction of travel: three options, filled from the cutsheets

- *Direction of travel* has three values: **Fully bi-directional** (either way at full speed), **Limited
  bi-directional** (either way, reverse slower) and **Single direction** (one way only).
- Set from the cutsheets: CB18 limited (3 m/s forks trailing, 2 m/s forks leading), M10 limited (0.83 forward,
  0.7 reverse), ML2 fully (1.8 both ways). E7 changed from single to fully bi-directional (owner; cutsheet says
  "Differential, bidirectional"). 8HBC40A and 8TB50A limited, 0.3 m/s reverse (owner; their cutsheets don't say). No cutsheet lists acceleration or deceleration.

## 2026-12-14 — Step 00 Qualify subtitle

- The Qualify Vehicle Type card's subtitle reads *App evaluates vehicle type against site information*
  (was *Based on the project's site and load information*).
- The clipboard icon's line weight matches the forklift icon (thinner outline).

## 2026-12-14 — Step 00 cards highlight on hover; finish band removed

- Each Step 00 card highlights on hover or keyboard focus (accent border, slight lift; no lift with reduced motion).
- The *Then, either way: 03 Sizing → 04 Pricing → 05 ROM Presentation* band and its connectors are removed.

## 2026-12-14 — Step 00 starting paths retitled

- The cards are now **Qualify Vehicle Type** (*Based on the project's site and load information*) and
  **Select Vehicle Type** (*You already know the right vehicle type*), under the heading **Choose a starting path**.
- A band under both cards reads **Then, either way: 03 Sizing → 04 Pricing → 05 ROM Presentation**, with a
  connector from each card, so both paths visibly end in the same place. Buttons and destinations are unchanged.
- The Qualify card's clipboard icon shows a question mark (was a check mark).

## 2026-12-13 — Opening animation 10% slower

- The whole opening animation plays 10% slower (1.98 s per timeline second, was 1.8), vehicles included;
  it now runs about 42 s.

## 2026-12-13 — Opening animation: CB18s pick and drop forks first

- **Each CB18 enters every pick and drop point forks first**: it drives body first, swings round at the last
  corner and reverses in, picks up or sets down a pallet, then drives out body first. A pallet rides on the
  forks from pick to drop.
- Motion is consistent: every CB18 cruises at one speed, slows into curves so it never turns faster than a
  set rate (the pivot at the corner matches), and accelerates and brakes gently; it stops at the last corner,
  pivots in place and reverses in slowly. Each vehicle's cycle follows its own route length. (About 20% quicker
  than first tuned, owner 2026-12-13.)

## 2026-12-12 — Flow calc in the opening animation

- **The fleet-size step now shows how it gets to 5 vehicles**: a *Flow calc* card lists five flows
  (Receiving → Racking … Racking → Shipping) with moves/hr and vehicles needed; the vehicles stack into five
  slots (4.6 of work) and it rounds up to 5, then the × 5 count plays as before. Same card style; the
  animation is ~4.7 s longer. Figures are illustrative.
- The stacked bar fills in one continuous sweep (each segment fills as it passes), not five separate starts.

## 2026-12-12 — Step 00 fills the screen

- **Project details are one full-width row**: name and customer, then Revision, Opportunity and TAL engineer,
  in the body font (no typewriter fields). Replaces the half-width drawing-style block.
- **The two cards fill the rest of the window**, and their icon, title and buttons scale with the card's
  height on a desktop. *Example project* moved up beside *How do you want to start?*.
- The lead is one line: *Add the project details, then pick how to start.*

## 2026-12-12 — Step 00: two cards; project details as wide as one

- **The first two ways in are one card, "Find which vehicles fit"**, with **Answer questions** (→ 01
  Intake) and **Import questionnaire** (→ 02 Vehicles with verdicts) as its two buttons; the other card is
  **I already know the vehicle** (→ Open library). Descriptions and *Starts at* lines are gone from the
  cards; each button's accessible name says where it goes. Routing is unchanged.
- *I already know the vehicle* uses a forklift AGV icon (traced from the owner's icon, in TAL red).
- The project title block is as wide as the left card (full width on a phone).

## 2026-12-12 — TAL logo from the official SVG

- **The logo is now the official vector** (`public/assets/TAL-Logo-Original.svg`, 5.4 KB), replacing the PNG: the
  red mark with *Automated Logistics* cut out of the red band (it shows the page: white on light, dark on dark), one file for both themes. Used through one
  `TalLogo` component in the header, opening page, questionnaire bar and vehicle card badge, and as the
  opening animation's end logo. `TAL-Logo-Red.png` deleted; PDFs keep `TAL-Logo-Black.png`.

## 2026-12-12 — Step 00 cards say who they're for; red TAL logo; Import

- **Step 00 asks "How do you want to start?"** and names each card by the user's situation: *I don’t know
  which vehicle fits yet* (→ 01 Intake, primary), *The customer filled in the questionnaire* (import →
  02), *I already know the vehicle* (→ 02 library, no fit verdicts). Each card says *Starts at 0N Step*
  in one line; the per-card step strips are gone. Behaviour of each path is unchanged.
- **The red TAL logo is used across the app UI** in both themes: opening page, step header,
  questionnaire brand bar and the vehicle card badge (one image, no theme swap). Optimised to 7.7 KB
  (was 18.7 KB). `TAL-Logo-White.png` deleted; PDF exports keep `TAL-Logo-Black.png`.
- **Opening page: *Upload previous revision* is now *Import previous revision*** with a down-arrow icon.

## 2026-12-12 — Steps animation on the opening page

- **The opening page's drawing is now the full steps animation** (`StepsAnimation`), replacing the static
  floor plan (`FloorPlanArt`, deleted): site information → vehicle fit → fleet size → routes → fleet check
  → quote → purchase order → red TAL logo, with a step strip and Replay. Figures are illustrative.
- At the end the logo grows and stops (no caption bar). The red logo is the
  high-resolution one from the deck template, background made transparent.
- **The step strip names only the current step**, centred under its segment; it leaves with the purchase
  order so the logo ends alone. No replay button.
- **Light/dark toggle on the opening page** too, at the right of the brand bar as on every step.
- **Replays itself after 30 s idle** on the logo (any activity restarts the wait); not with reduced motion.
- New assets: `public/images/anim/` (small vehicle renders and a top-view CB18) and
  `public/assets/TAL-Logo-Red.png`.

## 2026-12-12 — Tool name on the opening page

- **The opening page headline is "TAL Autonomous Vehicle Sales Tool"** (was *Size an AGV fleet, from site
  fit to ROM.*); the browser tab title matches. The header bar keeps *Fleet Calculator*, so the name
  isn't shown twice. Exported file metadata is unchanged.

## 2026-12-12 — Opening page drawing; Vehicle Qualification; 02 Vehicles

- **Opening page:** headline, one line on what the tool does, and the two actions as wide buttons beside
  an abstract floor plan whose one red route draws itself once on load. Generic on purpose (no vehicle
  types). No step strips on this page.
- **Step 00:** *Check compatibility* is now **Vehicle Qualification**. Each card's strip names step 02 by
  its mode on that path — *Vehicle fit* (Qualification, Import) or *Vehicle library* (Size a fleet).
- **Step 02 is "02 Vehicles" in the ribbon** (was *Vehicle library*); its page heading reads *Vehicle
  fit* when fit verdicts show and *Vehicle library* when they don't. Help, tour and Sizing's link
  ("Run vehicle qualification") follow.

## 2026-12-12 — Opening page: Create new project / Upload previous revision

- **The app opens on a two-choice page** instead of redirecting into Step 00. *Create new project* opens
  Step 00 Project Setup (unchanged, with its three ways in). *Upload previous revision* takes a saved
  `.json` and opens the vehicle library with fit verdicts. The Rev field is left as uploaded.
- **Clear returns to the opening page** (was Step 00), with the *Project cleared* · Undo toast there.
  Intake's *Back to Projects* is now *Back to start*.
- Shared: `importProjectFile` (Step 00 and the opening page) and `EntryCardGrid` (Step 00's three cards
  and the opening page's two).
- **Step strip at the foot of each card** replaces the text path under it: the ribbon's numbered steps
  with short names, the opening step red, skipped steps greyed (was *User Input* / *Chassis Evaluation &
  Fleet Library*). Cards are a fixed 340 px tall, no longer stretched into tall, narrow columns.
- **Step 00 cards run in order of the step they start at:** Check compatibility (01), Import intake form
  (02), Size a fleet (02). Import intake form shows an upload arrow.
- **App shell fills the window:** its `min-height: 100vh` was scaled by the 80% root zoom, so it covered
  only 80% of the window; it now divides by `--root-zoom`.

## 2026-12-11 — Vehicle data from the UVT exports, cross-checked against the cutsheets

- **CB18 transfer time 5 s → 20 s** load and unload (UVT export; owner decision). **This raises
  CB18 fleet counts in Sizing.**
- **CB18 overall length 9.63 → 10.12 ft** (6.13 ft body + 48 in forks; fork length 3.5 → 4 ft).
  Simulation only.
- **Reverse speed and accel/decel** filled in `calc.sim` for CB18, ML2, 8TB50A, 8HBC40A and M10.
  ML2 reverse uses the cutsheet's 1.8 m/s (the UVT export said 0.3). The 0.7 m/s² acceleration is
  identical in every export, so it stays `provisional`. Simulation only.
- **New `specs.vehicleWeightLbs`** (cutsheet unit weight without battery) for all six vehicles,
  shown as *Vehicle weight* on the spec sheet.
- **E7 from Oppent's digital-twin export:** reverse 0.98 ft/s (0.3 m/s), accel/decel 1.64 ft/s²
  (0.5 m/s²), travel direction *single* (forward primary). Docking side left unset — the export's
  station rules are the shared template. The app keeps the cutsheet top speed of 1.4 m/s (the export
  says 1.5).
- **Spec sheet Performance group** gains *Speed (reverse)* and *Direction of travel*.
- **Kept unchanged on purpose:** travel speeds (the cutsheets confirm the app's 8TB50A 5.87 ft/s and
  8HBC40A 7.33 ft/s; the exports' 2.0 m/s was a placeholder), heights (the exports used the CB18's
  mast-extended height and the tuggers' handle height), and load areas (the exports carry the
  default 1.2 × 1.2 m pallet area).
- Data notes: the 8HBC40A and 8TB50A cutsheet PDFs are one shared Toyota brochure. The CB18
  cutsheet's "3 m/s (9.8 mph)" should read 9.8 ft/s.

## 2026-12-11 — Intake: the asterisk means "fit check"; fit panel; load size check; stacking in exports

- **Load size check (soft).** A load larger than a vehicle's max load L × W × H (turning it allowed)
  now shows that vehicle as *Review* (YELLOW), "TAL to review physical fit". Unanswered sizes, and
  vehicles with no load-size data (8TB50A, M10), show *Not set*. This brings back, as a review only,
  the load-size check removed 2026-06-13; it never makes a vehicle RED. Existing verdicts move only
  where a load is oversized; the sample project is unchanged.
- **Asterisks.** The red `*` now marks only questions the fit check reads (load L/W/H gained one).
  Pricing inputs (pick/drop count, facility size, shared traffic) show a grey *Pricing* tag, the
  schedule a *Sizing* tag, aisle width an *Info* tag. Section badges no longer wait on Pricing/Info fields.
- **Fit panel.** The Intake side rail's "N of 8 qualification inputs" meter is replaced by
  "N / 11 fit checks answered · X compatible · Y incompatible · See the library", counted from the fit
  check itself.
- **Stacking in exports.** The deck's requirements table and the PDF show the stacking answer
  (e.g. "Yes — 3 high, Flat bottom"). The workbook has no requirements table and is unchanged.
- **CB18 load size** (owner): max load 60 in deep × 81 in wide (was 48 × 48); height 72 in unchanged.
  Shows on its spec sheet and in the load size check.
- **M10 load size** (owner): up to 20 in past its frame on each side (frame 78.7 × 14.6 in) → max load
  118.7 in long × 54.6 in wide, no height limit.

## 2026-12-10 — Start: each way in shows its path; the fleet-sizing path shows plain cards

- Under each Start card, its steps to the ROM: *Upload* / *User Input* / *Fleet Library* → … → ROM.
  (Replaces the cards' "Opens at" line.)
- *Size a fleet* opens the library as plain cards — no evaluation bars or compatibility — even when Intake
  has answers, with a *Show fit* link. Other routes into the library are unchanged.

## 2026-12-10 — Example project: every flow on a vehicle that fits

- The Company A sample's four flows on the M10 and 8HBC40A (both RED at its site: forklift transfer of
  standard pallets) now use the CB18 AGF, the one vehicle that fits. The demo opens with no fit note.
  Its fleet size, price and deck change accordingly; existing user projects are untouched.

## 2026-12-10 — Start routes, library without verdicts until Intake, Sizing fit note

- **Start:** *Check compatibility* → Intake; *Import intake form* → library with fit markers; *Size a
  fleet* → library without them (was straight to Sizing). Each card says where it opens.
- **Vehicle library** with no site answers is a plain catalogue — no verdicts (it used to show every
  vehicle as compatible). It now judges with the shared `appRequirementsFromProject` (declared loads and
  pallet entry / stacking included, as the deck already did); the sample project's verdicts are unchanged.
- **Sizing** shows one fit note when a flow uses a vehicle that fails the site, or when vehicles were
  chosen without a fit check. It never changes a vehicle itself.
- The ribbon is unchanged (a road-style bar with status chips was tried and not kept). Help and tour say
  Intake is optional and the library works without it. No change to calculations, prices or exports.

## 2026-12-10 — ROM Presentation: every appendix slide previewed; PDF vs PowerPoint note

- The screening verdicts, gate grid and cost detail appendix slides are drawn in the preview, so every
  slide the deck exports is previewed. Their content moved into shared builders (no change to the deck).
  Table cells keep their colours in the preview (verdict chips, pass / fail glyphs).
- The download bar says *Same slides in both · PDF for sending, PowerPoint for editing*.

## 2026-12-10 — ROM Presentation: every slide selectable; wheel pages through slides

- Every slide has an include box — Cover and Thank you are no longer forced in, and each appendix
  slide (screening, sizing derivations, methodology, cycle math, cost detail, sell price) can be left
  out. *All* / *None* at the top of the list. The .pptx, the PDF and the header's section picker follow
  the ticks. **Deck output moves only when a box is unticked** — everything is ticked by default.
- The mouse wheel over the slide preview moves one slide per scroll.

## 2026-12-10 — ROM Presentation: template slides as pictures; more of the appendix

- The template's own slides (Cover, Company & Approach, product overviews, Services, Why TAL, Thank you)
  preview as pictures, rendered from the .pptx with LibreOffice in Toyota Type
  (`npm run render:template` → `public/templates/slides/`, ~2 MB). Paging steps through a section's
  slides; the PDF now prints them too.
- The Methodology and ROM sell price appendix slides are previewed; their content moved into the shared
  slide builders (no change to the exported deck).

## 2026-12-10 — ROM Presentation: page through slides; preview the sizing appendix

- **Previous / Next** under the slide preview, and the ← / → keys, page through the deck.
- The slide list ends with the appendix's worked sizing — *Fleet sizing — raw fleet*, *— charging*,
  *— fleet build-up* and *Cycle math — per flow* — previewed with this project's numbers. Their content
  now comes from the shared slide builders, so the preview and the PowerPoint appendix can't drift.
  No change to the exported deck.

## 2026-12-10 — Pricing: Add option sits where the other adders do

- **+ Add option** is the red button in the Options header's Amount column, matching *+ Inputs for
  pricing*; once an option is added the total takes that spot and *Add option* moves beside the
  header. No numbers move.

## 2026-12-10 — ROM Presentation fits the window

- On desktop the step needs no page scroll: the slide list scrolls inside itself, the slide scales to
  fit, the ROI inputs sit in a rail beside the Financials and ROI slides, and one bottom bar holds
  *Back to Pricing* with the exports (the export bar was hidden behind the old sticky Back bar).
  *Financial detail* opens in a dialog. No numbers or exports move.

## 2026-12-10 — Return on investment moves to ROM Presentation; S27 is the Pricing summary

- **ROI moves from 05 Pricing to 06 ROM Presentation.** Under the Financials and ROI slide previews,
  *Inputs on this slide* edits operators (Step 1's operators per shift), labor rate, operating days,
  maintenance % and service life; the slides redraw. The KPI row, ROM pricing table and CAPEX chart
  sit folded under *Financial detail*. Pricing now ends at the investment summary. Operating days
  moves from the Operations assumptions to Economics.
- **Deck output moves — S27 Investment** is now the Pricing step's investment summary: Hardware
  (each vehicle at its set price), Software, Professional services (or *Not priced*), Options, and
  TOTAL INVESTMENT. It used to list each vehicle at its catalogue price range. The total is unchanged
  (it was already the sell-price band); the per-line figures and caption change.
- CAPEX for payback, net benefit and cost of ownership stays the Pricing summary total (the model now
  carries the summary as `quote`, so the deck, ROI and Pricing read one source).
- Removed: the opening ROI claim line on Pricing (`roiClaim.ts`, unused) and `EconomicsAssumptions`.

## 2026-12-10 — Pricing: unpriced buckets fold to their header

- Software and Professional services show only their header row with **+ Inputs for pricing** in the Amount column until
  their questions are answered; the line items appear once the inputs are done. No numbers move.

## 2026-12-10 — 06 Export becomes ROM Presentation: review slide by slide, then export

- The last step is renamed **ROM Presentation**. A slide list (include box + *Ready* / *Needs input*
  with a link to the fix) sits beside an on-screen preview of the selected slide, built from the same
  content the PowerPoint uses (`src/lib/pptx/slideContent.ts`, now shared by the preview and the
  fillers — no change to the exported deck).
- **Fix (deck output moves):** while prices are withheld, the Financials, Investment and ROI slide
  *titles* no longer state a dollar figure (they fell back to the slide name only for the tables;
  the claim title still printed e.g. *$2.24M – $2.34M for 14 vehicles*). Found through the preview.
- Four outputs in one bar: editable PowerPoint, PDF (print the previews, *Save as PDF*), the internal
  Excel model, and the project file.

## 2026-12-10 — Pricing: investment summary as a table, quick remove, Tier 1/2/3

- The investment summary is one table with clear columns (Item · Qty · Unit price · Amount); bucket
  subtotals and the total line up in the Amount column; rows are tighter.
- Selected options have a **×** to remove them in one click.
- Complexity tiers are renamed **Tier 1 / Tier 2 / Tier 3** (matrix, tier dropdowns, the quote).
  No numbers move.
- **One tier per bucket for the whole fleet.** The tier comes from the site's integration answers
  only — never the vehicle type — so single-type and mixed fleets price the same way. The
  per-vehicle tier panel is replaced by a small **Priced at** drop-down in the top corner of each
  question pop-up (*Score* or *Tier 1/2/3, manual*; no reason field), saved as `romTierOverrides`. Old per-vehicle
  overrides migrate on load to the highest tier set per axis. Vehicle minimum tiers
  (`romInputs.integrationFloor` / `softwareFloor`, all 1 today) are removed from the vehicle JSON
  and the scorer. **Output:** unchanged for every library vehicle (all floors were 1); a project
  with differing per-vehicle overrides now prices every vehicle at the highest one.
- The summary is capped at about 1,100px and centred, so each line reads straight across to its
  amount on wide screens.

## 2026-12-10 — Pricing: investment summary, set-price hardware, short ROM options list

- **Step 05 reads as a quote's investment summary:** Hardware, Software, Professional services and
  Options, each item on its own line with a **Qty** pill (e.g. *CB18 AGF — Includes forks, battery,
  charger — Qty 3*). Software and Professional services items are Qty 1 and show the complexity tier
  as a three-step scale with its name. The banner, *Not priced* pills, numbered rows and the
  *Adjustments* section are gone; *Adjust a vehicle's tier* is a link beside the title.
- **Hardware and Options are set prices.** Only Software and Professional services carry the ROM
  range. **Output moves:** the total range is much narrower (the range used to apply to the whole
  sum, hardware included). Dashboard ROM CAPEX, payback and the PPTX appendix follow.
- **Options list for a ROM** (`content/pricing/rom-options.json`, replaces `adders.json`): Extended
  warranty (2–5 yr), Remote support (2–5 yr), 24-hour go-live support, Additional vehicle (Qty per
  type), Additional training (Qty). Vehicle accessories move from Hardware to Options. Saved as
  `romOptions`; old selections migrate on load (2nd-shift and 24x7 support are dropped).
- The summary uses the full screen width; *Edit answers* and *Add option* carry icons; an unconfigured
  bucket's button reads **Answer questions to price**; options are added in a pop-up, and every added
  option shows a Qty pill like the lines above it.
- Vehicle JSON gains optional `display.includes` (shown as *Includes …* on the quote); CB18 lists
  forks, battery, charger.

## 2026-12-10 — Pricing: brownfield, install windows, sizes picked as bands

- *Install while production runs* became **Brownfield site** (No = greenfield, +2) with a follow-up
  **During install**: production stopped (0) or running (+2).
- **Restricted install window** is its own choose-any question: weekends only (+2), holiday shutdowns
  only (+3) — it applies to greenfield sites too.
- **Sizes are picked, never typed:** Facility size, Pick/drop locations and Fleet size are band chips.
  Picking a band writes its lower bound to the Step 1 field; a number typed on Step 1 still shows its
  band. More bands — facility: under 50K, 50–100K, 100–250K, 250–500K, 500K–1M, 1M+; pick/drop: under 10,
  10–24, 25–49, 50–99, 100+; fleet: 1–5, 6–10, 11–20, 21–40, 41+.
- **Every question is positive:** *Wi-Fi available on the route*, *CAD layout available*, *Experience
  with AGVs / AMRs* — No is the answer that scores. Same fields, same points.
- **Output moves:** sites of 1M+ sq ft score 6 (was 4); 100+ pick/drop locations score 7 (was 5); fleets
  of 41+ score 7 (was 5). Everything below those top bands scores as before. Placeholder points.

## 2026-12-10 — Pricing: follow-up questions, one editable question list

- The Configure Software / Professional services cards ask **follow-up questions under each Yes**
  (e.g. WMS → how it connects, test copy; Scanning → scan type; PLC → equipment it waits on), plus new
  questions: *Pick/drop style*, *Stacking or destacking pallets*, *Load checks at pick-up*, *Install
  while production runs*, *Wi-Fi not ready*, *No CAD layout*. The tier and score stay pinned while the
  card scrolls.
- **One list:** every question, option and point value moved to
  `src/content/pricing/complexity-questions.json` (mirrors the owner's sheet). `global-assumptions.json`
  keeps only the tier cut-offs. Scoring (`src/calc/complexityInputs.ts`) reads the list instead of a
  hard-coded mapping.
- **New flag:** *Not currently available* (red) beside *Engineering review* (amber) — drive-in rack,
  trailer, pin/post and cup/cap stacks are flagged, not priced. A 5%+ ramp and "Other" answers are
  flagged for engineering review.
- **Data model:** new optional `pricingAnswers` on the project (answers with no Step 1 field);
  `taggingScanMethod` accepts `other`. Old projects load unchanged.
- The WMS vendor and other AGV vendor moved out of the Software card to Step 1 section 10.
- **Output moves:** a project with no follow-ups answered scores exactly as before. Answering follow-ups
  or the new questions raises the score, and the tier cut-offs (Software 4/9, Professional services
  5/11) are not yet recalibrated, so such projects reach *Complex* sooner. Quoted prices move with the
  tier.

## 2026-12-10 — Clear: press and hold, then back to Start

- **Clear** is now press-and-hold: a red fill sweeps across the button and the project clears when it
  completes; letting go early cancels. The browser confirm dialog is gone.
- After clearing, the app returns to **Start** and shows *Project cleared* with **Undo**; **Ctrl/Cmd+Z**
  restores everything as before.
- **Output:** none.

## 2026-12-10 — Header: project fields never run under the buttons

- The header's project fields (Rev, Opp, Customer, Project, TAL Engineer) centre between the logo and
  the buttons instead of on the page, and at 1440 px and below move to their own row. Below ~1600 px
  they used to paint under the unit switch and buttons.
- **Output:** none.

## 2026-12-10 — App fills the window; no bar on theme change

- Removed the reserved scrollbar gutter on both sides of the page. The app now runs edge to edge, and
  switching between light and dark no longer shows a separate bar down the left side.
- **Output:** none.

## 2026-12-10 — Step 02 renamed Vehicle library

- The ribbon tab and page title read **Vehicle library** instead of *Compatibility* / *Vehicle
  Compatibility*, matching the Start screen and Pricing copy. Fit verdicts on the cards are unchanged.
- **Output:** none — the PDF's *Vehicle Compatibility* section keeps its name.

## 2026-12-10 — Start screen: project title block

- The project details on the Start screen become a **title block**: the project name as the headline, the
  customer under it, and Revision / Opportunity / TAL engineer on one ruled strip.
- The header bar **hides its project fields on the Start screen only**, so the details show once. Every
  other step is unchanged.
- **Output:** none — same fields, same storage.

## 2026-12-10 — Complexity questions move to Pricing

- Step 1 drops **Automation interlocks** and **Software & integration**. Their questions are answered
  only in the Pricing configure cards (one question, asked once). Dealer, Timeline and Notes are now
  sections 08–10.
- The **Software** card gains **Proposal details**: other interlocked equipment, WMS vendor, other AGVs
  on site and vendor — the non-scoring facts those sections held.
- Fields, the customer questionnaire, import and the PDF export are unchanged.
- **Output:** none.

## 2026-12-10 — Start screen: three ways in

- Three full-height cards side by side, each opening its own step: **Import Intake Form** (→ vehicle
  library), **Evaluate Chassis Compatibility** (→ Step 01), **Straight to Fleet Size** (→ Sizing).
- **Import** and the **Example project** now open the **vehicle library** instead of Step 01.
- The tip about skipping Step 2 is gone (the third card is that path).
- **Output:** none.

## 2026-12-10 — Pricing: configure rows

- Software and Professional services each get a **configure row**: *Not configured* with **Configure …
  to price** until answered, then the tier and multiplier with a **Configure** button. It opens the
  complexity card.
- The status line above the sections no longer says "answer on Step 1": it names what is left as
  **Configure** buttons (Software, Professional services) that open each card.
- A scored **custom load** now carries an *Engineering review* flag on the Professional services row and
  in the matrix (configure-to-order rule). Its complexity points are unchanged.
- **Output:** none — the price, gate and band behave exactly as before.

## 2026-12-10 — Rule: configure-to-order, not custom

- New owner rule in `CLAUDE.md`: the tool configures TAL's standard solutions (library vehicles,
  catalogue software and services, priced by tier); it never designs or prices custom ones. Anything
  outside the catalogue is flagged for engineering review. No behaviour change yet.

## 2026-12-10 — Complexity card: no driver sentence

- The "Driven by …" sentence under the gauge is gone (owner); the scoring rows' point chips already show
  what drove the score. Its phrasing helper (`complexityDriverPhrase`) is removed with it.
- **Output:** none — display only.

## 2026-12-10 — Complexity card, premium pass

- The complexity card leads with the **tier and score** side by side, then a **gauge** — one track
  notched at the thresholds, filled to the score, tier names and ranges beneath — that **glides** to a
  new score instead of jumping.
- Rows sit in two groups (**Questions**, **From the project**) on one fixed grid at a fixed height:
  driver · answer · band · points. Yes/no drivers are **Yes / No switches** (neither lit until answered);
  sizes show thousands separators; scoring points sit in a chip. *No AGV/AMR experience* reads
  **New to AGVs / AMRs**. Footer: **Confirm the rest as counted** and **Done**.
- **Output:** none — display only.

## 2026-12-10 — Complexity matrix on Pricing

- Software and Professional services each show their **complexity matrix**: every driver with a tick and
  its points, the score, thresholds and tier, live. Answer it on Pricing when there is no intake form —
  it writes the same fields Step 1 does, so the two never disagree. Withheld sections open on it;
  **Unticked = No** answers the rest of an axis at once.
- **Output:** none by itself — the price moves only as answers change, exactly as answering in Step 1
  does.

## 2026-12-10 — Stylesheet cleanup

- `app/globals.css` loses **1,213 lines** (6,017 → 4,804): every rule whose classes appear nowhere in the
  code — Simulation's styles, plus older leftovers (the retired Dashboard's charts, the old load-type
  picker, an old project list) — and the comments that described them. The three Simulation-named
  classes still in use are renamed (`unit-input`, `disc-card`, `disc-card-body`; token `--focus`).
- *Display unchanged:* every step, light and dark, compared before and after — no layout or colour
  change. No calculation or output changes.

## 2026-12-10 — Main without Simulation

- Owner decision: **Simulation lives only on `feature/simulation-v2`**; `main` gets everything else.
  Removed from `main`: Simulation's step, pages and editor (`src/components/simulate/`), its engine
  (`src/calc/sim/`), the sample sites, the Verification section and badge in Sizing, the build switch
  (`NEXT_PUBLIC_SIMULATION`), and helpers only it used. `main` has six steps, as the beta build had.
- **Calculation:** the Fleet Engine no longer accepts an applied simulated fleet (D-1) —
  `FleetSettings.appliedFleet`, the *simulation* binding and the *engine* figures go. On `main` the beta
  build already ignored it, so **no quoted number, gate or export changes**.
- Projects that carry simulation data load, save and export unchanged (the data is kept, not shown).
- An old `/step4` link opens Pricing (it was Sizing in the beta build).

## 2026-12-10 — Sizing's Operations: the fleet math and assumptions fold away

- The Operations section at the end of Sizing (and Simulation's Overview) ended with two long blocks — the
  per-flow fleet math and the operating assumptions — repeating what Sizing's sections above already show.
  They are now one **How the fleet is calculated** card with three collapsed sections: *Step by step*,
  *Formulas & variables*, *Assumptions*. Nothing removed. *No calculation or exported output changes.*

## 2026-12-10 — Lint clean (0 errors), step counts in every eyebrow

- `npx eslint .` reports **0 errors** (was 84) — a beta-checklist item. Most were React Compiler rules:
  state set inside effects and refs read during render. Fixed in the code, not silenced:
  - **Stored project:** pages read it through `useSyncExternalStore` (`src/lib/useProjectState.ts`,
    `useStoredProject`), so another tab's or the header's undo shows without a reload effect; the vehicle
    library loads in one shared hook. Unit and theme preferences (`uiPrefs.ts`) work the same way.
  - **Derived instead of reset:** state that used to be cleared in an effect is now adjusted while rendering
    or tagged with what it was computed for (the run verdict, the right-size search and the variability check
    in Run mode; the map's fit, centre and follow; the editor's tool on a step change).
  - **Run mode:** the playback copy is made from the run's inputs (and Restart); the per-vehicle easing is
    kept per run, so a restart no longer carries headings over; the gridlock ring pulses with SVG `<animate>`.
  - The generated `public/pdf.worker.min.mjs` is no longer linted.
- Step 0–3 eyebrows and the Intake form now count against the visible steps (`Step 02 / 05` with Simulation
  off), as Pricing and Export already did.
- *No calculation, gate or exported output changes.*

## 2026-12-09 — Beta 1: Simulation switch, no prices on the public endpoint

- **Simulation switch** (`NEXT_PUBLIC_SIMULATION`, build time; off unless `1`). Off — the beta — the
  workflow is six steps (Pricing reads 04, Export 05), `/step4` leads to Sizing, Sizing's section 04 is
  **Operations** (the operation map, utilization, battery, redundancy) instead of Verification, and the
  help, figure and walkthrough follow. **Output change while off:** a simulated fleet saved with
  *Use N in Pricing* is no longer applied — Pricing, the workbook and the deck use Sizing's figure, and the
  deck drops *verified by a simulation*. The saved data is kept and returns when the switch is on.
- **Security:** the questionnaire-only deployment's anonymous `/api/vehicles` no longer includes prices
  (chassis range, ROM inputs, accessory amounts). The signed-in app is unchanged.
- App version **v1.0 Beta 1** in the header and its release notes. `.github/copilot-instructions.md`
  points Copilot at CLAUDE.md's rules.

## 2026-12-08 — Later revisions recorded (simulation)

- Spec gains *Later revisions — simulation* (not built): the simpler Sizing → verdict path (13 items),
  jump-to-moment links after Verify, the 3D view and its performance approach, and five browser-only
  exports in priority order. *No behavior or output changes.*

## 2026-12-07 — Simulation: flow colours, flow highlight, live fleet status, live flow rates

- Owner picked four ideas from a reference visualization. **Loads in their flow's colour** (Step 3's
  group colour, else the palette by order). **Tap a flow** in the new sidebar Flows list to draw its route
  and dim other work. **Live status:** the map legend counts vehicles in each state and the orders waiting.
  **Live rates:** each flow's moves over the last simulated hour against its rate.
- Display only — the engine gains a read-only `flowPath` (also used for the followed vehicle's loaded leg).
  Step 3's group-colour helper moves to `src/lib/groupColor.ts` so the simulation shares it. *No calculation
  or exported output changes.*

## 2026-12-07 — Walkthrough only from the Help menu

- Owner: eliminate the walkthrough except from **?**. The Help button opens a menu — *Walkthrough* or
  *FAQ*. The tour no longer auto-opens on a first visit, and the Example Project loads without its
  guided walkthrough (the Company A cross-page guide, its wipe-the-sample finish, the guide registry and
  the cross-page resume are removed — the intro walkthrough is the one guide). The help drawer's *Take
  the tour* button is gone (the menu replaces it). *No calculation or exported output changes.*

## 2026-12-07 — Light/dark toggle: Prestige UI's eclipse toggle

- Owner asked for `@prestige/theme-toggle`. Its icon and page sweep are brought in by hand, not by
  `shadcn add`: that item installs the Outfit and Instrument Serif fonts (Toyota Type only) and drives a
  `dark` class, where this app uses `data-theme`. The sun/moon icons turn into an eclipse; switching sweeps
  dark down from the top (dusk) or light up from the bottom (dawn). CSS transitions replace the motion
  library, so no package is added. One `ThemeToggle` serves the header and the questionnaire bar; the
  unused `sun`/`moon` icons are removed. *No calculation or exported output changes.*

## 2026-11-27 — Utilization's scale spans its target

- Owner: right and green is good. Utilization's scale runs from 25 pts over the target (red, left) to 5 under
  (green, right), as Orders and Battery span their bands — 92% on a 90% target now sits in amber right of
  centre (it sat near the red end on a 0–110% scale). At or under target: the green right end.

## 2026-11-27 — Code-review fixes (all simulation code)

- **Late moves:** a move finished within 30 min of its shift's end is on time after the day's last shift too
  (every off-shift finish counted late). *Orders' delivered count can rise slightly; its grade with it.*
- **Orders' marker:** when Orders fails on a growing backlog (not moves short), the line says *backlog
  growing* and the marker is left off — it had sat in green beside a red grade.
- **Battery mornings:** from the vehicle type that set the battery grade (else the one whose charge fell
  most), not the first type.
- Data → Setup's vehicle data in metric when metric is on (`fmtSpeed` added to the unit helpers).
- Shift length accepts 0.5 h in the field as it already did on save; two scale comments say fail → good.

## 2026-11-27 — Fewer words in the checks' details

- Owner: "too many words". Opening a check shows figures only — Orders: *55.8 / h of 56 needed*;
  Utilization: *static 76%* (with *over target / over capacity by …* when red), the target picker; Battery:
  the lowest charge list and shift coverage (*Judged over a week* only before a week has run).

## 2026-11-27 — Every check scale: red on the left, green on the right

- Owner: green is good, red is bad, and further right is better on all three scales (sidebar checks and Data's
  tiles) — they were green on the left. One place mirrors them (`checkScale` in `grades.ts`).

## 2026-11-27 — Every check scale runs good to fail, left to right

- Owner: utilization's scale no longer starts with a blue *spare* band — it is green up to the target, amber
  just over, red beyond — so all three scales read the same way. A spare grade still shows blue (chip, tile).
- (A fleet-size scale under the stepper was tried and removed: too complicated.)
- No figures change.

## 2026-11-27 — Data's checks lead with their scale

- Owner: on Data's Overview, Orders, Utilization and Battery each show a scale from good to fail (the sidebar's
  bands) with the figure on its marker, a one-word grade (Good · Passes · Fails · Spare) and the detail small
  underneath — in place of a big raw number. Battery's shift / day / week lows are one line.
- One scale component draws both the sidebar's checks and these tiles.
- No figures change.

## 2026-11-26 — Pick & drop locations; tighter Data dashboard

- Owner: **Points** is now **Pick & drop locations** — the step, the tool (*Location*), hints, cards, lists
  and help. The data keeps its `points` name; saved projects load unchanged.
- Data: the head is one line (no *Data* eyebrow); charts grow to fill their card instead of a fixed 220px;
  tables are as tall as their rows (no empty box). Overview puts moves hour by hour across two thirds, with
  where the time went and battery over the run beside it — one card for each check.
- Overview's charts stop at 400px tall on a large screen (the hour chart had stretched to fill it).
- No figures change.

## 2026-11-26 — Data as a dashboard; the steps in the app's style

- Owner: Data is a dashboard in the app's own style — a head with the verdict and fleet, tabs (Overview ·
  Material flows · Vehicles · Locations · Battery · Setup), and cards. Overview leads with the four headline
  tiles. The cards fill the height; long tables scroll inside their card with the header held. Nothing
  scrolls the page at 1280×720 and up.
- B56.5 clearance lists each place and reason once, with how many segments it covers (was a line per
  segment).
- The step list matches the app's step bar and is symmetric: number · name · status · dot in one grid (every
  dot in one column), a *Steps · n of 6 done* head with « opposite. The open step's sub-steps are nested
  under it in the list (3.1, 3.2 …), no longer in the detail card.
- No figures change.

## 2026-11-26 — One sidebar: steps and detail, nothing scrolls

- Owner: one sidebar on the left — the steps card (always in view, with Next) and, apart, the detail card
  (the open step's sub-tasks and content, or the selection's card). The map takes the rest (about 950 px at
  1280 wide, was about 650).
- Cards show name, chip and three numbers; the picture and every fold sit under **More**. Chargers' status
  is said once (the Points sub-task). The layout's totals box is gone (the steps' status lines say it).
- Data takes the map's place, full width, with Back to the map; its sections fold, one open at a time.
- The sample note moved to the page head.

## 2026-11-26 — Six steps in a left sidebar

- Owner: the simulator's steps are **Pallets & vehicles · Routes · Points · Flows · Simulate · Data**, in a
  sidebar on the left (icon, name, status; sub-tasks one level down on leading lines; « collapses it to an
  icon rail). The map is in the middle; the step's detail or the selection's card on the right.
- Chargers and parking are part of **Points** (one step fewer). The site drawing is a **Site drawing** button
  on the map's tool bar (optional, so not a step). The header's validation button is gone — Flows holds the
  list. The tool bar shows only the open step's tools.
- **Routes and points in either order:** a route drawn after points joins the unconnected points within
  40 ft by a spur (`connectLoose`, pure, tested).
- Names: points (not stations/endpoints), routes (the Route tool, was Path), Flows in the steps.
- No figures change.

## 2026-11-22 — Code-review fixes (9443eda..HEAD)

- With several vehicle types, the battery line names the reason of the type that set its grade (was the
  first amber one, even when another was red).
- Sizing's Verified line names the count actually run when it was fewer, and says when one check had no
  spare capacity.
- A right-size search that stops at its run limit no longer reads as "one fewer fails": pricing shows
  *N − 1 not checked* rather than offering Use N.
- The charger card's third tile reads *queued/day* (vehicles queued for it on the way in); waiting parked
  for any free charger stays in the battery check.
- The orders total counts moves delivered or under way, as its shortfall does; Run details' flow and hourly
  "short" marks use the orders bands (red over 3 pts short), not the old 98% line.
- The battery marker shows only when the morning drop set the grade; Data's battery tile names an amber
  reason; low utilization (spare) is no longer amber; a rack's card keeps its rack while it is dragged.

## 2026-11-22 — Cleanup pass (/simplify on 9443eda..HEAD)

- One source per rule: `gradeBattery` returns its cause (the results only put it in words, so the cause
  always names what set the grade — a red charger wait now outranks an amber morning drop); one utilization
  projection (`utilizationAt`, `mayPassUtilization`) for "one fewer", the right-size search and the headline's
  hint; one fleet-need estimate (`fleetNeeds`) for "sets the fleet → about N" and the search's first count.
- `TypeResult.checks` and `Headline.tight` removed (derived from `grades`).
- The right-size search goes down by the lowest count that could pass, then halving — an oversized fleet
  takes one or two runs, not one per vehicle; "one fewer" is read from its answer. Stopping at the run
  limit now says so ("Stopped after 8 runs").
- Engine: once no parking spot is free, off-shift rotation stops looking for the rest of that check (same
  results, less work); the give-way rules are named.
- Screens: the utilization target, shift coverage and lowest-charge list are shared components (Data and
  Simulate); the fleet card's head is one row in markup (no CSS overrides); the sample note and length
  rounding, dot colours and clearance tones each have one source; dead and duplicate CSS removed; the
  followed vehicle's route length is summed once per route; times share one formatter.
- No figures change.

## 2026-11-22 — Charger swap tried, not kept

- Owner asked for a direct swap when no parking spot is free. Built and run on the medium example at 8
  vehicles (6 chargers, 2 parking): it gridlocks on day 2 — the two vehicles meet head-on on the single-lane
  spurs. Reverted; the engine notes why. No figures change.

## 2026-11-22 — The charger card

- A charger's card shows its day in the last run — docks, hours charging and minutes vehicles waited for it,
  per day — while the layout still matches that run; before a run, chargers placed against suggested.
  Selecting a charger in the Chargers step opens its card.
- Engine statistics (read only): a charger counts each vehicle docking and the seconds it charges a vehicle.
  The last run saves each charger's day (`simSettings.lastRun.chargers`). No run figures change.

## 2026-11-22 — No repeated "Right-sized"

- Owner: in Simulate a right-sized fleet shows only *✓ 6 is the right size* under its type — the word
  *Right-sized* above it repeated it. Undersized, Oversized, Gridlock and the run's progress keep their word.

## 2026-11-22 — Fleet verdict in one word; orders as totals

- Owner: the fleet's word is one of **Right-sized**, **Undersized** or **Oversized** — no separate word for
  an amber check (*tight* is gone); its colour and marker say it. Verdict labels read *Meets* for an amber run.
- The orders line reads *1 · Orders 0.4% short* and shows the run's totals beside its shortfall: simulated deliveries of the demand
  (*3,122 / 3,136*); the per-hour rate is in its fold.

## 2026-11-22 — Check scales run one way

- Owner (option A): all three scales are green left, red right, and each line's figure is what its scale
  measures — *Orders short %* (delivered and expected per hour beside it, *55.8 of 56 / h*), *Utilization %*, *Battery drop* (% of charge by morning; the
  lowest charge moves into its fold). The battery line names the cause when the floor or charger waits set it.

## 2026-11-22 — Checks on a scale; charger rotation fixed

- Owner: the three checks are graded green / amber (*tight*, passes) / red, utilization also blue *spare*
  (bands in the spec). Simulate shows each check's scale with a marker. **Verdicts move:** runs that failed
  by a hair now pass, amber (e.g. the medium example at 6 — 92% against 90% — reads *Right-sized · tight*,
  where it read *Undersized*); Sizing's Verified, one fewer and Use N count tight as passing.
- Fixed: off-shift rotation compared against the charge-until level, so a parked vehicle at 65% never
  rotated (60% until) — it now aims at full charge, and only a full vehicle gives way (no all-night trading).
  The medium example at 7 now starts every day full.
- The right-size line is one row (*Right size 6 · 2 more* · **Try 6**); *Reset to engine* sits beside the verdict.

## 2026-11-22 — The right fleet size, found by the simulation; off-shift charger rotation

- Owner: after a run, the simulation tries other counts of each type (the others held) until it knows the
  smallest that passes all three checks — down from a count that passes, up from one that does not
  (`nextRightSize`, pure; at most 8 week-long runs). The fleet card shows *Right size: 7 (1 more)* with
  **Try 7**, or *✓ 6 is the right size*. Its first step down is the "one fewer" pricing reads.
- Owner: off-shift, a parked vehicle more than 5 pts below full takes a full vehicle's charger (that one
  moves to a free parking spot), so fleets with more vehicles than chargers start the next shift charged.
  Run figures move for such fleets (charge trips, mornings' charge). With no free parking spot there is no
  rotation yet.
- Known: the binary checks fail by hairs (90.04% against 90%); a graded scale is proposed.

## 2026-11-22 — Simulate fits without scrolling

- Owner: Simulate's checks are one line each (mark, figure, goal), opening to their detail and setting;
  the fleet card is tighter. The stacked tiles and average speed moved to the top of Data. Nothing
  removed; no figures change.

## 2026-11-22 — Assumptions and Examples where they are used

- Owner: **Assumptions** leave the page head for the **Simulate** step — one row under the fleet,
  *Assumptions · N changed ›*, opening the same drawer (Data's run-setup chip still opens it too).
- **Examples** leave the page head for **Layout › Drawing**: *or start from an example — Small · Medium ·
  Large* while the layout is empty. The head's **⋯** lists every example at all times, beside Clear layout.
- The head is the title, the validation status and ⋯. Nothing removed; no figures change.

## 2026-11-22 — The followed vehicle's card, in full

- The leg it is on (empty to the pick, then loaded to the drop) with distance to go and the time to arrive;
  one line on why when it is not driving — whom it waits for, which station it queues for, when its charge
  is done, or that it is parked with no orders waiting; the battery tile turns amber or red when low.
- Folds: **So far** (where its time went, distance, charges, lowest battery) and **This order** (raised,
  waited for a vehicle, under way). The chip takes the map legend's colour. No figures change.

## 2026-11-22 — Drill-down cards (Flighty-style)

- Owner: what you select in Simulation opens as a card — Back, the name big with one status chip, a line
  of context, a picture (a material flow's pick → drop bar, a highway's stops, a rack's top beam against
  the vehicle's reach), three big-number tiles (dashed ones typed into in place), and the rest in folds
  that open one at a time. Closed, every card fits without scrolling; nothing was removed.
- A highway's card lists its stops and has **Add pick / drop point here**; a station's card lists its
  material flows as route bars and opens each one's card.
- Following a vehicle in the run shows its card: state, the leg it is on, battery, moves, time working.
- `highwayStops` (calc, pure): the points a highway serves, in order along it.

## 2026-11-22 — "Material flows" everywhere; checklist and detail as two cards

- Owner: what was a "flow" reads **material flow** wherever a person sees it — Sizing's table and KPIs,
  Simulation's step, lists and map button, help and tour, the customer deck and the workbook. Code names
  are unchanged; "cash flow", "gravity flow rack" and the workflow sense are left alone.
- Owner: Simulation's right column is two cards — the **checklist** (tinted; steps, progress, the one Next)
  and the **detail** below (white; the open step, or the drill-down of the selection). One screen, no page
  scroll; only the detail card scrolls inside itself.

## 2026-11-22 — Simulation guide: seven steps with progress

- Owner: **Layout** (sub-tasks Scale, Vehicle types, Payloads) · **Pick and drop points** · **Routes** · **Flows**
  · **Chargers** · **Simulate** · **Data**. Each step shows its progress — green done, amber started, grey
  not yet — and all green before Simulate reads *Ready*. The guide opens on the first step not done;
  Routes opens with the Path tool. Validation lives in Flows; *Place them* opens Pick and drop points.

## 2026-11-21 — Simulation guide: Layout drawing · Vehicles · Payloads

- Setup splits into **Layout drawing** and **Payloads**, around **Vehicles** — the plan's first three steps.
- The open step shows one sentence of what to do, under its line in the guide.
- One red button per screen: **Next** is red only once the open step is done (or the step is optional);
  until then the step's own action is (e.g. Confirm payloads) and Next stays quiet.
- Fixed: the panel's list rows (payloads, chargers) had lost their styles in an earlier cleanup.

## 2026-11-21 — Simulation: one window, the guide beside the map

- Owner (plan agreed): the step fits the window and never scrolls. The map fills the left; the right panel
  opens with the **guide** (every step as one line with its status), then the open step, then one **Next**.
  It replaces the stage strip and the vehicles row; **Vehicles** is a step of its own.
- Owner: the static estimate shows only after a run — under Results ("Estimate — Sizing's static model");
  the Overview stage is gone. A phone shows the estimate and Next: Pricing.

## 2026-11-21 — Simulation: station tray; flows on demand

- Layout's **station tray**: Sizing's stations not on the map yet, as chips at its foot — drag one onto the
  map (or click it, then the map) and it is placed there with its Sizing name, so its flows link. Replaces
  the *Place on routes* card (one way to place a station); extra positions come from Copy / Repeat.
- **Flows on demand**: flow lines show for the selected station or flow; the Flows button shows them all.

## 2026-11-20 — Fixes after /code-review of the stage strip (9 findings)

- Chargers is done only when every vehicle has a charger or parking spot (the rule validation blocks the
  run on) and the suggested chargers are placed; its status says which is missing. Before, it could tick
  while Simulate stayed blocked. The card's explanation moved to Help.
- When the next stage cannot open, **Next** goes on to Pricing — the strip could loop through Connect with
  no way out of the optional step.
- Validation's flows fix (*Place them*) opens Layout; it pointed at Connect, where it already was.
- Overview counts Sizing's fleet (not the simulated one) and says "1 vehicle".
- Scaling started on Setup keeps its drawing card in view on any stage. Section statuses are capitalised.
  The payloads fingerprint covers weight (vehicle eligibility depends on it); the comment and spec say so.

## 2026-11-20 — Cleanup after review of the stage strip (/simplify, 4 reviewers)

- The editor takes the stage directly (no panel-tab names or maps); validation's fix actions name the
  stage they open (`FixAction` `{ stage }`); the run stages' fallback to Connect is one rule.
- One wording per fact: the drawing (`drawingStatus`), validation (`statusLabel`), chargers
  (`chargerStatus`), the fleet state (`fleetCheckLabel`, now in `verification.ts`).
- Payload confirmation is a fingerprint of Step 1's loads: editing them there un-confirms them. Setup's
  card is rendered by the editor and uses the panel's row style; the load label lives with the shared
  display formatters (`loadDims` / `loadLabel`, `src/lib/vehicleDisplay.ts`).
- `suggestedChargers` moves beside the charging model (`src/calc/fleet.ts`).
- A phone shows the strip with Overview alone, so Next still leads on to Pricing (it was a dead end).
- Dead CSS and comments from the old tabs removed.

## 2026-11-19 — Simulation: one strip, one way forward

- Owner ("too busy"; "clear, intuitive direction… single options, not questions, double icons"): the
  stage strip is one slim row and the only navigation on the step. Overview (the operations tiles) is its
  first stage; the Operations / Layout check switch and the head's state badge are gone (Results carries
  the state). Each stage shows one mark; the open stage's status and a single **Next: ‹stage›** button sit
  at the end of the row. Setup's payloads have one action (Confirm), then "Confirmed · Edit in Step 1".

## 2026-11-18 — Simulation: stage strip and Setup

- Owner (plan step 2): Layout check gets one strip — **Setup · Layout · Connect · Chargers · Simulate ·
  Results** — each with its status line, in place of the two tab rows. Nothing removed: Edit is Layout,
  Validation and Flows are Connect, Sim and Data are Simulate and Results.
- **Setup**: the drawing card moves here, with Step 1's payloads and **Confirm payloads**.
- **Chargers**: charger and parking placing moves here from *Place on routes*, with a suggested count from
  the static charging model.

## 2026-11-18 — Fixes after /code-review (10 findings)

- Sizing's **Use N** is offered only when one fewer was run and does not meet (`lastRun…smallest`, set by
  Simulation's one-fewer check); before, a run at 12 could raise the quote to 12 when 7 would do.
- A run at another count says only what it can: failing with fewer than the static count leaves it
  Estimated (it was never run); meeting with fewer verifies it and names the count run; a run too short
  to judge is Estimated with that reason (it used to read "not yet checked").
- An applied count the static calc caught up with can be cleared from Sizing (*Clear applied N*).
- Pricing's maintenance % and service life take whole numbers, show what was kept, and an empty box
  returns to the default (it used to save 0 / 1 yr, or keep showing a dropped value).
- Wording: Step 1's pricing-gate and labor-rate help point to Step 5; the deck's no-payback note to
  Step 1; Help's overview mock draws the seven steps. Steps 2 and 3 use `ProjectLoadState`. The
  Simulation view switch has its own accessible name.

## 2026-11-18 — Cleanup after review (/simplify, 4 reviewers)

- No behaviour or figure changes except one: the bottom step bar returns on Simulation's Layout check
  (static there, so it no longer covers the map; it had been dropped there).
- One rule each: `fleetCheck` uses `appliedFleetStatus`; Use N / Back to static share `withApplied` /
  `withoutApplied` (Sizing and Simulation); "a layout is drawn" is `hasLayout`; the state badge derives
  its state from its checks and is reused by Sizing's rows; the workbook download is `downloadXlsx`;
  loading / not-found is `ProjectLoadState` (Simulation, Pricing, Export).
- The ROM tiles split by job, not by a `view` flag: `RomFinance` / `RomOperations` (`RomView.tsx`) and
  `FinanceBento` / `EconomicsAssumptions` / `OperationsBento` (`RomTiles.tsx`, was `RomBento`). The quote
  gate is decided once (in `RomFinance`); `RomKpis` lost its dead "Not priced" branches.
  `dashboardClaim` → `roiClaim`. `AnalyticsSchedule` keeps only the four fields `effDailyOpHr` reads.
- Step 2 sizes the fleet for *Requirements met* with `fleetFromFlows`, not the whole ROM model.
- `rom/` counts as shared in the architecture check (ARCHITECTURE §4 updated), not a per-page exception.
- Engine: the ordered-queue lookup scans the few path nodes instead of allocating a map per claim per tick.
- Removed leftovers: the Dashboard help mock and its screenshot, `--hero-sticky-h`, `.eh-actions-compact`,
  orphan comments and an empty media query; `.req-met` / `.rv-assume2-edit` reuse `.sim-disc` /
  `.sim-input-unit`; one `.step-section-h` heading.

## 2026-11-18 — Workflow: seven steps (built)

- Built as specified below: ribbon 00–06; `simulate` → `step4` (old address redirects), Pricing at
  `step5`, Export at `step6`. Simulation opens on **Operations** until a layout is drawn, then on
  **Layout check**, with the fleet state beside the switch. Pricing ends with *Return on
  investment* (claim, financials, payback / TCO / CAPEX, economic assumptions with maintenance % and
  service life edited in place; one line instead of the tiles while the quote is withheld).
  Compatibility gains *Requirements met by the sized fleet*. The deck's sizing slide says when the
  fleet was verified on the layout.
- Removed: the Dashboard page, scenario drivers (`RomDrivers`, `scenario.ts` and its test,
  `useDashboardRail`), the page-head `ExportActions`, the Simulate back link and `helpTopic`, and their CSS.

## 2026-11-18 — Workflow: seven steps (docs first)

- Owner: the ribbon becomes **Start · Intake · Compatibility · Sizing · Simulation · Pricing · Export**.
  Simulation (fleet size verification) is numbered step 04 at `step4`; Pricing moves to `step5`;
  **Export** (the customer presentation, the workbook and the JSON revision) is a new last step at `step6`.
- The **Dashboard is retired**: its financial tiles move to Pricing, its operations tiles
  (operation map, what the fleet does, utilization, battery, redundancy) to Simulation's opening
  view, *Requirements met* to Compatibility, its export bar to Export.
- The **scenario drivers are removed** (owner). Maintenance % and service life, which only the
  drivers rail could edit, become plain inputs in Pricing; the other inputs already live in Step 1
  and Sizing.
- `/simulate` redirects to `/step4`; `step4Complete` keeps its name and still means Pricing reviewed.
- Updated: SPECIFICATION (*Workflow — seven steps*, step headings, header exports), ARCHITECTURE
  (nav steps, routes, Simulation boundary), WORKFLOW-GUIDE, SKILLS.

## 2026-11-18 — Fleet size verification: one fleet figure

- Owner (plan agreed): Sizing's total is one figure with a state: **Estimated** (static calc only),
  **Verified** (the simulation met all three checks), **Suggested N** (it met only above the static
  count; **Use N** raises the quote, raise-only) or **Not verified** (short or gridlock).
- Sizing's build-up gains **04 Verification**, one row per vehicle type, and the **Verify fleet size**
  action. The Simulate page is renamed **Fleet size verification**; the head button and verdict chips
  it replaces are removed.
- No figure moves: the fleet, pricing and exports only change when you press Use N, as before.

## 2026-11-18 — Fleet simulation: ordered queue (gridlock prevention)

- Owner: vehicles **queue in order** in a lane — none claims a stop while another vehicle is ahead of it
  on its path before that stop, and a stop held for an old route is let go on re-route. Two stops in
  series on a one-way lane no longer deadlock (new test: 5 seeds, 3 vehicles, a day — was 4 of 5 gridlocked).
- The Small · Medium · Large examples run a full week on 5 seeds with no gridlock.
- Output moves slightly: the O-12 sweep still gridlocks the same 4 of 12 runs at 6 vehicles / 130 %;
  one now locks near Wrapper Outfeed instead of Warehouse Infeed.

## 2026-11-17 — Fleet simulation: examples at any time

- An **Examples** menu in the page head, always there: on an empty project the example loads in place; on a
  project with its own work it opens in a new project, so a real quote is never changed.

## 2026-11-17 — Fleet simulation: the summary moves into Sim

- Owner: the checks and the Orders, Utilization, Battery and Average speed tiles now stack under the
  fleet in **Sim** as a hero summary; Data keeps the run's conditions, variability, charts and tables.
- Fixed: a flow on the map with no vehicle yet showed as a second, nameless fleet row (a stepper at 0).

## 2026-11-17 — Fleet simulation: example sites with racking; Data full screen

- **Small · Medium · Large** example sites with racking (2, 6 and 12 CB18), from the empty page or ⋯;
  the proof-of-concept site kept. Each loads, passes Validation and sizes to its fleet (tested).
- A rack drawn beside a path stands in the aisle (its endpoint on the centre line, the face set off),
  not on a spur — racks on spurs could deadlock a one-way aisle. Sizing's lift at a rack is its average
  level height.
- **Data full screen**: the Data tab fills the screen; the button or Esc returns.
- Fixed: the Sim map drew no aisles for a site drawn with paths (the run's copy turns them into routes,
  which the map skipped); rack labels run along their rack.

## 2026-11-17 — Fleet simulation: racks (Milestone 7a)

- **Racks** (owner, sketch agreed): an endpoint drawn as a rectangle; the pallet (a Step 1 load, or chosen)
  and the face picked up (short / long) size each position — editable; a live "N long × L high = T
  positions" while drawing or stretching; type a total and the rack snaps to it. Single-deep only.
- A top beam above the vehicle's reach refuses the flow (acceptance 18). In the run each move goes to the
  next position in turn: lift to its level and travel along the aisle are added (tested).

## 2026-11-16 — Fleet simulation: site traffic

- **Site traffic** (owner, option 1): one percentage under Assumptions, 0–50%, slows every vehicle's
  travel speeds in the run to stand in for forklifts, people and cross traffic. Simulation only; part of
  the run's inputs; shown in the conditions line when set (tested).

## 2026-11-16 — Fleet simulation: tabs reviews

- Code review: the Sim and Data map keeps its height on a narrow window, and Data's wide panel stacks
  there; a resized map keeps what was in the middle in the middle (Sim ↔ Data); two rows of route
  arrows only where there is room for them; a blocker no longer jumps the page back into Sim once
  fixed; Data's tile reads "Checks — n of 3 pass", not the verdict word again; a type's chip keeps its
  moves/h and busy tooltip; a blocked Sim or Data tab says why on hover and a click opens Validation;
  the tabs name their panel.
- Cleanup: one tab strip (`SimTabs`) for both rows; what shows is derived from one value; Layout's
  first sub-tab is `edit`; one arrow mark (`ArrowMark`) for routes and paths; Sim and Data stay
  mounted (tab switches keep the charts and an open confirm); dead CSS and comments removed.

## 2026-11-16 — Fleet simulation: the tabs move to the side panel

- Owner: "Layout, Sim, Data on the right side, no redundant info from Sim to Data". The map stays on the
  left; the side panel's tabs are Layout · Sim · Data (Layout's Edit · Flows · Validation under them).
  Sim shows only the fleet — steppers coloured green / yellow / red with one word, Use N in pricing,
  Reset to engine; Data has the verdict, checks, tiles, run conditions, variability, charts and tables.
- Routes draw the same full arrows as paths (the sample site still showed the small triangles).

## 2026-11-16 — Fleet simulation: Layout · Sim · Data tabs

- Owner: "instead of the data below the sim window, the data in a tab". The page head's **Run** and
  **Edit layout** become three tabs: **Layout** (the editor), **Sim** (the map playing the run) and
  **Data** (the run's charts and tables, formerly under the map). Sim and Data share one run and the
  verdict tiles; both wait for a runnable layout, as Run did.

## 2026-11-16 — Fleet simulation: path editor reviews

- Code review: a click on a path end no longer moves it; a dragged corner moves as one or not at all,
  with stations carried as for moved highways; direction changes keep lanes and width (D steps round
  and back); the Route tool keeps its two-lane default (only paths start one lane); the angle label
  reads as seen (up-right 45°); a path joining another along its angle never jumps far along a nearly
  parallel one; Esc, Enter and tool keys drop a drag in progress and an armed endpoint; Join uses the
  same end move; the double centre line is cut exactly at junctions.
- Cleanup: one lane rule (`highwayLanes`, `laneKind` in highways.ts) replaces five copies; the
  inspector's lane control sets the width the same way as the bar; one tool table; the selection bar
  is its own component (`PathBar`); connection points their own; the pivot, snap layout and grip
  threshold are worked out once per drag; `HighwayEnds` memoized; the single-value box kind and the
  Shift guard left from Select are gone.

## 2026-11-16 — Fleet simulation: the path editor

- Owner: "the route drawing UI is bad" → one idea, a **vehicle path** (a highway underneath; nothing
  new is stored, saved projects load unchanged). Tool bar: **Path · Endpoint · Lasso · Undo · Redo**;
  Scale, Flow, Hand and Route stay on their keys and in the side panel.
- Paths start one lane, two-way; a **selection bar** sets direction (⇄ / → / ←) and **1 or 2 lanes**
  (suggested width follows), and a side grip drags one lane out to two.
- Angles snap to 0°, 45° and 90° (Shift: any); connection points show while drawing; a length · angle
  label follows the pointer; any path end drags without selecting first, and a joined corner moves as
  one.
- Clearer marks: paired opposite arrows and a double centre line for two lanes; double-headed arrows
  for one shared lane. The on-band direction badge is removed (the bar and D replace it).
- While drawing, a click on something drawn selects it and returns to Lasso; Enter returns to Lasso.
- Removed: Select merged into Lasso (empty-floor drag draws a loop; Space or the middle button pans);
  the Shift-drag box and `pointsInBox` (the loop does it).

## 2026-11-16 — Fleet simulation: fleet manager note

- Validation notes (information only) when the simulated vehicles use different fleet managers; the run
  is unchanged (tested).

## 2026-11-16 — Fleet simulation: reviews of the week runs, verdict and highways

- Code review: a run under simulation-only target or shift coverage no longer speaks for Sizing or the
  price (no verdict chip, no Use N in pricing; a note says so); the battery check fails at the cutsheet
  floor, not at the charge level (driving to a charger below it is normal); a project with no operating
  days pattern runs every day, as before, and the pattern is part of the inputs key; Check variability
  runs the same week as the verdict; the one-fewer run only where utilization says one fewer may fit;
  shift length commits on blur; the simulation's own target counts as an override.
- Cleanup: days a week from one rule (`operatingDaysPerWeek`, also ROM's days a year); `inShift` once
  per step; dead `UTIL_SHORT`, lane-path and tape CSS removed; highway layers memoized; routes back to
  even arrow spacing (highways draw their own); one step-direction helper per kind.
- A move is **late** when finished off-shift or more than 30 min after the end of the shift it was
  ordered in (backlog carried into the next shift); late moves are not delivered on time.

## 2026-11-16 — Fleet simulation: highways stay separate; a dot at each connection

- Owner: "too complex, highways are merged together". Junctions no longer merge into one floor: each
  highway keeps its band and outline, and a dot marks each connection. Highways stay straight (the
  bends-and-lanes redesign is set aside for now).

## 2026-11-16 — Fleet simulation: where highways connect

- **Junctions:** crossings, T's and corners draw as one merged floor area (no edge lines or arrows
  inside; corners filled). **Loose ends** get a red cap; **near misses** an amber cap that joins in one
  click (straight on along an aisle's own line). Validation: "The highways form N separate networks".
- Calc: `highwayConnections` (junction polygons, loose ends, joins), `inJunction` (tested). Fit now
  includes highways (it ignored them).

## 2026-11-16 — Fleet simulation: the aisle look — bands, arrows end to end, ⇄ badge

- Highways draw as one band with direction arrows end to end and a one-click **⇄** direction badge;
  their derived routes have no markings of their own; B56.5 colours the band's edge (amber / red).
- Routes lose their dashed centre tape; the legend shows the band look.
- **Ctrl/⌘-click** multi-select; **drawing opacity** slider (`background.opacity` in the schema).

## 2026-11-16 — Fleet simulation: utilization counts overtime; lane arrows along whole highways

- **Fix — utilization of an undersized fleet:** over a week, backlog worked off after the shift was
  counted as on-time work, so an undersized fleet read ~100% and its orders looked met. Off-shift busy
  time is now overtime (no added capacity) and off-shift completions are late: 2 CB18s on the sample
  read 122% (static calc: ~121%), 1 reads 314%. **Results change** for undersized fleets.
- Utilization tile: red says "over target by X pts" or "over capacity by X%"; amber "Low — N−1…".
- Tiles share the width evenly. Lane arrows sit on one grid along each lane's axis (continuous across
  junctions of a straight highway) instead of per route.

## 2026-11-13 — Fleet simulation: battery rule over the week; low utilization; fleet tile first

- **Battery check** (owner): charge may fall day over day through the working week; it fails only when a
  vehicle drops below its charge level, when off-shift and days-off charging do not bring the fleet back
  by next week's first morning, or on long charger waits. (Was: any day-over-day fall failed.)
- **Utilization low:** amber "Low — N−1 would run at about X%" when one fewer would stay under target.
- Tile order: vehicle type and quantity first, then the verdict.

## 2026-11-13 — Fleet simulation: Run tiles — verdict first, tile menus, battery by shift/day/week

- The **Verdict** is the left-most tile with its three checks stacked; **⋮** menus edit the target
  utilization and the shift coverage (days a week, shifts a day, shift length — simulation only).
- The battery tile lists the lowest charge in the first shift, the first day and the week, and whether
  it keeps up. **Average speed** (fleet, while moving) replaces Average wait. Full screen moved next to
  the zoom controls.
- Engine: working days a week (`daysPerWeek`; from Step 1's operating days), the battery's lowest per
  window, distance and moving time per vehicle (`avgSpeedFps`). The verdict run is always a week — the
  Shift · Day · Week choice is gone (`simSettings.daysPerWeek` replaces `runLength`).

## 2026-11-13 — Fleet simulation: three sizing checks (orders, utilization, battery)

- **Verdict = three checks:** orders delivered, utilization at or under the target (over it now
  **fails** — was "Tight"), and charge keeping up over days (new: morning charge must not fall day over
  day, no vehicle at the floor, little waiting for chargers). **Results change:** a run over target
  utilization is now Falls short, and the battery can fail a fleet.
- Verdict tile: **Right-sized / Undersized / Oversized by 1** with ✓/✗ per check and which check sets the
  fleet. The verdict run is a **week** by default.
- Target utilization editable on the tile, simulation only (`simSettings.targetUtilization`).
- Calc: `TypeResult.checks`, `TypeResult.battery`, charger-wait time per vehicle; headline outcome
  (tested).

## 2026-11-13 — Fleet simulation: staffed day, week runs, charging rules, over-utilization

- **Shift length / Shifts per day** editable in Assumptions (simulation only; `simSettings.shiftH`,
  `shiftsPerDay`). Engine: no orders off-shift (`src/calc/sim/shift.ts`); rates and utilization per
  staffed hour — **results change** for runs longer than a shift.
- **Run length** Shift · Day · Week (`simSettings.runLength`) and **Run week**; battery per type every
  5 min (`SimState.socSeries`) and a **Battery** chart in Run details.
- **Charging rules** (owner): idle vehicles move to free chargers; a vehicle that must charge stays
  until the charge-until level; one that finds no charger moves a full idle vehicle to parking. The
  gridlock sweep's known O-12 cases at 6 vehicles / 130% moved seeds (3 → 4 of 12 runs).
- **Over-utilized:** when the fleet is too small the Utilization tile shows the real figure (e.g. 249%),
  "over by 149%", and about how many vehicles reach the target.
- Average wait reads in min or h when long; "at 1 vehicle".

## 2026-11-13 — Fleet simulation: static-calc baseline and the deciding headline

- **Run headline row** — 05 Dashboard tiles, replacing the per-type rows; the fleet tile holds each
  type's photo and stepper (owner, 2026-11-13: "these bars are redundant"): the static calc from Step 3 beside the simulation — fleet tested, utilization
  (simulated vs static and target), moves per hour of those needed, battery (lowest charge, charges,
  static hours per charge), average wait and verdict, each coloured against its goal.
- Calc: `runHeadline` (src/calc/sim/headline.ts, tested); `staticUtilization` in src/calc/fleet.ts,
  now also used by the Step 4 KPI detail (same figure as before).
- Code review: the average wait is weighted by moves done; tiles take the verdict's own thresholds;
  a type placing no vehicle does not pull the battery to 0%; a run with nothing to run reads **Not run**
  (not "Simulating…"); the pre-run target uses the engine's demand rate; "until a vehicle is sent".

## 2026-11-13 — Fleet simulation: lasso (Milestone 7, part 2)

- **Lasso tool (L):** draw a loop; every highway it touches is selected (none: the points inside);
  Shift adds. Shift-click toggles a highway; a Shift-drag box with no points in it takes the highways
  it touches.
- **Several highways:** overall length, one-way count, width and worst B56.5 status; change direction,
  lanes or width together, or **Use suggested**; drag, arrow keys and D act on all; Delete removes all.
- Calc: `highwaysTouching`, `pointsInLoop`, `updateHighways`, `removeHighways`; geometry
  `insidePolygon`, `polygonsTouch` (tested).
- The full-screen button's icon is larger.
- Code review: moving several highways moves a shared junction once; Shift-lasso over empty floor
  keeps the selection; Escape abandons a lasso; the lasso holds what a loop drawn round twice circles;
  separate undo steps for separate bulk changes; the summary's B56.5 shows only with a vehicle on
  the layout; the unused `removeHighway` is gone.

## 2026-11-12 — Fleet simulation: full screen

- A **full screen** button in the Simulate head fills the screen with the page (Layout or Run, with
  the vehicles bar and windows); Esc or the button leaves it.

## 2026-11-12 — Fleet simulation: simulation vehicles (replaces the vehicle switcher)

- **Vehicles bar** under the Simulate head: one chip per vehicle type the simulation runs — photo,
  name and **static calc → simulated** fleet — and **+ Vehicle**.
- **+ Vehicle window:** vehicle cards with photo and Step 2 compatibility; Sizing's are tagged; red
  ones are greyed with the requirement they fail. Tick several and add them at once.
- **Each type carries a payload** — a Step 1 load or custom L × W × H. Lanes, corners, B56.5 and the
  run size each flow's loaded envelope from its own type's payload (was: the largest Step 1 load for
  every flow). Engine: `SimSettings.payloadFt` is now per vehicle id.
- **Per-flow vehicle** in the flow inspector, from the types, starting from Sizing's ("Sizing: …" when
  different); a flow with no vehicle in Sizing gets its first one there. The Flows tab shows the
  simulation vehicle (*sim only* when different).
- **Prefill:** with nothing changed, the types are Sizing's vehicles, each with Step 1's largest load.
  Data: `simSettings.vehicles`, `simSettings.flowVehicle` (optional); an earlier `vehicleAs` becomes a
  one-type list. `src/calc/sim/simVehicles.ts` replaces `switcher.ts`.
- Sizing is never changed; when the simulated vehicles differ, Run says so, saves no verdict and offers
  no Use N in pricing (as before).
- Code review: a Sizing flow with no vehicle stays out of the run (as in Sizing) unless no flow has one,
  so it no longer makes every run "differ"; the inputs key hashes only the payloads of vehicles the
  flows use; the prefill carries Step 1's largest load (as the run did before); custom dimensions can
  be cleared while typing; the + Vehicle window keeps focus; the popover opens leftward near the edge;
  cards say Compatible · Review required · Not checked; one writer for the simulated count (tested,
  simulate-first included).
- Cleanup review: one map of the fleet the run places (chips, validation and Run share it) and one
  writer of the stepper; one rule for a new type's payload (`newSimType`); the + Vehicle window works
  out its cards only while open and reuses the comparison window's frame; `useDismiss` closes the
  window and popover on Escape or a press outside; `envelopes` takes the payload per flow only.

## 2026-11-12 — Fleet simulation: highways (Milestone 7, part 1)

- **Highway tool (W):** drag an aisle as one object; it starts at the suggested width. Move it, drag
  an end to stretch or turn it, or type X, Y, length, width and angle in the inspector.
- **Suggested width** from the envelope and ANSI/ITSDF B56.5, with its working and **Use suggested**;
  a narrower highway is slowed below 1.2 m/s, or blocked under the reduced width.
- **Derived routes:** a highway's centre line becomes ordinary routes for the run (`withHighways`),
  joined to points on it, crossing highways and its ends — nothing derived is stored.
- Data: `simLayout.highways` (optional; old projects load unchanged).
- Editor: a selected highway's end handles sit above its lanes; the inspector shows its B56.5 status
  (full speed · slowed · blocked) and the suggested-width working; the navigator lists highways; D
  steps its direction. A full shift runs on a highway-only site (test).
- Cleanup review: highways are expanded once per layout (cached); the inspector's B56.5 status is the
  run's own clearance check on the highway's routes; one suggested-width rule (`suggestedWidthFt`)
  for new routes, new highways and the inspector; highways and objects share one rotated-rectangle
  rule. A point just past a highway's end now joins it; a direction badge on a highway steps the highway.
- Code review: moving, stretching or turning a highway takes the stations and junctions on its centre
  line with it (they stay joined); the angle is kept within ±180° (an out-of-range angle no longer
  fails the save); two points facing each other across a highway are both joined; a highway end no
  longer snaps to itself; lanes stay drawn mid-drag; a click on a highway adds no undo step; a dragged
  station snaps to highway ends; crossings on highways get the junction mark; Run details names slowed
  or blocked highways; a highway-only layout is no longer treated as empty (no sample over it).

## 2026-11-12 — Fleet simulation: easier flow linking

- **Flow tool:** a Pick lights up the Drops it can link to (a Drop first: the Picks); the rest are dimmed
  with the reason on hover and click. Hovering a lit point previews the path and its length.
- **Shift-click** links and keeps the start, for one Pick to several Drops. A new flow opens with Moves
  per hour focused.
- **Add flow to…** in a Pick or Drop point's inspector: reachable points, nearest first, one click each.
- Calc: `flowTargets` (layoutEdit) and `pathPoints` (engine), with tests.
- **Cleanup review:** each target carries its Pick and Drop in order (one direction rule, not four);
  one start rule and message (`flowStartRefusal` now accepts a Drop start); one shortest-path tree for
  all targets (on the routes reversed for a Drop start) instead of one search per point; hover uses the
  canvas's own point radius, so a preview always means the click lands, and the preview is derived from
  the hovered point; Moves per hour is focused only for a flow just linked; the length label reuses the
  route preview's style and formatter.
- **Code review:** while chaining with Shift-click the focus stays on the canvas (Esc stops); a plain
  click opens Moves per hour focused once, and Esc there returns to the canvas; the path preview clears
  when the pointer leaves the map or the start changes; a Pick & drop point links both ways; the
  targets are built on `flowRefusal` (one rule); one routing graph while a start is armed, and typing a
  rate no longer recomputes the targets; a dimmed station's footprint dims too.

## 2026-11-12 — Fleet simulation: vehicle switcher (simulation only)

- **‹ Vehicle ›** in the page head: preloaded from the Sizing flows (or Step 2's first compatible
  vehicle); cycles through the Sizing vehicles, then Step 2 green, amber and not yet checked (never red). Switching runs every
  flow as that vehicle — lanes, B56.5, validation and the run follow — without changing Sizing.
- A switched run shows the Fleet Engine's figure for that vehicle, never saves Sizing's verdict chip
  and offers no "Use N in pricing" (Sizing → Simulation → Price only).
- Flows with no vehicle (including new flows drawn in Simulate) run as the preloaded one; Sizing keeps
  them without a vehicle until one is chosen there.
- Data: `simSettings.vehicleAs` (optional; old projects load unchanged).
- **Cleanup review:** `simulateAs` says whether the run still drives Sizing's flows (`changed`) instead
  of the page comparing arrays; one "simulated vehicle" and one list of Sizing's vehicles (from Sizing's
  fleet groups); Run reads one "speaks for Sizing" flag; the editor gets one run-as function, not the
  switcher's inputs; new flows stay without a vehicle in Sizing; `engineFleetFor` (fleetModel) is shared
  with the Flows tab; requirements and settings are kept stable between saves.
- **Code review:** a switched flow drops Sizing's transfer method and timing (they belong to Sizing's
  vehicle); a Sizing fleet of several vehicles gets an **As Sizing (mixed)** entry so any one vehicle can
  run the site; a stored choice no longer offered (e.g. now red) is ignored; one blank flow no longer
  stops the run speaking for Sizing (blank flows run as the preloaded vehicle only while no flow has
  one); Reset to engine clears only the run's own vehicles; overrides of a vehicle Sizing does not use
  no longer mark Sizing's result stale.

## 2026-11-12 — Fleet simulation: live validation replaces the step strip (owner)

- **Validation:** the checks run live. The page head shows one status beside Run — "Valid", or
  "2 blockers · 3 warnings" — and opens the side panel's new **Validation** tab: blockers first,
  one row per thing. A row selects what it is about and centres the view on it; its button picks the
  tool that fixes it (Draw route — starting from the loose point —, Place charger, Link flow, Scale,
  Open Flows). Run stays disabled while anything is red.
- **Removed:** the step strip and the "Ready to run?" section (validation does both jobs), and the
  blocker sentence beside Run.
- **Readiness checks** (`src/calc/sim/readiness.ts`) now carry what each is about (`target`) and its
  fix (`fix`); a loose point is its own check instead of one list.
- **Decisions recorded** in the spec and plan: Sizing → Simulation → Price only (the simulation never
  writes to Sizing); Phase A (validation, vehicle switcher, easier flow linking); Milestone 7 adds
  highways with a suggested B56.5 width and a lasso; 3D planned for later.
- **Cleanup review:** one validation status (`checkStatus`) for the head and the tab; checks come back
  blockers first from `readinessChecks` itself; the page owns the side-panel tab (no counter prop, so
  coming back from Run opens Layout); one table of fixes named after the editor's actions; one dot
  style; exports used only in their own file made private.
- **Code review:** "Ready to run" reads in body text with a green dot (the green text was 3.3:1); the
  first blocker is read with Run by screen readers and shown beside it on a narrow screen; a row
  with no fix offers Details (selects it and opens the Layout tab); the fix buttons' actions are a
  tested pure mapping (`fixAction`).

## 2026-11-12 — Fleet simulation: quality-of-life pass on the editor

For the application engineer using it, reviewed against apple-ui-design (TAL font and colours kept).
No feature removed — folded, moved or derived:
- **Full-height workspace:** canvas plus one right panel with **Layout** and **Flows** tabs; the flows
  table under the canvas becomes the Flows tab; the sample banner moves into the panel.
- **Selection first:** the inspector leads the Layout tab; Drawing, Place on routes and Ready to run?
  fold below it with a status word.
- **Compact rows:** label left, value right with the unit inside the box; source as a small word; help
  and fallback behind ⓘ.
- **Colour:** red only for Run and destructive actions; selection, tools, snaps and badges in a quiet blue.
- **Nothing floating over the drawing but the tools:** the hint is a status line under the canvas;
  Flows and B56.5 join the zoom control (duplicate Fit removed).
- **Navigator** when nothing is selected: stations and routes, click to select and centre.
- **Keyboard:** arrows nudge 1 ft (Shift 10 ft); Tab / Shift-Tab steps through stations.
- **Step strip:** Draw aisles · Place stations · Link flows · Chargers & parking · Run, from the readiness
  checks; a click picks the step's tool.
- **Cleanup review (reuse, simplification, efficiency, altitude):**
  - One count for each fact: unplaced Sizing names (`placeProgress`) drive the step strip, the Place
    status and the step's arming; chargers and homes come from `homeCounts` in `readiness.ts`, which
    the readiness checks use too; linked flows come from `linkedFlows`.
  - One arming path for the Place card and the step strip; one role rule (`roleOf`).
  - The navigator centres a curved route on its curve (`segMid`), reuses the point-type dots, and
    measures route lengths once per layout, not on every pointer move.
  - CSS: cards lose their own chrome at the source (they only live in the panel); one `.sim-tag` and
    one boxed `.sim-input-unit` everywhere; Run's view controls keep their styling (a rule the pass
    had removed).
- **Code review:** Tab steps through stations only once the canvas has focus (a click on it) — from
  the page it moves through the controls again; Scale opens the Layout tab so its length box shows;
  the sample banner shows on a phone again. Noted, not changed: the side panel re-renders while
  drawing (as before); the ⓘ help can be clipped on the last row of a scrolled panel; the workspace
  height uses a fixed allowance for the page head.

## 2026-11-12 — Fleet simulation: code review of Milestone 6

- **Stale marker:** the run hashed its inputs key from the overridden vehicles, Sizing from the vehicle
  files — with any override, Sizing read every result as "re-run". Both now hash the files (overrides
  are in the key through simSettings).
- **Spurs:**
  - A station placed past a route's end joins that end. Before, it created a duplicate junction and a
    zero-length route.
  - Curved routes are never split for a spur, which would have straightened them.
- **Space** presses a focused button again; it pans only when no control has focus.
- **Seed** stays a whole number (up to 99999 again).
- **Transfer height** accepts up to 100 ft, the file's limit (was 40 ft).
- **Reset all** no longer promises Undo for run values; explanatory sentences trimmed from working
  screens (help stays in the field's one line and `help.ts`).
- Noted, not changed: a spur can cross a wall or rack between the station and the aisle (hold Shift
  to place unconnected); the inspector's position and footprint inputs and the registry rows are two
  input components.

## 2026-11-12 — Fleet simulation: cleanup review of Milestone 6

Four cleanup reviewers (reuse, simplification, efficiency, altitude) over Milestone 6. Fixed:
- **Speed:** Run details re-rendered every animation frame because a callback changed each render —
  stable again. Vehicle artwork loses its per-vehicle shadow filter (one filter pass per vehicle per
  frame). Arrows are capped per lane when zoomed in. Override dots and the layout totals are no
  longer recomputed on every pointer move. Overrides are counted from what they depend on, so
  saving a run result no longer rescans the layout.
- **One source:**
  - Display units come from `units.ts`; clearances now show in mm, as elsewhere in the app (were cm).
  - The inspector shows fields by their registry level, not by name.
  - Reset all uses the registry's own reset, so a new field can't be missed.
  - The drawer gets the override list from the page.
  - The approach arrows are a control inside the standard field row (one chip, reset and help).
  - Choices store typed values, so there's no field-name check.
  - A test keeps the registry's vehicle fields equal to the fields a run can override.
- **Undo:** in Layout mode the drawer's point and route edits (and Reset all) go through the editor,
  so ⌘Z undoes them and a later edit cannot overwrite them.
- **Corners:** the editor draws corners at the run's turning radius (overrides included); Sizing
  distances still use the vehicle files.
- Dead code: unused CSS rules (`.sim-more`, `.sim-assume`, `.sim-no-pass`), stale comments.

Noted, not changed: the Step 3 floating panel likely has the same page-zoom offset fixed here for the
canvas (outside Simulate); the Place tool scans routes twice per move (fine at today's sizes).

## 2026-11-11 — Fleet simulation Milestone 6, step 2: inspector and Assumptions

- **Inspector:** header with name, Duplicate and Delete; a summary card; Settings and Advanced
  sections. Every assumption shows its source chip (JSON · Step 1 · Drawn · Default · Override), a reset
  and one line of help. Approach direction is four arrows. Nothing selected shows the layout's totals.
- **Vehicle values:** clicking a vehicle in Run opens its speeds, motion, size and charging; an
  override re-runs the simulation and never touches the Fleet Engine or the quote.
- **Assumptions drawer** (side panel, not a modal; Esc closes): every assumption grouped by topic,
  **Changed only**, **Reset all**. Opened from **Assumptions · N overrides** in the page head and the
  Run chip. Run details › Assumptions now points to it (its inputs moved there).
- **Override dots** on fields, section headers and the map (points and routes).
- Transfer heights are site facts (`Drawn`), not overrides — they are not counted or reset.

## 2026-11-11 — Fleet simulation: vehicle artwork in Run mode

- The owner's top-down artwork for ML2, M10, 8TB50A, 8HBC40A and CB18 is in
  `public/images/sprites/` (cut out from one sheet onto a transparent background, load end facing
  left). Each vehicle JSON points to its file with the new optional `display.topImage`.
- Run mode draws each vehicle from its artwork at its true length × width, turned to its heading;
  the state dot and the pallet stay on top. eBase7 has no artwork and keeps the plain outline.
- Display only — no calculation or result changes.

## 2026-11-11 — Fleet simulation Milestone 6, step 1: drawing made easier

Ideas from a comparable layout tool the owner shared (screenshots only — no vendor code or assets).

- **Two-way street look:** two-way, two-lane routes show both travel paths with their own arrows
  either side of a dashed centre line; single-lane two-way routes show alternating arrows.
- **Direction on the aisle:** the selected route's badge steps two-way → one-way → other way (also
  key D). The separate One-way tool is folded into it.
- **Stations connect themselves:** the Place tool joins a point placed within 40 ft of a route to it
  with a short spur (`placeWithSpur`, `spurTarget` in `src/calc/sim/layoutEdit.ts`); Shift places
  without one.
- **Zoom control** (fit, −, %, +), **Hand tool (H)** and Space-drag to pan; **size and length badges**
  on the selection.
- Drawing only — simulation results and stored layouts are unchanged.

## 2026-11-11 — Fleet simulation: clicks land where the cursor is

Owner: "the cursor for clicking routes is not accurate and where the + is isn't where it clicks."

- **Root cause — page zoom.** The app runs at `html { zoom: 0.8 }`; the layout canvas converted
  clicks, pans and wheel-zoom without it, so every click landed 20% short of the cursor — 41 px off
  for a click 200 px into the canvas, more further in. Fixed in one place (`localPx`,
  `LayoutCanvas.tsx`); measured after: about 2 px. This has been wrong since the editor was built.
- **The crosshair is the click.** In the Route and Place tools the system cursor is hidden and a + is
  drawn where the click will land, snaps included. Select shows an arrow, not a crosshair.
- **Straight when near straight.** A route no longer forces horizontal/vertical from the last point:
  it snaps straight within 12 px of straight and follows the cursor otherwise; Shift keeps it straight
  (before: always square, Shift = any angle).
- **Finer grid when zoomed in** (`drawGridFt`): whole feet, then 6 in, 3 in, 1 in — never more than
  about 4 px from the cursor (before: always whole feet, up to 13 px off when zoomed in).
- **Drag to draw** a route (press, drag, release); **right-click** ends the chain.
- **Empty canvas:** the "Open the example site" card no longer blocks clicks — it shows only in Select.
- Snap and hit reaches are real screen pixels at any page zoom.
- Layouts already drawn and simulation results are unchanged.

## 2026-11-11 — Fleet simulation Milestone 6 (in progress): field registry and run overrides

- **Field registry** `src/lib/simFields.ts`: every assumption the simulation reads (30 fields) with its
  label, unit, group, level, source (`JSON` / `Step 1` / `Default` / `Override`) and how it is set or
  reset. One-line help for each in `SIM_FIELD_HELP` (`src/content/help.ts`); a test enumerates them
  (acceptance 35).
- **Vehicle overrides reach the run, and only the run:** `withVehicleOverrides`
  (`src/calc/sim/vehicle.ts`) lays `simSettings.overrides` (`vehicleId.field`) over the vehicle file
  values for the simulation, "Ready to run?" and the lanes drawn. The Fleet Engine, measured
  distances and "Use N in pricing" keep reading the vehicle files.
- No screen sets an override yet (inspector and Assumptions view are next), so nothing changes for a
  user in this step.

## 2026-11-11 — Fleet simulation: cleanup and code review of Milestones 4–5

**Cleanup (no behaviour change):**
- One fleet chain, `fleetFromFlows` (`src/calc/fleet.ts`). Sizing, `useFleetData`, the exporters and
  Simulate all use it.
- Run inputs are built once in the Simulate page and shared by "Ready to run?" and the run.
- One rule for whether an applied fleet is current, stale or unused (`appliedFleetStatus`), used by
  Sizing and Simulate. One engine-fleet-by-type map (`engineFleetByType`).
- Shared geometry: `closestOnLine` (`geometry.ts`), one nearest-point/nearest-route rule for clicks
  and snaps, `mapCurve`.
- Removed dead code (`runBlocker`, `removePoint`) and ported its tests to `readinessChecks`.
- Shared formatters and helpers (`pct`, `fmtLength`, `unlinked`, `emptyLayout`, `pointById`).
  `useByValue` moved to `src/lib`.
- Faster B56.5 check: objects out of reach of a route are skipped whole, and corners are computed
  once per object.
- Background runs yield every 8 ms, so playback keeps its pace.

**Review fixes:**
- **Two-lane aisles that are too narrow:** a two-lane route too narrow for two envelopes is now
  flagged and driven single-lane. Before, it was blocked, which turned every flow through it into
  "No route" (acceptance 32).
- **Drawing scale:** setting the scale now moves fixed objects too, not just routes and points.
- **Repeat names:** Repeat never reuses an existing name, so Charger 2 can't be created twice.
- **Joining points:** dropping a point on another is refused when it would leave a flow without a
  valid Pick → Drop (for example, a flow's pick dropped on its own drop, or on a charger).
- **Fleet stepper:** the limit is now 500, matching the data model. It was 50, so pressing + could
  lower a large fleet.
- **Leaving Run mode** stops its off-screen runs.
- **Nothing to run:** a run with nothing to place or drive reads "Not run" instead of "Simulating…"
  forever, and Check variability no longer crashes on it.
- **Deck wording:** the "+ SIMULATED" tile now reads "added after a full-shift simulation" instead of
  "confirmed by" — the applied figure may be stale.

**Not changed:**
- A stale applied fleet still prices (spec §9: pricing keeps it until the engineer acts).
- Mixed fleets round corners at the largest turning radius. That belongs to Milestone 8.
- The editor keeps its own run inputs for the layout being edited.

## 2026-11-11 — Fleet simulation Milestone 5 completed: job legs, tables with CSV, shared charts

- **Follow a vehicle** shows its empty leg to the pick and loaded leg to the drop (acceptance 15,
  `jobLegs`).
- **Vehicles tables** (by type, by vehicle with totals) and **Copy CSV** on every run table; per-vehicle
  totals equal the fleet totals (acceptance 16; `SimVehicle.done`, `SimResults.vehicles`). Time shares
  now add to 100% (repositioning counted under Pick / drop).
- **ChartKit** moved to `src/components/charts/` (shared); the hour chart uses it. ROM charts unchanged.
- **Open the example site** on an empty Simulate page.
- Simulation results unchanged (the per-vehicle counter is bookkeeping only).

## 2026-11-11 — Fleet simulation: drawing that snaps to endpoints

Owner: "the drawing tools are not working or snapping to the endpoints. this needs to be smooth and
easy." A click a few pixels from an end made a new, unconnected junction (13 px reach, no cue).

- **One snap rule** (`snapDraw`) for the marker, the click and a dragged point: points within 22 px
  (ring), routes within 12 px (diamond), object aisle lines (square), alignment with existing points
  (dashed guide), else whole feet. The Place tool uses it too.
- **Drag an end onto a point to join them** (`mergePoints`): routes re-wired, flows follow.
- Drawing only — layouts already drawn and simulation results are unchanged.

## 2026-11-11 — Fleet simulation Milestone 5: simulated fleet in pricing, Sizing verdict chip

**Quoted numbers can move** — only when an engineer clicks *Use N in pricing* and confirms, and only
upward (D-1). Without that, every figure is unchanged.

- **Use N in pricing** (verdict row): offered when the stepper value Meets above the engine's figure
  and one fewer does not; an inline confirmation shows the fleet and ROM before → after. Stored as
  `simSettings.appliedFleet[vehicleId] = { fleet, key }`.
- **Data model:** `FleetSettings.appliedFleet`; `fleetSummary` sells `max(engine, applied)`, a raised
  group carries `engineFleetSold` (summary `totalEngineFleetSold`). `projectFleetSettings`
  (`src/lib/fleetModel.ts`) replaces three copies of the settings construction.
- **Labels:** "simulated (engine N)" and a "+k simulated" term on Sizing, Step 4 fleet math, the
  Dashboard KPI, the calculation trail, the PDF and the deck. **Back to engine** restores the engine.
- **Stale marker:** `simInputsKey` hashes what the run uses (linked flows and their vehicle data, layout,
  loads, shift, assumptions); an applied fleet from other inputs reads "stale — re-run" (pricing keeps
  it until the engineer acts). One the engine has since overtaken reads "not used".
- **Build-ups still add up:** a "+Sim" column in the PDF appendix, a "+ SIMULATED" tile on the deck's
  sizing slide, `binding: 'simulation'` in the calculation trail.
- **Writes merge into stored `simSettings`** (`patchSimSettings`, `src/lib/storage.ts`), so a finished
  run's result and an engineer's click never drop each other's fields.
- **Sizing verdict chip** per vehicle type beside Simulate, from `simSettings.lastRun`.
- **Fix:** the run view no longer restarts its run when the project is re-read from storage
  (window focus, any save) — inputs are kept stable by value.

## 2026-11-11 — Fleet simulation: snapping, editable nodes, route direction, pallet-sized lanes

Owner: "Routes need to snap to objects, nodes editable, single and bidirectional, factor pallet size
in lane generation."

- **Snap to objects:** route points snap to a fixed object's corner, else its nearest edge, within
  12 screen px — offset half the aisle out from the face so the lane keeps its B56.5 clearance, and
  only where a squared line stays square (`snapToObjects`, `src/calc/sim/layoutEdit.ts`;
  `routeCorner`, `LayoutCanvas.tsx`). The preview and the click use the same rule; a squared line from
  an off-grid corner stays square (only the free axis is rounded to whole feet).
- **Rounded corners** are drawn as wide as the routes they join; the run map keeps its own fit margins.
- **Editable nodes:** the selected point's x / y can be typed (display unit); a junction can be
  turned into a pick, drop, charger or parking point, numbered and given the palette's role as a new
  point would be (`convertPoint`).
- **Single / bidirectional:** a Route options bar sets direction and lanes for new routes
  (`addSegment(..., kind)`); one-way routes are stored single-lane.
- **Pallet-sized lanes:** lane width = envelope (wider of vehicle and pallet) + B56.5 clearance each
  side, two-lane routes with one shared middle clearance (`laneWidthFt`, `src/calc/sim/clearance.ts`);
  the editor and run view draw these widths. Drawing only — simulation results are unchanged.

## 2026-11-11 — Fleet simulation: apple-ui-design pass and cleanup

Owner review with apple-ui-design (TAL fonts and colours kept); all twelve suggestions applied, with
the cleanup review's fixes.

- **Design:** Run as the one primary action, ⋯ menu for Load sample / Clear layout, Back to Sizing as
  a link; icon-only tools, fading hint, legend only when relevant; short names when crowded; light-
  mode tape and lanes darkened for contrast; one type scale (11/13/15/30), 4/8/16/24 spacing, two
  shadow levels, 36–44 px targets; collapsed Run details with a summary line, "Met in k/10" chip;
  Place on routes folds when done; explanatory notes moved to Help.
- **Load sample** is offered only on a project with no flows — it can no longer change a real quote.
- **Data:** `simSettings.pacePct`, `safetyFt`, `arrivals` (optional) — Run assumptions are kept with
  the project instead of only for the session.
- **One source:** `clearanceRule` and `payloadFt` (`src/calc/sim/runInputs.ts`) for the editor and
  the run — the two had computed the payload width differently; `sameName` for placing and linking;
  `fmtLength` in `units.ts`; one ordered list of vehicle states.
- **Efficiency:** Run details no longer re-render every frame; wait heat recomputed once per simulated
  minute; "Ready to run?" builds one graph; the flows table measures only the flows a link would change.
- **Not done:** the hour chart stays hand-drawn — the app's ChartKit lives in `components/rom`, which
  Simulate may not import (module boundary); moving ChartKit to a shared folder is a follow-up.

## 2026-11-11 — Fleet simulation: proof-of-concept look and features, Run mode

Owner direction: restyle Simulate to the CB18 proof of concept and bring all its features, keeping
Toyota Type and the TAL tokens, with apple-ui-design as the guiding principle.

- **Restyle:** dark/light scene tokens (`--scene-bg`, `--scene-grid`, `--scene-grid-major`, `--lane`,
  `--tape`, `--sim-charger`, `--sim-parking`); lanes with floor tape; tiles with name pills; floating
  tool bar, palette, view buttons, hint pill and messages inside the canvas; square-snapping routes
  with a length readout; Scale tool; Enter / double-click to finish a route.
- **Layout features from the proof of concept:** Place on routes, Ready to run? (`readinessChecks`,
  tested), Flows — from Sizing with Use layout distances (Fleet Engine before → after confirmation),
  Load sample (`src/content/samples/simulate-sample.json` — also the engine tests' sample, one
  source), Clear layout, Layout | Run.
- **Run mode** (pulled forward from Milestone 5, without "Use N in pricing"): verdict row, stepper,
  variability, playback, follow, labels, vehicles, wait heat, gridlock ring, details and assumptions.
- **Engine:** run-view statistics only — deliveries per hour, per-zone visits / occupied / wait / max
  queue, wait heat per node (`hourly`, `zoneStats`, `heat`); results unchanged (POC comparison rerun).
  `runInputs` builds the driven layout (rounded corners, B56.5 applied).
- **Fleet Engine:** `fleetFromFlows` (the flows → groups → fleet chain, tested equal to it), used for
  the before → after figure. Simulate reads project, vehicles and the fleet through `useFleetData`,
  the same hook as Sizing.

## 2026-11-11 — Fleet simulation Milestone 4 (second half, in progress): curves, repeat, objects, B56.5

Functions in place and tested; the editor is being restyled to the CB18 proof-of-concept look next.

- **Rounded corners** (`src/calc/sim/corners.ts`): a two-route junction is driven as an arc of the
  vehicle's turning radius (0 = turns in place); a 90° corner is shorter by (2 − π/2) × r
  (acceptance 13). A linked flow's Sizing distance uses its own vehicle's radius.
- **Curves:** bend a route by dragging its middle handle (arc) or make it a spline (two handles);
  hit-testing, lengths and splitting follow the curve.
- **Repeat ×N at a spacing** with sequential names, one undo (acceptance 14); copy/paste; Shift-drag box
  select and moving several points; footprints drawn to scale.
- **Fixed objects** (walls, columns, rack faces): `simLayout.objects` (schema + type), drawn hatched.
- **B56.5 clearance** (`src/calc/sim/clearance.ts`): envelope = wider of vehicle and payload on loaded
  legs; per route the tightest clearance to objects → full speed / capped below 1.2 m/s ("B56.5 reduced
  clearance") / blocked; two-lane fit check with one-click single-lane; rule re-derives everything
  (acceptance 29–33). Overlay with callouts in the editor.
- **Engine:** vehicles are spaced envelope to envelope — following, zone queues, spur and junction
  clearances use the larger of vehicle and payload when loaded (`settings.payloadFt`, §6.5.5). With
  no payload set, results are unchanged (POC comparison rerun).
- **Undo** keeps only the fields each step changed (`src/lib/editHistory.ts`), so undo in Simulate no
  longer reverts a Sizing edit made in another tab (the known issue from the first half).
- **Editor fixes:** tool rows no longer move the canvas; tool keys work while a checkbox has focus.

## 2026-11-10 — Fleet simulation Milestone 4 (first half): drawing, points, routes, flows

The Simulate page gets its layout editor (halfway check before curves, repeat, objects and B56.5).

- **Editor** (`src/components/simulate/layout/`): Select · Points · Routes · Flows · Direction, undo/redo;
  drawing card (PDF page or image, two-click scale, re-select after reload); right-hand panel for the
  selected point, route or flow; layout totals, *Not connected* and *Link to points* when nothing is
  selected. Pure edits in `src/calc/sim/layoutEdit.ts` (tested): place, split, join, hit-test,
  route distance, flow refusal, link suggestions, rescale.
- **Flows drawn on the layout are Sizing's flows.** A linked flow's distance (along the routes)
  and lift height (pick + drop height) come from the layout and are read-only in Sizing, marked
  *from layout*. **Quote impact:** none until an engineer links a flow; then its Sizing cycle and
  the fleet follow the drawn distance. Existing projects are unchanged (no flow is linked).
- **Data model:** `Flow.distanceSource?: 'layout'` in `src/calc/types.ts` (mirrors the schema field
  added in Milestone 2).
- **Shared code:** `src/lib/pdfjs.ts` (pdf.js loader, used by project import and the drawing);
  `src/lib/drawingImport.ts`; `useProjectSync` replaces the project refresh effect copied in Steps 2–3,
  `useFleetData` and Simulate; the 11 approved point icons in `Icon.tsx`; `--sim-pick` /
  `--sim-drop` tokens (light and dark).
- **Header:** Help on Simulate opens its own section (`helpTopic`); the header's ⌘Z steps aside when
  a page handles it (the layout editor's own undo).
- **Drawing data:** `background.unscaledFtPerPx` (a replaced drawing appears at about the old size)
  and `background.layoutPredates` (routes drawn before the drawing are in true feet and are not
  resized by its first scale); image cap lowered 12 M → 7 M characters so an exported file always
  imports again (8 M import limit). Step 1's flow distance is read-only for a linked flow too.
- **Review fixes** (`/simplify`, `/code-review`): one Pick/Drop rule shared with the engine; one graph
  per re-measure, and none for a moves/h edit; layout edits keep the drawing's details by type (no
  casts); the drawing file is read once and the PDF released; undo/redo drops a half-drawn route;
  keys reach the editor only when aimed at it (not dialogs or the tour); a slow drawing load no
  longer overwrites edits made meanwhile; re-selecting a PDF after a reload opens its stored page.
- **Known, left for the second half:** the editor's undo restores the flows as they were, so a
  Sizing edit made in another tab in between is undone with it.

## 2026-11-10 — Fleet simulation Milestone 3: Simulate page and Sizing button

A new optional page; **no quote, gate or export changes**, and existing steps behave as before.

- **Sizing → Simulate:** the Fleet Engine page head gains a **Simulate** button. The new page
  (`app/projects/[id]/simulate/`, `src/components/simulate/SimulateShell.tsx`) shows the
  persistent header with Sizing current — the step ribbon is unchanged — plus **Back to Sizing**
  and a **Run** button.
- **Run is disabled until the project can run** (acceptance 1): routes drawn, any loaded drawing
  scaled, and at least one flow the engine would run (Pick → Drop, connected, with a vehicle and
  moves/h). The canvas shows the next step in plain words. The engine's flow checks are now one
  exported `flowExclusion`, read by both the engine and `runBlocker`
  (`src/calc/sim/readiness.ts`, tested), so the two can never disagree. Run stays disabled until
  the run view exists (Milestone 5). Phones get *Open on a desktop to edit the layout*.
- **Architecture:** ARCHITECTURE.md §3/§4/§5 list the Simulate page, `src/components/simulate/`
  and `src/calc/sim/`. `npm run check:arch` now enforces that Simulate imports no step internals
  and no step imports Simulate (static and dynamic imports).
- **Cleanup:** the persistent header's project mapping, copied on all six step pages, is one
  shared `headerFromProject` in `src/lib/projectHeader.ts`.
- **Moved in the plan:** the Sizing verdict chip needs a run, so it comes with the run view
  (Milestone 5); "from layout" distances and the Link-to-points suggestions need flows linked to
  points, so they come with the layout editor (Milestone 4).

## 2026-11-10 — Fleet simulation Milestone 2: project and vehicle data

Data model only — no screen reads it yet, and **no quote, gate or export changes**.

- **Project schema** (`src/lib/validations/simSchemas.ts`, wired into `schemas.ts`): optional
  `simLayout` (points, segments, drawing), `simSettings` (fleet, demand %, seed, replications,
  overrides, B56.5 clearance rule) and per-flow `fromPointId`, `toPointId`, `distanceSource`,
  `hourlyProfile`, `batchSize`, `priority`. No defaults: the Company A and Michelin samples parse
  with no new keys and survive export → import identically (tested).
- **Vehicle data**: `calc.sim` on all six vehicle JSONs, every value `null` except CB18's overall
  length 9.63 ft / forks 3.5 ft (owner assumption, D-7); `TransferMethod.orientation` added. A
  test pins "nothing invented". The engine now reads both straight from the JSON.
- **Drawing (D-4)**: `storage.ts` keeps the drawing image in memory only. It is written into the
  exported revision file and restored when one is imported; localStorage never holds it (tested
  against the actual stored text). The image is held against the drawing it came from (file
  fingerprint + PDF page), so undo, clear or a page change can never export one drawing's image
  under another's background and scale.
- **Review fixes** (`/simplify`, `/code-review`): Step 1's form no longer re-saves `simLayout` /
  `simSettings` on every edit (it carried them only because its defaults are the whole project);
  an empty per-project override no longer hides a JSON value; an all-zero hourly profile is
  rejected; the vehicle-data test reads the whole library, so a new vehicle file is checked
  automatically. Simulation results unchanged (POC comparison rerun).

## 2026-11-10 — Fleet simulation: review fixes to the junction rules (D-11, D-12)

`/simplify` and `/code-review` over the D-11 / D-12 changes (they had not been run after those
commits). Engine-only; no app or quote change.

- A junction block (two junctions closer than a vehicle length) is now held together; the far one
  was being given back the next step.
- On a single-lane segment a vehicle waiting for a zone still blocks the zone's holder head-on (the
  yield rule had skipped the single-lane check).
- A vehicle parked close to a junction stays dispatchable; only a vehicle driving across a junction
  is held back from a new job. Before, it could be lost to the fleet without a word.
- Permission is decided one step ahead, or the braking distance when the JSON has a deceleration;
  a vehicle past its stop point keeps its junction; a stub zone is held until the body clears the gate.
- Cleanups with no result change: one helper each for the stop distance, junction release and
  "over a junction"; path distances computed once per step; empty-set loops skipped.
- New direct tests: one vehicle per junction, block claim, parked-near-junction dispatch, stub
  release at the gate. 577 tests pass.

POC sample: results essentially unchanged (largest move: one wait 939 → 943 s). The 3 high-density
gridlocks remain (O-12, now including one in the charger aisle) — segment reservation is planned
with the layout editor (Milestone 4), owner decision.

## 2026-11-10 — Fleet simulation: intersection permission, no pass-through (D-12)

Owner decision (option A). Traffic change inside `src/calc/sim/` only; no app or quote change.

- **Junctions hold one vehicle.** A point where 3+ routes meet needs permission before a vehicle
  is within half its length + 2 ft; junctions closer together than a vehicle length + 4 ft are
  taken as one block. No entering a junction while waiting for a stub just beyond; permission that
  can't be used yet is given back; no new job while the body is over a junction.
- **Pass-through removed.** The ring rule added with D-11 is gone. The POC pair rule remains only
  as **two-lane passing** — two vehicles meeting head-on on a two-lane route are in opposite lanes.
  Direction is now judged at the look-ahead point nearest the other vehicle, so traffic in the
  opposite lane around a corner is no longer mistaken for crossing traffic.

**Effect on the POC sample:** junction waits now count — average order wait +1–5 s at normal load
(664 → 939 s for an already overloaded 3-vehicle fleet at 130%). Gridlocks: 3 of 48 acceptance-9
runs, all at 6 vehicles / 130% between two stubs 40 ft apart, reported (O-12, segment
reservation). The POC froze, unreported, in 4.

## 2026-11-10 — Fleet simulation: stub junction rule, exiting vehicle first (O-11 → D-11)

Owner decision after Milestone 1. Traffic-behaviour change inside `src/calc/sim/engine.ts`
only; no app or quote change.

- A zone at the end of a spur — one-segment stubs included — is held until the leaving vehicle is
  out of the spur, then released at the gate. The POC exempted one-segment stubs, which let the
  zone go while the vehicle was still inside.
- A vehicle waiting for a zone gives way at the junction to the vehicle holding it, instead of
  passing the zone back and forth every step (the cause of the frozen fleets). It still blocks the
  holder when it sits in the holder's lane ahead, going the same way.
- A ring of following-blocks of any size releases its lowest-index vehicle: the POC's pair rule
  ("lower index proceeds") extended to three-way junctions.

**Result on the POC sample:** 48 acceptance-9 runs → 0 gridlocks, 0 stalls (the POC froze,
unreported, in 4). 96 more runs on seeds 7–18 → 1 reported gridlock where two stubs sit 30 ft
apart (O-12, to design with the layout editor). Moves/h and wait otherwise unchanged.

## 2026-11-10 — Fleet simulation Milestone 1: engine port (`src/calc/sim/`, branch `feature/fleet-simulation`)

No user-facing change yet — the engine has no screen until Milestone 3, and nothing reads it.

**Engine.** The TAL proof of concept is ported to pure TypeScript in `src/calc/sim/`
(`types`, `rng`, `geometry`, `graph`, `vehicle`, `engine`, `results`). Traffic rules are kept
behaviour-for-behaviour; on the POC sample (fleets 3–6, seeds 1–6, demand 100/130%, random, 16 h)
moves/h and order wait match the POC in all 16 configurations. New: vehicle per flow from the
library, curved segments (arcs, Béziers), single-lane segments (head-on → gridlock), heading and
approach rules with a reposition bucket, a flag for every value taken from a fallback, and the
utilization verdict against the project's target (D-9). One 16 h run with 6 vehicles: ~0.7 s.

**One rule, two engines.** `transferSeconds` and `liftSeconds` were extracted from
`cycleBreakdown` in `src/calc/flowMetrics.ts`; the Fleet Engine and the simulation now share
them. Sizing output is unchanged (all existing tests pass).

**Found: hidden stalls in the POC (open item O-11).** The POC releases a zone while a vehicle is
still inside a one-segment stub; in 4 of 48 sample runs the fleet freezes at the Wrapper Outfeed
stub and the POC scored it "Falls short". The port keeps the POC rule and adds a stall check, so
these runs now read **Gridlock (stall)**. The fix needs a junction rule and waits for the owner.

**Verification:** acceptance 1–9, 23, 25–27 pass (27 simulation tests); `tsc`, all tests,
`check:arch` and `next build` pass.

## 2026-11-10 — Fleet simulation: design v2 and plan (branch `feature/fleet-simulation`, not built)

Docs only — no app behaviour, data or quote changes.

An optional **Simulate** page is planned: it runs the engineer-drawn layout, the project's
flows and the library vehicles through time and reports whether the Step 3 fleet holds the
throughput on that layout, and where it breaks if not. Design:
`docs/superpowers/specs/2026-11-10-fleet-simulation-design-v2.md` (supersedes the uncommitted
v1 of 2026-11-09 and the exploratory `prototype/fleet-sim` branch). Plan:
`docs/superpowers/plans/2026-11-10-fleet-simulation.md`, nine milestones, each committed
locally and approved before the next.

Fixed by the design: nothing is invented (no automatic layout, missing vehicle data flagged,
never estimated); flows stay one list shared with Sizing; charging, gates and the engine cycle
are imported, not copied; all engine code is pure in `src/calc/sim/`; the simulation never
changes the sized fleet or the ROM price. New fields (`simLayout`, `simSettings`, flow point
links, vehicle `calc.sim`) are all optional, so existing projects load unchanged.

The TAL proof of concept is kept as reference in
`docs/superpowers/reference/fleet-simulation-poc/` (`engine.js`, `sample.js`). Baseline on its
sample: 48 runs (fleets 3–6, seeds 1–6, demand 100/130%, random arrivals, 16 h), **0
gridlocks**. The vehicle-data audit found the gaps listed in the spec §4.2, including
`maxLoadHeightIn` missing on `m10`/`8tb50a` and an ambiguous `turningRadiusFt: 0` on
`ml2`/`ebase7`.

**Owner decisions (spec §12):** raise-only "Use simulated fleet in pricing"; B56.5 clearance
6 in per side below 1.2 m/s and 0.5 m per side above, shared between two vehicles on a
bidirectional segment; pace fallback 70%; background drawing embedded in the export file, never
in browser storage; `turningRadiusFt: 0` = turns in place; CB18 overall length 9.63 ft (body +
42 in forks, to confirm); verdict based on utilization against the project's target utilization
(no published AGV utilization cap — VDI 2710 Blatt 3/5 harmonise simulation and acceptance but
fix no threshold); Simulate is a page opened from Sizing.

## 2026-11-03 — Step 4 headline simplified to ROM price + range; missing inputs link to Step 1

Owner feedback: the headline showed three equal-weight stats (total, budgetary range,
per-unit) and felt busy; the goal was "show the range and the ROM price." Also: the
"what's missing" status line named fields but gave no way to jump to them.

**Headline restructured.** `RomQuotation.tsx` now leads with the ROM price and its
band inline (e.g. "$2,271,200 ±20%" when fully confirmed, "−20% / +25%" once Step 1
gaps have widened the high side), the dollar range as the one supporting stat, and
per-unit blended folded into a small trailing line rather than a stat of its own.
Nothing was removed — only the hierarchy changed.

**ROM band is now symmetric ±20%** (owner decision; was −10%/+25%).
`src/content/pricing/global-assumptions.json` `romBand.low`/`.high`. The one-sided
widening for unanswered Step 1 inputs is unchanged — it still only ever pushes the
high side further out.

**Missing-field names are now links.** Each name in the "Not priced" / "Placeholder
pricing — missing: …" status line jumps straight to the Step 1 section that answers
it, instead of just naming it. `FIELD_SECTION_ID`
(`src/lib/romComplexityFromProject.ts`) derives label → section id from
`FORM_SECTIONS.requiredFields` (`src/lib/constants/sections.ts`) — not hand-mapped,
so moving a field between sections can't produce a stale link; a drift-guard test
runs the real `pricingInputConfidence`/`pricingGate` functions and confirms every
label they can produce resolves to a real section. Step 1
(`app/projects/[id]/step1/page.tsx`) gained a bounded scroll-retry effect, since the
browser's native hash-scroll fires before the project has loaded and the form has
mounted — without it, a `#section-NN` link silently lands at the top of the page.

Scoped directly with the owner rather than a separate written spec, given its small,
well-bounded size.

## 2026-11-02 — Adder/accessory mark: `+` unpicked instead of a hollow ring

Owner feedback on the pill control in Adders/Accessories: the unpicked mark should
read as "add this" rather than an empty ring. `.q-adder-mark` now renders a `+`
(`::before`, sized from the existing `--q-type-label` token — no new literal) when
unpicked; picked state is unchanged, the same filled accent disc.

## 2026-11-02 — Step 4 sections close by default; ML2 conveyor becomes a priced accessory

Apple-lens usability review of the whole app, plus an owner request to make Step 4
read as a proposal/investment summary: "there's a bunch of numbers everywhere."
The 2026-10-09/10 rebuild had already built the right structure — four buckets,
a complexity meter in each header, the scoring rationale behind its own
disclosure — but every `Category` section still mounted **open**
(`useState(true)`), so Hardware's per-vehicle lines, Software/Professional
Services' descriptive chips, and every Adder all rendered expanded on first
load regardless. That was the actual source of the clutter.

**Collapse by default.** `Category`'s local open state now keys off `elective`
(`useState(elective === true)`): Hardware, Software, and Professional Services
start closed to their one-line headline; Adders — the only section with
something to *do*, not just read — still starts open, unchanged. Nothing about
the detail content, the chevron, or manual toggling changed; only the initial
state per page load.

**Vehicle accessories — general concept, launched with ML2's conveyor.**
`ml2.json` has listed `Conveyor` as a transfer method since the vehicle was
added, with no cost anywhere for the physical conveyor equipment a Conveyor
deployment needs — a real pricing gap, not a cosmetic one. Any vehicle JSON may
now declare an `accessories` array (`Vehicle.accessories`); a new
`romSellPriceSelectedAccessoryIds` project field selects which apply, mirroring
`romSellPriceSelectedAdderIds`'s shape exactly. Selected accessory amounts fold
into **`hardwareTotal`** (`src/calc/fleetSellPrice.ts`) — accessories are
hardware, not a fifth bucket — and render inside Hardware's own detail panel
using the same toggle-tag control Adders already has. A fleet with no vehicle
declaring accessories shows nothing extra; `ml2.json`'s conveyor entry is
flagged as placeholder pricing pending real numbers, same convention as
`content/pricing/adders.json`.

Design doc: `docs/superpowers/specs/2026-11-02-step4-investment-summary-design.md`.

## 2026-10-10 — Colour retreats to a swatch; the quotation stops explaining itself

Owner review of two screens: the Step 2 status counts "don't match the rest of
the app theme", and the Step 4 investment summary is "too crowded and word
heavy" — the complexity score should show, the detail should hide, and the
options should read as pills.

**Step 2 — the counts become a tally rule.** `.pill` was the only soft-filled,
fully-rounded, colour-tinted component in the app, and the three capsules put
the page's loudest colour on its least detailed row — sitting directly above the
requirements strip whose severity colours we had removed the day before. The
counts now render as a numeral rule: a 22 px tabular figure over a 10 px
tracked-caps label, cells divided by hairlines, matching the hero KPI row.
Colour is one 7 px **square** swatch per cell, the shape `TrafficLight` already
uses on every card below. Zero counts dim but stay clickable. The active filter
is a 2 px accent underline instead of an inset fill. `.pill` and `.status-pills`
are deleted — nothing else used them.

**Step 4 — the score shows, the arithmetic hides.** The tier chip `2 of 3` in a
section header is replaced by `TierMeter`, three segments filled to the tier,
drawn in type colours rather than tinted: it sits inches from a dollar figure,
where a coloured chip reads as a warning about the money, and three blocks give
the reader the ceiling that a bare numeral does not. `ComplexityAxis` keeps the
scale, the driver sentence and the point table but puts them behind a **second
disclosure, closed by default** — that content matters to one reader in ten and
cost four paragraphs of page to everyone else. `TierCompact` was dead and is
gone.

**Step 4 — the prose goes.** Per CLAUDE.md "explain through structure, not
prose": the sentences introducing the Software and Professional-services lists
("Charged once per fleet-manager platform, not per vehicle. Covers:") are
deleted — the lists say what they are. `RomPricingStatus` ran to three sentences
in two of its three states, which made the wordiest thing on the quotation the
thing standing between the total and the money; it is now **one line in every
state**, still naming the state, the confirmed/total count and the missing
Step 1 fields. The reasoning it used to spell out — an unanswered input scores
as "simple", so gaps widen the range and a missing axis blocks pricing — is the
same fact in all three states and moved to the row's tooltip.

**Step 4 — adders become toggle tags.** They are the only thing on the whole
quotation a reader can change, so they are now the only thing drawn as a
control: a wrapping row of `aria-pressed` tags, hollow ring unpicked and filled
accent disc picked, amount inline. Selection reads from the mark's shape, not
only its colour. The row wraps to its content instead of holding a fixed
three-column grid open over empty cells.

Verified in-browser, both themes: tally filters and underlines correctly,
adders toggle and move the subtotal without collapsing, meter resolves its
filled/hollow segments. `tsc` clean · 534 tests pass · `check:arch` passes.

## 2026-10-10 — Active Requirements unions the fleet instead of sampling one vehicle

Audit of all ten gates against the strip. **Every hard gate displays correctly**
— weight, payload type, transfer method, lift height, outdoor, temperature —
and **pallet stacking correctly escalates to HARD** for pin-and-post and
cup-and-cap while staying soft for flat/other, which is the answer-driven
severity working end to end.

**One bug: the strip depended on which vehicle it sampled.** `activeRequirements`
took a single vehicle, and most gates skip on the requirement alone — but
`pallet_entry` also skips on the VEHICLE: it needs `palletEntryCompatibility`,
which only three of the six chassis declare. So the strip showed ten
requirements for `8hbc40a`/`cb18`/`ebase7` and nine for `8tb50a`/`m10`/`ml2`.
The component passed `vehicles[0]`, so **whether Pallet Entry appeared at all
came down to which chassis sorted first in the library** — reorder or remove one
and a live gate silently vanishes from the strip.

It now takes the whole fleet: a requirement is active if ANY vehicle is being
checked against it. Severity takes the strictest any vehicle reports, since
`pallet_stacking` and `temperature_env` set theirs per answer rather than per
spec. Two tests pin it — Pallet Entry must show while only some chassis declare
compatibility, and the result must not depend on fleet order.

**The severity colours came back off the tags.** Red/amber/green are the vehicle
STATUS language in this app — they say how a vehicle *did*. This row only states
what is being *checked*, and colouring it in the same hues made a list of
requirements read as a list of failures. Hard vs soft lives in the tooltip,
where it is a detail rather than an alarm; the verdict stays on the vehicle
cards, which already carry it. Severity is still computed and still correct —
it just no longer shouts.

## 2026-10-10 — Active Requirements fits one line, always

Nine live gates ran to **1,870px of content in a 1,536px row** and wrapped to
two lines (92px tall). Three changes, measured after: **one row, 47px.**

**The gate name is demoted to a prefix.** It sat at the same size and weight as
its value, so `Operating Environment: Indoor` spent most of a 104px tag on the
label. Names shorten against a map keyed by gate id — Weight · Payload ·
Transfer · Lift · Env · Temp · Ramp · Pallet · Stacking · Certs — and render at
9px tracked uppercase in tertiary, so the VALUE is what gets scanned. The map
falls back to the full gate name, so a gate added later degrades rather than
disappearing; a test asserts none currently relies on that fallback.

**`nowrap` + `overflow-x` is the guarantee.** Short labels keep it from needing
to scroll on a normal desktop, but the row can no longer take a second line
whatever fires. Verified at the worst case — eleven tags, one more than the real
maximum: still one row, 47px, scrolling.

**The mobile rule no longer centres it.** `justify-content: center` on an
overflowing flex row makes the leading items unreachable by scrolling; the strip
is now `flex-start` under the phone breakpoint. Verified at 375px.

## 2026-10-09 — Step 4 ledger refinement (plan 2026-10-09, Tasks 2–6)

Four of the five defects the plan measured. **No quoted figure moves** — every
change is presentation.

**Nine type styles became four.** Four of the nine sat within 1.5px of each
other and carried no distinction a reader could perceive. The Step 4 block now
declares `--q-type-hero | figure | body | label` and every rule uses one, so the
next edit picks a step instead of inventing a tenth. Measured in the browser:
`11px · 13px · 17px · 30px`.

**Each section states its share of the quote.** Hardware is ~90% and the page
said nothing; the reader had to do the arithmetic against a total 300px away.
Rounded whole on purpose — these are placeholder dollars. `<1%` rather than
`0%` for a real but tiny amount; blank for nothing. While the gate blocks, the
denominator is the hardware subtotal, so sharing against a total the page
refuses to state cannot leak it back out.

**The complexity scoring moved beside the figure it multiplies.** The point
tables behind `2 of 3` / `3 of 3` lived in section 02 — a 148px card holding the
explanation for chips rendered 647px above it. Each axis now sits inside the
disclosure of the section it multiplies. Section 02 becomes **Adjustments** and
holds the per-vehicle tier overrides only, which is a different job
(engineering authority, not scoring) and reads honestly at that size.

**A withheld section says NOT PRICED.** It rendered `$0` in `--text-disabled` —
`#a1a1aa`, 2.3:1 on the light surface — so a refusal to price read as an amount
that happened to be zero.

**Not done, by owner decision:** Task 1, which would have resolved the two
numbering systems now on screen — the ledger's spine numbers `01–04` sit 6px
from the page's own `01.` / `02.` ScrollSection numbers, interleaved. The defect
stands; see `docs/superpowers/plans/2026-10-09-step4-ledger-refinement.md` §D1.

The plan's own Task 2 test had a bug, caught while executing it:
`/font-size:\s*(?!var\()/` does not work — `\s*` backtracks to zero and the
lookahead then passes on `" var("`. The test captures the value and checks it
instead.

## 2026-10-09 — Step 2 "Active Requirements" now shows what is actually gating

The strip named **four hand-picked fields** — Transfer, Pattern, Load, Aisle.
Audited against the nine gates in `src/calc/gates.ts`, that list was wrong three
ways:

- **It missed almost everything.** Of the nine gates it showed one: Weight. Every
  other hard gate — payload type, transfer method, lift height, outdoor,
  temperature — and every soft gate — ramp, pallet entry, pallet stacking,
  certifications — was invisible.
- **It advertised a non-gate.** Aisle width is informational by architecture
  rule, and sat in the row styled like a requirement.
- **Its Transfer tag was dead.** It read the legacy `transferMethod`, which the
  Step 1 form stopped writing when `transferType` replaced it — so on every
  current project the tag silently never rendered *while the transfer gate was
  live*. The sample project showed 2 tags where 8 requirements were being
  checked.

**It now derives from the gate registry itself** (`activeRequirements` in
`src/calc/gates.ts`). A gate skips when its requirement is absent and that
decision is vehicle-independent, so running GATES against any one vehicle yields
exactly the live set — the strip cannot drift from the gates again. A test
asserts every gate in the registry is reachable.

Each tag carries its gate's name, its required value, and a left edge in the
severity's colour (red = RED if it fails, amber = YELLOW), with the count beside
the label so a short list is distinguishable from a truncated one. Aisle stays,
marked **INFO ONLY** on a neutral edge — it was previously a solid red block,
which read as a failure on a row that only states what is being checked.

## 2026-10-09 — Step 3: Import flows moves beside + Group

The trigger sat on its own row below the flows header while `+ Group` sat in the
header's actions. Both are "add flows to this table", so both now live in the
actions row. The paste panel still renders full-width below the header — open
state moved to `FlowsTable` so the trigger and the panel can sit in different
places; rendering both from one component would have put the paste area inside a
flex row of buttons.

## 2026-10-09 — Step 4 investment summary reads as one ledger

The four sections were near-identical bordered blocks with grey header bands,
and **the repetition was the monotony**: nothing said which section you were in,
how far down the document you were, or carried the eye from a name across to its
money. Three devices replace the card chrome.

**A numbered spine.** `01 02 03 04` in the left gutter on one continuous
hairline, so four sections read as one document. It echoes the `01.` numbering
`ScrollSection` already gives the page, so it is native rather than imported.
The spine was first drawn in `--border`, which is ~1.1:1 on the surface —
invisible, failing the one job it has; it matches the leader rules now so spine
and leaders read as a single drawing weight.

**Leader rules.** A dotted hairline runs from each section name across to its
amount — the device a printed quotation uses to carry an eye over a gap.
Dotted for committed money, **dashed for elective**, so the rule itself says
what kind of section it is.

**Weight, not colour, for role.** Adders is elective and reads that way before
you get to a word of it: grey spine number, dashed leader, dimmed `$0`. It picks
up full-strength type the moment something is actually ticked.

Also: the "covers" lists under Software and Professional services were pills,
which read as interactive when none of them are. They are now a tracked inline
list separated by middots.

Red appears exactly twice — the spine numbers and the grand total. No new
tokens, no new colours, both themes on the existing variables.

## 2026-10-09 — T-Hive and T-One unified; T-One ties to BlueBotics, not the chassis

**One name.** T-Hive and T-One are the same product. The app carried both — the
vehicle spec sheet said "T-Hive enabled" while the Step 4 quote said "T-One" —
so the quote and the spec sheet could describe one thing two ways.
`display.tHive` → **`display.tOne`** across all six vehicle JSONs, the `Vehicle`
type, the spec-sheet label, the tests and `docs/ADDING-VEHICLES.md`.

**DATA FIX: T-One is a property of the fleet software, not the chassis.** It
ships with BlueBotics, so every BlueBotics vehicle has it. **8TB50A and 8HBC40A
are BlueBotics ANT but were flagged `false`** — a fleet of only those two would
have had T-One silently dropped from the quote's software line. All six vehicles
are now `tOne: true`, matching their `fleetSoftware`.

The invariant `tOne === fleetSoftware includes "BlueBotics"` is pinned by
`src/calc/__tests__/tOnePlatform.test.ts`, so the two fields cannot drift again.

**The Step 4 software list is derived, not hardcoded.** Yesterday's static
`['BlueBotics ANT', 'T-One']` claimed T-One on ANY fleet, including one made
entirely of non-BlueBotics vehicles. It now reads the distinct `fleetSoftware`
platforms across the quoted lines and appends T-One only when a quoted vehicle
actually runs it.

No priced figure moves — both lists are descriptive.

## 2026-10-09 — Step 4: Software names its platforms, Professional services names Training

**Software** now lists what it licenses — **BlueBotics ANT** and **T-One** —
in the same descriptive form Professional services already used. It is one
amount, not two priced lines, so the names render without their own figures.

Deliberately NOT derived from `vehicle.display.fleetSoftware`: every vehicle in
the library currently reads "BlueBotics ANT", so deriving would silently drop
T-One from the quote. If per-platform software pricing ever lands this becomes
real lines off `fleetTotal.integrationByPlatform` and the static list goes.

**Professional services** gains **Training** alongside Integration,
Commissioning, Startup support and Project management. That is the base handover
training included in the project — the existing *Extended Training Session*
adder is additional sessions on top of it, not the same line billed twice.

Both are descriptive only. The underlying amounts are unchanged, so no quoted
figure moves.

## 2026-10-09 — Step 4 follow-up: adders stay open, status line moves out

**BUG: the Adders list slammed shut the moment you ticked an adder.** Its open
state was derived from a prop (`defaultOpen={selected.size === 0}`), so the
first tick flipped the prop, React re-applied `open={false}`, and the list
collapsed under the cursor mid-task. Open state is now local to each category
and initialised open, so nothing can close it but a click on its header.

**The status line moved above the sections.** Sitting between the total and the
breakdown it read as a row OF the breakdown. It is now page-level, above
`01 Project investment` — still one line with three states, just no longer
inside the table it qualifies.

**Every category starts expanded, and reads as its own block.** They were flat
rows separated by hairlines, which scanned as a single list. Each is now a
bordered block with a header band (name · tier · amount) over its own body, with
10px between blocks. This step is a worksheet, not a summary — nothing hides by
default, and the four categories look like four things.

## 2026-10-09 — Step 4 rebuilt onto the app's own layout

Step 4 was the only step that invented its own furniture: two bespoke cards with
their own header language (18px/800 over a 2px rule) and **56 single-use CSS
classes**, while Steps 1 and 3 share `ScrollSection` / `.form-section` with
numbered headers. That is why it read as a different product.

It is now two numbered sections — **01 Project investment**, **02 Price
drivers** — in the shared furniture. **All the information is unchanged.**

**The total leads.** It used to sit 762 px down, below four categories and a
disclosure, styled identically (15px/800) to a category subtotal. It is now the
first thing in the section at 30px, with the budgetary range and per-unit figure
beside it.

**One status line, was three.** A permanent "placeholder pricing" banner above
the card, a "Not the project total" warning under the total, and a confidence
strip at the bottom were three voices saying "incomplete". One component now
carries three states — *Not priced* / *Placeholder, N inputs missing* /
*Placeholder, complete* — attached to the figure people screenshot.

**Four categories, one shape.** They had four different internal layouts
(sub-lines / nothing / a chip list / an italic note). Each is now
`name · tier · amount` with its detail behind a disclosure.

**Adders live where their subtotal does.** They were in two places — a `$0` row
pointing at "options below", plus a checkbox grid in a second card. Ticking a box
now moves the subtotal directly above it, and the second card is gone.

**02 Price drivers** is the complexity scoring and the tier overrides that change
it — previously "Options & adjustments", which mixed warranty checkboxes with
engineering overrides. When pricing is blocked it says scoring is withheld
instead of printing tiers that read lower than the job is.

Type styles in the section dropped from **8 to 4**. Page height 1.52 → **1.26
screens** with the adders open. Removed the orphaned `.rom-sp-placeholder-warning`
and `.rom-sp-gap-flag` rules; retargeted the guided tour at `#rom-investment`.

## 2026-10-09 — Provisional battery spec for the three undocumented platforms

`m10`, `8TB50A` and `8HBC40A` had no average draw and no charge input on the
owner sheet, so v4 fell back to **availability = 1** — quoting them as if
charging were free. That is the most expensive possible error, and it was
invisible.

Both cells are now **back-derived from each platform's own existing
`[estimate]` hours** (`draw = usable / runTimeHr`, `charger = usable / chargeHr`)
and flagged `batterySpecProvisional`. The derivation is self-consistent, so the
duty ratios match what the hours already implied: m10 **73.6%**, 8TB50A and
8HBC40A **90.3%**. They now cost charging vehicles like every other platform.

They are marked everywhere rather than silently used: a **PROVISIONAL** badge in
the Step 3 charging table, the word in `ChargingResult.reason`, muted rows and a
leading warning in the charging derivation. `cb18`, `ml2` and `ebase7` are
explicitly `batterySpecProvisional: false`.

**Six cells still replace all of this with measurements** — average draw and
charge input for those three platforms.

## 2026-10-09 — Duty ratio shown beside availability

The Step 3 charging table showed availability alone, which hides why a platform
reads 100% at two shifts and 69% at 24 h. **Duty ratio** now sits beside it:

- **Duty ratio** = `charge ÷ (charge + draw)` — the platform's permanent
  signature. Does not change with the schedule, and battery capacity cancels out
  of it. This is what availability becomes at 24/7.
- **Availability** = what THIS project gets, once the overnight charge is
  credited. Schedule-dependent.

The gap between the two columns is exactly the overnight credit, which makes the
"capacity wins the sprint, charge rate wins the marathon" behaviour visible
instead of mysterious. Both carry hover definitions.

## 2026-10-09 — Charging model v4: one availability term, one vocabulary

Replaces the v3 two-branch model (`A_cap` + `A_energy` + an uncapped break
credit) with ONE availability term built from the physical battery spec, and
retires the inverse "buffer multiplier".

**Availability** (`chargingAvailability`, `src/calc/fleet.ts`):

    usable kWh = V × Ah / 1000 × usable%
    R = usable / draw        Ch = usable / charge input
    d = charge / (charge + draw)          duty ratio — capacity CANCELS
    z = min(1, (24 − H) / Ch)             off-shift charge
    A = min(1, [z·R + (H − z·R)·d] / H)   H = min(24, shifts × hours)

The duty ratio is a **current ratio**, so the figure dominating 24/7 sizing is
immune to capacity and usable-% error — for a ROM tool that is where the
precision should sit. At `H = 24`, `z = 0` and `A` collapses to exactly `d`, so
one expression covers both regimes v3 split in two.

**`A_energy` deleted as provably dominated** — `A_energy = d × (24 + Ch/C)/H ≥ d`
for all `H ≤ 24`, so it could only bind when the break credit inflated `A_cap`
past `d`. **Breaks and `consecutiveOpDays` left the charging model**: breaks only
ever compensated for a term `A_cap` omitted, and the credit was uncapped (it
handed ml2 forty hours of runtime on a twenty-four hour day). `breaksPerShift` /
`breakDurationMin` stay as Step 1 proposal detail and no longer touch a quote.

**The fleet waterfall now ADDS.** `baseFleet + chargingDelta + utilizationDelta
= fleetSold`, exactly, asserted per group and in total. v3 printed
`base + charging` as a waterfall that did not reach the total, because sold came
from a separate `max()`. Charging is costed **first** so `chargingDelta` stays a
pure platform property — it no longer shifts when the utilization dial moves.

**One vocabulary.** `bufferPct` → **`targetUtilization`**: what the engineer sets
is now what is stored. The same field used to appear under three names — *target
utilization*, *buffer*, *headroom* — and "headroom" now names only the +N
vehicles, never the dial. `bufferFromUtilization`, `utilizationFromBuffer` and
`DEFAULT_BUFFER_PCT` are deleted. **Legacy `bufferPct` is migrated on read**
(`migrateLegacyFields`, `storage.ts`), so a saved project keeps its fleet.

**Gauges reconcile.** Utilization is now `raw ÷ (sold × availability)` — of
AVAILABLE time. It was `raw ÷ sold`, which collapses to `U × availability`, so it
silently carried charging downtime that the Charging gauge reported again, and it
contradicted the Target utilization driver beside it. Availability + Charging now
sum to 100%.

**Assumptions are declared, not buried**: staggered charging (worth 11–16% of
fleet), one charger per vehicle, operator breaks do not stop the fleet, and the
full availability formula all appear in the Assumptions panel.

**Surfaces updated**: derivation, `FleetMath`, `BufferPipeline`, `ChargingPipeline`,
`RomDrivers`, `kpiDetails`, PDF appendix (gains a `+Head` column), XLSX (`$B$3`
is now target utilization; columns are Availability · Duty ratio · +Charging ·
+Headroom · Fleet sold, and the sold cell is literally the three stages added),
PPTX (`× HEADROOM` tile → `+ HEADROOM`; the `BUFFER` tier is now `FLEET BUILD-UP`).

**19 new tests** across `chargingAvailability`, `fleet`, `targetUtilization`, the
legacy migration, gauge reconciliation and derivation. 499 passing.

## 2026-10-09 — Default target utilization 80% → 90%

**The throughput the engineer enters is peak, not average** — Step 1 says so on
the field — so the fleet is already sized for the spike. Adding 20% headroom on
top let it sustain **126% of the stated peak**: the same insurance bought twice.
At 90% the headroom covers what peak demand does not — maintenance, availability
and operational friction.

`DEFAULT_TARGET_UTILIZATION` 0.80 → 0.90, so `DEFAULT_BUFFER_PCT` 0.25 → 0.111.
Presets move with it: Conservative 80% · **Standard 90%** · Aggressive 95%.

**Every fleet gets smaller.** On a 40-equivalent job at 24 h: cb18 73 → 65,
ml2 60 → 54, ebase7 61 → 54. Any quote regenerated after this differs from one
generated before it. Projects with an explicitly stored `bufferPct` are
unchanged — this moves the default only.

**Known tension, recorded deliberately in `src/calc/types.ts`:** fleet capacity
behaves like an M/M/c queue, so past ~85% utilization blocking and wait time
climb non-linearly. That is a CONGESTION effect and belongs in cycle time (the
route layout factor), not in fleet count — but it is a real reason 90% is
aggressive *if the route factor is ever calibrated upward*. The route factor is
currently 0.50 for "medium" and is an uncalibrated placeholder worth 2–3× this
dial. **Revisit the two together, never one alone.**

## 2026-10-09 — Battery model rebuilt on physical inputs (owner direction)

Availability now derives from what can actually be measured — **battery capacity,
usable %, average draw, charge input, shift hours, operating days** — instead of
from two hours figures nobody could verify.

    usable kWh = V x Ah / 1000 x usable%
    R  = usable / draw          Ch = usable / charge input
    d  = charge / (charge + draw)        <- capacity CANCELS

`runTimeHr` and `chargeTimeMin` become DERIVED values, stored so the current
engine stays consistent until v4 lands.

**The duty ratio is a current ratio.** Capacity and usable % cancel out of it, so
the number that dominates 24/7 sizing is immune to error in either — only the
free-hours term is exposed. For a ROM tool that is the right place for the
precision to sit.

**cb18 `usableCapacityPct` 70% → 80%.** Forced by the platform's own numbers:
`16.67 h x 1.30 kW = 21.67 kWh` is 80% of the 27.07 kWh pack, not 70%, and 80%
matches the sheet's own 20→100% SOC band. At 80% the physical chain reproduces
the sheet exactly (16.66 h, 448 min).

**Derived values that contradict what was stored:**

| | was | now | why |
|---|---|---|---|
| ml2 `chargeTimeMin` | 30 | **76** | 1.21 kWh / 0.96 kW — stored estimate was 2.5x too fast |
| ml2 `runTimeHr` | 7.00 | **6.37** | 1.21 kWh / 0.19 kW |
| ebase7 `chargeTimeMin` | 150 | **59** | 4.03 kWh / 4.10 kW — the 150 came from the Oppent datasheet, which describes a different pack |
| ebase7 `runTimeHr` | 7.00 | **4.92** | 4.03 kWh / 0.82 kW |

Duty ratios: cb18 **69.0%** · ml2 **83.5%** · ebase7 **83.3%**. ml2 gets worse
(availability at 24 h 93% → 83%), ebase7 better (74% → 83%).

**UNRESOLVED on ebase7** — its stated 7 h runtime x 0.82 kW draw = 5.74 kWh,
which is 100% of the pack and impossible for Li-ion. Capacity, draw and usable %
are treated as authoritative and the runtime derived; if the 7 h is right instead,
the draw is ~0.58 kW (12 A, not the stated 17 A). One of the three is wrong.

**m10, 8TB50A and 8HBC40A cannot be derived** — `avgPowerDrawKw` and
`chargerPowerKw` are both blank on the sheet. They keep their prior `[estimate]`
hours. **Six cells would complete the whole library.**

**Days leave availability for good.** The daily energy balance closes on its own,
so a weekend adds nothing; days drive cycles/year, battery life and annualisation
instead.

## 2026-10-09 — cb18 `chargeTimeMin` 564 → 448 min (band-consistent)

The owner sheet's two cb18 charge times are both `pack × band ÷ 2.9 kW charger`,
perfectly linear (5.60 and 5.64 min per SOC point) — one measurement, two derived
figures, no CC/CV taper. Its 16.67 h Typical Runtime is `80% of 27.07 kWh ÷ 1.30
kW avg draw` **exactly**, so the runtime describes an 80-SOC-point band — the
sheet's own 20→100% Recommended SOC band. The stored 0→100% figure covered 100
points, charging the vehicle for 20 points it never touches.

`448 min = 27.07 kWh × 0.80 ÷ 2.9 kW` — derived from the sheet's own arithmetic,
not chosen. Duty ratio 63.9% → 69.1%; the 8 h off-shift now fully recharges it
(`z` 85% → 100%), so availability at two shifts goes 96% → 100% and cb18 needs no
charging vehicles on that schedule. At 24 h a 40-equivalent peak is 73 vehicles
rather than 79.

Still unreconciled on cb18: 564 Ah vs the sheet's 28.8 kWh (implies 600 Ah), and
"Usable Capacity 70%", which would give a 14.58 h runtime rather than 16.67.

## 2026-10-09 — Battery & charging data rebuilt from the owner's sheet

**Opportunity charging on every platform.** `chargerType` is `opportunity` for
all six; `8TB50A`/`8HBC40A` were wrongly `shift_swap`. Their TPPL (thin plate
pure lead) chemistry is built for opportunity charging, so data and method now
agree. No swap path is modelled.

**`calc` gained the full battery/charging spec** — `batteryChemistry`,
`usableCapacityPct`, `avgCurrentDrawA`, `avgPowerDrawKw`, `peakCurrentDrawA`,
`idlePowerDrawW`, `minSocPct`, `maxSocPct`, `chargeTime20to80Min`,
`chargeTime0to100Hr`, `chargerVoltage`, `chargerOutputA`, `chargerPowerKw`,
`batteryDataNote`. **`null` = blank on the owner sheet = placeholder**, never a
measured zero. 44 placeholder cells across the six platforms.

**Corrections:** ml2 and m10 voltage 48 V → 24 V (the sheet's own kWh confirms
24 V). ebase7 24 V/100 Ah → 48 V/120 Ah. cb18 533 → 564 Ah.

**Every `runTimeHr` changed** — it was `[estimate]` on all six and is now the
sheet's Typical Runtime: cb18 8→16.67, ml2 10→7, **m10 11.8→3.5**, 8tb50a 8→14,
8hbc40a 6→14, ebase7 6→7. The m10 figure resolves a standing defect: 11.8 h on a
0.67 kWh AGM pack implied 0.057 kW of draw, and ranked the smallest pack in the
library as the 2nd-best platform.

**`chargeTimeMin`**: only cb18 had a sheet figure (9.4 h → 564 min). Every other
platform keeps its prior value and stays `[estimate]` — nothing was invented.

**Fleet impact** (peak demand 40, 80% target utilization, charging model v4):

      2 shifts   8hbc40a −7 · 8tb50a −4 · ebase7 −3 · cb18 −2 · ml2 +1 · m10 +11
      3 shifts   8hbc40a −7 · 8tb50a −4 · ebase7 −3 · ml2 +1 · m10 +12 · cb18 +19

The Toyota platforms get materially cheaper, m10 materially more expensive, and
cb18 swings on one open question (see provenance §2 — the stored 0→100% recharge
vs the band-consistent 20→100% figure is 79 vs 73 vehicles at 3 shifts).

Seven unresolved conflicts are recorded in `docs/VEHICLE-DATA-PROVENANCE.md` and
on the placeholder checklist.

## 2026-10-04 — Energy removed from the ROM model (owner decision)

**Annual OPEX is now maintenance alone.** The energy term is gone, not hidden.

Why: every term in it was unverified. The kW came from nameplate battery
capacity standing in for real duty-cycle draw — `voltageV × ratedAh × DOD /
1000 ÷ runTimeHr` — which is why the M10 implied **0.09 kW**, not a physical
figure for a vehicle of its class. The price was a flat `$0.12/kWh` default no
engineer ever entered. Those two numbers moved **OPEX, net benefit, TCO and
cost per move** on a customer-facing quote. Withheld rather than estimated,
which is the rule the pricing gate already applies.

Removed:
- `annualEnergyKwh` / `annualEnergyCost` from `RomOpex`; `annualOpex =
  annualMaintenance`. `romOpex(costs, capexMid)` no longer takes the fleet,
  the vehicle map or the schedule — it needed them only for energy.
- `energyCostUsdPerKwh`: the project schema field, the `fleetModel`/Step 5
  defaults, and the `ScenarioDrivers` what-if override.
- `annualEnergyKwh` from the scenario KPI snapshot and diff.
- The Assumptions panel's whole **Energy** group.
- The PDF internal appendix's *Annual energy* row.
- The customer deck's appendix *Energy — N kWh/day* row.
- The `methodology.ts` OPEX entry's energy formula and its three energy
  variables; the entry now states plainly that electricity is not modelled and
  invites the buyer to add their own line.

**Numbers that move:** Annual OPEX drops by the former energy cost, and with it
Net benefit / yr (up), TCO @ life (down) and Cost / move (down). ROM CAPEX,
payback, fleet size and the labor offset are unchanged — payback never netted
OPEX.

**Charging and fleet sizing are untouched.** That model is hours-based
(`runTimeHr` + `chargeTimeMin`) and never read kWh, so `A_energy`, the
state-of-charge chart, `fleetSold` and the binding constraint are all
unchanged. `DEFAULT_DOD` stays — `romCharts` uses it for the SoC curve.
Battery nameplate kWh still shows on the vehicle spec sheet: that is a cutsheet
spec, not an assumption.

A regression test pins OPEX to exactly `annualMaintenance` + `annualOpex`, and
`kpiDetails` is asserted to print no kWh anywhere.

## 2026-10-04 — Energy / day tile retired from the dashboard

The **Energy / day** tile is gone from the Fleet & flow hero box, which now
shows total fleet, types, flows and throughput. Its kWh figures folded into the
**Annual OPEX** popover as *Consumption / day* and *Consumption / yr*, next to
the energy cost they produce, carrying the full-draw-estimate caveat with them
— so no number lost a home, it changed which disclosure it lives behind.

Also removed: the `energy` `KpiId` and its `kpiDetails` entry, and the dead
`energyPerWeek` local in `RomKpis.tsx`.

Unchanged: `annualEnergyKwh` in `src/calc/rom.ts` and in the scenario KPI
snapshot/diff (no consumer reads the energy delta now, but it remains a
comparable scalar the OPEX disclosure could surface), and the **customer deck's
appendix cost-detail row** (`Energy — N kWh/day`), which is a separate audience
and a separate decision.

## 2026-10-03 — Step 1 readiness meter was frozen

The "N of 8 qualification inputs" meter and the section-01 badge never moved
when the load table was filled in. Both read the legacy singular load fields —
`maxLoadWeightLbs`, `typicalUnitType`, `loadLengthIn/WidthIn/HeightIn` — which
the form stopped registering when loads became an array. Those five are derived
from `loads[0]` by `mirrorFirstLoad`, and that was applied only on the way to
*storage*, never to the live form state the two status consumers read. So:

- the meter was pinned at **3 of 8 (38%)**, the three still-registered inputs
  (`transferType`, `maxRampGrade`, `minAisleWidthFt`), and could not reach 100%;
- **section 01 could never report COMPLETE** — two of its four required fields
  were unreachable;
- a saved project looked right on reload (storage carries the mirrored values
  into `defaultValues`) and then went stale again on the first keystroke, which
  is why this read as "not updating" rather than "always wrong".

`mirrorFirstLoad` moved out of `ApplicationForm.tsx` to
`src/lib/mirrorFirstLoad.ts` and is now applied to `watch()` as well as to the
save path — one mapping serving both, per the one-source rule. No stored data
changes: the same values were already being written.

## 2026-10-03 — Step 1 completion audit: COMPLETE now means complete

The section badges were reporting COMPLETE on sections that were mostly blank,
because `requiredFields` and the asterisks the form actually draws had drifted
apart. Measured, section by section:

    section   asterisks shown   requiredFields   badge
    01 Load          4                2          COMPLETE on half
    02 Transfer      5                1          COMPLETE on one fifth
    03 Site          6                1          COMPLETE on one sixth
    08 Interlocks    1                0          OPTIONAL, always
    09 Software      4                0          OPTIONAL, always

Sections 08 and 09 hold the pricing-gate inputs, so a project could read
"OPTIONAL — nothing needed here" on Step 1 while Step 4 refused to price it.

**`requiredFields` now mirrors the markers one for one**, and that is written
into the file as the contract: add a marker in the form, add the field here.

**`in-progress` became `partial`**, and the rule is now explicit: anything short
of every required field answered is partial; only all of them earns complete.
`optional` means the section marks nothing required — never that its required
fields happen to be empty.

**Two traps caught while making the change**, either of which would have been
worse than the bug:

- **A tri-state answered "No" is answered.** `isFilled` treated `false` as
  blank, so sections 03 and 09 — six Yes/No fields between them — could never
  have reached complete no matter what the engineer chose. Booleans now count
  as answered in both states.
- **Pick/drop heights can't gate a badge.** `0` is both the unset sentinel and
  a valid floor-to-floor answer, and nothing can tell them apart, so they are
  deliberately excluded from every `requiredFields` list.

**Certifications lost its asterisk.** An empty selection is the normal answer —
most projects need none and the gate skips on it — so marking it would nag
every project about a field already answered by being left alone. That restores
the one-for-one contract; section 04 is optional on purpose.

`totalRequired` / `filledRequired` deleted: dead since `ProgressStrip` went.

Seven tests pin the new rules, including the section-03 regression.

**Shipped:** `src/lib/constants/sections.ts`,
`src/lib/__tests__/sectionStatusPartial.test.ts` (new),
`src/components/step1/FormSection.tsx`, `src/components/step1/SectionNav.tsx`,
`src/components/step1/ApplicationForm.tsx`, `app/globals.css`.

## 2026-10-03 — Less to read: one progress meter, one set of counts, no dashes

A pass over what a person actually reads, under the new simplicity rule in
`CLAUDE.md`. No functionality removed anywhere.

**Step 1 answered "how far along am I?" four times, and three disagreed.**
Before the first field you read `4 of 4 sections complete`,
`7 of 7 required fields filled`, `100%`, and `88% — 7 OF 8 QUALIFICATION
INPUTS`. Only the last is tied to a consequence (it decides whether Step 2 can
judge a vehicle); the others counted our own form structure back at the reader.
`ProgressStrip` deleted, its CSS with it.

Also on Step 1: the description dropped from two sentences of internal
vocabulary ("The first tier is what qualifies vehicles… proposal details are
optional") to **"What you're moving, how, and where."** The asterisk legend went
from two lines to **"* needed for an accurate result"** — each marker's own
tooltip already says what that field decides. The "Imperial units" pill went:
the unit toggle is in the header on every step.

**Step 2's counts appeared twice — now the pills ARE the filter.** The header
showed `1 Compatible · 0 Review · 5 Incompatible` and the toolbar's status
dropdown repeated the same numbers as option labels. The pills are now buttons
that filter (tap to apply, tap again to clear) and the dropdown is gone: one
control that reports and acts. `StatusFilter` gained `RED` and `INCOMPLETE`, so
there are *more* filters available than before, not fewer.

The page description also stopped telling the user their presence was pointless
("Informational only … No selection required") in favour of what it does do:
**"Every vehicle, checked against your requirements."**

**Empty header fields read as empty.** `XXXXXXX` was rendering as literal X's,
and an unset TAL engineer showed `—`, which reads as a value rather than an
absence. Both now show a quiet "Add" that is still the button to fill them.

**The two "v1.0"s are distinguishable.** The app version and the project REV sat
three tokens apart in the same bar, both reading `v1.0`; the app one is now
`App v1.0`.

**Shipped:** `src/components/step1/ProgressStrip.tsx` (deleted),
`src/components/step1/ApplicationForm.tsx`, `app/projects/[id]/step2/page.tsx`,
`src/components/step2/VehicleFilters.tsx`,
`src/components/PersistentHeader.tsx`, `app/globals.css`.

## 2026-10-03 — Dashboard: the answer first, then the instruments

**The page opens with a claim.** It used to open with twelve numbers and no
statement, and a customer's question is "should we do this?" — twelve figures
don't answer it. Now: *"15 vehicles across 3 types. $2.40M – $3.48M. Pays back
in 2.1 years."* Money clauses drop when the project can't be priced, so a
headline never states a number the gate is withholding.

Built in `src/lib/dashboardClaim.ts` rather than reusing the deck's
`takeaways.ts` — those builders live in `src/lib/pptx/` and import `./layout`,
which would drag slide-rendering code into the dashboard bundle for two strings.

**Financials went from seven money tiles to three.** CAPEX leads, payback and
net benefit beside it; labor offset, OPEX, TCO and cost-per-move fold into a
*Cost detail* disclosure. Exactly the split the deck already makes between
`fillFinancials` (3 tiles) and `fillCostDetail` (the rest) — the dashboard now
has the discipline the deck has had all along.

**Gauges became navigation.** Utilization, Availability, Charging and Redundancy
each jump to the chart that proves them (utilization chart, battery SoC,
redundancy breakdown) and ring the target briefly. They were conclusions whose
evidence sat a screen and a half away with nothing joining them.

The jump is instant, not smooth: a ~1700px smooth scroll is slow enough to
disorient, it is what reduced-motion forces anyway, and the ring is what
actually answers "where did I land". (Smooth scrolling is also entirely
non-functional in the in-app preview — `scrollIntoView` and `window.scrollTo`
both no-op with `behavior: 'smooth'` while `'auto'` works — so the smooth path
could not have been verified before shipping.)

**Redundancy reads "Held" instead of a bare ✓**, so the state survives without
colour. **Energy is one labelled figure** (`364 kWh · Energy / day`) instead of
two unlabelled numbers sharing a tile; the weekly figure was the daily one times
seven and carried nothing the popover didn't.

**Shipped:** `src/lib/dashboardClaim.ts` (new), `src/components/rom/RomKpis.tsx`,
`src/components/rom/RomGauge.tsx`, `src/components/rom/RomBento.tsx`,
`app/projects/[id]/step5/page.tsx`, `app/globals.css`.

## 2026-10-02 — Dashboard: bento sizes to its container; drivers rail collapses

**The bento's breakpoints were miscalibrated by exactly the rail's width.** They
were `@media` queries, but the grid does not live in the viewport — it lives in
`.rom2-main`, **284px narrower** (264 rail + 20 gap). So the page decided "wide
enough for four columns" using room the charts never had. On a 1280px laptop
that drew 4 columns into ~916px: **~217px per chart**, a sparkline pretending to
be a payback curve.

Now `@container` queries on `.rom2-main`, with the thresholds moved down by that
same 284px (1200 → 916, 680 → 560). Measured at a 1263px viewport, where the old
rule claimed four columns: the grid now draws **2 readable columns** expanded,
and **4** when the rail is collapsed. It re-flows on its own — no JS, and the
collapse needs no special case.

**The drivers rail collapses to a 36px tab**, returning ~236px to the charts
(+21% per chart, measured). Two working modes for one page: expanded is the
engineer's workbench, collapsed is presentation mode for a screen share. The
state persists via `uiPrefs.ts`, like unit system and theme.

**Collapsing never hides what the drivers changed.** With the rail collapsed and
a scenario active, the Fleet / CAPEX / Payback delta moves to a full-width strip
above the KPI band. A presentation mode where nothing visibly responds would
defeat the point of having drivers at all.

Mobile is untouched: below 1000px the shell is one column, the tab renders
inline and horizontal, nothing sticks.

**Note for future layout work in the in-app preview:** its media queries match
the *emulated* width while CSS pixels are *zoomed* (`zoom: 0.8`), so the two
disagree and viewport breakpoints cannot be trusted there. Container queries
measure the element and are unaffected — an incidental argument for this change.

**Shipped:** `app/globals.css`, `src/lib/uiPrefs.ts`,
`src/components/rom/RomDrivers.tsx`, `app/projects/[id]/step5/page.tsx`.

## 2026-10-02 — Dashboard: the drivers rail stays with you (phase 1)

The dashboard is a what-if instrument laid out like a report: the sliders that
change a number and the number they change were on different screens for three
of the page's four screens of scroll. The rail is now pinned.

**Two separate bugs, both silent:**

1. `.rom2-rail` already declared `position: sticky` — and it had never worked.
   A sticky child of `<details>` is not honoured, and the wrapper shrink-wraps
   in a grid with `align-items: start`, so its box was *exactly* the rail's own
   height (measured: both 465px) — zero travel even if it had been. Stickiness
   moved to `.rom-drivers-collapse`, which as a grid item sticks within its grid
   AREA, spanning the full main column.
2. The offset would not have cleared the sticky hero bar anyway. There is now a
   `--hero-sticky-h` token so the number lives in one place.

**A measurement trap worth recording:** the hero bar is **130 CSS px**, but
`getBoundingClientRect()` reported 104 because the in-app preview applies
`zoom: 0.8` to the root. Rect values are scaled by zoom; `offsetHeight` is not.
The first fix was built on the wrong number and parked the rail 11px *under*
the header. Use `offsetHeight` for layout constants read from a zoomed viewport.

**The rail now carries the scenario delta.** Comparing a scenario meant
scrolling to find a changed tile; Fleet / CAPEX / Payback deltas now read in the
rail itself, beside the control that moved them. Direction is carried by the
sign as well as the colour, and the money rows are suppressed when the project
can't be priced. Verified at the bottom of the page: rail pinned, delta legible.

Desktop only (>1000px). Below that the shell is one column and the rail is a
collapsible block, where sticking would eat the screen.

**Shipped:** `app/globals.css`, `src/components/rom/RomDrivers.tsx`,
`app/projects/[id]/step5/page.tsx`.

## 2026-10-02 — The deck builds when unpriced; it withholds the numbers instead

Earlier today the customer deck was *disabled* while a category was withheld.
Wrong call: an engineer may legitimately need the fleet, flow and schedule
slides on a thin project, and blocking the whole export to protect six figures
is a blunt instrument. The deck now builds and withholds the prices — the same
treatment Step 4 and the Dashboard already apply.

**The gate moved onto `FleetModel`.** `computeFleetModel` attaches
`gate: PricingGate`, so every consumer inherits it instead of re-deriving what
to hide. This is the fix the `/simplify` altitude pass asked for: the deck was
the one surface with no gate precisely because each surface had been wiring one
up by hand.

Withheld in the deck when blocked:

    S25 Financials      ROM investment, simple payback
    S27 Investment      unit price, line total, TOTAL row
    S28 ROI             simple payback, annual operating cost,
                        and the payback curve is omitted entirely
                        (its y-axis is the CAPEX being withheld)
    Cost detail         net benefit, OPEX, TCO, cost per move
    Sell-price appendix $0 for the withheld categories, and a
                        HARDWARE SUBTOTAL row in place of TOTAL

**Labor offset and energy survive** — neither derives from CAPEX. Each slide's
caption carries the reason and the missing answers.

Six tests in `src/lib/pptx/__tests__/deckPricingGate.test.ts` pin this, asserting
no `$x – $y` range survives on a blocked slide and that the payback image is
absent. The two existing deck fixtures had to be given a quotable intake first —
without it every pricing assertion in them was silently measuring the withheld
path.

**Shipped:** `src/lib/fleetModel.ts`, `src/lib/pptx/layout.ts`,
`src/lib/pptx/content.ts`, `src/lib/pptx/tables.ts`,
`src/lib/pptx/romSellPrice.ts`, `src/lib/pptxTemplateExport.ts`,
`src/components/rom/RomExportBar.tsx`,
`src/lib/pptx/__tests__/deckPricingGate.test.ts` (new).

## 2026-10-02 — Code-review fixes: two gates were unreachable

A `/code-review` pass found that both project-level load questions could be
impossible to answer, which let a vehicle show **Compatible** on a gate nobody
had answered — the failure the gates exist to prevent.

**Pallet Entry and stack/destack were pinned to load row 0.** The guards were
`isPalletRow && i === 0` and `canStack && i === 0`, so a project declaring
`loads = [Tote, Standard Pallet]` could never answer either: row 0 failed the
type test, row 1 failed the index test. `palletEntryType` and `palletStacking`
stayed undefined, both gates skipped, and Step 2 reported Compatible. They now
ask on the first row **of the applicable type** (`firstPalletIdx` /
`firstStackableIdx`), still exactly once. The Pallet Entry half was
pre-existing; the stacking question inherited it by copying the pattern.
Verified live on the exact failing shape, and pinned by six regression tests in
`src/components/step1/__tests__/loadRowQuestions.test.ts`.

**A hidden racking aisle width kept feeding `minAisleWidthFt`.** Changing the
pick/drop location away from racking hides the input but does not clear the
value, and the mirror still took `min(drive, racking)` — so a project with no
racking reported a 6 ft minimum aisle in Step 1 and the PDF. The racking width
now only counts while a pick or drop location *is* racking.

**Stacking follow-ups are cleared when the answer leaves "Yes".** Answering Yes
+ Pin and post, then No, left `palletStackingType: 'pin_post'` in storage;
flipping back to Yes silently restored a value that RED-flags every vehicle and
that the user never re-selected. Both forms now clear the type and the count.

**Withheld KPI tiles no longer advertise a popover.** `aria-haspopup="dialog"`
and `aria-expanded` rendered unconditionally, so a screen reader announced an
expandable dialog on a "Not priced" tile whose popover is deliberately absent.

Not fixed, owner decision: a brand-new project starts with both gate axes
blocked (`storage.ts` seeds `interlocks: []`, `sharedTrafficTypes` defaults
empty), so the customer-deck export is disabled from project creation until the
gating answers land. Correct per the rule, but a workflow consequence worth
confirming.

**Shipped:** `src/components/step1/ApplicationForm.tsx`,
`src/components/questionnaire/QuestionnaireForm.tsx`,
`src/components/rom/KpiTile.tsx`,
`src/components/step1/__tests__/loadRowQuestions.test.ts` (new).

## 2026-10-02 — Explanatory sub-text removed from the working surfaces

The app had grown a habit of explaining itself in prose beneath its own
headings — rationale paragraphs that read as justification rather than
information, and that an engineer using the tool daily scrolls past. Removed:

- Step 3, 4 and 5 page subtitles (`.eh-sub`)
- The complexity disclosure's intro ("One score for the whole fleet — …")
- The Options & adjustments subtitle, and the tier-override note
- The Charging and Buffer pipeline notes (`.engine-note`) — two paragraphs of
  methodology sitting under the tables that already show the numbers
- The Software "licensed across all N units" line and the shared-platform
  "standing it up is one job" explainer in the quotation

**Kept deliberately:** functional states ("None selected — pick options below"),
data lines ("15 units across 3 vehicle types"), the not-priced warnings, field
`help` hints that say what to enter, and the asterisk legend. These answer
"what do I do here", not "why does it work this way".

**Also kept:** `src/content/help.ts` and the guided tour. Explanation is the
entire purpose of those surfaces and they are opt-in — removing the prose from
the working screens is what makes having them worthwhile.

Dead CSS removed with the markup it styled.

**Shipped:** `app/projects/[id]/step3|step4|step5/page.tsx`,
`src/components/rom/RomQuotation.tsx`, `src/components/rom/RomPriceDrivers.tsx`,
`src/components/engine/ChargingPipeline.tsx`,
`src/components/engine/BufferPipeline.tsx`, `app/globals.css`.

## 2026-10-02 — Stacking applies to racks too; "Picking from racking?" retired

**Stack / destack now asks on Rack and Other loads, not just pallets.** The
question is about what the AGV must *do*, and racks stack as readily as pallets
— gating it on "Standard Pallet" was a leftover from where the field was first
written. `STACKABLE_UNIT_TYPES` is the single list; totes, carts and rolls are
handled one at a time by this fleet and are correctly excluded. The label
follows the selection: *"...destack **pallets**?"* when pallets are the only
type chosen, *"...destack **loads**?"* otherwise.

**"Picking from racking?" removed — the form could already answer it.** Four of
the pick/drop context options *are* racking (Selective · Gravity flow ·
Pushback · Drive-in), so the customer was being asked to restate a choice they
had just made one section earlier. The racking aisle width now appears on its
own when a pick or drop location is racking, with a line saying why.
`pickingFromRacking` stays in the schema as `@deprecated` so older projects and
exported JSON still round-trip; nothing renders it.

**`'Stack'` added to the pick/drop location list** — picking from or dropping
onto a stack is a real location, and it was missing.

**Shipped:** `src/lib/constants/enums.ts`,
`src/components/step1/ApplicationForm.tsx`,
`src/components/questionnaire/QuestionnaireForm.tsx`,
`src/lib/validations/schemas.ts`, `src/lib/questionnaire/pdfQuestionnaire.ts`.

## 2026-10-02 — Pallet stacking: a new question and a new gate

**"AGV required to stack or destack pallets?"** — **Yes / No / Not sure** — added
to BOTH the Step 1 intake and the customer questionnaire, revealing two
follow-ups on Yes: **stacking type** (Pin and post · Cup and cap · Flat bottom ·
Other) and **how many stacked**.

The wording is deliberate. It asks what the *vehicle must do*, not what state
the load happens to be in — a warehouse can be full of stacked pallets the AGV
never touches, and that is not a gate. Tri-state rather than Yes/No because
**"Not sure" cannot pass**: what it stands in for might be the interlocked case
that fails hard, so it returns a YELLOW review like the other unknowns.
(`palletStacking` shipped as a boolean earlier the same day; the schema accepts
both and coerces `true`/`false` → `'yes'`/`'no'`. `z.preprocess` does NOT
survive `projectSchema.partial()` in Zod 4 — a union with a transform does.)

It is a gate, with **answer-driven severity** — the severity is a property of
the stack, not of any vehicle spec, because no chassis in the library can split
or carry an interlocked stack:

    Pin and post   -> HARD, RED for every vehicle
    Cup and cap    -> HARD, RED for every vehicle
    Flat bottom    -> SOFT, YELLOW (site-walk review)
    Other          -> SOFT, YELLOW
    Yes, type unanswered     -> SOFT, YELLOW (review, never a pass)
    Not sure                 -> SOFT, YELLOW (review, never a pass)
    No                       -> passes
    Unanswered               -> skips

The gate is declared `severity: 'soft'` at the spec level even though it can
return HARD. That is deliberate: declaring it hard would make the unanswered
case a skipped HARD gate, which marks a project INCOMPLETE — and every project
that existed before today has this question blank. Severity is returned
per-answer instead, the same dynamic-severity pattern `temperature_env`
already uses.

The characterization snapshot was updated and reviewed: it gained only skipped
`pallet_stacking` entries, no existing verdict moved.

`palletStackCount` is informational — it sizes the handled unit but no gate or
price reads it yet.

**Shipped:** `src/calc/gates.ts`, `src/calc/types.ts`,
`src/calc/__tests__/palletStacking.test.ts` (new),
`src/lib/validations/schemas.ts`, `src/lib/constants/enums.ts`,
`src/lib/appRequirements.ts`, `src/components/step1/ApplicationForm.tsx`,
`src/components/questionnaire/QuestionnaireForm.tsx`,
`src/lib/questionnaire/pdfQuestionnaire.ts`, `ARCHITECTURE.md`.

## 2026-10-02 — Review pass: the pricing gate was leakier than reported

A four-angle `/simplify` review found the gate shipped earlier today was
substantially cosmetic. Three confirmed leaks, now closed:

- **The customer deck ignored it entirely.** No export path imports
  `pricingGate` — the PPTX pricing slides read the ungated resolver, so a deck
  could print the CAPEX range, payback, TCO and a TOTAL with Integration and
  Software dollars that Step 4 was refusing to show. The one artifact that
  leaves the building was the one surface with no gate. The deck button is now
  disabled while a category is withheld, with the reason stated. The internal
  XLSX model and the JSON revision stay available — they are internal.
- **The KPI hover detail printed the hidden number.** The CAPEX tile read "Not
  priced" while its popover printed the full range, and TCO's printed the
  CAPEX-bearing formula. The popover is now suppressed with the value.
- **Annual OPEX and Net benefit leaked CAPEX arithmetically.** Both were shown
  as hard dollars while `annualMaintenance = capexMid x pct`, so CAPEX was
  recoverable by dividing by the maintenance rate. Both now withhold too.

Cleanups from the same review:

- `PricingGate` gained `missingAll` and `blockedLabels`; the de-duplicated
  union and the category-label list had each been hand-rolled in three files.
  `pricingGate()` now walks its input list once instead of once per axis.
- The gate was computed inline in Step 5's JSX (every slider drag) AND again
  inside `RomBento`. Now computed once per render and passed to both.
- `GateMark`/`CompatMark`/`WidensMark` were one component three times, and
  four labels rendered `* *` because the new marker was added beside the bare
  asterisk it replaced. Collapsed to one `<Mark roles={[...]} />` that carries
  several reasons in one tooltip on a single star.
- **The Step 3 warning was invisible on phones** — it reused `.hint`, which
  `.step-nav .hint { display: none }` hides under 700px. Scoped that rule so
  the warning survives.
- `ComplexityAxis` selected its threshold table by comparing the display
  string `'Software'`; renaming the heading would have silently swapped in the
  other axis's thresholds. Now keyed on the `GateAxis` id with a separate label.
- Dead CSS from the earlier complexity refactor removed; stale comments
  describing the deleted two-column drivers layout removed.

**Docs corrected.** `docs/SPECIFICATION.md` claimed the Dashboard was not gated
(a commit landed after that paragraph and gated it) and described a tier chip
carrying name + multiplier that was never shipped. `ARCHITECTURE.md` now
records that INCOMPLETE renders in the warn colour while staying a distinct
fourth state.

**Known limitation, unchanged:** the gate is enforced at display and
export-button level, not inside `computeFleetModel`/`resolveFleetSellPriceTotal`.
Moving it into the resolver would make "not priced" a type-level fact and stop
each surface re-deriving it — the right fix, not attempted here.

## 2026-10-02 — Pricing gate: banner, $0, warning before the step, yellow for unfilled gates

Follow-ups on owner feedback, all to the gate shipped below.

**One notice, not a per-row one.** The withheld categories were explaining
themselves inline, which repeated the same sentence twice and broke the amount
column. The ROM placeholder banner at the top of Step 4 is now replaced, when a
category is withheld, by a **Not priced** notice carrying the reason and the
exact answers needed. Professional services and Software show **$0** — still a
money row, so the column stays scannable. The project total stays suppressed
(Hardware subtotal only).

**Told before the click.** Step 3's footer now warns that Step 4 won't price
yet. It shows the COUNT only — naming six fields inline wrapped to four lines
and shouted over the CTA; the list is in the tooltip, and Step 4's banner
carries it in full. Arriving on a step that prices nothing is a worse way to
learn the intake is short.

**Dashboard gap closed.** ROM CAPEX, Payback, TCO and Cost/move read
"Not priced", and the CAPEX bars, payback curve, TCO chart and pricing table
are replaced by the same notice. All four build on CAPEX, so showing them would
put the unquotable number back on screen through a side door. Net benefit,
labor offset, OPEX and every fleet/flow tile are untouched — none depend on
CAPEX.

**Markers stay a simple red `*`.** An intermediate version used text pills
("sets price", "compatibility"); the owner asked for one plain marker, so the
distinction lives in each marker's tooltip instead.

**An unfilled hard gate now reads YELLOW.** `INCOMPLETE` already existed in the
engine — an unanswered hard gate has never shown Compatible — but it rendered
in neutral grey, which read as "nothing to see here" next to a red or green
peer. It now uses the warn colour, matching the rule that every hardware gate
has to be filled in. Engine logic unchanged; this is presentation only.

**Shipped:** `src/components/rom/RomFleetSellPrice.tsx`,
`src/components/rom/RomQuotation.tsx`, `src/components/rom/RomBento.tsx`,
`src/components/rom/RomKpis.tsx`, `src/components/step1/ApplicationForm.tsx`,
`app/projects/[id]/step3/page.tsx`, `app/projects/[id]/step5/page.tsx`,
`app/globals.css`.

## 2026-10-02 — No price at all beats a bad price: integration/software pricing gate

Owner rule: *"I would rather not show pricing than show bad pricing."*

An unanswered complexity input scores ZERO points, which is indistinguishable
from "this site is simple" — so a thin intake quoted like the easiest possible
project, and the error always landed in the under-quoting direction. Widening
the band softened that but still put a number on screen.

**Professional services and Software now withhold their amount entirely** until
the inputs that decide their tier are answered, showing the blocking answers by
name instead. **No project total is shown while either is withheld** — only a
Hardware subtotal. A total that quietly omits professional services reads as the
whole job and gets quoted that way, which is the failure this exists to prevent.
Hardware is never gated: it is qty × price range and touches no complexity input.

Gating inputs were picked by how far each can move the score, not by
completeness — a blank that cannot realistically change the tier should never
block a quote:

    professional services        software
    Pick/drop locations  +5      Other-AGV traffic  +6
    Facility size        +4      WMS integration    +5
    Shared traffic     +1/+2     Storage tracking   +3
    AGV/AMR experience   +2      PLC interlock      +3

Ramps (+1), custom load (+2) and barcode scanning (+2) deliberately do NOT gate
— they still widen the band, as before. The list is one constant,
`PRICING_GATE_INPUTS` in `src/lib/romComplexityFromProject.ts`.

**`'None'` added to `INTERLOCKS`.** The field defaults to `[]`, so without an
explicit none-of-these answer an empty list means both "no interlocks" and
"never asked" — and a gate cannot withhold a price on an ambiguity.
`SHARED_TRAFFIC_TYPES` has carried `'None'` for this reason already.

What this is worth, measured on the bundled sample project. Answering the four
blanks moved BOTH axes from tier 2 to tier 3:

    before (blanks scoring "simple")   after (answered)
    Software              $68,800      $107,500
    Professional services $99,900      $166,500     +67%
    Total              $2,568,700      $2,674,000

**Known gap:** the Dashboard's ROM CAPEX still reads the ungated resolver, so a
blocked project shows no total on Step 4 but a CAPEX range on Step 5. Closing it
means withholding every KPI built on CAPEX (payback, TCO, cost/move, net
benefit) — a decision the owner has not made yet.

**Shipped:** `src/lib/romComplexityFromProject.ts`,
`src/lib/__tests__/pricingGate.test.ts` (new), `src/lib/constants/enums.ts`,
`src/components/rom/RomQuotation.tsx`, `src/components/rom/RomFleetSellPrice.tsx`,
`app/globals.css`.

## 2026-10-02 — Complexity on the quotation: plain tier, scale behind the toggle

Follow-up to the entry below, on owner feedback. The tier chip was a tinted
pill carrying tier name, position and multiplier. Two problems: beside a dollar
figure a coloured badge reads as a warning about the money, and it said three
things where one was wanted. The quotation line now reads
`Complexity 2 of 3` in plain text — where it landed on the scale, nothing else.

Expanding no longer states the thresholds in a sentence ("Standard starts at 5,
Complex at 11") but draws the scale itself, with the project's score placed on
it:

    STRAIGHTFORWARD  0-4
    STANDARD         5-10      scored 9
    COMPLEX          11+

so "which score buys which tier" is read off directly rather than reconstructed
from two numbers. Tier name and multiplier moved to the axis heading inside the
disclosure, where there is room to explain them.

**Shipped:** `src/components/rom/ComplexityAxis.tsx`,
`src/components/rom/RomQuotation.tsx`, `app/globals.css`.

## 2026-10-02 — Complexity moves into the investment summary

Step 4 asked the reader to hold a number from one card against a number in
another: the quotation listed Professional services and Software with their
amounts, and a separate "What's driving this price" card explained, in a
parallel column, that those amounts had been multiplied by 1.8x and 1.6x. The
tier and the figure it moved were never on screen together.

Now the tier sits on the line it multiplies. Each of the two priced categories
carries a chip — named tier, position in the scale, and the multiplier
(`Standard · 2 of 3 · 1.8x`) — so the complexity answer is readable without
opening anything. One disclosure above the total, **Complexity → Scoring
detail**, opens the full audit trail for both axes: what drove the tier, the
score against both thresholds, every point awarded, and what did not trigger.
Simple by default, granular on demand.

The scoring display was extracted to `src/components/rom/ComplexityAxis.tsx`
(shared `TierChip` + full axis panel) and the old per-axis "Show scoring
detail" sub-toggle was dropped — two nested disclosures to reach one list of
points was a layer too many now that the outer one is the gate.

`RomPriceDrivers` keeps only the things an engineer can change, and is retitled
**Options & adjustments**: the adder checkboxes and the per-vehicle tier
override. Output above, input below. Its two-column layout went with the moved
column, so the adders now use the full card width.

No pricing, scoring or calculation changed — every figure still comes from the
same shared resolver, so Step 4, the Dashboard and the PPTX appendix stay in
step. Dead CSS removed with the layout it served (`.rom-drivers-cols`,
`.rom-drivers-col*`, `.rom-drivers-coltitle`, `.rom-cx-multiplier`,
`.rom-cx-detail*` body rules).

**Shipped:** `src/components/rom/ComplexityAxis.tsx` (new),
`src/components/rom/RomQuotation.tsx`, `src/components/rom/RomPriceDrivers.tsx`,
`src/components/rom/RomFleetSellPrice.tsx`, `app/globals.css`.

## 2026-09-14 — Two redundant pallet questions become one that actually feeds a gate

The questionnaire asked **"Stringer pallet?"** and **"Bottom board present?"** as separate
Yes/No toggles. They describe one thing — pallet construction — and, worse, neither was
read by anything: the **Pallet Entry** soft gate (`src/calc/gates.ts`) has always read
`palletEntryType`, which the questionnaire never asked at all. So a customer answered two
questions and the gate still skipped.

Both replaced by the single **Pallet entry** select (Stringer 2-way / Block 4-way / Not
sure) that Step 1 already uses and the gate already reads. Combining the pair closes the
gap as a side effect: a questionnaire can now answer the Pallet Entry gate.

- `palletHasStringer` / `palletHasBottomBoard` are `@deprecated` in the schema but **kept**,
  so projects and exported JSON written earlier still round-trip.
- `effectivePalletEntryType` (new `src/lib/palletEntry.ts`, no imports so the split-ready
  questionnaire PDF can share it) reads `palletHasStringer` as a fallback for those older
  projects — stringer and block are the two constructions, so "not a stringer" is a block.
  `palletHasBottomBoard` is deliberately ignored: bottom boards occur on both, so it can't
  identify either. An explicit `palletEntryType` always wins.
- The questionnaire PDF printed three pallet-construction rows; it now prints one, via the
  same fallback, so an older project still shows its answer.

**Effect on output:** a legacy project that answered "Stringer pallet? Yes/No" now resolves
the Pallet Entry soft gate instead of skipping it — which can turn a GREEN vehicle YELLOW in
Step 2 where the vehicle's `palletEntryCompatibility` doesn't include that construction.
That is the gate working as specified for the first time on questionnaire-sourced data.

**Shipped:** `src/lib/palletEntry.ts` (new), `src/lib/__tests__/palletEntry.test.ts` (new),
`src/components/questionnaire/QuestionnaireForm.tsx`, `src/components/step1/ApplicationForm.tsx`,
`src/lib/appRequirements.ts`, `src/lib/validations/schemas.ts`,
`src/lib/questionnaire/pdfQuestionnaire.ts`.

## 2026-09-14 — Questionnaire regrouped into 14 sections; Step 1 and the PDF mirror it

The section names described where a question had historically been added, not what it was
about. Four regroupings, applied to all three surfaces (questionnaire form, Step 1 intake,
questionnaire PDF) so none of them can tell a different story about the same answers:

- **General Site Info** — *Where it runs* and *Site readiness* were one subject split in
  two, with aisle widths and temperature several sections away from facility size and CAD.
  Merged, and the two adjacent grids fused into one so it reads as a single section.
- **Certifications · Automation interlocks · Software** — the old *Certifications &
  controls* held three unrelated topics under one heading. Now three sections.
  `'Fire Alarms'` added to the interlock list (owner request), and the duplicated local
  `INTERLOCKS` arrays in both forms collapsed into one export in
  `src/lib/constants/enums.ts` — two private copies is how two lists drift apart. Note
  only `'PLC Systems'` scores complexity, so the new option changes no price on its own.
- **RFQ moved to General Info (01)** — whether there is an RFQ is submission routing, and
  it now renders as a nested sub-question of "Is there an RFQ?" rather than two loose cells.
- **Vehicles you're interested in moved to 13** — asking which truck a customer wants
  before understanding the application invites anchoring on the wrong one. *Why & how it's
  done today* took its old position at 02.

**Section numbers are now derived, not hardcoded.** Anchor ids are semantic
(`q-sec-site`, `q-sec-certs`, …) and a module-scope `Section` wrapper reads the number from
the `SECTIONS` list, as do the two validation messages that used to say "(Section 01)" and
"(Section 09)" in literal text. Reordering the list renumbers the heading, the nav rail and
the error copy together.

**The PDF was the surface most out of step** — it carried its own 13 section names in its
own order (*Submission routing*, *Opportunity*, *Facility environment*, *Technology &
network*, *Current state*), so a customer could not check a returned questionnaire against
what they were asked. It now prints the same 14 sections in the same order.

**Step 1 mirrors the grouping** at 12 sections (one merged, one split): 03 *Environment &
site* + 08 *Site details* → **03 General Site Info**; 09 *Integration* → **08 Automation
interlocks** + **09 Software & integration**. `sharedTrafficTypes` moved into General Site
Info to match where the questionnaire asks it. Anchor ids and the `section-06` flow-list
special case in `sectionStatus` are unchanged, so no saved project or scroll target breaks.

No field was added, removed or renamed, and no gate or pricing input changed — this is
grouping and ordering only. Verified in the browser: both forms render the expected sections
in order with clean grid rows; `tsc`, `npm run build`, `check:arch` and 435 tests green.

**Shipped:** `src/components/questionnaire/QuestionnaireForm.tsx`,
`src/components/step1/ApplicationForm.tsx`, `src/lib/constants/sections.ts`,
`src/lib/constants/enums.ts`, `src/lib/questionnaire/pdfQuestionnaire.ts`,
`docs/SPECIFICATION.md`.

## 2026-09-14 — Parent/child questions read as one unit, on screen and in the PDF

An indent and a 2px rule read as decoration, not linkage — and they only existed on screen.
Two additions:

- **The whole family is tinted.** Parent *and* its revealed children now share one
  background block (`.fld:has(> .sub-questions)`), so they read as a single unit regardless
  of which grid column they land in. No JSX change — `:has()` derives it.
- **Parents advertise their follow-ups.** `FollowUpMarker` puts a small `+` on questions
  whose answer reveals more, so the expansion is anticipated rather than a surprise.
  It has to be explicit: when the parent is unanswered its children aren't in the DOM, so
  CSS can't infer it. Five parents marked.

**The PDF flattened the relationship entirely** — `pdfQuestionnaire.ts` printed
`row('WMS required')`, `row('WMS vendor')`, `row('WMS interface type')` at identical indent,
so the artifact the engineer actually reads lost the structure the form shows. `row()` gained
a `sub` flag that indents follow-ups; WMS vendor, WMS interface type and max ramp grade now
print indented. Indent only, no box-drawing glyph — those aren't WinAnsi-encodable.

Verified on a clean page load: unanswered → no tint, no children; answered → children nested
inside the parent and the family tinted. All five markers render before any answer is given.

**Shipped:** `src/components/SubQuestions.tsx`, `app/globals.css`,
`src/components/questionnaire/QuestionnaireForm.tsx`,
`src/components/step1/ApplicationForm.tsx`, `src/lib/questionnaire/pdfQuestionnaire.ts`.

## 2026-09-14 — Primary pick/drop wording; more sub-questions nested

**Pick/drop heights are now labelled "primary"** with guidance on *which* number to enter —
mirroring how throughput already says *"peak capacity, not average"*. They stand for many
moves, and for a HARD gate the safe single value is the **tallest drop in the movement being
sized for**, not the most common: a false pass gets quoted and then fails on site, while a
false fail is visible immediately. The help text names the escape hatch that already exists
— per-flow `liftHeightFt`, editable in Step 3 — so the intake captures one defensible number
and the apps engineer refines where it matters.

**Four more conditionals nested** under the question that reveals them (`SubQuestions`):
picking-from-racking → racking aisle width, temperature environment → min/max temperature,
TMH/Raymond relationship → dealership name, plus the two converted earlier. Remaining
un-converted conditionals (submission type, pallet subtype, transfer heights, hazard zone,
ramps) still use the old sibling-cell pattern.

**Shipped:** `src/components/step1/ApplicationForm.tsx`,
`src/components/questionnaire/QuestionnaireForm.tsx`.

## 2026-09-14 — Conditional sub-questions nest under the question that reveals them

Both forms emitted conditional follow-up fields as **sibling cells in the same grid**, so
they flowed wherever the grid had room rather than staying with their parent. In a
two-column grid a parent sitting in column 2 pushed its children onto the next row starting
at column 1 — directly beneath an unrelated question.

Concretely, in the questionnaire's §09: *"WMS vendor"*, *"WMS interface type"*, *"REST API
available?"* and *"Tagging / scan method"* rendered under **"Barcode scanning required?"**,
not under the WMS toggle that produced them. The same defect put Step 1's *"WMS Vendor /
System"* beside *"Other AGVs on Site?"*.

New shared **`src/components/SubQuestions.tsx`** renders children INSIDE the parent's
`.fld`, indented behind a left rule. Two structural wins: a child can no longer drift away
from its parent, and revealing one stops reflowing unrelated fields — only the parent's own
cell grows taller.

Converted the cases where a child was landing under an unrelated question:
- **Questionnaire** — WMS integration (4 children), existing AGV/AMR on site (2 children,
  which previously interleaved with the unrelated "Volume growth" and "Seasonality" fields).
- **Step 1** — WMS Required, Other AGVs on Site.

Verified at 1400px: the WMS children now sit directly beneath their own parent (same left
edge, 66px below), inputs 308px wide, and **zero** children fall under the barcode question.
The remaining ~18 conditionals still use the old pattern and can follow.

**Shipped:** `src/components/SubQuestions.tsx` (new), `app/globals.css`,
`src/components/questionnaire/QuestionnaireForm.tsx`,
`src/components/step1/ApplicationForm.tsx`.

## 2026-09-11 — Step 4 simplified: scoring and options merged into one card

Step 4 was three stacked cards, and the split was arbitrary: the quotation is the **output**,
while Options and Complexity are both **inputs that move it** — options add dollars, tiers
multiply them — with nothing showing which drove what.

`RomComplexityPanel.tsx` becomes **`RomPriceDrivers.tsx`**: one card, *"What's driving this
price"*, with **How it scored** (the two complexity axes, stacked) beside **Options** (the
adder checklist), and the per-vehicle tier overrides still in a disclosure underneath. The
standalone Options card is gone. Three cards → two.

The quotation is deliberately left untouched and carries no controls, so it stays clean
enough to screenshot or paste into a proposal.

Verified at 1600px: the two columns render 884px / 610px with near-identical heights (235 vs
234), and toggling an option from the merged card still updates the quotation's Adders
category and total (+$18,000, restoring cleanly on uncheck). Below 1000px the columns stack.

**Shipped:** `src/components/rom/RomPriceDrivers.tsx` (renamed from `RomComplexityPanel.tsx`),
`src/components/rom/RomFleetSellPrice.tsx`, `app/globals.css`, `docs/SPECIFICATION.md`.

## 2026-09-11 — Integration chip groups sit side by side instead of leaving dead rows

Follow-up: making `.span-4` a true full row (entry below) fixed the ragged backfill but
traded it for the opposite problem — Integration's two chip groups each owned a full
1314px row while their chips used only ~400–500px, leaving **61% and 69% dead space** above
a dense six-toggle row. Measured, not eyeballed.

New `.span-half` class takes half the row and tracks the column count at each breakpoint
(span 2 in a 4-column grid, span 3 in the 6-column ≥1400px grid, span 1 on phones). Both
Integration chip groups now use it, so Required Interlocks and Shared Traffic sit side by
side on one row.

Verified: at 1600px both groups render at exactly 650px with dead space down to 22%/38%; at
1200px both at 450px with the four pricing toggles forming one exact row below; at 375px
everything collapses to full-width single column. The horizontal overflow visible at phone
width is pre-existing `.app-shell` behaviour — no element inside §09 exceeds the viewport.

**Shipped:** `app/globals.css`, `src/components/step1/ApplicationForm.tsx`.

## 2026-09-11 — Step 1 layout: pick/drop count moved to Transfer; full-width fields fixed on wide screens

- **`pickDropLocationCount` moved from §09 Integration to §02 "How is it transferred?"**,
  where it belongs — it describes the flow's stops, alongside pick height and drop height.
- **`.span-4` now spans the whole row (`grid-column: 1 / -1`) instead of a literal four
  columns.** Above 1400px `.fld-grid-4` becomes a 6-column grid (and `.fld-grid-3` becomes
  4), so a "full width" chip group covered only part of the row and the following fields
  backfilled the gap — which is why Integration rendered ragged on a wide monitor, with
  Shared Traffic sharing a row with two toggles. Every one of the 14 `.span-4` usages
  across both forms means "this field owns its row", so the one-line fix corrects all of
  them; the class name is now historical and commented as such.
- **§09 reordered** so the four `*`-marked pricing toggles sit together in one row (WMS ·
  Barcode · Storage Tracking · AGV/AMR Experience), with the non-pricing "Other AGVs on
  Site?" and the two conditional vendor inputs trailing after.

Verified at 1600px: both chip groups span the full 1314px grid, and all six toggles render
at identical width (207px) on a single row. At 1200px the four pricing toggles form one
exact row.

**Shipped:** `app/globals.css`, `src/components/step1/ApplicationForm.tsx`.

## 2026-09-11 — No collapsed sections on Step 1; scoring inputs marked `*required`

- **Nothing on Step 1 starts collapsed.** `startCollapsed` is gone from all three remaining
  Tier 3 sections (10 Dealer & contact, 11 Timeline, 12 Notes), so the whole intake reads
  top to bottom with no disclosure triangles. The guard test in
  `src/lib/__tests__/sections.test.ts` now asserts this for **every** section, not just the
  two that hold pricing drivers.
- **Scoring inputs use the `*required` marker.** The `$` chip added earlier today is
  replaced by the same red `*` used for qualification-required fields, on all nine labels
  that feed a complexity point table. Legend on the Fleet Sizing & Economics tier band:
  *"* marks an input required for ROM pricing — leaving one blank scores it as 'simple' and
  widens the quoted range."* The now-unused `.pricing-tag` CSS was removed.

**Shipped:** `src/lib/constants/sections.ts`, `src/components/step1/ApplicationForm.tsx`,
`src/lib/__tests__/sections.test.ts`, `app/globals.css`.

## 2026-09-11 — Pricing inputs are marked on Step 1; the confidence count no longer over-reports

Two owner-reported problems with the confidence strip, plus the marker it was missing.

**1. The count over-reported — a form default was being read as an answer.**
`storage.ts`'s `defaultFields()` seeded **`wmsRequired: false` on every new project**, and
`ApplicationForm`'s `defaultValues` did the same (`?? false`). `pricingInputConfidence`
treats any non-`undefined` value as answered, so a brand-new project claimed a pricing input
was confirmed that nobody had touched — the strip read "1 of 7" (or more, alongside any
imported values) on a project with nothing filled in.
- `wmsRequired` is now tri-state everywhere — `undefined` in both `defaultFields()` and the
  form's `defaultValues`, matching `rampRequired`/`outdoorRequired`/`temperatureEnvironment`
  and the fields added earlier today.
- Its Yes/No toggle now tests `=== true` / `=== false`, so *unset* renders with neither
  button selected instead of falsely showing "No".
- Verified: a brand-new project now reads **0 of 7**.

**2. Nothing marked which fields actually drive the price.** Added a compact `$` marker
(`.pricing-tag`) to all nine intake labels that feed a complexity point table — facility
size, shared traffic, barcode scanning, storage tracking, AGV/AMR experience, pick/drop
locations, WMS, interlocks, ramps — with a legend on the Fleet Sizing & Economics tier band:
*"$ marks an input that moves the ROM price — leaving one blank widens the quoted range."*
It's deliberately distinct from `.req` (which marks a Step 2 qualification input), because
the consequence differs: a blank here doesn't fail a gate, it silently scores as "simple".
The five repeated *"Drives ROM pricing complexity — feeds Step 4"* help lines were removed
in favour of the marker.

**3. Sections still appearing collapsed** was not a code fault — the un-collapse fix from
the entry below was committed locally but never pushed, so it wasn't in the running build.

**Shipped:** `src/lib/storage.ts`, `src/components/step1/ApplicationForm.tsx`,
`app/globals.css`.

## 2026-09-11 — Nothing that moves a gate or a price is hidden behind a collapse

Follow-up to the field-exposure pass below: the fields existed, but five of them were
**invisible on load**. Sections 08 (Site details) and 09 (Integration) were Tier 3
"Proposal Details" — `startCollapsed: true` and badged **"Advanced · proposal only"**, with
a tier hint reading *"pricing fields arrive in a future revision"*.

All three claims were false. Between them those two sections hold the biggest pricing
drivers in the app: `facilitySizeSqFt` (+4), `sharedTrafficTypes` (+3 integration / +6
software), `wmsRequired` (+5), `pickDropLocationCount` (up to +5), `storageTrackingRequired`
(+3), `interlocks`/PLC (+3), `hasAgvExperience` (+2), `barcodeScanningRequired` (+2). An
engineer could quote a project having never seen them.

- **08 and 09 moved to Tier 2 (Fleet Sizing & Economics)** — expanded on load, no
  "not matched" badge. Pricing *is* economics.
- **The Proposal Details tier band moved below them**, and its hint now reads "Captured for
  the proposal PDF — does not affect any gate or price" — which is true of what remains
  there (10 Dealer & contact, 11 Timeline, 12 Notes).
- **New guard test** in `src/lib/__tests__/sections.test.ts` asserts 08/09 can never regress
  to `startCollapsed` or `notMatched`, so a future edit can't quietly re-hide them.

Verified on load without expanding anything: all 11 gate/pricing inputs visible; only 10,
11 and 12 remain collapsed.

**Rule:** an input that moves a gate or a price is Tier 1/2 and starts expanded. Tier 3 is
for fields no calculation reads.

**Shipped:** `src/lib/constants/sections.ts`, `src/components/step1/ApplicationForm.tsx`,
`src/lib/__tests__/sections.test.ts`.

## 2026-09-11 — Every gate and pricing input is now visible on Step 1

**Principle:** Step 1 must contain every field that moves a calculated output — gate, fleet
size, or price. The engineer owns the quote, so they must be able to fill or correct
anything that changes it. (The customer questionnaire keeps its extra sales/context fields;
the two forms are deliberately NOT mirrored — they have different jobs. Where both ask the
same thing they share one schema key.)

Audited `src/calc/gates.ts` and the complexity point tables against what
`ApplicationForm.tsx` actually renders. **Six inputs drove a gate or a price but had no
field in Step 1** — several had no field in *either* form, reachable only by hand-editing
JSON:

- **`pickHeightFt` / `dropHeightFt`** (§02 Transfer) — drive the lift & transfer **hard
  gate**. Previously settable only via hand-edited JSON, so the gate was effectively inert
  on most projects. Verified live: setting a 12 ft drop height correctly narrowed the
  sample from 6 compatible vehicles to 1 (only the CB18's 14.67 ft reach clears it).
- **`palletEntryType`** (§01 Load, first load block only — it's project-level) — drives the
  Pallet Entry soft gate.
- **`facilitySizeSqFt`** (§08 Site) — the single biggest integration pricing driver (+4 at
  500K+ sq ft), and questionnaire-only until now. A project arriving without a
  questionnaire could never confirm it, and unanswered scores as zero.
- **`sharedTrafficTypes`** (§09 Integration) — the largest *combined* pricing driver:
  pedestrians +1 and forklifts +2 on integration, other-vendor AGVs +6 on software.
- **`barcodeScanningRequired`** (§09 Integration) — software complexity +2, and one of the
  7 inputs the new confidence strip counts.

This also closes the "7 of 7 confirmed but never actually asked" hole: `facilitySizeSqFt`
and `barcodeScanningRequired` are both counted by `pricingInputConfidence`, so they were
scoreable-but-unanswerable from inside the app.

**Duplicate field pairs — narrower than the earlier audit suggested.**
`src/lib/questionnaire/questionnaireExport.ts` already reconciles both pairs on import
(`bastianRep || talRepName`, `desiredInstallDate || targetGoLiveDate`), so the canonical
keys were already correct. The real remaining bug was isolated to the app's own PDF:
`src/lib/pdfExport.ts` printed the questionnaire's raw copies, so an engineer's Step 1
install-date edit never reached the PDF, and the rep could appear twice under two names.
Both rows now resolve canonical-key-first, matching the import. No schema migration needed.

**Shipped:** `src/components/step1/ApplicationForm.tsx`, `src/lib/pdfExport.ts`,
`docs/SPECIFICATION.md`.

## 2026-09-11 — Unanswered pricing inputs widen the range instead of silently under-pricing

**The problem:** an unanswered complexity input scores ZERO points, which is
indistinguishable from *"this site is simple"* — so a thin intake quoted like the easiest
possible project, and the error always landed in the **under-pricing** direction. With
professional services spanning 1.0× → 3.0× across tiers, that's a $50K vs $150K swing on a
CB18-based fleet.

**The fix — price the uncertainty, don't hide it, and don't block the form.** Fields stay
optional (`ARCHITECTURE.md`: no required fields to advance); the consequence surfaces in
Step 4 where it's actionable, rather than as extra copy on the intake forms.

- **`pricingInputConfidence(project)`** (`src/lib/romComplexityFromProject.ts`) reports
  `answered / total` plus what's missing, across the **7 pricing inputs whose unanswered
  state is actually detectable**: WMS integration, storage tracking, barcode scanning,
  ramps, AGV/AMR experience, facility size, pick/drop locations. It deliberately
  **excludes** the array-valued scoring inputs (`sharedTrafficTypes`, `interlocks`,
  `unitLoadTypes`) — each defaults to `[]`, so empty is ambiguous between "answered: none
  apply" and "never asked", and counting them would report confident projects as
  incomplete.
- **`aggregateFleetSellPrice` widens the HIGH side only**, once per unknown, per new
  `unknownInputPenalty` in `content/pricing/global-assumptions.json` (placeholder: +5%
  each, capped at +60%). One-sided **by design** — an unknown can only mean MORE complexity
  than the zero-points default already assumed, never less, so the floor never moves.
  `bandHighPct` and `unknownInputCount` are returned on `FleetSellPriceTotal`.
- **The quotation says so tersely** — a compact confidence strip (*"3 of 7 pricing inputs
  confirmed. Unknowns price as 'simple', so the range widens. Missing on Step 1: …"*) plus
  a *"widened for N unknowns"* note on the budgetary range.
- **The Dashboard widens in step** — it reads the same resolver via
  `src/lib/fleetModel.ts`, so ROM CAPEX, Payback and TCO can't disagree with Step 4.

Sample fleet, verified end to end: 4 unknowns → `$2,310,000 – $3,725,000`; answering one
input (even answering *"no"*) → 3 unknowns → `$2,310,000 – $3,595,000`, with the total
unchanged at `$2,568,700`. Filling in the form tightens the range without moving the
midpoint unless the answer genuinely adds complexity.

**Removed as superseded:** the standalone "complexity may be understated" banner, and with
it `unresolvedComplexityGaps` (`src/lib/romComplexityFromProject.ts`) and `GAP_FIELDS`
(`src/calc/complexityInputs.ts`) — the confidence strip covers 7 inputs rather than 3 and
ties them to the range. `complexityInputs.ts`'s module note now explains the
zero-points-means-simple hazard directly.

**Shipped:** `src/content/pricing/global-assumptions.json`,
`src/lib/validations/pricingSchemas.ts`, `src/lib/romComplexityFromProject.ts`,
`src/calc/fleetSellPrice.ts`, `src/calc/complexityInputs.ts`, `src/lib/romSellPriceLine.ts`,
`src/components/rom/RomQuotation.tsx`, `src/components/rom/RomFleetSellPrice.tsx`,
`app/globals.css`, `docs/SPECIFICATION.md`, plus 4 new band-widening tests in
`src/calc/__tests__/fleetSellPrice.test.ts`.

## 2026-09-10 — Step 4 rebuilt as a quotation; complexity explained in plain English

**Step 4 now reads as a quotation, not a receipt** (owner request). `RomFleetSellPrice.tsx`
is now a thin orchestrator over three surfaces:

- **`src/components/rom/RomQuotation.tsx` (new)** — four priced categories, each a header
  row carrying its subtotal with sub-lines indented beneath:
  - **Hardware** — itemized per assigned vehicle type (`CB18 AGF × 4 — $750,000`).
  - **Software** — one fleet-wide line (the math still sums per vehicle type; only the
    presentation is consolidated).
  - **Professional services** — one fleet-wide line, rendered with a descriptive
    **"includes" list: Integration · Commissioning · Startup support · Project
    management**, plus a note when it's shared across a fleet-manager platform. Per owner
    decision these four are **descriptive scope on ONE dollar figure**, not four separately
    priced lines — no new pricing inputs were added, but that single number
    (`romInputs.baseIntegrationSellPrice`) is now nominally covering all four and must be
    sized accordingly when real pricing lands.
  - **Adders** — the selected options, itemized.
  Closed by **Total project investment**, then per-unit blended and the budgetary range.
- **Options** — the adder checklist, moved out of the total card into its own block.
- **`src/components/rom/RomComplexityPanel.tsx` (new)** — see below.

**Complexity is now one fleet-wide result in plain English, not the same list repeated per
chassis.** Both axes score from project-level answers plus total fleet size — nothing
vehicle-specific — so a mixed-chassis fleet was rendering the identical breakdown once per
vehicle type (three times in the sample project).
- `resolveFleetComplexityBaseline` (`src/lib/romSellPriceLine.ts`) returns that unfloored
  fleet-wide baseline.
- `src/lib/romComplexityLabels.ts` gained `tierName` (**Straightforward / Standard /
  Complex**, shown with the numeral: "Standard · 2 of 3") and `complexityDriverPhrase`
  (sentence-fragment phrasing, e.g. "an 11–20 unit fleet", "a customer new to AGVs") so an
  axis reads *"Driven by an 11–20 unit fleet, a 500K+ sq ft facility, and a customer new to
  AGVs. Priced at 1.8× the base rate."*
- Point math (score, thresholds, per-trigger points, not-triggered list) moved behind a
  **Show scoring detail** toggle. Per-vehicle tier controls moved behind an **Adjust tiers
  per vehicle** toggle, each axis keeping its own independent reason field. A vehicle that
  diverges from the baseline (its own floor, or an override) is called out by name.

**Removed:** `src/components/rom/VehicleSellPriceBlock.tsx` (superseded — it was the
per-chassis repetition), and with it `ReceiptRow`/`TierBreakdown` from
`RomSellPriceParts.tsx`, which now exports only `fullUsd`. Dead CSS for those components
was dropped from `app/globals.css` in the same pass.

**No pricing math changed** — every figure still comes from the same
`resolveAllRomSellPriceLines`/`resolveFleetSellPriceTotal` resolver the Dashboard and PPTX
export call, so the three surfaces still can't drift (sample project verified unchanged at
$2,568,700).

**Also updated:** `src/components/GuidedTour.tsx` (the `/step4` tour step targeted the
deleted `.rom-sp-vehicle-block`; now targets `.rom-quote` with copy matching the new
layout), `src/content/help.ts` (step4 help rewritten for the quotation), and the step 4
page intro (`app/projects/[id]/step4/page.tsx`).

## 2026-09-10 — Shared-platform Integration: billed line now picked by dollar amount, not tier

**Refinement of the same-day shared-integration rule below** — which line within a
platform group gets billed changed from "highest complexity tier" to "highest dollar
amount" (owner clarification: the goal is reflecting **total project cost**, not using tier
as a complexity proxy). Ties now break by tier instead of the reverse.
- `src/calc/fleetSellPrice.ts` — `aggregateFleetSellPrice`'s per-group `billed` selection:
  primary comparison is now `integrationSellTotal` (dollar amount); tier only breaks an
  exact-dollar tie.
- `src/calc/__tests__/fleetSellPrice.test.ts` — replaced the tier-priority test with one
  proving the highest-dollar line wins even when it scored a LOWER tier than a cheaper
  same-platform line, plus a new dollar-amount-tie-breaks-by-tier test.
- No change to the platform-grouping mechanism itself, `integrationByPlatform`'s shape, or
  the "once per platform group, never shared across groups" rule — only the tiebreak
  priority within a group.

## 2026-09-10 — Shared-platform Integration billing; vehicle data normalized to BlueBotics; Dashboard CAPEX now matches Step 4

**Integration is now charged once per shared fleet-manager platform, not once per vehicle
type (owner rule).** Previously every assigned vehicle type's own scored Integration cost
was summed into the fleet total independently, even when multiple vehicle types share the
same fleet-management software and only need ONE integration effort.
- `src/calc/fleetSellPrice.ts` — `aggregateFleetSellPrice` now groups lines by
  `fleetManagerPlatform`; each group is charged once, using its highest-integration-tier
  line's own dollar amount (ties broken by the higher amount) rather than summing every
  line in the group. Software is unaffected (still summed per vehicle type — software
  integration can differ by role even on a shared platform). New `FleetSellPriceLineInput`
  type (replaces the old minimal `{pricing, qty}` line shape) and
  `IntegrationPlatformCharge`/`integrationByPlatform` on `FleetSellPriceTotal` expose the
  per-platform billing detail.
- `src/lib/romSellPriceLine.ts` — `resolveFleetSellPriceTotal` supplies
  `fleetManagerPlatform` from `Vehicle.display.fleetSoftware` and `integrationTier` from
  each line's scored result.
- **UI transparency:** the Fleet total's Integration line (Step 4) is now a drill-down
  (`RomFleetSellPrice.tsx`) showing, per platform group, which vehicle's line is billed and
  which vehicles ride along free. A non-billed vehicle's own block
  (`VehicleSellPriceBlock.tsx`) shows an always-visible note: "Integration shared
  fleet-wide via `<billed vehicle>` (`<platform>`) — not billed separately for this vehicle
  type." Its own per-vehicle Subtotal still shows its own scored Integration figure
  (useful for comparison) even though that amount isn't separately added to the fleet
  total.
- 13 new/updated tests in `src/calc/__tests__/fleetSellPrice.test.ts` cover: same-platform
  fleets charge once, tier (not dollar amount) breaks ties for which line is "highest," and
  mixed-platform fleets pay once per distinct group.

**Vehicle data normalized — all 6 library vehicles now report `"BlueBotics ANT"`** as
`display.fleetSoftware` (owner correction): `8hbc40a.json` and `8tb50a.json` previously said
`"Toyota Fleet Manager"`; `ebase7.json` previously said `"BlueBotics FM"`. All three updated
to match `cb18`/`m10`/`ml2`'s existing `"BlueBotics ANT"` — with today's library, every
fleet's Integration is charged once fleet-wide regardless of how many vehicle types are
assigned, since they all share one platform.

**Dashboard's ROM CAPEX now matches Step 4's real total (owner-reported bug fix).** The
Dashboard's customer-facing "ROM CAPEX" (`src/calc/rom.ts`'s `romPricing`) was hardware-only
— Σ vehicle price range × qty — and never included Integration/Software/Adders, silently
understating the true sell price versus Step 4's internal engine (e.g. a sample fleet showed
$2.40M midpoint on the Dashboard vs. Step 4's real $2,568,700+ total, a ~7% gap in this
example, driven by both the missing Integration/Software/Adders AND the shared-integration
fix above).
- `src/lib/fleetModel.ts` (`computeFleetModel` — the single derivation point for the
  Dashboard, PPTX export, PDF export, and XLSX export) now reuses the SAME resolver Step 4
  uses (`resolveAllRomSellPriceLines`/`resolveFleetSellPriceTotal`) to compute
  `RomPricing.totalMin/totalMax/totalMid`, instead of `romPricing()`'s hardware-only sum.
  Falls back to the old hardware-only figures when no assigned vehicle has configured
  `romInputs` yet (nothing beyond hardware to price). `romPricing()` itself and
  `RomPricing.lines` (the per-vehicle-type hardware breakdown) are unchanged — only the
  fleet-wide totals are replaced.
- This single change propagates everywhere `pricing.totalMin/totalMax/totalMid` is read:
  the Dashboard's ROM CAPEX KPI, Payback, Net Benefit, Annual OPEX, TCO
  (`RomKpis.tsx`), the ROM Pricing card headline (`RomPricingTable.tsx` — gained a caption
  noting its per-vehicle-type rows stay hardware-only), and every PPTX
  chart/table/takeaway/content slide that reads `rom.pricing.*` (`src/lib/pptx/*`) — all
  automatically consistent with Step 4, can't drift.
- `src/calc/rom.ts` itself is untouched (stays pure, hardware-only `romPricing()` unchanged)
  — the substitution happens in `src/lib/fleetModel.ts`, which is allowed to depend on both
  `src/calc/rom.ts` and `src/lib/romSellPriceLine.ts` without breaking calc-purity or
  module-layering rules (`ARCHITECTURE.md` §3/§4).

**Shipped:** `src/calc/fleetSellPrice.ts`, `src/calc/__tests__/fleetSellPrice.test.ts`,
`src/lib/romSellPriceLine.ts`, `src/lib/fleetModel.ts`, `src/components/rom/RomFleetSellPrice.tsx`,
`src/components/rom/VehicleSellPriceBlock.tsx`, `src/components/rom/RomPricingTable.tsx`,
`app/globals.css`, `src/content/vehicles/8hbc40a.json`, `src/content/vehicles/8tb50a.json`,
`src/content/vehicles/ebase7.json`, `docs/SPECIFICATION.md`.

## 2026-09-10 — Fleet-total Hardware drill-down; complexity gap fields on the intake form

**Fleet total's Hardware line is now a drill-down** (`RomFleetSellPrice.tsx`, Step 4):
expanding it shows each assigned vehicle type's own hardware contribution (`ReceiptRow`,
same expand pattern used elsewhere) — e.g. a 3-vehicle-type fleet's $2,400,000 Hardware line
breaks into `CB18 AGF × 4 — $750,000`, `M10 Tunnel Type × 6 — $600,000`,
`8HBC40A × 5 — $1,050,000`. Answers "how do we deal with mixed fleets" without needing to
open every vehicle block — the split by type is visible at the fleet-total level.

**The three ROM-pricing "complexity gap" fields are now real, optional intake-form fields**
instead of permanently-undefined gaps:
- `storageTrackingRequired`, `hasAgvExperience` (booleans), `pickDropLocationCount`
  (integer) added to `projectSchema` (`src/lib/validations/schemas.ts`) — all optional,
  tri-state (unset / No / Yes) for the two booleans, matching the existing
  `rampRequired`/`outdoorRequired` pattern. **No required fields to advance** — this does
  NOT gate navigation (`ARCHITECTURE.md`); it only makes the fields answerable.
- New Step 1 §09 Integration inputs (`ApplicationForm.tsx`): "Storage Tracking Required?",
  "Customer Has AGV/AMR Experience?", "Pick/Drop Location Count" — each labeled "Drives ROM
  pricing complexity — feeds Step 4."
- `src/lib/romComplexityFromProject.ts` gained `unresolvedComplexityGaps(project)` —
  returns only the subset of `GAP_FIELDS` (`src/calc/complexityInputs.ts`) genuinely
  `undefined` on a given project (not merely defaulted for scoring). Replaces the old
  always-shown, static `GAP_FIELDS` banner in `RomFleetSellPrice.tsx`: the "complexity may
  be understated" flag now lists only what's actually still unanswered, in human-readable
  form (`src/lib/romComplexityLabels.ts` gained entries for the three field keys), and
  disappears entirely once an engineer answers all three.
- `src/calc/complexityInputs.ts` comments updated to reflect that these three fields are no
  longer structurally gap-only — `ComplexityAnswers`/`GAP_FIELDS`'s shape and scoring
  behavior are unchanged (calc layer stays pure; still needs a concrete false/0 default when
  unanswered).

**Shipped:** `src/lib/validations/schemas.ts`, `src/components/step1/ApplicationForm.tsx`,
`src/lib/romComplexityFromProject.ts`, `src/lib/romComplexityLabels.ts`,
`src/calc/complexityInputs.ts`, `src/components/rom/RomFleetSellPrice.tsx`,
`docs/SPECIFICATION.md`.

## 2026-09-10 — Concise step labels; ROM pricing leads with fleet total, drills down per vehicle

**Step labels shortened** in the top nav (`src/components/PersistentHeader.tsx`): `Intake
Form` → `Intake`, `Hardware Compatibility` → `Compatibility`, `Fleet Sizing` → `Sizing`,
`ROM Configuration` → `Pricing`. `Start` and `Dashboard` were already concise, unchanged.
Each step's page keeps its own fuller descriptive `<h1>` (e.g. Step 4's page still reads
"ROM Configuration") and richer titles in guided tours/in-app help — only the compact nav
tab label changed. `ARCHITECTURE.md` and `docs/SPECIFICATION.md`'s nav-steps strings updated
to match.

**ROM pricing now leads with the fleet total, not individual vehicles:**
- **Step 4 (Pricing):** `RomFleetSellPrice.tsx` reorders so the fleet-wide **TOTAL** section
  renders first, followed by a "Per-vehicle detail" label and one collapsed-by-default
  `VehicleSellPriceBlock` per assigned chassis. Each block is now a native `<details>` — its
  `<summary>` shows the vehicle name, qty, and Subtotal at a glance; expanding drills into
  that vehicle's own Integration/Software tier scoring and receipt math. No vehicle's detail
  is lost — it's one click away instead of always-expanded.
- **Step 5 (Dashboard) ROM pricing card:** `RomPricingTable.tsx` now shows a **Total ROM
  CAPEX** headline (range + planning midpoint) first, with the per-vehicle-type line-item
  table collapsed behind a `<details>` drill-down ("N vehicle types — click to expand").

**Shipped:** `src/components/PersistentHeader.tsx`, `src/components/rom/RomFleetSellPrice.tsx`,
`src/components/rom/VehicleSellPriceBlock.tsx`, `src/components/rom/RomPricingTable.tsx`,
`app/globals.css`, `ARCHITECTURE.md`, `docs/SPECIFICATION.md`. Purely a nav-label and
layout/disclosure change — no calc, schema, or pricing-math changes.

## 2026-09-09 — ROM Configuration split into its own step; adders double-counting fixed

The wizard is now 6 steps: `0 Start · 1 Intake Form · 2 Hardware Compatibility ·
3 Fleet Sizing · 4 ROM Configuration · 5 Dashboard`. The internal sell-price engine
(Hardware + Integration + Software + Adders) moved out of the Dashboard's bento grid into
its own dedicated step, and its UI now shows **every** engineer-assigned vehicle type at
once — one block per chassis — closed by a fleet-wide **TOTAL**, instead of a single
vehicle picked from a dropdown.

**Real bug fixed along the way:** `computeSellPriceRom` used to add the *entire* selected-
adders total onto *every* vehicle line independently — a 3-chassis fleet with one $18,000
adder checked would silently charge $54,000 (3×) instead of $18,000. This was invisible
under the old single-vehicle-picker UI (only one line was ever shown/summed at a time) and
became impossible to ignore the moment multiple vehicle types render together. Adders are
now computed exactly once, fleet-wide, by a new pure aggregator
(`src/calc/fleetSellPrice.ts`, `aggregateFleetSellPrice`) — `computeSellPriceRom` no longer
accepts `selectedAdderIds`/`adders` at all, and `RomPricingResult.sellTotal` was renamed to
`lineSubtotal` to make explicit that a per-vehicle figure never includes adders. The ROM
band (±10%/+25% placeholder) is applied once on the fleet aggregate rather than summed from
each vehicle's own rounded band, avoiding compounded rounding error.

**Shipped:**
- `src/calc/fleetSellPrice.ts` — `aggregateFleetSellPrice`, the fleet-wide totals.
- `src/lib/romSellPriceLine.ts` — `resolveRomSellPriceLine` drops its `selectedAdderIds`
  param; `RomSellPriceLine` gains a `vehicle` field; new `resolveFleetSellPriceTotal`
  wires a project's adders selection into the aggregator — the one function both the UI
  and the PPTX appendix call, so they can't drift.
- `src/components/rom/RomSellPriceParts.tsx` — `fullUsd`/`ReceiptRow`/`TierBreakdown`
  extracted from the deleted `RomSellPriceCell.tsx` for reuse.
- `src/components/rom/VehicleSellPriceBlock.tsx` — one chassis's complexity breakdowns +
  receipt, ending in a **Subtotal** (never "Total" — no adders per vehicle).
- `src/components/rom/RomFleetSellPrice.tsx` — the new page-level orchestrator: one block
  per assigned, priced chassis + the fleet-wide TOTAL section + the adders checklist.
  Replaces the deleted `src/components/rom/RomSellPriceCell.tsx`.
- `app/projects/[id]/step4/page.tsx` — new ROM Configuration page.
- `app/projects/[id]/step5/page.tsx` — the former `step4/page.tsx` (Dashboard), moved,
  `currentStep` 4→5.
- `src/components/PersistentHeader.tsx`, `src/components/GuidedTour.tsx`,
  `src/content/help.ts` — nav, both guided tours, and in-app help all updated for the
  6-step flow.
- `src/lib/pptx/romSellPrice.ts` / `src/lib/pptxTemplateExport.ts` — the PPTX appendix
  table drops its per-vehicle Adders column (adders aren't per-vehicle) in favor of one
  fleet-wide "Adders (fleet-wide)" row before the TOTAL row.
- `ARCHITECTURE.md`, `docs/SPECIFICATION.md`, `docs/WORKFLOW-GUIDE.md`,
  `docs/PPTX-TOKEN-CONTRACT.md` — all updated for the new step and the adders fix.

## 2026-09-09 — ROM sell-price: fleet-wide sell-price aggregator

Adds `aggregateFleetSellPrice` (`src/calc/fleetSellPrice.ts`), the piece the prior entry's
adders fix was deferring to. It sums every vehicle line's `hardwareSellTotal` /
`integrationSellTotal` / `softwareSellTotal` (from `computeSellPriceRom`'s `RomPricingResult`)
across the fleet, adds the project's selected adders exactly once (not per vehicle line),
and applies the ROM band a single time on that fleet-wide total rather than summing each
line's own rounded band — avoiding compounding rounding error across a multi-chassis fleet.
Pure aggregator, 9 new tests (`src/calc/__tests__/fleetSellPrice.test.ts`). Also fixed a
stale comment in `src/lib/validations/pricingSchemas.ts`'s adder-id-uniqueness refine that
still named `computeSellPriceRom`'s (removed) selection filter — now names
`aggregateFleetSellPrice`. `src/lib/romSellPriceLine.ts` and its downstream PPTX/UI
consumers are still not wired to this aggregator — that's a later task.

## 2026-09-09 — ROM sell-price: adders removed from per-vehicle calc (double-counting fix)

`computeSellPriceRom` was adding the *entire* selected-adders total onto *every* vehicle
line independently — a fleet of 3 vehicle types with a single $18,000 adder checked would
charge $54,000 (3x) instead of $18,000 once. Adders are a flat, project-level checklist
shared across the project's vehicles, not per-vehicle, so they must be summed exactly once
at the fleet level. `RomPricingInput` no longer takes `selectedAdderIds`/`adders`;
`RomPricingResult` no longer has `addersTotal`/`sellTotal` — replaced by `lineSubtotal`
(Hardware + Integration + Software only) and a band computed off it. Adders are added back
correctly, once, by a new fleet-level aggregator (`src/calc/fleetSellPrice.ts`, separate
task) — until that lands, `src/lib/romSellPriceLine.ts` and its downstream PPTX/UI
consumers (`src/lib/pptx/romSellPrice.ts`, `src/components/rom/RomSellPriceCell.tsx`) have
known tsc errors referencing the removed fields; not fixed in this change by design.

## 2026-09-09 — ROM sell-price: commissioning merged into Integration

Owner correction: commissioning and Integration are the same cost bucket, not two separate
line items. `romInputs.baseCommissioningPerUnit` is removed entirely (from the Zod schema,
`computeSellPriceRom`, and all 6 vehicle JSONs); its former per-unit value was folded into
each vehicle's `baseIntegrationSellPrice` (e.g. cb18: 45,000 + 5,000 commissioning → 50,000).
`Hardware` is now `vehicle price-range midpoint × qty` only — no commissioning add, no
complexity score. `Integration` is now the single line for all bring-up/install work,
still scored by complexity tier like everything else Integration covers. Placeholder
warning on each vehicle's `romInputs._placeholder` field now notes the fold explicitly.
Hand-checked qty-6 example, receipt UI copy, and all three test fixtures
(`sellPriceRom.test.ts`, `romSellPriceLine.test.ts`, `pptx/romSellPrice.test.ts`) updated
to match — no other pricing logic changed.

## 2026-09-09 — Internal ROM sell-price engine (Hardware + Integration + Software + Adders)

Additive feature, built after a Section-0 compatibility review that resolved several
mismatches between the original spec and the live codebase (see that review's findings
below — kept for future reference since they explain naming/scope decisions elsewhere in
the code).

**Compatibility review findings (before any code):**
- The new engine's name collided with the existing `src/calc/rom.ts` (`RomSummary`, the
  customer-facing CAPEX/OPEX/payback engine already wired into Step 4 + PPTX S25/S27/S28).
  **Decision (owner): keep them separate** — the new engine lives in
  `src/calc/sellPriceRom.ts` (`RomPricingResult`/`computeSellPriceRom`), not `rom.ts`.
- The app has Steps 0–4 only (no "Step 5") — the spec's "Step 5 ROM" maps to the existing
  Step 4 "ROM Dashboard".
- Vehicle JSON path is `src/content/vehicles/<id>.json` (flat files), not
  `content/vehicles/<id>/vehicle.json`; the library has **6** vehicles, not 8.
- The existing PPTX export is a **template-fill** pipeline (fills
  `public/templates/tal-rom-template.pptx` via PizZip/OOXML), not a from-scratch deck
  builder — no "QuickTron RCS deck" pattern exists anywhere in this repo.
  **Decision (owner): extend the existing template-fill appendix chain** rather than build
  a standalone deck (`src/lib/pptx/romSellPrice.ts`, one new appendix slide).
- A new internal PDF cutsheet route (`GET /api/cutsheet`) was **not built** — PDF export
  was deliberately retired from the main app in the 2026-07-21 W1 pre-launch cleanup
  (one-export-per-audience: PPTX/XLSX/JSON). **Decision (owner): no cutsheet** — the
  integration×fleet-size grid from the original spec's §2g is dropped, not relocated.
- `ComplexityAnswers` field mapping against the live questionnaire schema
  (`src/lib/validations/schemas.ts`): `wmsIntegrationRequired`←`wmsRequired`,
  `barcodeScanningRequired`←`barcodeScanningRequired`, `ramps`←`rampRequired`,
  `facilitySqFt`←`facilitySizeSqFt`, `trafficType`←`sharedTrafficTypes` (mapped
  'Pedestrians'/'Manual forklifts'/'Other AGVs'), `hasPlcInterlock`←
  `interlocks.includes('PLC Systems')` (feeds the software `automationInterface` trigger —
  there is no separate automation-interface count field), `customLoad`←
  `unitLoadTypes.includes('Other')` (best-effort proxy; no literal customLoad field).
  **Door/elevator counting and multi-site scoring were dropped by explicit owner decision**
  ("no doors, no site count") — no `doorCount`/`elevatorCount`/`siteCount` field exists or
  will be added; the corresponding point-table keys were removed entirely (not defaulted).
  Three fields remain real gaps with no schema field yet — `storageTrackingRequired`,
  `hasAgvExperience`, `pickDropLocationCount` — defaulted to false/0 with a visible
  "complexity may be understated" flag in the UI/PPTX, per the owner's instruction not to
  silently understate complexity.

**Shipped:**
- `src/calc/scoreTier.ts` — generic tier scorer (points → threshold → tier, then raised to
  a vehicle floor). One mechanism, two instances (integration/software point tables).
- `src/calc/complexityInputs.ts` — `ComplexityAnswers` + `buildIntegrationTriggers`/
  `buildSoftwareTriggers`, with `GAP_FIELDS` documenting the 3 fields above.
- `src/calc/sellPriceRom.ts` — `computeSellPriceRom`: Hardware (midpoint × qty; see the
  2026-09-09 commissioning-merge entry above), Integration/Software (base × tier multiplier),
  Adders (flat sum) → sell total → ROM band (rounded to the nearest `$5,000` placeholder
  increment).
- `src/lib/romPricingValidation.ts` / `src/lib/validations/pricingSchemas.ts` — Zod
  validation for `vehicle.romInputs` and the two content files (strictly-increasing
  multiplier maps, strictly-increasing thresholds, `romBand.low < 0 < romBand.high`);
  malformed content fails loudly, naming the offending field.
- `src/content/pricing/global-assumptions.json` / `adders.json` — placeholder dollar
  values and multipliers, tagged `_placeholder`/`_placeholderWarning` throughout.
- `src/content/vehicles/*.json` (all 6) — new `romInputs` block per vehicle (placeholder).
- `src/lib/validations/schemas.ts` — `romSellPriceSelectedAdderIds` (project-level,
  shared) and `romSellPriceOverrides` (per-vehicleId tier override + reason). Computed
  dollar amounts are never persisted, only the engineer's choices.
- Step 4 UI: `RomSellPriceCell.tsx` — a new additive bento cell ("Internal ROM — sell
  price") in `RomBento.tsx` with the two complexity breakdowns (tier/score/reasons/
  not-triggered/floor callout/override), the 4-line breakdown + per-unit + band, and the
  live adders checklist. Placeholder-pricing banner and the gap-fields flag always visible.
- PPTX: `src/lib/pptx/romSellPrice.ts` — a 7th appendix slide (`APPENDIX — ROM SELL
  PRICE`), cloned only when at least one assigned chassis has configured pricing.
- Verified end-to-end in-browser against the bundled Company A sample project (CB18 ×4,
  M10 ×6, 8HBC40A ×5): live tier scoring, adder toggling + persistence to
  `localStorage`, and a full PPTX export all confirmed working with no thrown errors.

**Post-implementation code review (2 independent multi-agent passes) found and fixed 6 real bugs:**
- **Tier overrides now respect the vehicle floor.** An engineer's manual tier override was
  substituted with no re-clamp — a vehicle with `integrationFloor: 3` could be overridden
  down to Tier 1, silently undercutting the sell price by up to 3× with no warning. Fixed via
  `scoreTier.ts`'s new `clampToFloor()`, applied in `romSellPriceLine.ts`'s `withOverride()`.
- **Integration and Software overrides now have independent reasons.** Both axes shared one
  `overrideReason` field in `romSellPriceOverrides`, so saving the second override silently
  discarded the first. Schema split into `integrationOverrideReason`/`softwareOverrideReason`.
- **Fixed fleet-size complexity scoring: total program size, not per-line qty.** The
  `fleetBand6to10/11to20/21plus` driver was scored against a single vehicle group's own
  `fleetSold`, so a 15-unit fleet split 4/6/5 across 3 chassis never crossed the 11-unit
  threshold on any line. Now scored against `FleetSummary.totalFleetSold`
  (`buildIntegrationTriggers(answers, totalFleetSize)` in `complexityInputs.ts`).
- **Fixed stale ROM state leaking across project navigation.** `RomSellPriceCell`'s
  `selectedAdderIds`/`overrides` were seeded via `useState` only at mount, with no remount
  guard — Next.js App Router reuses the component across client-side `/projects/[id]/step4`
  navigation, so switching projects without a full reload could write project A's leftover
  selections onto project B. Fixed with `key={project.id}` on the cell in `RomBento.tsx`.
- **Extracted `src/lib/romSellPriceLine.ts`** as the single scoring/pricing resolver shared by
  the Step 4 UI and the PPTX appendix — they previously each re-implemented the same
  trigger→score→override→price pipeline independently and had already drifted on missing-
  `romInputs` handling.
- Hardened `addersConfigSchema` to reject duplicate adder ids (would otherwise double-count
  silently via `computeSellPriceRom`'s Set-based selection filter).
- Simplification cleanup: `scoreTier.ts` collapsed to boolean-only triggers (dropped an unused
  numeric-multiplier branch), `complexityInputs.ts`'s three band functions consolidated into
  one generic `band()` helper, `pricingContent.ts`'s two loaders consolidated into one generic
  `loadPricingContent<T>()`, dropped a dead `romInputs` field and a gratuitous re-export alias.

**Known, deliberately-not-fixed:**
- `TierBreakdown`'s `React.memo` doesn't fully isolate the two axes (their callback props are
  still recreated per render) — skipped after confirming the naive `useCallback` fix didn't
  actually achieve independence either (callback identity still depended on `overrides` state)
  and the absolute cost is negligible at this UI's scale (≤2 panels, a handful of vehicles).
- **Open architecture question for the owner:** `romInputs`' per-line dollar fields
  (`baseIntegrationSellPrice`, `baseSoftwareSellPrice`) are single values, not `minUsd`/
  `maxUsd` ranges — in tension with ARCHITECTURE.md's "Price is a range,
  never a single value" rule. This mirrors the original design spec exactly (single base price
  × tier multiplier, banded only at the final total via `romBand.low/high`); not changed
  unilaterally since it would materially deviate from the given spec.

### End-to-end review fixes (2026-08-16)
- C1: `bufferPct` default aligned to `DEFAULT_BUFFER_PCT` (0.25 = 80% utilization)
  in `storage.ts` and `useFleetData.ts` (was 0.10 = 91%, inconsistent with calc engine)
- C3: Questionnaire resolver changed from `projectSchema` to `partialProjectSchema` —
  blank optional fields no longer block PDF export
- L2: `fleetModel.ts` numberOfOperators uses `??` not `||` — explicit zero operators
  (fully automated line) no longer silently overridden by derived value
- L3: Questionnaire thruMode restores to 'flows' when draft has saved flow rows
- L5: Pallet subtype autofill now sets loadHeightIn (5.7 in) alongside L×W
- U2: Questionnaire 'submitted' banner resets on any field edit
- U3: PDF questionnaire transfer type prints human label not raw enum value

### Questionnaire pallet fields (2026-08-14)
- Replaced `palletEntryType` select (stringer/block/not_sure) with
  `palletHasStringer: z.boolean().optional()` — simple Yes/No toggle.
- Removed "Affects vehicle compatibility" help text from pallet section.

### Questionnaire §03/§04 field updates (2026-08-14)
- Dwell time: added `dwellTimeSec` field (seconds); `dwellTimeMin` kept as legacy
  back-compat field. PDF falls back to `dwellTimeMin` for old exports.
- Added `palletHasBottomBoard: z.boolean().optional()` — Yes/No toggle in pallet section.
- Added `palletMaterial: z.string().optional()` — Wooden / Plastic / Metal / Cardboard select.

### Load type cleanup (2026-08-14)
- Removed 'IBC' and 'Coil' from `TYPICAL_UNIT_TYPES` enum and `LOAD_TYPE_IMAGE_SLUG`.
- Removed 'IBC' from cb18.json `payloadTypes` (no longer a selectable load type).
- Questionnaire project name placeholder and help.ts example updated to remove 'Acme' branding.

### Questionnaire pick/drop context expansion (2026-08-11)
- PICK_DROP options: added 'Gravity flow rack', 'Lift table', 'Custom'
  (replacing 'Other'); 'Custom' shows a conditional description text field.
- Schema: added `pickContextCustom` and `dropContextCustom` (string, optional)
  for Custom pick/drop descriptions.
- PDF: Custom contexts print as "Custom — <description>".
- Downstream: informational only; no gate calc changes.

### Questionnaire minor fixes (2026-08-11)
- `wmsRequired`: changed from `z.boolean().default(false)` to `.optional()` so
  the WMS integration toggle starts blank (unanswered) instead of pre-selecting No.
- §05 dust/moisture chip label: "Dust / moisture (select all that apply)" →
  "Environment variables".

### Questionnaire field updates (2026-08-11)
- §05 Dust/moisture: changed from single-select dropdown to multi-select chips
  (`dustMoisture` schema changed to `string[]`; legacy string values auto-coerced
  via `z.preprocess`; sample fixtures updated).
- §12 "Any existing automation on site?" → renamed to "Existing AGV / AMR on site?"
- §11 TAL / Toyota: added "Existing Toyota or Raymond dealership partnership?"
  Yes/No toggle (`toyotaRaymondPartnership: boolean`) with conditional "Which dealer?"
  text field (`toyotaRaymondDealer: string`). PDF updated for all three changes.

### Questionnaire imperial ↔ metric unit toggle (2026-08-10)
- `useQUnit` hook (`src/lib/questionnaire/useQUnit.ts`): persists chosen unit to
  `tal:q-unit` localStorage key; conversion helpers for lbs↔kg, in↔cm, ft↔m,
  sq ft↔m², °F↔°C exported alongside.
- `UnitInput` component: Controller-based input that converts storage (always imperial)
  to display on render and converts back on change — storage never changes unit.
- Imperial/Metric segmented toggle added to questionnaire page header (`.q-page-header`).
- All measured inputs now unit-aware: weight (lbs/kg), load dimensions (in/cm), heights
  (ft/m), aisle widths (ft/m), ramp length (ft/m), temperatures (°F/°C), facility size
  (sq ft/m²), average distance (ft/m). Labels update dynamically.
- `exportQuestionnairePdf` / `downloadQuestionnairePdf`: accept optional `unitSystem`
  param; all measured rows print in the user's chosen unit (converted at render time;
  storage stays imperial).
- CSS: `.q-page-header` flex layout + `.q-unit-toggle` shorthand added to globals.css.

### Questionnaire UX feedback round 1c (2026-08-10)
- Vehicle JSONs: no payload-type changes (reverted experimental pallet-name expansion;
  all vehicles retain "Standard Pallet" as the canonical pallet payload type).
- `PALLET_SUBTYPES` exported from `enums.ts` (shared with Step 1 ApplicationForm).
- Questionnaire §03: pallet subtype selector (GMA/Euro/CHEP/Custom) appears when
  Standard Pallet is selected; stored in `palletBottomBoard`; prints in PDF.

### Questionnaire UX feedback round 1b (2026-08-10)
- `chargingStrategyPreference`: replaced experimental floor_contact/inductive options with
  the correct three choices — `plug_in` (Plug in), `opportunity` (Opportunity charging),
  `hydrogen` (Hydrogen refueling). Legacy values kept as tail entries for back-compat.

### Questionnaire UX feedback round 1 (2026-08-10)
- `chargingStrategyPreference`: expanded enum — added `floor_contact` (floor contact /
  pantograph) and `inductive` (wireless). Old `opportunity` value kept as tail entry so
  existing exports still parse. Informational only; not used in fleet calc.
- `LoadTypePicker`: new visual card grid replaces text chips for `unitLoadTypes` (§03).
  Images activate by dropping PNG at `public/images/load-types/<slug>.png`; degrades to
  blank card when image absent.

### Questionnaire update (2026-08-10 — session 3)
- `projectSchema`: added `budgetMin` / `budgetMax` (number ≥ 0, optional) — replaces free-text
  `budgetRange` (kept as legacy field for backward compat with old exports).
- `projectSchema`: added `pickingFromRacking` (boolean, optional) — gates racking aisle width
  display in §05; informational only (not a vehicle gate).
- Questionnaire §05: ramp section always visible (removed outdoor gate); grade/length fields
  conditional on `rampRequired = true`; racking aisle conditional on `pickingFromRacking`.
- Questionnaire §10: budget replaced with two $ amount inputs (low / high).
- Questionnaire title h1: shows "Company — Project Name" when both are set.
- PDF export: all fields always print; unanswered fields show "—" (no silent omissions).

### Questionnaire update (2026-08-07 — session 2)
- `projectSchema`: added `roiTargetYears` (int 1–20, optional) — customer's target payback
  period; informational for ROM framing, not used in fleet calc.
- Questionnaire §01 renamed to "General Info"; added Project Name and ROI Target (yrs) inputs.
- PDF export §03 Opportunity Overview: prints ROI target when set.

### Questionnaire change log (2026-08-07)
- Added ~20 questionnaire intake fields to `projectSchema` (submitter routing, multi
  load types, aisle split, shared traffic, VNA guidance, WMS/hazard/barcode controls,
  current-state). All optional/informational — ignored by gates and calc. Added optional
  per-flow `distanceType` to `flowSchema` (intake only; Step 3 sizing unchanged).
- Questionnaire UI: §01 submitter routing (required), §03 multi-select load types, §04
  dwell/charging/lift fields, §05 aisle split + shared traffic + VNA guidance + ramps +
  temp-range gating, §06 CAD single home, §07 per-flow distance type, §09 hazard/barcode/
  WMS cluster, §12 existing-automation toggle + headcount; status-bar "Required" marker;
  dual PDF + JSON export. Backend items (file upload, auto-email, signed URLs) intentionally
  deferred. See docs/questionnaire-interop.md.

## 2026-07-22 — Distance unified to one-way across all entry paths (right-sizing fix)

- The Step 3 flow table/sheet displayed & accepted ROUND-TRIP distance (×2 in / ÷2 store) while
  Step 1 flows and the paste importer used ONE-WAY — the same flow's distance meant different
  things on different screens, and pasting a round-trip number silently oversized that flow.
- Unified to **one-way everywhere** (owner decision): removed the ×2/÷2 from FlowRow + FlowSheet,
  relabeled Step 3 column/tooltip + FlowSheet + paste panel + Step 1 §06 to "one-way". Storage
  (already one-way) and the calc (doubles internally for loaded-out/empty-back) are UNCHANGED, so
  **no existing quote's fleet number changes** — only Step 3's shown distance now equals the
  one-way leg. The customer questionnaire keeps its one-way/round-trip toggle (normalizes to
  one-way on import). `distanceType` legacy-import halving is untouched.

## 2026-07-22 — Sizing regression: authoritative legacy workbook codified (supersedes hand-rule)

- `src/calc/legacySizing.ts` REWRITTEN as a faithful port of the real "Example Fleet
  Calcs.xlsx" (reverse-engineered): ft→m, the >100 m ×1.2 speed bump, +20% travel allowance,
  per-vehicle transfer (CB18 75 s / ML2 13.25 s workbook-default config, M10 30 / 8TB 40 /
  8HB 25), per-mission ceilings, the schedule-keyed charging table (1×8=0, 2×8=+15%, 3×=+30%),
  20% buffer, single final ceiling. Unit-verified against the workbook's own cells (example
  row = 1.073 veh). 8TB50A→"Tugger (4540kg)", 8HBC40A→"Pallet Truck (2725kg)" (owner-confirmed).
- Census harness rewritten to END-TO-END: each model computes its own demand from the same
  physical scenario (app one-way = ½ legacy roundtrip); app route layout SWEPT (low/med/high)
  vs the route-agnostic legacy point. 5 vehicles × 4 schedules × 50 systems × 3 layouts = 3,000
  comparisons → docs/analysis/sizing-regression.md.
- **Headline finding: route-layout (effective-speed) choice DOMINATES the divergence**, not
  sizing policy. Legacy avg speed sits between the app's low and medium layouts → app @ high
  quotes ~10 fewer (median), app @ low ~21 more, app @ medium ≈ parity (median Δ −1). Slow
  vehicles (M10) swing hardest. Actionable: calibrate route-layout guidance to the legacy's
  implied average speed. Supersedes the 2026-07-21 hand-rule baseline (that placeholder's
  charging model was materially wrong vs the real schedule-keyed table).

## 2026-07-22 — Security + resilience hardening (pre-enterprise)

- **`xlsx` moved off the CVE-carrying npm build (0.18.5 → SheetJS-supported 0.20.3).** npm's
  `xlsx@0.18.5` is frozen/unmaintained and carries CVE-2023-30533 (prototype pollution) +
  CVE-2024-22363 (ReDoS); both are cleared in 0.20.3. Practical exposure here was low (the
  app only WRITES xlsx — no untrusted-workbook parsing), but SCA scanners flag it and would
  block an enterprise launch. **Reproducibility note:** the package now resolves from
  `https://cdn.sheetjs.com/...` (SheetJS no longer publishes to npm). Enterprise CI/registries
  must allow that CDN OR mirror the tarball into the internal registry.
- **Global error boundary** (`app/global-error.tsx`) — branded recovery UI on any uncaught
  error; explains autosave-is-local; never renders `error.message`.
- **Centralized client error reporting** (`src/lib/notify.ts`) — `captureError` (private:
  console + telemetry sink) + `reportError` (adds a SAFE user message). Four `alert(err.message)`
  leak sites (exports, project-create) routed through it. App Insights plugs into the
  `setErrorReporter` seam later (no hosting decision required now).
- **`engines: node >=20`** pinned so a wrong Azure App Service Node runtime fails fast.
- Reviewed-not-actioned: 7 `sharp`/`libvips` transitive advisories (Next image optimizer) —
  Next-managed, `audit fix --force` would bump Next major; left for a Next upgrade.

## 2026-07-21 — Azure/Entra enterprise risk register

- `docs/DEPLOYMENT-AZURE.md` — hosting/SSO/durability/scale risk register + ranked hardening
  backlog, grounded in the app's actual architecture. Headline findings: recommend
  App Service + Easy Auth (not SWA — middleware gap); **VDI/non-persistent profiles wiping
  localStorage is the top launch blocker** (elevates the parked backup feature); scale is a
  non-issue (client-side app); add App Insights + key Google Places for the questionnaire.

## 2026-07-21 — Sizing regression harness (old Excel vs app v3)

- `src/calc/legacySizing.ts` — codified legacy hand rule (÷0.75 flat charge adder, ×1.20
  buffer, per-stage ceilings) as a pure module; unit-tested. Placeholder until the owner's
  workbook replaces the body (interface stays).
- `src/calc/__tests__/sizingRegression.manual.test.ts` — env-gated census (RUN_REGRESSION=1),
  excluded from the normal suite. Generates 3,600 seeded small/medium/large systems (many
  flows each) across 6 vehicles × 4 schedules, runs BOTH models on identical `groupRaw`,
  writes `docs/analysis/sizing-regression.{csv,md}` (stratified stats + Wilcoxon + exemplars).
- First run (hand-rule baseline): app quotes fewer in 76% of systems (mean Δ −2.0), most on
  single-shift schedules and large fleets — the legacy flat 3:1 adder over-quotes where the
  app credits free off-shift charging. E7 is the lone reverse case (slow charger). Report
  committed; the 3,600-row CSV is gitignored (deterministic from the seed).

## 2026-07-21 — Export surface: one format per audience (PDF retired from main app)

- Main-app exports reduced to three, labeled by audience: **Customer deck (.pptx)** ·
  **Internal model (.xlsx)** · **Save revision (.json)**. Applied consistently across all
  three surfaces (`PersistentHeader` menu, `ExportActions`, `RomExportBar` — the latter
  gained the missing XLSX for parity).
- Main-app **PDF export removed**; the dead DOM wrapper `downloadProjectPdf` (+ its
  `filename`/`triggerDownload` helpers) deleted. `exportProjectPdf`/`projectJsonBlob`
  kept as the pure builders behind the Step-00 **PDF import** round-trip and its tests.
  Questionnaire PDF export (separate `pdfQuestionnaire.ts`) and Step-00 PDF import both
  untouched.
- Walkthrough Export-stop copy updated to the audience framing.
- NOTE: `ExportActions` and `RomExportBar` both render on Step 4 (pre-existing redundancy)
  — flagged for a future consolidation, not changed here.

## 2026-07-20 — Vehicle certifications corrected (owner-confirmed)

- All six vehicles now declare `ANSI B56.5` + `VDA 5050`; only the Oppent E7 additionally
  holds `ISO 3691-4`. Previous data over-claimed ISO on every vehicle (and RIA on ML2).
- Company A sample now requires `ANSI B56.5` + `VDA 5050` (its old ISO requirement would
  have YELLOW-flagged every non-Oppent vehicle under the corrected data).
- Traffic-light snapshot re-baselined: 5 verdict flips, all on the `certifications` soft
  gate in scenarios requiring ISO 3691-4 — correct under the new truth.

## 2026-07-20 — Whole-app review + simplify pass (correctness, dedup, structure)

- **Qualification bug fixed:** `appRequirementsFromProject` forced unanswered Operating
  Environment to `false` ("Indoor — compatible"), so the outdoor gate never SKIPPED and
  INCOMPLETE was suppressed for new projects. Tri-state restored (ARCHITECTURE §3);
  `romAnalytics.test.ts` expectation corrected with it.
- **Demand math single-sourced:** `FleetGroup` gains `demandEnergy` / `demandRotation`
  (computed once in `fleetSummary`); `derivation.ts`, `BufferPipeline`, and `FleetMath`
  now read the fields instead of re-deriving the arithmetic (was 4 sites).
- **ROM duty chart:** aggregate availability is now fleet-weighted (`Σ a·fleetSold / Σ
  fleetSold`) instead of a per-type simple average.
- **Stale v2 copy:** Step 4 fleet-KPI popover formula/note updated to the v3
  max-of-constraints story ("×headroom", energy never buffered).
- **UI robustness:** Step 3 page now subscribes to same-tab storage mutations (header
  Undo/Cmd+Z previously looked like a no-op on that page); FlowsTable fit-to-width
  re-attaches when the viewport widens from narrow (rotation left it unscaled);
  GuidedTour's cross-page resume timer is cleared on unmount.
- **Reuse:** compact-USD formatter consolidated into `vehicleDisplay.money` (canonical,
  whole-dollar tail); `RomKpis.usd` delegates, `pdfExport`'s local copy removed.
- **Structure:** executed implementation plans moved to `docs/superpowers/plans/archive/`
  (the two active 2026-07-18 plans stay); `samples/michelin-questionnaire.json` moved to
  `src/content/samples/` (single sample home; test + docs paths updated); ARCHITECTURE §5
  folder map corrected (five step pages 0–4, `proxy.ts` documented as the LIVE Next-16
  questionnaire-only middleware, mobile/pptx/scripts/samples added).
- Reviewed-and-left: `consecutiveOperatingDays` circular wrap (correct for weekly
  schedules), derivation Tier-2 `⌈raw÷A⌉` (the spec'd reported stage), Escape-key overlap
  between the guide and popovers (niche; sample is one click to recreate).

## 2026-07-19 — fix(vehicles): ML2 + E7 pin-tow reachable via tow-cart; transfer-type alignment test

- **Owner-confirmed: ML2, M10, and E7 all pin-tow carts.** The `tow_cart` transfer gate reads
  only `vehicle.towsCarts` (never the method list), so ML2 — which declared a "Pin" method but
  no `towsCarts` flag — was silently unreachable as a tugger, and E7 lacked pin-tow entirely.
  Fixed in data: `ml2.json` gains `towsCarts: true` + `cartPayloads: ["Tote","Cart"]`;
  `ebase7.json` gains a Pin transfer method (5/5 s placeholder times) + `towsCarts: true` +
  `cartPayloads: ["Tote","Cart"]`. M10 unchanged ([cutsheet]: 30 mm retractable pin, 2,200 lb).
  All ML2/E7 additions marked `[estimate]` in VEHICLE-DATA-PROVENANCE.md pending cutsheets.
- **Follow-up (same day):** `"Cart"` added to ML2 and E7 `payloadTypes` — the pin is an
  accessory to these vehicles, so a towed cart is itself a payload (owner direction).
  Cart loads now qualify directly as well as via the tow path. Snapshot re-baselined
  (payload display strings only; no verdict changes).
- **New `src/calc/__tests__/transferTypeAlignment.test.ts`** locks the correlation: (a) every
  Step 1 transfer type is satisfiable by ≥1 vehicle, (b) any vehicle with a Pin / Powered
  Conveyor Cart method must declare `towsCarts` (the exact ML2 drift), (c) `towsCarts` vehicles
  must declare `cartPayloads`, (d) functional: ml2/m10/ebase7 pass the transfer + payload gates
  for a tow-cart Tote application. Traffic-light snapshot re-baselined (display strings only —
  E7's method list now shows "Lift, Conveyor, Pin"; no verdict changes in snapshot coverage).

## 2026-07-19 — fix(tour+sample): inset unclippable highlight, 8 ft transfer (CB18-safe), walkthrough covers ROM operational sections

- **Fix 1 — inset highlight ring:** `.tour-highlight` in `app/globals.css` replaced `outline`/`outline-offset`/`border-radius` with `box-shadow: inset 0 0 0 2px var(--accent)`. The inset shadow renders fully inside the element on all four sides regardless of any ancestor `overflow: hidden` (`.form-section` clips outlines; the inset ring is unclippable).
- **Fix 2 — sample heights 15 ft → 8 ft:** `src/content/samples/company-a-project.json` `transferHeightFt` changed from 15 to 8; both CB18 flows (`f_ca1`, `f_ca2`) `liftHeightFt` changed from 15 to 8. 8 ft is well inside the CB18's 14.67 ft max reach so the vehicle now correctly qualifies GREEN. `projectNotes` updated to reflect the 8 ft rationale. Walkthrough copy in `GuidedTour.tsx` step updated: title "Forklift to 8 ft", body explains the 14.7 ft clearance. `sampleProject.test.ts` assertion updated to expect 8.
- **Fix 3 — walkthrough covers ROM operational sections:** `SAMPLE_RFQ_GUIDE` in `GuidedTour.tsx` gains 4 new steps between the KPI band and the "Your turn" finale (guide total: 13 steps). Selectors: `.rom-drivers-collapse > summary` (Drivers & scenario panel), `#rom-fleet-math .rom2-cell-head` (fleet math), `#rom-assumptions .rom2-cell-head` (assumptions), `.rom-card-export` (export bar). Two stable IDs added to `RomBento.tsx`: `cellId="rom-fleet-math"` on the "How the fleet is calculated" Cell, `cellId="rom-assumptions"` on the Assumptions Cell; `Cell` component extended with optional `cellId?: string` prop forwarded as `id` on the `<section>`.

## 2026-07-19 — fix(sample+tour): Company A generic sample, scrimless active-section highlight, fits-in-window entry, wipe-sample finish

- **Fix A — entry fits in viewport:** `.step0-fill .entry-grid` no longer uses `grid-auto-rows: minmax(380px,1fr)` that pushed the sample pill below the fold at 1440×800. Cards reduced to `min-height: 280px` and `padding: 32px 32px 28px`; icon shrunk to 56px with 16px margin; CTA margin trimmed to 20px. PROJECT DETAILS bar + both cards + sample pill now visible without scrolling at 800px viewport height.
- **Fix B — walkthrough ends with wipe-and-start action:** `Guide` type gains optional `finishLabel` and `finishAction: 'discardSampleAndStart'`. On the last step, the primary button shows `finishLabel` (else `'Get started'`). When clicked with the action, the engine calls `deleteProject(sampleProjectId)` then `findOrCreateEntryProject()` and navigates to `/step0`. A new 9th step ("Your turn") warns the user before the wipe fires; button label is `'Start your application'`. `projectId` is threaded through `sessionStorage['tal:guideState']` and the `GUIDE_EVENT` detail so the engine always knows which project to delete.
- **Fix C — scrimless active-section highlight:** `.tour-scrim` removed entirely from the render and the CSS. `.tour-root` is now `pointer-events: none` (page fully interactive); `.tour-card` restores `pointer-events: auto`. `.tour-highlight` redesigned as `outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 8px; background: color-mix(in srgb, var(--accent) 6%, transparent)` — no z-index hacks. Card docked **bottom-right** (`right: 24px; bottom: 24px`) on all screens; `.is-centered` class kept in markup but carries no style delta (single consistent position).
- **Fix D — Company A generic DC sample:** `src/content/samples/toyota-project.json` deleted; replaced by `src/content/samples/company-a-project.json` — projectName "Sample — Company A Distribution Center", customerName "Company A", facilityLocation "Distribution Center — Anytown, USA"; GMA 48×40 pallet at 1,800 lbs (`palletSubtype: "GMA (48×40)"`, `loadWidthIn: 40`); flow groups renamed Receiving & Putaway / Replenishment / Outbound with generic DC origins/destinations (Receiving Dock → Reserve Racking / Reserve Racking → Forward Pick / Forward Pick → Pack Line 1 & 2 / Pack Out → Staging / Staging → Shipping Dock). All walkthrough copy in `GuidedTour.tsx` updated (no Toyota/automotive/lineside references). Step 0 pill updated to "Company A (guided)". Test file `sampleProject.test.ts` updated (filename, describe block, group names, new GMA dimension assertion). Toyota logo/branding of the app itself untouched.

## 2026-07-19 — fix(tour): scrollable non-blocking walkthrough, compact header targets, sample pill sizing

- **Defect 1 — scroll lock removed:** `GuidedTour.tsx` no longer sets `document.body.style.overflow = 'hidden'`; the walkthrough is fully scrollable while the guide card floats.
- **Defect 1 — scrim non-blocking:** `.tour-scrim` changed from `pointer-events: all` to `pointer-events: none` — the user can scroll and click the page during the tour. The card itself keeps pointer events.
- **Defect 1 — no aria-modal:** `aria-modal="true"` removed from the root div; `role="dialog"` + `aria-label` moved to the card element only (it is no longer a modal).
- **Defect 1 — smooth center scroll:** `applyHighlight` now calls `scrollIntoView({ block: 'center', behavior: 'smooth' })` so highlighted targets land mid-viewport.
- **Defect 2 — sample pill sizing:** `.entry-sample-link` gains `align-self: center; width: fit-content` — fixes stretch caused by the entry-grid's implicit `align-items: stretch` on the third grid row.
- **Defect 3 — compact highlight targets:** `sample-rfq` guide steps retargeted from full section wrappers to `#section-01 .form-section-header`, `#section-02 .form-section-header`, `#section-05 .form-section-header`, `#engine-raw .form-section-header`, `#engine-charging .form-section-header`, and `.page-header` (Step 2 title bar). Step 4 `.rom2-kpiband` unchanged.
- SPECIFICATION.md tour section updated to reflect scroll-free, non-blocking, compact-target behavior.

## 2026-07-19 — feat(sample): Toyota Motors worked-RFQ sample + guided walkthrough; visible entry

- Replaced Michelin Greenville sample with a fully-populated **Toyota Motor Mfg, Georgetown KY**
  scenario (`src/content/samples/toyota-project.json`). 6 flows, 3 flowGroups, 3 vehicle types
  (cb18 · m10 · 8hbc40a), all schema fields set. `michelin-project.json` deleted.
- Added `'sample-rfq'` guide to `GUIDES` registry in `GuidedTour.tsx` — 8 steps spanning
  Steps 1→4, explaining WHY each RFQ decision was made (load, transfer height, schedule,
  qualification, flows, charging, ROM). Auto-starts when the sample is loaded.
- Step 0 sample-load handler now writes `sessionStorage['tal:guideState']` before navigating;
  the guide engine resumes on mount of Step 1.
- Upgraded `.entry-sample-link` from bare underlined text to a bordered ghost-pill with eye icon
  and label "Load the sample project — Toyota Motor Mfg (guided)". Clearly secondary to the two
  main cards but no longer missable.
- Test file renamed to `sampleProject.test.ts` (Toyota); assertions added for 6 flows, 3 groups,
  vehicle set, and M10 `transferMethodIdx === 0` (Pin method index).

## 2026-07-19 — feat(tour): class-based highlight guide engine — no coordinate math, multi-guide, cross-page steps

- `GuidedTour.tsx` rebuilt: highlight ring toggled via `.tour-highlight` CSS class on the target
  element; no rAF loop, no `getBoundingClientRect`, no absolutely-positioned spotlight div —
  misalignment from font-swap reflows or zoom is structurally impossible.
- Scrim is now a plain `rgba(0,0,0,0.35)` overlay (was a 9999px box-shadow hole); tour card is
  always fixed bottom-center (was target-relative with `cardTop` math).
- Multi-guide engine: exports `GUIDES` registry, `GUIDE_EVENT` (`tal:start-guide` CustomEvent),
  and `GuideStep.route` for cross-page steps (persisted via `sessionStorage['tal:guideState']`,
  resumed on mount of the target page via `useRouter`/`usePathname`).
- Existing `TOUR_EVENT` / first-run auto-open / SEEN_KEY / HelpDrawer integration unchanged.
- Spec and CSS updated to match.

## 2026-07-19 — Removed qualification-ordered vehicle select (owner direction; select is plain again)

- Step 3: vehicle select reverted to plain alphabetical list — removed `statusById` prop drill,
  `sortByQualification`, and the '— not qualified'/'— review' option suffixes. Deleted
  `src/lib/vehicleOrder.ts` and `src/lib/__tests__/vehicleOrder.test.ts`.

## 2026-07-18 — Workflow friction fixes (5): flow import, save-drop warnings, undo toast, keyboard, sample project

- Step 3: inline paste-import panel for flows (pure parser `src/lib/flowImport.ts`, TSV/CSV,
  header auto-detect, meters→feet); undo-delete toast; ArrowUp/Down reorder on the focusable
  drag handle. (Vehicle select ordering shipped in this batch but was removed 2026-07-19 at
  owner direction — see entry above.)
- Step 1: `subscribeSaveDrops` storage event surfaces salvage-parse drops as inline field
  warnings (silent-drop fix).
- Header: Cmd/Ctrl+Z app undo (guarded — native text undo wins inside fields).
- Step 0: "Load sample project" creates a new project from
  `src/content/samples/michelin-project.json` (Michelin Greenville scenario incl. flow +
  CB18 assignment) through the normal import path.

## 2026-07-18 — Charging model v3: hours-based availability + overlap-aware buffer

- `src/calc/fleet.ts` re-parameterized on cutsheet hours (`calc.runTimeHr` + `calc.chargeTimeMin`);
  the amp fields (`dischargeA`, `chargeA`) and the `DEFAULT_DOD`/`CHARGE_EFFICIENCY` derates are
  removed from the charging calc (measured hours already contain them — taper was double-counted).
- Buffer composition is now max-of-constraints: `fleetSold = max(base, ⌈max(raw/A_energy,
  raw·(1+buffer)/A_cap)⌉)` — the buffer no longer multiplies the energy constraint (buffer
  vehicles don't add work). `FleetGroup.binding` names the binding constraint; Step 3 §03,
  Fleet Math, PPTX, and XLSX narrate it.
- Vehicle JSONs: added `calc.runTimeHr` (CB18 8.0 · 8TB50A 8.0 · 8HBC40A 6.0 · E7 6.0 ·
  ML2 10.0 · M10 11.8); deleted invented `dischargeA`/`chargeA`. ROM energy now derives kW
  from usable battery energy ÷ runtime. Spec: `docs/superpowers/specs/2026-07-18-charging-hours-model-v3-design.md`.

## 2026-07-17 — Flow grouping fixes + combined import card

- **Assign a flow to a group without dragging.** The only way to group an existing
  flow was drag (desktop) — impossible on mobile, so grouping "didn't work" if you
  made the group after the flow. The mobile flow editor (`FlowSheet`) now has a
  **Group** picker (existing groups · No group · + New group); picking sets the
  flow's `sectionName` (a new name auto-creates the group via `effectiveGroups`).
- **Group colours are now distinct.** They were hashed from the group *name*, so
  "Group 1/2/3" could collide onto the same colour. New `groupColorMap` assigns by
  the group's **position** in the ordered list (explicit override still wins);
  `FlowsTable` + `FlowListMobile` use it. 4 tests.
- **Step 0: combined the two import cards.** "Import Customer Questionnaire" and
  "Import Previous Revision" both opened the same picker and the importer already
  auto-detects the file — merged into one **"Import a File"** card (grid now 2-up).

## 2026-07-16 — Fleet sizing reframed as Target Utilization (default 80%)

- **Step-3 section 03 "Buffer" → "Target Utilization".** The engineer now sets the
  fraction of available time the fleet runs at, instead of a "buffer %". Presets:
  Conservative 70% · Standard 80% · Aggressive 85% · Custom (clamped 50–100%). It's
  the number AMR engineers actually reason about and can defend to a customer.
- **Same math, stored the same.** Utilization is stored as the equivalent buffer
  multiplier (`bufferPct`), the two are inverses `utilization = 1/(1+buffer)`
  (`bufferFromUtilization`/`utilizationFromBuffer` + `DEFAULT_TARGET_UTILIZATION`
  in `src/calc/types.ts`). `fleetSold = ⌈(raw ÷ availability)(1 + buffer)⌉` is
  unchanged; the waterfall/formula/export views keep the mechanical `×(1+buffer)`.
- **Default changed: 80% utilization** (`DEFAULT_BUFFER_PCT` 0.10 → 0.25). The old
  10%-buffer default implied ~91% utilization — aggressive by AMR standards (queue
  wait climbs non-linearly past ~85%); 80% is the industry sizing target. New/
  default projects size ~13% larger; existing projects keep their stored value.
- ROM what-if driver relabelled "Buffer" → "Target utilization" (same conversion).
  5 new tests lock the inverse mapping and the 80%⇒0.25 default.

## 2026-07-16 — Unit-conversion audit, symmetric ribbon, security review

- **Unit conversion audited end-to-end.** New 17-test suite (`unitsConversion.test.ts`)
  locks direction (imperial→metric multiplies, parse divides), inverse relationships,
  the 32° temperature offset, round-trip stability for all four quantities, and the
  vehicle-display formatters. Standard/default unit is imperial. **Fix:** Step-3 flow
  editors (`FlowRow`/`FlowSheet` distance, `MethodSelect`/`FlowSheet` lift height) now
  round the *imperial* display too, so metric-origin values (÷0.3048) no longer show
  long decimal tails — the last place that still leaked the "decimals going crazy"
  symptom. Removed dead `units.*.display`.
- **Ribbon is symmetric at every width.** The five step tabs stay equal-width
  (`flex: 1`, shrink-to-fit) instead of switching to a lop-sided left-aligned scroll
  strip; below 520px they collapse to just the step number, still centered.
- **Security & edge-case review** (no holes found; posture solid): no XSS sinks
  (no `dangerouslySetInnerHTML`/`eval`); PPTX user strings XML-escaped (now
  attribute-safe too — quotes escaped, defense-in-depth); imports size-limited
  (JSON 8M chars, PDF/25MB); localStorage reads and keystroke saves are crash-safe
  (`readDisk` try/catch, `salvageParse` per-field); `/api/vehicles` takes no user
  input (no path traversal); calc divisions all null-guarded (payback, availability,
  resilience); scenario drivers reject NaN.

## 2026-07-16 — Unit-conversion corruption on inject + tour spotlight tracking

- **Duplicating a flow / auto-filling a pallet corrupted metric values** (e.g. a
  2300 m flow copied to 7545.9 m; GMA 48 in → 1.8897…). Root cause: the Step-1
  inputs are uncontrolled and convert units only through `defaultValue` at mount,
  but `insert`/`setValue` inject the raw imperial number into a metric-labelled
  field, which then re-parses (÷ factor) on the next edit. Fix: `duplicateFlowRow`
  and `handlePalletSubtype` now persist to storage (imperial-first — pallet dims
  written straight as inches) and remount the form via a new `tal:form-reload`
  event, so every input re-renders through its unit-aware `defaultValue`.
- **Guided-tour spotlight landed too high** on the ribbon. The one-shot measure
  ran before the async Toyota Type font swap reflowed the header. Now a continuous
  `requestAnimationFrame` loop tracks the target in viewport coordinates
  (`position: fixed`), so the spotlight stays glued through late layout shifts.

## 2026-07-16 — Exports reworked: two-part PDF + live-formula Excel

- **Excel is now a single editable "Fleet Model" sheet** (`xlsxExport.ts`, fully
  rewritten). Every input (distance, moves/hr, speeds, transfer/lift times,
  availability, buffer) is a real cell and everything downstream is a **live Excel
  formula**: `Cycle = dist/(spdL·f)+dist/(spdE·f)+load+unload+lift`,
  `Raw = moves·cycle/3600`, `Base = ROUNDUP(SUMIF raw)`, `+Charging`, and
  `Fleet sold = MAX(base, ROUNDUP((raw/avail)·(1+buffer)))` referencing the buffer
  cell `$B$3`. Change any input offline and the fleet recomputes exactly as the app
  does. (Dropped the old Summary/Requirements/ROM sheets — "just the fleet table.")
- **PDF is now a two-part document** (`pdfExport.ts`). Customer-facing first —
  cover, **Recommended Fleet** (total + mix), **Investment & Return** (CAPEX range,
  payback, labor offset, net benefit), requirements, vehicle compatibility — then an
  **Internal Appendix**: full Material Flows (cycle/raw), Fleet Build-Up waterfall,
  and ROM Detail (pricing lines + OPEX + payback), plus the embedded re-importable
  JSON. New reusable auto-paginating section/table renderer.
- Tests: `xlsxExport.test.ts` (formulas match the calc engine) and
  `pdfExportFleet.test.ts` (both parts render for a sized fleet).

## 2026-07-15 — Ribbon fits at every width (tablet/laptop spill fixed)

- **Root cause of the step-ribbon spill:** the tabs are flex items whose default
  `min-width:auto` = their label's intrinsic width, so between ~700–1050px the 5
  tabs' combined min-width exceeded the viewport and the last tab (ROM) ran off
  the right edge — the `≤700px` scroll rule didn't cover that band. Fixed by
  letting each tab shrink (`min-width:0`, `white-space:nowrap`, name ellipsis) and
  tightening the label (padding/tracking) so all five always fit cleanly on
  desktop/tablet; phones keep the swipeable scroll strip.

## 2026-07-15 — Ribbon overflow, tour alignment, simplified ROM actions

- **Step ribbon overflow** — on a phone the nav now clips to its own width with a
  right-edge fade signaling the strip scrolls; tabs are smaller (104px) and the
  current tab centers into view. No more page-level sideways spill.
- **Guided-tour highlight was off by one** — the step tabs are 0-indexed (Start
  is the 1st tab), so the tour highlighted the wrong tab. Fixed to `nth-child(2…5)`
  and the tour now scrolls an off-screen tab into view before spotlighting it.
- **ROM Save / Export simplified** — the big "Save Revision ▾ / Export to Customer"
  pair becomes two compact buttons: **Save** (project `.json`) and an **Export**
  menu (Customer deck `.pptx` · Proposal `.pdf` · Excel `.xlsx`).

## 2026-07-15 — Mobile: nav chrome + Step 3 charging/buffer

- **Step ribbon** — the current step tab now auto-scrolls into view on a phone
  (PersistentHeader measures the horizontally-scrolling `.step-dots` and centers
  `.current`), and the current tab is tinted so you can see where you are.
- **Bottom nav buttons** — the sticky `.step-nav` gains a ≤700px layout: Back |
  Continue on one comfortable row (bigger tap targets, safe-area padding), the
  redundant status hint hidden.
- **Step 3 · sections 02 Charging + 03 Buffer** — the 6–7 column pipeline tables
  become stacked, labeled cards on a phone (vehicle/flow name as the card header,
  each metric shows its column label via `data-label`). The "Total fleet" summary
  unsticks on mobile (a fixed 126px sticky couldn't align with the taller stacked
  header), the engine panel tightens, and the charging schedule math gets room to
  wrap.

## 2026-07-15 — Mobile rollout complete (all steps) + first-run guided tour

- **Step 2 vehicles — phone-native list→sheet.** ≤ 700px the vehicle grid
  becomes a scannable list (thumb · name · traffic light · N/M checks) that opens
  a full-screen `VehicleSheet` (verdict pinned, gate-by-gate breakdown, quick
  specs, full spec sheet, cutsheet). Search + status segments inline; category /
  manufacturer in a `BottomSheet`; compare bar reuses the full-screen modal.
  New `VehicleListMobile` / `VehicleSheet`; desktop flip-cards unchanged.
- **Shared `useIsNarrow` hook** (`src/lib/useIsNarrow.ts`) — the single
  desktop/phone switch; extracted from the local copy in `FlowsTable`.
- **Step 4 dashboard** — driver inputs go 16px (no iOS focus-zoom) and the
  full-screen chart tile goes edge-to-edge on a phone. (Bento 4→2→1, drivers
  collapse, and single-column shell were already in place.)
- **Step 1 form** — the section rail becomes a compact, swipeable horizontal
  strip on phones instead of a tall wrapped block (tier dividers hidden).
- **Step 0 setup** inputs go 16px (no iOS focus-zoom); the questionnaire inherits
  every shared mobile rule (field grids, section strip, 16px inputs).
- **First-run guided tour** (`GuidedTour`) — a coach-mark spotlight over the
  4-step nav, framed by the Cut → Connect → Add discipline. Auto-opens once
  (localStorage `tal:tourSeen`), tracks scroll/resize, and re-opens from the
  Help drawer's "Take the tour" button (`tal:start-tour` event).

## 2026-07-13 — Bug fixes: PDF encoding, charging display, table fit, unit toggle

- **PDF export crash** — the questionnaire/proposal PDFs use a WinAnsi
  (Windows-1252) standard font that threw on the route arrow "→" (U+2192).
  New `winAnsiSafe()` (src/lib/utils/winAnsi.ts) sanitizes text at both PDF
  exporters' wrap/measure chokepoint and the direct name/value draws — maps the
  app's non-Win1252 glyphs (→ ⌈⌉ ✓ ✗ ≥ ≤ …) to ASCII, keeps Win1252 chars
  (× ÷ · — …), and replaces anything else with "?" so drawing never crashes.
- **Charging shown per flow** — the Fleet Engine Charging sub-tab rendered one
  row per flow, repeating each vehicle pool's (correct, per-pool) charging on
  every flow. Now one row per vehicle pool (`ChargingPipeline`).
- **Flows table crushed to unreadable lines** — the fit-to-width `zoom`
  re-derived the natural width every resize as `offsetWidth / appliedScale`, a
  browser-inconsistent feedback loop that spiralled the scale toward 0. Natural
  width is now captured once (columns are fixed), so the scale is stable.
- **Unit toggle drift** — Step-1 unit inputs are uncontrolled, so a unit switch
  left the old-unit number under the new-unit label and the next edit mis-parsed
  it (kg read as lbs), inflating stored values with growing decimals. The form
  now remounts on toggle (re-reading storage so edits survive), and the imperial
  display is rounded so metric-origin floats don't show long tails.

## 2026-07-12 — Mobile-native foundation + Step 3 flows list/sheet

- New shared mobile primitives in `src/components/mobile/`: `BottomSheet`
  (portal slide-up overlay), `SheetSelect` (bottom-sheet option picker),
  `MobileHeader`. First reuse target for every step's phone UI.
- Fleet Engine flows ≤ 700px become a summary list → full-screen edit sheet
  (`FlowListMobile` / `FlowSheet`) with live Cycle/Demand at the top and
  bottom-sheet pickers — replacing the stacked `FlowCard` (deleted). Desktop
  table unchanged; no calc/schema change. First of a per-step mobile rollout
  (spec: docs/superpowers/specs/2026-07-12-mobile-native-foundation-step3-design.md).

## 2026-07-12 — Mobile-friendly across every step

- Touch foundation: `@media (hover: none)` keeps flow-row actions visible on
  touch (were hover-only, unreachable); `@media (pointer: coarse)` gives ≥ 40px
  tap targets; ≤ 600px inputs are 16px so iOS Safari doesn't auto-zoom on focus.
- Hero bar ≤ 700px stacks into decks; meta line + step tabs swipe horizontally.
- Step-1 field grids (`fld-grid-*`) collapse to one column ≤ 600px.
- Fleet Engine flows ≤ 700px render as stacked cards (`FlowCard`, matchMedia
  hook in `FlowsTable`) with up/down reorder buttons replacing HTML5 drag.
- ROM Dashboard ≤ 700px: collapsible `<details>` drivers rail (open on desktop);
  export actions wrap under the title.
- Overlays: `FloatingPanel` width-clamped to the viewport; cycle popover
  `max-width: calc(100vw − 24px)`; Step-2 compare modal full-screen ≤ 700px.
- Plan: docs/superpowers/plans/2026-07-12-mobile-friendly.md.

## 2026-07-11 — Fleet Engine flows table + header actions

- **Flows table normalized.** One control species per input cell: `Vehicle`,
  `Transfer` (`Method · Ns`), and `Layout` (renamed from "Route Average Speed")
  are all one-line selects of consistent height. `Vehicle Count` header renamed
  to **Demand**; `Cycle Time` header to **Cycle**. The avg/max speed detail moved
  from the grid into the Layout dropdown option rows. Row actions (Σ / duplicate /
  delete) are hover/focus-only (CSS visibility, still keyboard-reachable).
- **`transferSecOverride` (calc + schema).** New optional nonnegative
  `Flow.transferSecOverride` — the engineer's total load+unload seconds for a
  flow. `cycleBreakdown` uses it when set (> 0), split 50/50 into load/unload for
  display, and sets `CycleBreakdown.transferOverridden`. Set via a `Transfer time
  (s)` field in the Transfer dropdown; the closed trigger shows the overridden
  value in accent + `*`. Flows through the shared breakdown to the cycle popover,
  derivation, and PPTX cycle math. No migration (absent = vehicle default).
- **Single add-flow.** Header `+ Flow` button removed (header keeps `+ Group`);
  the single bottom `+ Add flow` ghost row and per-group add remain.
- **Cycle popover composition bar.** The 4-px in-cell `CycleAnatomyBar` is deleted;
  the cycle cell shows seconds only. The click popover leads with a full-width
  labeled travel/transfer/lift bar, marking the transfer segment when overridden.
- **Save Revision / Export to Customer live in the ROM Dashboard page header
  only** (`ExportActions`, pinned right of the step title, with save/export
  icons; removed from Fleet Engine per owner direction) — the
  hero bar stays compact and identical on every step (icon export menu, now
  also carrying the re-importable Working PDF which previously had no UI
  trigger; quiet transient save text; meta line exactly page-centered). The
  hero-bar button variant was reverted: wide labeled buttons crushed the
  centered meta line under the actions cluster.
- **'Custom' transfer starts at 0s.** The Custom method is engineer-defined:
  it contributes 0s to the cycle until a transfer time is entered (accent
  `+0s` badge flags the missing input); vehicle-JSON times are ignored for
  Custom. Single-method cells share the select's box metrics so all Transfer
  cells align.

## 2026-07-11 — Qualification: INCOMPLETE status + single temperature gate

- New traffic-light status **INCOMPLETE** ("In Progress", gray clock): no hard
  gate fails but ≥ 1 hard gate is unanswered — the matrix no longer claims
  Compatible for an unfinished screening. RED still beats INCOMPLETE; GREEN now
  requires every hard gate answered and passing.
- The numeric `temp_min` / `temp_max` gates are retired: the Temperature
  Environment tier (Ambient / Refrigerated / Freezer) is the single temperature
  qualifier. `tempMinF`/`tempMaxF` stay informational. Step-1 readiness meter
  drops them (8 counted inputs).
- Step 2 gains an "In Progress" pill + count; PPTX verdict rendering tolerates
  the status. Characterization snapshot re-baselined.

## 2026-07-10 — Fleet engine: round ONCE per chassis, at the end

- `fleetSold = ⌈(groupRaw ÷ availability) × (1 + buffer)⌉` (floor: baseFleet).
  Previously the buffer multiplied the already-ceiled base+charging count, so
  rounding slack was buffered again — an invisible 0–1 extra vehicles per
  chassis. All conservatism now lives in explicit knobs (buffer, availability,
  layout factor). Base and charging remain reported stages; only the final
  sold count changes (occasionally −1 vehicle).
- Derivations, methodology, Fleet Engine UI (FleetMath, BufferPipeline,
  assumptions), and the PPTX sizing-derivation appendix restated to match.

## 2026-07-10 — PPTX S24 per-flow outputs · S19 spec cards · cover name-only (cont.)

- S24 flow table gains the full output chain per flow: Raw · + Chg · Vehicles —
  all fractional and unrounded (charging/buffer allocated to each flow by its
  share of the chassis raw demand); integers appear only in the build-up strip's
  chassis-level totals. Rounding audit: per-flow and charging math is unrounded;
  ceilings apply per chassis (base, and once after buffer) — intentional
  conservatism so a chassis is never undersized.
- S19 fit cards drop the qualification verdict/why-line (the engineer already
  selected these vehicles) in favor of quick specs: Capacity · Transfer · Lift ·
  Battery + serves-N-flows. Screening verdicts stay in the appendix.

## 2026-07-10 — PPTX S24: drop the flow diagram; table carries the macro view

- The canvas flow-network PNG is removed from the export (owner decision after
  visual acceptance): it duplicated the table beneath it, clipped labels/nodes
  with real project data, and was the deck's last non-native, non-editable
  graphic. `src/lib/pptx/flowDiagram.ts` deleted; the flow diagram remains a
  web-app (Step 3/4) feature.
- The S24 flow table becomes the proof and shows the full inputs → output per
  flow: # · Route · Distance · Moves/hr · Layout · Lift · Vehicle · Raw
  (fractional vehicle demand), closed by a red TOTAL row in the same table
  (Σ moves/hr · Σ raw · Σ charging · fleet sold).
- Cover (S1): `[Customer and Location]` now fills with the customer name only —
  the facility field printed street addresses on the title page.
- The shared frame now strips the template's static "STEP NN" label placeholder
  on every filled slide (body + cloned appendix) — the numbered eyebrow already
  carries section numbering, and appendix clones all read "STEP 01".

## 2026-07-10 — PPTX export: customer-deck redesign (one idea per slide)

- Every data slide now leads with an auto-generated claim in the native title
  placeholder ("Your operation needs a fleet of 12"); descriptive fallback when
  not computable. The separate takeaway zone is retired.
- Body slides 11 → 7: S20 gate grid, S22/S23 tier math, and S26 KPI-tile grid
  moved out of the presented body. S19 shows fit cards for the engineer-assigned
  chassis only (slide dropped when nothing is assigned — the tool never picks).
- New appendix chain after contact: vehicle verdicts · gate grid · sizing
  derivations · methodology · per-flow cycle math · cost detail. Detail is
  relocated, never deleted.
- Spec: docs/superpowers/specs/2026-07-10-pptx-customer-deck-redesign-design.md

## 2026-07-02 — PPTX slide grammar (visual redesign of the branded deck)

All filled data slides now compose one shared anatomy (eyebrow → hero → evidence →
caption) via `src/lib/pptx/layout.ts`; tables restyled (white header + red underline
rule, no zebra, taller rows); auto-generated takeaway sentences on S25–S28
(`src/lib/pptx/takeaways.ts`, figures as bold red runs, graceful degradation to
omission); S20 glyph legend; S21–23 tier meaning moved to the caption zone; flow
diagram PNG no longer draws an internal title; per-flow math appendix paginates 9/slide.
Spec: `docs/superpowers/specs/2026-07-02-pptx-slide-grammar-design.md`.

## 2026-06-29 — Branded PPTX: tile treatment across the Step 1–3 slides

- **S18 Application Requirements** now leads with **headline spec tiles** (Max load · Lift/transfer ·
  Footprint · Schedule) and keeps the remaining requirements in the table beneath (those four are
  dropped from the table to avoid duplication).
- **S21/22/23 Fleet Engine** progression is now a **compact metric-tile row** (RAW · + CHARGING ·
  × BUFFER · = FLEET SOLD) with the active tier's tile lit red and the total accented, replacing the
  small progression table. Caption tightened to make room. `metricTile` gained a `compact` mode
  (tighter vertical rhythm) for short tiles.
- Removed the now-unused `progressionRows`/`RED_TINT`/`PROG_COL`. Tests + docs updated.

## 2026-06-29 — Branded PPTX: MFD parallel-edge merge + modern tile band on the matrix

- **Material Flow Diagram (S24): merge parallel flows.** Several flows between the *same* two
  locations (e.g. 3× Conveyor 1 → Storage #2) previously drew stacked arrows and overlapping
  label pills. `flowDiagram.ts` now merges flows by origin→destination into one edge: summed
  moves/hr + the distinct vehicles used. The flow *table* still lists each flow individually.
- **Vehicle Selection Matrix (S19): modern KPI-tile band.** Added a summary tile row (Pass /
  Review / Fail counts with status-colored accent rules + Candidates total) above the verdict
  table, so the step slides lead with the same metric-tile look as the KPI slides. New `tileRow`
  helper (`tables.ts`) reuses `metricTile`, which gained a `barColor` override for status colors.
- Tests extended (`tables`); docs updated.

## 2026-06-29 — Branded PPTX: full dashboard KPI tiles + fix squashed S24/S28 images

- **KPI slides carry the full Step-4 dashboard tile set** (`content.ts` `fillKpis`). Replaced the
  partial S25/S26 tiles with the dashboard's two hero boxes + gauges: **S25 Financials** (ROM CAPEX,
  Net benefit/yr, Payback, Labor offset/yr, Annual OPEX, TCO@life, Cost/move) and **S26 Fleet & flow**
  (Total fleet, Vehicle types, Flows, Throughput, Energy) + status gauges (Utilization, Availability,
  Charging, Redundancy) with the fleet mix as a caption. Figures recomputed from the shared
  `FleetModel` with the same math `RomKpis` runs (`chargingSeries`/`resilience`; `costs` +
  `serviceLifeYears`, threaded through from the exporter). `metricTile` gained a `figSz` override so
  long money ranges fit.
- **Fixed squashed Material Flow (S24) and ROI (S28) images.** PowerPoint stretches a `<p:pic>` to
  fill its rect, and the rect was the full 4.3∶1 body box — distorting the ~2.4∶1 chart and the flow
  diagram. New `containRect`/`pngSize` (`ooxml.ts`) place each image at its **native aspect**, centered.
  The flow diagram (`flowDiagram.ts`) now sizes its canvas to the laid-out content (+higher-res nodes)
  and the payback chart (`romChart.ts`) renders at a wider raster, so both fill the slide width cleanly.
- Tests: extended `content`/`ooxml` (`pngSize`/`containRect`, full tile set).

## 2026-06-29 — Branded PPTX: engineering-grade data-slide polish (in-template)

- **Tables** (`ooxml.ts` `cellXml`/`table`): industrial styling applied to all eight ROM tables —
  TAL-red header band with letter-spacing + a crisp 1.5pt ink bottom rule, faint zebra data rows
  (`#F6F6F7`, skipped where a cell has an explicit fill so verdict/TOTAL cells stay intact),
  grid-token hairlines (`#E4E4E7`, was `#D9D9D9`), and roomier cell padding. Backward-compatible
  (row index threaded into `cellXml`; no caller changes).
- **KPI slides S25/26** (`content.ts` `fillKpis` + new `metricTile` in `ooxml.ts`): replaced the
  plain body-placeholder text with native engineering metric tiles — soft cards with a TAL-red
  (accent) / muted top accent rule, a big bold figure + optional unit, and a spaced caps label,
  laid out in a grid mirroring the Step-4 dashboard hero tiles. S25 = Total fleet · Vehicle types ·
  Flows · Throughput with the Base + charging → buffered build-up beneath; S26 = a tile per fleet
  chassis. Body placeholder removed first so nothing ghosts behind them.
- **Payback chart** (`romChart.ts`): two-tone area fill (loss below / gain above zero), faint year
  gridlines, L-shaped axis rules, a rounded break-even callout chip with a crossover dot, and an
  end-of-curve final-value label.
- **Flow diagram** (`flowDiagram.ts`): soft cards with a TAL-red top accent bar, white rounded
  label pills on the edges, and a chart title.
- Docs: `docs/SPECIFICATION.md` (export section) updated. Tests extended in
  `src/lib/pptx/__tests__/` (content/ooxml/tables). No new dependencies (OOXML/canvas only).

## 2026-06-29 — Standalone questionnaire deployment gate (Vercel)

- Added `proxy.ts` (Next 16 middleware): when `QUESTIONNAIRE_ONLY=1`, the deployment serves only
  `/questionnaire` (+ `/api/vehicles` + assets) and redirects everything else there; unset = full
  app, no-op. Lets a second Vercel project from the same repo host the customer questionnaire on its
  own URL. See `docs/DEPLOYMENT.md`.

## 2026-06-28 — Hardening: multi-tab data integrity + import bounds (review stages A+B)

- **Storage A (data integrity, multi-tab):** the cross-tab `storage` event now reconciles
  **per project** (newest `updatedAt` wins) instead of dropping the cache, so two tabs editing
  different projects no longer clobber each other and an unflushed edit isn't lost. `flush()` now
  reports success/failure: a failed disk write (quota/serialization) keeps `dirty`, is **not**
  reported as "Saved," and is surfaced via the new `subscribeStorageError` (the header flips to
  "Save failed"). New pure `mergeProjects` helper (unit-tested).
- **Import B (DoS bounds on untrusted input):** 25 MB upload cap before parsing (PDF + JSON, in
  Step 00 and `parseProjectPdf`); 8 MB JSON-text cap in `importProjectFromJson`; stricter
  `schemaVersion` guard (must be a positive integer); `.max()` bounds on user arrays
  (flows 500, loads 100, certifications/interlocks/drivers/specialty/vehicles 50, flowGroups 100)
  so a crafted import can't freeze the UI or blow the quota.

## 2026-06-28 — Version-history redesign, button standardization, repo cleanup

- Redesigned the Version history modal: timeline layout (marker dots + connector line), icon close
  button, refined spacing.
- Standardized the questionnaire action buttons — one `.q-export-btn` style (export icon + label)
  used identically in the top header and the bottom action row.
- Repo cleanup: untracked `.superpowers/` brainstorm scratch (logs/pids/mockups) and gitignored it.
  Verified via knip that there are no orphaned source files or unused dependencies.

## 2026-06-28 — Questionnaire: interop with Step 1, flows table, dark mode

- Two-questionnaire interop: questionnaire export now maps `talRepName→bastianRep` and
  `targetGoLiveDate→desiredInstallDate` (non-destructive) so the customer form ports cleanly into
  the app. New round-trip tests + `docs/questionnaire-interop.md` gap analysis.
- Added a **material flows table** (origin → destination · distance · throughput) mirroring Step 1.
- **Dark mode** support (logo swap + theme toggle in the brand bar).
- Removed "Dealer / OEM" field; consolidated project stage + budget status (dropped budget status,
  budget range always shown).

## 2026-06-28 — Questionnaire: TAL/Toyota layout, current Toyota forklifts, header date

- TAL / Toyota section: TAL rep on its own line, dealer fields on the next row, added
  "Current Toyota forklifts?" (`currentToyotaForklifts`); prints in the PDF.
- Current date shown in the top brand-bar header (right side) in addition to the page eyebrow.

## 2026-06-28 — Questionnaire: Clear remount, export-icon button, Google-ready address finder

- Clear now **remounts** the form (key bump) so every field truly resets — `reset()` alone left
  uncontrolled selects on their defaultValue.
- Export button uses the **export** icon, centered, labeled "Export my AV Questionnaire".
- Address finder now uses **Google Places** when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set (most
  exact), falling back to free OpenStreetMap otherwise — no key needed for the fallback.

## 2026-06-28 — Questionnaire: customer-first rewrite (vehicle picker, scoping fields, scroller)

- Customer questionnaire reorganized into 12 sections (two tiers) with a sticky section
  scroller matching Step 1 (progress meter + click-to-scroll + active highlight).
- Added a visual **vehicle-interest picker** (image + name + type + unit load + max capacity)
  backed by new `vehiclesOfInterest` field; plus `pickContext`/`dropContext` (where loads are
  picked/dropped) and `peakThroughputPerHour` (peak vs. average). All optional/informational.
- Plain-language labels throughout; split the overloaded environment section into Environment
  + Site readiness. PDF export prints the new fields.
- IA pass: regrouped into 3 tiers (Getting started → Your application → Project details). Top is
  now light — trimmed "About you" to essentials and moved the vehicle picker to #2; commercial +
  extended contact/dealer fields moved to a "Opportunity & contacts" section near the end.
- Renamed to **AV Questionnaire** (brand bar + header). **Clear** button moved to the top-right of
  the header. Single, clear export — one "Download my AV Questionnaire" PDF button (JSON embedded
  silently; removed the customer-facing JSON download). New **TAL / Toyota** section on its own
  (TAL rep, history with TAL/Toyota, dealers) via new optional `talHistory` field; dealer + TAL rep
  moved out of "About you"/"Opportunity" into it.
- Added a **Clear** button (wipes the form + draft, with confirm). Facility location is now an
  **address finder** with type-ahead suggestions (OpenStreetMap/Nominatim, no key; degrades to
  plain typing). TAL rep is a single box (no TAL email/phone). Removed IT contact. Specialty
  applications list set to: Trailer loading · Trailer unloading · High reach · VNA · Outdoor · Freezer.

## 2026-06-28 — Customer questionnaire: schema sales fields

- Customer questionnaire: added optional opportunity/sales fields to projectSchema
  (vehicleInMind, RFQ, CAD, stage/budget, drivers, growth, site readiness, specialty
  applications, customer + TAL contact). SCHEMA_VERSION moved to schemas.ts. New enums
  SPECIALTY_APPLICATIONS / PROJECT_DRIVERS.
- Customer questionnaire: standalone /questionnaire route capturing all Step 1 inputs +
  opportunity/sales context; exports a TAL-branded PDF (logo top-right, contact blocks) with
  embedded JSON importable via Step 00. App PDF now prints the imported opportunity fields.
- Step 00 "Import Customer Questionnaire" now accepts the questionnaire **PDF** (with embedded
  JSON) in addition to .json — the questionnaire's primary output is a PDF. Both import cards
  accept .pdf/.json; removed the now-redundant per-mode accept filter + dead importMode state.
- Fixed PDF import in the browser: pdf.js v5 dropped the `disableWorker` option, so the default
  worker 404'd under the bundler and every PDF import failed ("Couldn't open the PDF"). Now the
  version-matched worker is copied to `public/pdf.worker.min.mjs` (predev/prebuild) and
  `GlobalWorkerOptions.workerSrc` points at it. Affected all PDF import, not just questionnaires.

## 2026-06-26 — Charging: 85% charge-efficiency derate (safety margin)

- Added a `CHARGE_EFFICIENCY = 0.85` derate applied to the effective charge rate in the v2
  charging model. It folds the three rosy charge assumptions into one honest factor —
  round-trip loss, the near-full CV taper, and the always-a-charger-free idealization (real
  dock/travel/queue). Effective recharge is ~15% slower than nameplate → lower availability →
  a few more vehicles, so the model is less optimistic. The buffer is left to its real job
  (maintenance, training, demand peaks). Documented like the 80% DOD.

## 2026-06-26 — Step polish: headers, currency, charging header

- **Standardized step titles to left-aligned** (`.page-header` now matches Step 3/4's
  `.engine-head`): Steps 0/1/2 were centered, 3/4 left — now all left.
- **Currency field fix**: `$` prefix on the Step 1 fully-burdened rate was clipping the first
  digit; bumped `.fld .fld-money input` padding (a later `.fld input` rule was overriding it).
- **Charging header**: moved the Operating-days control **under** the schedule line (was on the
  right), and the schedule now shows **breaks** (`… 24 h/day · 1.5 h breaks`).
- **Unified "fits" → "+0"** in the Charging table (one consistent "no extra vehicles" label).

## 2026-06-26 — Charging UI follows v2 (drop dead toggles; show days/week)

- Step 3 Charging: removed the **Recharge window** (Overnight/Continuous) and per-vehicle
  **Charge method** (Opportunity/Plugged) controls — both were no-ops under v2. Replaced the
  recharge-window toggle with an **Operating days** selector and show `… h/day × N days/week`,
  since the schedule + days-off now drive the model. Note clarifies that breaks, off-shift, and
  days off all charge. Removed the orphaned `.cr-opt`/`.ct-method` CSS.
- Step 4 ROM: dropped the now-meaningless "Method" column in the charging table; assumptions
  copy mentions breaks alongside off-shift + day-off reset.

## 2026-06-25 — Charging model v2 (availability + weekend reset)

- Reworked the per-type charging adder to `A = min(A_energy, A_cap)`: `A_energy` credits the
  nightly off-shift and the day-off reset (`usableAh/C`, C = consecutive operating days),
  `A_cap` is the within-window battery capacity. Fewest vehicles that meet throughput and stay
  charged across the operating week; days off reset to 100% (no energy banking). Buffer applied
  after. New pure `consecutiveOperatingDays` helper. Legacy method/regime kept for display only.

## 2026-06-25 — Consolidated Step 1 "Transfer type"

- Collapsed the redundant §02 fields (Transfer Method + Lift type + Delivery Pattern +
  Pick/Drop Height) into **one "Transfer type"** named by what the vehicle is: **Forklift —
  lifts to height** · **Lift table — same-height transfer** · **Pallet truck — floor-to-floor**
  · **Conveyor** · **Tow cart (tugger)** · **Custom**. A single **Transfer height** appears
  only for Forklift / Lift table.
- One central `TRANSFER_TYPE_SPEC` (calc/gates.ts) maps the type to both gates: the transfer
  mechanism the vehicle must support (or "tows carts" for Tow cart) and the lift need
  (forklift → lifts-to-height w/ reach ≥ height; lift table → matched height; others → no
  lift constraint). Legacy projects (transferMethod / liftTypeNeeded / pick-drop) still work
  via fallback. Readiness meter now counts `transferType` (10 inputs).

## 2026-06-25 — "Eval in process" badge + E7 (Oppent) data

- Step 2 vehicle cards now show an **"Eval in process"** badge (caution icon) instead of the
  traffic light when a hard requirement hasn't been answered yet — so a partial/work-in-
  progress project doesn't read as a final green/yellow. A hard **fail** (RED) still shows,
  since that verdict is definitive.
- **E7 Unit Load (Oppent)**: fleet software → **BlueBotics FM**, **T-Hive enabled**, and the
  **Pin** transfer method replaced with **Conveyor** (3/3 s, estimate).

## 2026-06-24 — Step 1 "Lift type" + cart-payload matching

- New Step 1 **Lift type** dropdown (`liftTypeNeeded`): *Lift to height (forklift)* /
  *Same-height transfer (lift table)* / *Floor-to-floor (pallet truck)*. When set it drives
  the lift gate directly — clearer than inferring intent from pick/drop heights: `to_height`
  needs a forklift (and its reach must cover the drop height), `matched_height` a forklift or
  lift table, `floor` any vehicle. Unset → the gate falls back to the pick/drop-height logic
  (back-compatible).
- Modelled **what towed carts carry**: new `towsCarts` / `cartPayloads` on m10 and 8tb50a.
  The hard **payload gate** now passes when a vehicle tows carts that carry the unit type —
  so a Standard-Pallet project matches a pallet-cart tugger (it still fails the lift gate if
  a height transfer is required).

## 2026-06-24 — Undo applies in place (no full-page reload)

- The header **Undo** no longer does `window.location.reload()`. It reverts the project
  via `undoLastChange` (which `notify()`s) and dispatches a `tal:undo` event. Steps 2–4
  now subscribe to same-tab `subscribeProjects` so they update live; Step 1 remounts its
  form (keyed) on the `tal:undo` signal to show the restored values without stealing focus
  during normal edits. Verified headlessly: field reverts, no reload.

## 2026-06-24 — Real screenshots in the Help guide

- Captured real screenshots of Steps 00–04 (from a seeded demo project) and wired them
  into the Help figures via `figure.shot` — the on-brand mockups remain as the fallback.
- Added `scripts/help-screenshots.mjs` (dev tooling, not shipped): seeds a demo project
  into localStorage and drives the system Chrome via puppeteer-core to regenerate the
  PNGs in `public/images/help/`.

## 2026-06-24 — Full-screen Help guide

- Rebuilt the `?` help from a side drawer into a **full-screen guide** written for a
  first-time user: per-step summary, "How to use it" steps, a worked **example**, an
  illustrative **figure**, and tips. Refreshed the stale content (now five steps 0–4;
  Step 4 ROM is documented as built, not "coming").
- Figures are lightweight on-brand mockups (`HelpMock.tsx`); a real screenshot can drop
  into any section later via `figure.shot` without code changes.

## 2026-06-24 — Obvious exports

- Moved the exports out of the buried `⋯` overflow menu into a **dedicated header export
  button** (PowerPoint .pptx · Excel .xlsx · Save project file .json); the `⋯` menu now
  holds only "Clear all data". The export icon matches the other neutral header icons.
- Added a prominent **Save project file (.json)** button beside the PowerPoint export on
  the Step 4 ROM dashboard (the "export for later use" path).

## 2026-06-24 — Remove "gate" jargon from the questionnaire

- Deleted the per-field `GatePill` ("gate"/"soft") badges from Step 1; the plain `*`
  asterisk still marks the core qualification-driving fields. Renamed the internal
  `notGated` section flag to `notMatched` and the "Advanced · not yet gated" tag to
  "Advanced · proposal only". Removed the now-unused `.gate-pill` CSS.
- Fixed a stale hint: certifications were described as "hard gates … RED" but are a
  **soft** preference (YELLOW review) per ARCHITECTURE — corrected the copy. Aisle-width
  hint reworded off "gate". Internal calc engine (`gates.ts`) is unchanged.

- **Full-screen any tile** — every bento cell gets a maximize control in its header
  that expands the tile to a full-screen overlay (portaled to `<body>`); Esc or a
  backdrop click closes it. In full screen the chart (`ChartFrame`) flex-grows to fill
  the panel instead of staying at its bento height, and the flow-map SVG drops its
  width cap, so a magnified tile uses all the available space.
- **Throughput-boost driver** — new scenario lever "Throughput boost %". Unlike the
  other drivers it isn't a project scalar: `applyDrivers` scales every flow's moves/hr
  by `(1 + pct)`, so `computeFleetModel` sizes the fleet up to meet the higher demand
  ("what if volume grows X%?"). KPIs, charts, and deltas recompute live as usual.

## 2026-06-23 — Fix Step 03 flows-table hydration warning

- Removed the inline `{/* … */}` comments after each `<col />` in `FlowsTable`'s
  `<colgroup>`. They left whitespace text nodes between the columns, which HTML
  disallows inside `<colgroup>` and React flagged as a hydration error. The column
  legend now lives in one comment above the group.

## 2026-06-23 — JSON export uses the shared "Rev# Opp# Customer Project" filename

- The JSON export (re-import file) is now named `Rev# Opp# Customer Project.json`, matching
  the PPTX/Excel exports. Extracted the convention to a shared `src/lib/projectFilename.ts`
  and pointed PPTX, Excel, and JSON at it (one source, no drift).

## 2026-06-23 — Prominent export action; version log = v1.0 only

- Redrew the `export` icon (arrow out of a tray) and used it on Step 4's **export** action,
  made prominent (large accent button "Export proposal (PowerPoint)", section relabeled
  "Export") so it's the obvious dashboard action.
- App version log trimmed to a single **v1.0 — Initial release** entry (date + author only).

## 2026-06-23 — Semantic scenario deltas + /simplify pass

- **Scenario delta chips** are larger and **colored by benefit**: green when the change helps,
  red when it hurts (each KPI carries its desirable direction — e.g. lower CAPEX/payback/OPEX
  is good, higher net benefit/utilization is good).
- **/simplify**: removed the dead `tiles` entries (utilization/resilience became gauges); gated
  the scenario `computeFleetModel` so it only runs when there are actual driver overrides
  (skips a full fleet computation on the default baseline view). `/code-review`: no correctness
  bugs. Deferred (noted): consolidating the duplicated currency/percent formatters onto
  `money()`/a shared `pct`, and moving the gauge aggregates into a pure `romCharts` helper.

## 2026-06-23 — Hero polish: drop red rules; walkthrough open, formulas collapsed

- Removed the red top-bar (`.rom-kpi-accent::before`) from the hero accent tiles — red now
  lives on the figures, not as rules above the boxes.
- "How the fleet is calculated": the **per-flow walkthrough is open**; the **Formulas &
  variables** reference is a collapsible sub-section (collapsed by default).

## 2026-06-23 — Redundancy gauge, collapsible math, info icon, $ rate

- Renamed the resilience metric to **Redundancy** (clearer: backup capacity if one vehicle
  is down) and re-added it as the **4th gauge** in the strip (utilization · availability ·
  charging · redundancy); the detailed status+bar card stays in the bento.
- "**How the fleet is calculated**" is now a **collapsible** card (collapsed by default), with
  the methodology formulas/variables and the per-flow walkthrough together inside.
- Gauge info affordance uses the design-system **circled-i** icon (replaces the unicode ⓘ).
- Step 1 fully-burdened rate shows a **$** prefix (currency format).

## 2026-06-23 — App version-history log

- The **app version** in the header (now `v1.0`) is clickable → opens a **version-history**
  modal: each release with version · date · author · summary. Curated content in
  `src/content/appVersions.ts` (the APP's release log, not project-specific). No schema change.

## 2026-06-23 — Step 4: resilience status, combined methodology, grouped assumptions

- **Resilience** moved out of the gauge strip (now 3 gauges: utilization/availability/charging)
  into a clearer **status + bar**: a plain-English badge ("✓ Robust" / "85%") with a
  demand-vs-(capacity−1) bar and the tightest-type explanation.
- **Combined** the methodology formulas/glossary and the per-flow walkthrough into one
  "How the fleet is calculated" card (formulas on top, flow tabs below).
- **Assumptions** regrouped into Operations / Energy / Economics, each row with a why and a
  "default" flag where it's still using an app default (so it's clear what to verify).

## 2026-06-23 — Step 4: service-life 10yr default, fewer drivers/exports, battery combined

- **Default service life 7 → 10 years** (page, `kpiDetails`, AssumptionsPanel).
- Removed the **Energy $/kWh** driver from the scenario rail (OPEX still uses the default rate,
  still shown in Assumptions for transparency).
- Removed **PDF** and **JSON** export (RomExportBar + header menu) — Step 4 export is the
  branded PowerPoint (workbook .xlsx still in the header menu). *Note:* this drops the
  PDF-embedded-JSON / JSON round-trip used by Step 00 "import previous revision".
- **Battery** state-of-charge chart + runtime table combined into **one card** (chart on top,
  table underneath), matching the operation-map pattern.

## 2026-06-23 — Step 4 flow map: industrial recolor + backing data table

- Recolored the **material flow map** to an industrial TAL palette — dropped the per-flow
  rainbow; links/cards are neutral with **TAL red as the single accent** (origin nodes,
  throughput value, a thin destination tick).
- Added a clean read-only **flows data table** under the map (`FlowMapTable`): Route ·
  Vehicle · Throughput · Round-trip distance · Cycle · Vehicles — the precise figures the
  diagram visualizes. Read-only; reuses flows + derived values (no step-3 imports).

## 2026-06-23 — Step 4 polish: equal-height tiles, gauge definitions, MFD/battery layout

- **Equal-height tiles:** bento rows now stretch so cards sharing a row match the tallest
  (`align-items: stretch` + flex-column cells) — symmetrical.
- **Gauge hover definitions:** Utilization, Availability, Charging, Resilience gauges now show
  a plain-language definition on hover (incl. a clear Resilience explanation).
- **Battery:** state-of-charge chart spans full width with the Battery & runtime table directly
  underneath (both span-4).
- **Flow map:** resized down (max-width 900→680px, tighter rows) so it sits proportional to the
  other cards instead of oversized.

## 2026-06-23 — Step 4: battery/SoC split, flow-map overhaul, per-flow formula walkthrough

- **Battery & runtime** combined into one box; **Battery state of charge** is now its own
  dedicated card. Operations charts enlarged to span-2 (duty · utilization · battery · SoC).
- **Material flow map** overhauled: even vertical rhythm + symmetric origin/destination
  columns (generous spacing), throughput shown as colored **pills**, enlarged to 900px.
- **Walk through the math**: `FleetMath` now shows the symbolic **sample formula** above
  each step's substituted numbers, and the per-flow view gains a **cycle-time breakdown**
  step (travel loaded/empty + load + unload + lift). Pick a flow → see each formula with
  that flow's actual numbers (cycle → base → charging → buffer). Narration only; pure
  engine values unchanged.

## 2026-06-23 — Step 4 hero boxes + gauges (T-Hive style, TAL-formatted)

- Replaced the KPI band with two **hero summary boxes** — **Financials** (headline ROM
  CAPEX + Net benefit, Payback, Labor offset, OPEX, TCO, Cost/move) and **Fleet & flow**
  (headline Total fleet + types, flows, throughput, energy). Like-items combined into one
  box each; headline figure large, supporting metrics below; hover popovers kept.
- Added a **gauge strip** (`RomGauge`, pure SVG 270° arc, brand red): **Utilization ·
  Availability · Charging · Resilience** — makes utilization/availability legible at a
  glance (availability/charging weighted across the fleet from the charging series).
- Pure/series untouched; PPTX/Excel unaffected.

## 2026-06-23 — Step 4 KPIs grouped into 2 cards; Step 1 orphans flagged

- **Step 4:** consolidated the 14 KPI tiles into two symmetrical group cards (Fleet &
  operations · Economics) — one cohesive surface each, KPIs as flat cells with hairline
  dividers; hover still reveals each breakdown. Removed dead `.rom-kpis` CSS.
- **Step 1:** audited every field vs gates/calc/exports — no truly removable fields (the
  unused ones either feed the proposal export or are roadmap-MX1 future gates). Per the
  decision, **kept all** and flagged the not-yet-gated sections (Site details, Integration)
  with an "Advanced · not yet gated" tag + a note clarifying they don't affect Step 2
  traffic lights. No schema change.

## 2026-06-22 — Step 4 rebuild, slice 4: 8 new KPIs (keep all current)

- Kept all 6 existing KPIs and **added 8**: Net benefit/yr, Avg utilization, Annual OPEX,
  Labor offset/yr, Annual energy, Resilience, TCO @ service life, Cost/move. 14 tiles in a
  responsive band (7→5→4→3→2 cols).
- Each new KPI has a `kpiDetails` popover (formula/rows) and — where the driver moves it —
  a ▲/▼ **scenario delta** (OPEX, offset, net, energy, utilization). `scenario.ts` gained
  `avgUtilization`; `kpiDetails` now takes `costs` + `serviceLifeYears` and computes
  resilience/TCO/cost-per-move (pure). Tests updated (208 green).
- `kpiDetails` is web-only (PPTX doesn't import it) — exports unaffected.

## 2026-06-22 — Step 4 rebuild, slice 3: Recharts charts with chrome

- Added **Recharts** (`^3.8.1`, React-19 compatible) for the web chart render.
- Migrated the charts that gain from interactivity to themed Recharts with **tooltips,
  crosshairs, and annotations**: Payback (line + break-even `ReferenceLine`), TCO (composed
  stack + net line), Utilization (grouped bars), CAPEX (floating range bars), Battery SoC
  (multi-line + DoD `ReferenceLine`). Each gets a one-line insight **caption**.
- Shared `charts/recharts/ChartKit.tsx` keeps everything on the TAL system (Toyota Type,
  `palette.ts`, token colors, custom tooltip) — not the generic library look.
- **Duty cycle** (100% CSS bar) and **Charging** (table) stay bespoke — they don't benefit
  from a charting lib. `FlowDiagram` stays bespoke (node-link).
- **PPTX/Excel untouched**: the pure series builders are unchanged, so the export render
  path and all parity tests stay green (208 tests). Deleted now-dead `svgScale.ts`.

## 2026-06-22 — Step 4 rebuild, slice 2: bento shell + driver rail + scenario A/B

- New **bento layout** (`.rom2-*`): sticky left **driver rail** (`RomDrivers`) + a 4-column
  bento of cards (`RomBento`), replacing the scroll-spy long page. Responsive 4→2→1.
- **Scenario A/B**: the rail edits in-memory driver overrides (operators, shifts, labor $,
  energy $, maintenance %, buffer %, service life); a Baseline/Scenario toggle recomputes the
  whole dashboard live via `computeFleetModel`. "Apply to baseline" persists the overrides;
  "Reset" clears them.
- **KPI deltas**: KPI tiles show a ▲/▼ chip vs baseline in scenario mode (`diffKpis`).
- Removed the buried `RomEconomics` 2-input card and the dead `RomVisuals` (its inputs are now
  drivers in the rail; the operation map/charts moved into the bento). Charts reuse the
  unchanged pure series builders — PPTX/Excel untouched.

## 2026-06-22 — Step 4 rebuild, slice 1: scenario engine (pure)

- First slice of the Step 4 interactive-dashboard rebuild (design:
  `docs/superpowers/specs/2026-06-22-step4-dashboard-rebuild-design.md`).
- New pure `src/lib/scenario.ts`: `applyDrivers` (non-mutating driver overrides onto a
  project), `scenarioKpis` (comparable scalars from a `FleetModel`), `diffKpis`
  (scenario − baseline, null-payback safe). Recomputes via the existing pure
  `computeFleetModel`; scenario state is in-memory (no new persisted fields). 7 unit tests.
- No UI/behavior change yet — engine only.

## 2026-06-22 — Step 3 flows table: fit-to-width, full AGV names, wrapping headers

- **Fit-to-width scaling:** the fixed-width flows table now scales down (root `zoom` via
  a ResizeObserver in `FlowsTable.tsx`) to fit the available width on any screen instead
  of horizontal-scrolling — never scales above 1, stays crisp.
- **Full AGV name per flow:** widened the Vehicle column (188→280px) so the longest name
  ("8HBC40A Automated Pallet Truck") shows in full, not truncated.
- **Wrapping headers:** `thead th` now wraps to two lines (`white-space: normal`) so the
  wide headers (Distance (round trip), Throughput (Moves per Hour), Route Average Speed)
  no longer force wide columns — freeing horizontal space; the numeric/output columns were
  narrowed to match.

## 2026-06-22 — Header 3-col grid (no overlap), centered title, restore 80% density

- **Header layout:** restructured `hero-top` into a 3-column grid (brand · meta · actions)
  so the meta line is bounded by its column and flows all fields (now 5, incl. TAL
  Engineer) as one centered wrapping row — fixes the TAL Engineer field overlapping the
  unit toggle. Scales to any field count.
- **Centered page title** again (`.page-header`/`.page-title`).
- **Restored `html { zoom: 0.8 }`** as the standard density (the team's preferred 80%
  view). Root `zoom` keeps `100vh` layouts correct and is stable (a viewport-calc zoom
  would oscillate); different screen widths are handled by responsive breakpoints, not by
  varying the zoom. Supersedes the earlier removal — native scale read as "too big."

## 2026-06-22 — Remove global zoom (fixes scaling/blur); add TAL Engineer to ribbon

- **Scaling/blur fix:** removed `html { zoom: 0.8 }`. The non-integer zoom downscaled
  raster images (blurry Step 2 vehicle cards) and skewed `100vh`/flex math (entry cards
  not filling the page), and behaved differently per display. The app now renders at
  native scale and sizes responsively.
- **TAL Engineer in the ribbon:** added the `bastianRep` ("TAL Engineer") field to the
  Step 00 Project Details panel and the persistent header meta line (live-synced like
  the other fields). PPTX already maps `bastianRep` → `[TAL Representative]`
  (`src/lib/pptx/tokenMap.ts`), so the deck was already covered.
- **More compact ribbon:** slimmed the Project Details panel padding/typography and
  moved it to a 5-column grid (Rev · Opp · Customer · Project · TAL Engineer), 5→3→2→1
  responsive.

## 2026-06-21 — Light mode is the default theme

- Default theme flipped dark → light (`app/layout.tsx` `data-theme`, plus the
  `useTheme` initial state and no-preference fallback in `src/lib/uiPrefs.ts`). Users
  who explicitly toggled a theme keep their choice (saved localStorage value still wins).

## 2026-06-21 — Compact page header standard, header OPP fix, pre-push gate

- **Compact page header:** restyled `.page-header`/`.page-title` to match Step 3/4's
  `.engine-head` (no surface banner / border / heavy padding; left-aligned) so every
  step uses the same space-saving title block. Applies to Step 0/1/2 with no JSX change.
- **Header OPP fix:** Steps 1–4 now pass `opportunityNumber`/`opportunityType` into
  `PersistentHeader` (previously omitted), so the OPP number shows and stays in sync
  across all steps, not just Step 00.
- **Pre-push gate:** added `.githooks/pre-push` (typecheck · `check:arch` · tests) and a
  "Pre-Push Checklist" in `CLAUDE.md` to run before every push.

## 2026-06-21 — App-wide 80% density + Step 00 details panel, live sync, layout

- **App-wide display density:** `html { zoom: 0.8 }` so the standard view matches the
  80% browser-zoom density the team prefers (viewport units / full-height layouts stay
  correct under `zoom`).
- **Step 00 Project Details panel:** inline-editable Rev / Opp (+ OPP/LEAD) / Customer /
  Project on the setup page, **synced live two-way** with the persistent header bar —
  each field saves on change and both surfaces subscribe to `subscribeProjects`; a
  focus/editing guard avoids clobbering the field being typed. Fixed the OPP number not
  mirroring (Step 00 now passes `opportunityNumber`/`opportunityType` into the header).
- **Step 00 layout:** settled on **three large vertical cards** (icon-top, description,
  accent CTA) after iterating; removed the hover/featured red top-bar; full workspace
  width; `.step0-fill` grows the card grid to fill the viewport height.

## 2026-06-21 — Step 00: three explicit entry modes

- Redesigned the entry screen (`app/projects/[id]/step0/page.tsx`) from two cards to
  **three peer cards** matching the product's three ways to begin: **Start New**,
  **Import Customer Questionnaire**, and **Import Previous Revision**. The old single
  "Import" button conflated a customer-supplied questionnaire with a prior revision of
  this app; they are now distinct.
- The two import cards reuse the existing parsers unchanged (`importProjectFromJson`,
  `parseProjectPdf`) — no new parser. They differ only in accepted file types
  (`.json` for the customer questionnaire, `.pdf,.json` for a previous revision) and
  framing; an `importMode` state drives the hidden file input's `accept`.
- New `.decision-trio` layout in `globals.css` (3 → 2 at 1000px → 1 at 600px), reusing
  the `.decision-card-v` styling; dropped the binary "OR" divider.
- Documented Step 00 in `docs/SPECIFICATION.md` (previously undocumented). The
  customer-facing questionnaire artifact itself (a standalone web form exporting the
  wrapped JSON) is specced as a pending follow-up sub-project, not built here.

## 2026-06-20 — Step 4: charts on the TAL brand palette (pass 3)

- Centralized the data-viz palette in `src/components/rom/palette.ts` (TAL red · classic-blue ·
  golden-orange · green · slate) and shared it between the KPI tiles and the charts.
- Recolored the off-brand chart series — Duty Cycle and Battery State-of-Charge now use the brand
  palette instead of ad-hoc hex (#6aa9ff/#46c19a/#e0a23c/#9b7ad6). CSS-based charts (CAPEX,
  utilization, charging) already used `--accent`/neutral, so they were left as-is.

## 2026-06-20 — Step 4: console restructure (pass 2)

- The dashboard sections now read as a **console**: the heavy nested section surface is dropped so
  cards sit on the page, and each section leads with a header bar — accent **number chip · title ·
  sub · hairline rule**. Cleaner hierarchy, more "dashboard," less boxed-in. Scoped to `.rom-visuals`
  (Fleet Engine / step3 untouched). CSS-only.

## 2026-06-20 — Step 4: interactive KPI tiles (Power BI-style)

- KPI tiles are now **interactive** (`KpiTile`): hover or focus reveals a popover with that metric's
  breakdown — formula, mini bars, and rows — and **click pins** it open (touch/keyboard friendly).
- Per-KPI detail is a **pure builder** (`src/lib/kpiDetails.ts`) so the same breakdowns can feed the
  PPTX deck later. Mini-bars use the **TAL extended brand palette** (red · classic-blue ·
  golden-orange · slate) — a deliberate, on-brand color deviation for data graphics.
- `RomKpis` now takes the model subset + names; the page passes them. Test added for `kpiDetails`.
  (Pass 1 of the dashboard rework: console restructure + chart palette + PPTX parity to follow.)

## 2026-06-20 — Step 4 dashboard polish (visual pass 1)

- **KPI hero hierarchy:** the two headline KPIs (Total fleet, ROM CAPEX) now carry a top accent
  bar + larger figure so they read as the headline; all KPI cards gain depth (`--shadow-card`) and
  a subtle hover lift. Sharper engineer-facing scan order.
- **Cards:** depth shadow, accent "tick" before each eyebrow for consistent identity, responsive
  padding.
- **Spacing:** cleaner section rhythm (28px between the four sections; cards keep the tighter 16px);
  mobile padding/size scale-downs. CSS-only, within the TAL design system.

## 2026-06-19 — PPTX: per-flow cycle-math appendix (figures in the formulas)

- New **`fillFlowMath`** appendix: each flow's cycle math with the actual figures substituted
  into the formula — `out + back + load + unload + lift = cycle`, then `Q × cycle ÷ 3600 =
  vehicles` — one row per assigned flow. Reuses `cycleDerivation` so the deck and the web panel
  show identical worked numbers.
- Paginated across appended appendix slides (11 flows/slide) via `cloneSlide`. The export now
  computes the model up front so it can clone the right number of appendix slides before removal.
- Test added; SPEC/CHANGELOG updated.

## 2026-06-19 — PPTX: dedicated Methodology appendix slide

- **New slide-clone capability** (`cloneSlide` + `setSlideTitle` in `ooxml.ts`): the deck pipeline
  could only *remove* slides; it can now *append* one, cloned from a content shell (wires the slide
  part + rels, `[Content_Types]` override, presentation relationship, and `sldIdLst` entry).
- **Methodology appendix** (`fillMethodology` in `tables.ts`) is appended to every export — a
  reference table (Stage · Formula · Variables · Why) built from the **same `src/content/methodology.ts`**
  the web Methodology panel uses, so the deck now carries the variable definitions + rationale.
- `fillBodyPlaceholder`/`setSlideTitle` now share a `fillPh` helper. Tests: cloneSlide round-trip
  (deck re-opens, +1 slide, control parts wired) + fillMethodology content.

## 2026-06-19 — Methodology panel collapses (accordion)

- The Step 4 Methodology explainer is now a **collapsed accordion** (native `<details>`): each
  stage is a click-to-expand row (first open), so the section is no longer a long wall of text.
  Chevron rotates on open; progressive disclosure matches the app's inline-minimal pattern.

## 2026-06-19 — Step 4 · 04 Methodology: define the variables + explain the why

- New **`MethodologyPanel`** (content in `src/content/methodology.ts`) leads the Step 4
  Methodology section. The calcs previously showed formulas but never said *what the variables
  are* or *why* the math is shaped that way; this closes that gap. For each stage — Cycle time,
  Raw demand, Charging availability, Buffer, ROI/payback, OPEX — it presents the formula, a
  variable glossary (symbol → meaning + unit), and a "why this works" rationale.
- Engineering-datasheet styling within the TAL design system (Toyota Type, accent red, dark
  theme): formula slab, accent symbol-chips, red-ruled "why" aside, staggered load reveal.
- Content-as-data (like `help.ts`); content-integrity test added.

## 2026-06-19 — /simplify: unify the derivation trigger + build derivations lazily

- **FlowRow now uses the shared `DerivTrigger`** instead of its own open-state + ref + inline
  `DerivationPanel` — one trigger implementation across all three tiers (Flows/Charging/Buffer).
- **Derivations are built lazily**: `DerivTrigger` takes a `() => Derivation` builder and only
  materializes it when the panel opens, so table rows no longer build a full derivation per row on
  every render. No behavior change.

## 2026-06-19 — Fleet math: every cycle input variable made visible

- The Raw `cycleDerivation` now opens with an **Inputs** section listing every variable that feeds
  the cycle — distance (one-way), loaded/empty speed, route pace, load & unload times (transfer
  method), lift height/speed, throughput — each with its value and source, so it's clear *what*
  goes in and the worked steps show *how* each is used (`distance ÷ (speed × pace)`, etc.).
- Web panel renders the inputs as their own lighter rows; the PPTX lists them on one caption line
  (worked steps stay in the table). New `kind: 'input'` on `DerivStep`.

## 2026-06-19 — PPTX: worked derivations + independent tiers + table polish

- **Fleet Engine slides (S21/22/23) now lead with the worked derivation**, not bare per-flow sums.
  Each tier is an independent stage: a **meaning caption** ("TIER n — NAME" + what it does), the
  `Raw + Charging × Buffer = Total` progression strip with that tier lit, and a **worked
  derivation table** (Step · What it means · Calculation · Result) for a representative example —
  rendered from the same pure `src/lib/derivation.ts` model the web app uses. Replaces the
  per-flow detail tables (per-flow data still lives in the app).
- **Table symmetry:** sole-table slides (Requirements S18, Matrix S19/20, Investment S27) are now
  vertically centered in the body (`put({ center })`) so short tables sit balanced rather than
  floating at the top.

## 2026-06-19 — Fleet math: worked derivations for all three tiers

- **One pure derivation model** (`src/lib/derivation.ts`): `cycleDerivation` (Raw — travel +
  transfer + lift = cycle, then throughput × cycle ÷ 3600 = demand), `chargingDerivation`
  (usable Ah → runtime/recharge → availability → ⌈demand ÷ availability⌉ → +N), `bufferDerivation`
  ((base + charging) × (1 + buffer) ⌈⌉ = fleet). Each step carries the symbolic formula (what it
  means), the value-substituted form, and the result — so the math reads as a worked sheet, not a
  bare sum. Rendered two ways: the web panel and (next) the PPTX.
- **Web:** `DerivationPanel` is now generic (renders any `Derivation`); a shared `DerivTrigger`
  ("show the math") opens it. Extended from Raw-only to **Charging and Buffer** tables — each row
  on S3's Charging/Buffer tiers now has a formula button. FlowRow refactored onto the shared model.
- Tests: `derivation.test.ts` (cycle sum + ÷3600, plugged vs overnight availability, buffer ⌈⌉).

## 2026-06-17 — Branded ROM PowerPoint — P3 money slides (pricing table + payback chart)

- **S27 Investment** is now a **dynamic per-line pricing table** (`fillInvestment` in `tables.ts`):
  Vehicle · Qty · Unit Price (ROM range) · Line Total (ROM range), with a red TOTAL row — from
  `rom.pricing.lines`, formatted with the shared `money()`.
- **S28 ROI** renders the **payback-curve chart** (`src/lib/pptx/romChart.ts` → `renderPaybackChartPng`,
  reusing the pure `paybackSeries`): cumulative cash flow crossing zero at break-even, with the
  service-life window owned by the chart. The chart sits on top with an ROI metrics table beneath
  (table-only fallback in non-DOM contexts).
- `content.ts` reduced to `fillKpis` (S25/26 only); Investment/ROI moved to native tables/charts.
- Export only renders the S24/S28 canvas images when those slides survive the section picker
  (skips wasted PNG encoding). Tests: `fillInvestment` (pricing + TOTAL), `fillRoi` (table-only +
  chart-embedded), `fillKpis`.

## 2026-06-17 — Branded ROM PowerPoint — Fleet Engine as web-app data tables

- **S21/22/23 now render the actual web-app Fleet Engine tables** (not a summary chart): each
  slide shows the `Raw + Charging × Buffer = Total` **progression strip** plus that stage's
  detail table — Raw = Flows table (Vehicle · Route Input · Output bands; #/Vehicle/Transfer
  Type/Route Avg Speed/Origin/Destination/Distance/Moves-hr/Cycle/Vehicle Count), Charging =
  Flow/method/cycle/vehicles/runtime/recharge/availability/charging, Buffer = Flow/Base/+Charging/
  ×buffer/Fleet. Native editable `<a:tbl>` (`fillFleetEngine` in `tables.ts`), so they work
  without a DOM — the canvas approach (`engineChart.ts`) is removed.
- **`table()` gains grouped super-headers** (`bands`, via gridSpan/hMerge) for the Raw table's
  Vehicle / Route Input / Output grouping.
- `fillRomContent` → `fillRomMoney` (S25–28 only); `fillFleetEngineText` removed (tables replace
  it). `TAL_RED` exported from `ooxml.ts` (deduped); shared `appendOverflow` empty/+N-more helper;
  named detail-column widths. Canvas helpers (`canvas.ts`) trimmed to what `flowDiagram.ts` uses.
- Tests updated: `fillFleetEngine` (progression strip + stage table on S21–23, placeholder
  cleared), money-only `fillRomMoney`.

## 2026-06-17 — Branded ROM PowerPoint — Fleet Engine charts + placeholder cleanup

- **Fleet Engine slides (S21/22/23) now render as charts matching the web app's engine-result
  panel** — TOTAL FLEET number, the `Raw + Charging × Buffer = Total` build-up bar (the active
  stage + Total lit), demand KPIs, and the per-vehicle breakdown — drawn on an offscreen canvas
  (`src/lib/pptx/engineChart.ts`, dark card + TAL red, Toyota Type / mono fonts) and embedded via
  `addImage`. Falls back to the text slides (`fillFleetEngineText`) in non-DOM export contexts.
- **Shared canvas helpers** extracted to `src/lib/pptx/canvas.ts` (palette, fonts, `newCanvas`,
  `roundRect`, `toPngBytes`); `flowDiagram.ts` refactored onto them (removes duplication).
- **`removeBodyPlaceholder`** clears the empty body placeholder on graphic slides (tables S18–20,
  diagram/charts S21–24) so content no longer sits over a "click to add text" ghost in edit mode.
- `fillRomContent` split into `fillFleetEngineText` (S21–23 fallback) + `fillRomMoney` (S25–28).
- Tests: `removeBodyPlaceholder`, `fillFleetEngineCharts` (image on S21–23 + placeholder cleared),
  updated content tests. Charts are browser-only, so pixel output isn't unit-tested.

## 2026-06-17 — Branded ROM PowerPoint — P3a (material-flow diagram image)

- **`addImage` in `ooxml.ts`** embeds a PNG as a native `<p:pic>`: writes the media part, adds a
  fresh slide relationship, and inserts the picture shape (template already declares the `png`
  content-type, so no `[Content_Types]` edit). Reusable for future chart images.
- **`src/lib/pptx/flowDiagram.ts`** (`renderFlowDiagramPng`) draws the material-flow network —
  locations as nodes, flows as labelled arrows (moves/hr · vehicle) — on an offscreen `<canvas>`
  with a longest-path column layout, and returns PNG bytes. Browser-only; returns `null` in
  non-DOM contexts.
- **S24** now shows the diagram image on top with a compact flow table beneath
  (`fillMaterialFlow`, was `fillFlows`); falls back to the full flow table when no image renders.
- Tests: `addImage` (media part + fresh rId + `<p:pic>` re-parse, no-op on removed slide) and
  S24 with/without a supplied PNG. **P3 remaining:** money-slide charts + dynamic pricing rows.

## 2026-06-17 — Branded ROM PowerPoint — P2 (requirements + matrix + flows via native tables)

- **Native editable `<a:tbl>` table builder** added to `ooxml.ts` (`table()`): explicit cell
  borders/fills (TAL-red header, no table-style dependency) so it renders identically in
  PowerPoint/Keynote/LibreOffice. Appended as a `<p:graphicFrame>` in the slide body.
- **`src/lib/pptx/tables.ts`** fills three step slides from project data:
  - **S18 Application Requirements** — requirement → value table (imperial), captured rows only.
  - **S19 Vehicle Selection Matrix** — per-chassis verdict (GREEN/YELLOW/RED, color-filled) +
    failing/review notes, for **all** candidate chassis (selection rationale).
  - **S20 Vehicle Selection Matrix** — gate × vehicle grid (✓/✗/~/–) from `qualifyVehicle`;
    only gates that ran are shown.
  - **S24 Material Flow** — flow list table (route, distance, moves/hr, layout, lift, vehicle).
- Wired into `exportBrandedRomPptx` after the P1 fills; each no-ops on a removed slide.
- Tests: `table()` re-parse test + an end-to-end `tables.test.ts` that fills S18/19/20/24 on the
  real template with live vehicle data and confirms the deck re-parses. **P3** = material-flow
  diagram image, charts, dynamic pricing/mix rows.

## 2026-06-17 — Branded ROM PowerPoint — P1 (Fleet Engine math + money slides) + filename

- **Content fills the template's existing body placeholder** (`<p:ph idx="1"/>`) instead of
  appending free-floating text boxes — fixes content landing in its own box rather than the
  branded layout. New `fillBodyPlaceholder` in `ooxml.ts` rewrites the placeholder `<p:txBody>`;
  content inherits the slide's position/style. `appendShapesToSlide`/`textBox` kept for P2
  graphics (no placeholder).
- **Fleet Engine math** added (`src/lib/pptx/content.ts`, mirrors `computeFleetModel` waterfall):
  S21 Raw fleet (raw → base = ⌈Σ demand⌉), S22 Charging (availability → +N), S23 Buffer
  ((base + charging) × (1 + buffer) → fleet sold).
- **Money slides**: S25/26 KPIs, S27 Investment Summary (CAPEX range + fleet + mix), S28 ROI
  (payback + labor offset + opex). All from `computeFleetModel`; content lives in code, template
  stays a clean shell; skips any slide the user removed.
- **Filename convention**: `Rev# Opp# Customer Project.pptx` (`buildFilename`).
- OOXML test extended: `fillBodyPlaceholder` writes into the placeholder (no new shape, re-parses
  cleanly), no-op on removed slide. P2 = App Req / Matrix / Material Flow + graphics + dynamic tables.

## 2026-06-17 — Branded ROM PowerPoint export (template-fill) — P0

Replaces the from-scratch `pptxgenjs` deck with a **template-fill** pipeline over the official
35-slide TAL ROM deck (`public/templates/tal-rom-template.pptx`), preserving its theme, masters,
and media. Client-side only (PizZip), editable native output.

- **Section Picker** (`PptxSectionPicker`) opens from the Step 4 export bar and the header menu:
  choose which sections to include; **Product Overviews auto-limited to the fleet chassis**
  (vehicles assigned to flows; Cleanfix never).
- **OOXML slide removal** (`src/lib/pptx/ooxml.ts`): drops unselected slides and prunes
  `presentation.xml` (sldIdLst), `presentation.xml.rels`, and `[Content_Types].xml`; verified by
  a node round-trip test (deck re-parses, counts/control files consistent).
- **P0 fills** the cover (S1) + contact (S34) bracket placeholders from project fields
  (`src/lib/pptx/tokenMap.ts`); unfilled fields keep their editable brackets.
- Removed `src/lib/pptxExport.ts` + the `pptxgenjs` dependency (folder hygiene). Token/slide
  contract in `docs/PPTX-TOKEN-CONTRACT.md`. P1 (KPIs/Investment/ROI tables) + P2 (other step
  slides) to follow.

## 2026-06-14 — Governance consolidation + architecture-invariant pre-commit hook

- **Single source of truth:** moved governance into the in-repo `CLAUDE.md` (was an untracked
  parent-folder copy); reconciled the committed `ARCHITECTURE.md` §3 gate model. Parent-folder
  `CLAUDE.md`/`ARCHITECTURE.md` duplicates removed.
- **`scripts/check-architecture.mjs`** (`npm run check:arch`) enforces ARCHITECTURE.md §6
  invariants: calc-layer purity (no React/fs/next/localStorage in `src/calc/`), step module
  boundaries (no cross-step component imports), Toyota-Type-only fonts, and vehicle data in
  JSON only.
- **Tracked pre-commit hook** (`.githooks/pre-commit`, enable via `git config core.hooksPath
  .githooks`) runs the check and blocks commits that touch the data model / architecture
  without a CHANGELOG entry. `--no-verify` bypasses intentionally.

## 2026-06-14 — Environment fields tri-state + permissive-pass + temperature consolidated

Fixes: Indoor/Ambient/No-ramp appeared pre-selected at start, and a chosen permissive
answer showed "Not set" in the matrix.

- **Tri-state environment fields.** `outdoorRequired` and `rampRequired` are now `.optional()`
  (no `.default(false)`); storage no longer pre-sets them; the form toggles highlight only on
  an explicit value (`=== false`/`=== true`, and `=== opt` for temperature — dropped the
  `?? 'ambient'` fallback). Nothing is pre-selected until the engineer chooses.
- **Permissive answers pass green** (not "Not set"): Operating Environment = Indoor, Ramps =
  No, Temperature = Ambient all evaluate to a green PASS; only an unanswered field skips.
- **Temperature is now ONE gate** (`temperature_env`) with answer-driven severity — Ambient
  green, Refrigerated soft/YELLOW, Freezer hard/RED — replacing the separate `freezer` +
  `refrigerated` gates (kills the duplicate temperature rows). `qualifyVehicle` now groups by
  each gate's **result** severity, not the spec's, so one gate can be hard or soft.
- Removed the orphaned `booleanGate` helper. Verified env fields round-trip through storage.

## 2026-06-14 — Gate bar always shows every hard gate (answered or not)

- The matrix bar now renders **all hard gates** as segments whether or not they've been
  answered — unanswered hard gates show as a dimmed "Not set" segment, so the full set of
  hard requirements is always visible. Soft gates still appear only once they're in play
  (keeps the Refrigerated/Ramp clutter out until selected). Count = `passed / total shown`;
  tooltip badges add a **Not set** state. (Refines the earlier "only applied checks" pass.)

## 2026-06-14 — Gate bar shows only applied checks (no N/A clutter / repeats)

- The gate-bar segments and hover tooltip now render **only evaluated gates** — skipped
  no-constraint gates are omitted instead of shown as "N/A". This removes the apparent
  "repeats" (the Freezer + Refrigerated rows both showed N/A under Ambient) and the
  confusing "N/A when answered" for permissive answers (Ambient / Indoor / No ramps /
  Floor-Floor). Count and bar stay in sync with the tooltip.
- (No code change for the "Outdoor PASS" report — the API already serves CB18
  `outdoorCapable=false`; that was a stale in-memory vehicle cache from before the JSON
  edit, cleared by a full page reload.)

## 2026-06-14 — Step 3 & 4 layout: summary aligned with content, nav raised

- The top summary bar (Step 3 Total Fleet card / Step 4 ROM KPIs) now lives **inside the
  content column**, aligned with the first section (Raw Fleet / ROM), instead of spanning
  full width above the two-column layout. The sticky side nav (Fleet Build-Up / ROM Proposal)
  now starts at the top, level with the summary, and both stick at the same offset (126px).
- Removed the hero-height `ResizeObserver` / `--engine-hero-h` plumbing on Step 3 — the nav
  no longer needs to offset below a full-width hero. Step 4 `form-with-nav` gains the
  `engine-layout` class so its nav uses the same 126px sticky offset.

## 2026-06-14 — Ramp is a Yes/No review · vehicle outdoor/freezer data

- **Ramp is now a Yes/No question** (`rampRequired`). "Yes" auto-flags a YELLOW review on
  every vehicle (the gate never auto-passes); grade + distance inputs appear only when Yes.
  Gate keys off the boolean (falls back to legacy `maxRampGrade > 0`). Gate renamed "Ramp".
- **Vehicle data:** set CB18 `outdoorCapable` → false. Per spec, no current vehicle is
  outdoor- or freezer-capable, so Outdoor → all RED, Freezer → all RED, Refrigerated → all
  YELLOW until a capable vehicle is added.

## 2026-06-14 — Environment gates: temperature tiers, ramp auto-yellow, outdoor relabel

- **Temperature Environment (Ambient / Refrigerated / Freezer)** replaces the Freezer Yes/No.
  Ambient → no gate; **Refrigerated** → soft (YELLOW) on non-freezer-rated vehicles;
  **Freezer** → hard (RED). Split into two gates (`freezer` hard, `refrigerated` soft) so the
  severity is static per gate. New `temperatureEnvironment` field; legacy `freezerCapable`
  boolean still maps (true ⇒ freezer) for back-compat.
- **Ramp grade auto-yellows.** Any ramp on site (grade > 0) is now a YELLOW review for every
  vehicle regardless of its rated grade — gradeability needs a site check (the gate no longer
  auto-passes on a comparison).
- **Outdoor → Operating Environment (Indoor / Outdoor)** choice; gate unchanged (Outdoor =
  hard RED if not rated, Indoor skips).
- **Card "Lift" row shows the class name** — `Forklift · 14.7 ft`, `Lift table`,
  `Floor-to-floor`.

## 2026-06-13 — Lift modeled by class + pick/drop heights (elevation-change gate)

Replaces the single "max lift height" number with a vertical-transfer model that
distinguishes forklift / lift table / floor-to-floor.

- **`liftClass` on every vehicle** (`forklift | lift_table | floor`): CB18 forklift; E7 &
  ML2 lift table; 8HBC, 8TB, M10 floor. (ML2/M10/8TB inferred — flagged in SPEC for cutsheet
  confirmation.)
- **Step 1 captures Pick Height + Drop Height** (ft above floor; both default 0 = floor-to-
  floor). Replaces the conditional "Max Lift Height" input. Drop Height carries the hard
  gate pill; Pick Height none.
- **Lift / Transfer gate** qualifies by elevation change: skips when no above-floor transfer;
  forklift passes if reach ≥ the higher height; lift table passes only if pick == drop
  (matched height); floor fails any above-floor transfer. Legacy `maxLiftHeightFt` is kept as
  a fallback when pick/drop are unset (and for import round-trips).
- **Card "Lift" row** + spec-sheet "Lift type" row show the class. Exports (PDF/XLSX/PPTX)
  now report pick/drop heights.
- Readiness meter no longer counts a lift input (always 11 qualification inputs).

## 2026-06-13 — Ramp grade is now a soft (YELLOW) gate

- **Ramp grade gate changed from hard (RED) to soft (YELLOW).** A vehicle that can't handle
  the required grade is now a "Review" (YELLOW), not "Not Compatible" (RED) — gradeability is
  rarely an absolute blocker. `numericGate` gained an optional `severity` (defaults hard);
  ramp passes `'soft'`. Step 1 "Max Ramp Grade" pill is now amber `soft`. Outdoor/Freezer
  stay hard (RED) and default to not-required (skipped until set).

## 2026-06-13 — Comparison modal UX: neutral diff + best-value markers

- **Differences no longer highlighted in red.** Red means "Not Compatible" elsewhere, so
  tinting differing cells red was misleading. Now identical rows are dimmed and differing
  rows get a neutral emphasis — the eye lands on what actually distinguishes the vehicles.
- **Best-in-row marker (green ★).** For specs with a clear better direction, the winning
  vehicle's cell is marked: Max payload / Max lift / Speed / Max ramp grade (higher),
  Battery life (`ratedAh/dischargeA`, higher), Charge time / Turning radius / Price midpoint
  (lower). Only shown when ≥ 2 vehicles have a value and they differ.
- Direction metadata added as optional `SpecRow.compare` in `vehicleSpecSections()` (shared
  source; back-of-card spec sheet ignores it).

## 2026-06-13 — New 8tb tugger render

- Replaced the 8tb50a image with a new tugger render. The supplied export was partially
  de-backgrounded (leftover low-alpha haze in some corners), cleaned with a Pillow alpha
  threshold (`alpha < 130` → transparent) and auto-cropped to the alpha bbox for even
  scaling, consistent with the other vehicles.

## 2026-06-13 — Vehicle images: transparent backgrounds + even scaling

- **Removed baked-in white backgrounds** from `m10.png` and `8tb50a` (was a JPEG → now
  `8tb50a.png`, JSON updated, old `.jpg` deleted). Background flood-filled to transparent
  so both sit on the dark image tile like the other four vehicles.
- **Auto-cropped all six vehicle PNGs to their content** (alpha bounding box + small uniform
  margin) so each vehicle fills its frame. With the existing `object-fit: contain` + flex
  centering, every vehicle now scales to a consistent size and is centered (no more "some
  look bigger" from uneven built-in whitespace).

## 2026-06-13 — /simplify cleanup pass (behavior-neutral refactor)

DRY / dead-code cleanup, no behavior change (160/160 tests green, tsc clean):
- **Unit conversions consolidated onto `src/lib/utils/units.ts`.** Removed duplicated
  conversion constants/factors: `vehicleDisplay.ts` now routes all lbs→kg / ft→m / in→mm /
  °F→°C / fps→m/s through `units.*.toMetric`; deleted the private `FT_PER_M`/`M_PER_FT`
  constants in `step3/FlowRow.tsx`, `step3/MethodSelect.tsx`, `step3/SpeedsUsedSelect.tsx`
  in favor of `units.distance.toMetric/toImperial`.
- **Battery DoD constant deduped.** `vehicleDisplay.batteryLifeDisplay` now imports
  `DEFAULT_DOD` from `src/calc/types` instead of a local `USABLE_DOD = 0.8` shadow copy.
- **Unexported internal-only helpers** in `vehicleDisplay.ts` (`canLift`, `liftDisplay`,
  `rampDisplay`) — they had no external importers.

Reviewed-and-skipped (would change behavior or wrong altitude): RomEconomics `fmtCurrency`
(full `$65,000` is intended for the rate input; shared `usd` abbreviates to `$65K`);
moving `isTAL` into `vehicleLibrary` (that module imports `fs` — would pull server code into
the client bundle); converting `PersistentHeader` theme to CSS (it owns the toggle, so its
own state stays in sync — no desync); React `useMemo`/`useCallback` micro-opts on Step 2
(child isn't memoized, n=6 vehicles — no real benefit).

## 2026-06-13 — Fix card logo theme desync (CSS) · visible dark-mode hover

- **Card TAL badge now swaps via CSS** keyed off `html[data-theme]` instead of a per-card
  `useTheme()` state. The hook holds independent state per component, so toggling theme in
  the header left the card's logo stale (black logo shown in dark mode). Rendering both
  logos and toggling with `[data-theme]` selectors keeps it always in sync.
- **Card hover is now visible in dark mode**: a dark drop-shadow alone was invisible on the
  dark background. Hover now brightens the border and lifts the card (`translateY(-2px)`),
  which reads in both themes.

## 2026-06-13 — Status indicator restyle · spec-sheet/close overlap · theme-aware card logo

- **Status indicator** is now a flat semantic icon + colored label (check / alert-triangle
  / x) instead of a glowing dot — applied on cards and reused in the comparison modal's
  Status row. Removed the `.tl-dot` glow and `.cmp-status` styles.
- **Fixed spec-sheet/close overlap** on the card back: the "Spec sheet ⤓" download was
  absolutely positioned and sat on top of the ← close button; both now live in an in-flow
  title-bar actions cluster.
- **Theme-aware card TAL badge**: light mode uses `TAL-Logo-Black.png`, dark mode
  `TAL-Logo-White.png` (matches the header). White-on-light was invisible before.

## 2026-06-13 — Back face = full specs only · comparison modal = full specs

- **Back of card is now the full spec sheet only.** Removed the Qualification tab and tab
  switcher (the front gate-bar hover tooltip already covers qualification). Deleted the
  orphaned `WhyBreakdown` component and its CSS, plus orphaned `.veh-back-tab*` CSS.
- **Front footer button renamed** "View details →" → "Full Spec Sheet →".
- **Comparison modal now shows the full spec sheet**, not just the card specs — grouped
  into the same sections as the back-of-card sheet, vehicles as columns, differing cells
  highlighted.
- **Shared `vehicleSpecSections()`** in `vehicleDisplay.ts` is the single source for the
  full sheet; both `VehicleSpecSheet` and `ComparisonModal` render from it (no drift).

## 2026-06-13 — Leaner card: Ah-only battery · drop verdict line · gate-bar hover tooltip

- **Battery row shows amp-hours only** (`533 Ah`) — dropped the kWh figure (cards + modal).
- **Removed the always-visible verdict line** ("Rated only to 95°F…") — it took too much
  vertical room on every card.
- **Gate bar now has a hover/focus tooltip** showing the full breakdown at a glance: each
  gate with a status dot, name, Pass/Fail/Review badge, and the reason for any fail/review.
  Segments thicken on hover to signal interactivity. Replaces the verdict line's role.
- Removed orphaned `.veh-verdict` and `.spec-headroom` CSS (folder hygiene).

## 2026-06-13 — Compare selection moved fully into toolbar dropdown

- **Removed the per-card Compare checkbox.** Vehicle selection for comparison now happens
  entirely in the toolbar: a **Compare vehicles ▾** button opens a dropdown checklist
  (2–4 vehicles, Clear + Compare specs in the footer). Cards are unchanged by compare state.

## 2026-06-13 — Compare controls moved to toolbar · Battery Life replaces Charge row

- **Compare controls relocated** from a floating bottom bar into the filter toolbar
  (right-aligned): selection count + Clear + Compare specs. Removed `.cmp-bar`.
- **Battery Life row replaces Charge** on cards and in the comparison modal. Shows an
  estimated runtime range per charge (`8.5–10.7 hrs`): `ratedAh × DoD / dischargeA`,
  low end at 80% usable depth-of-discharge, high end at full discharge. Added
  `batteryLifeDisplay`, removed the now-orphaned `chargeDisplay` helper (folder hygiene).

## 2026-06-13 — Step 2 vehicle comparison tool

- **Compare checkbox** on each card image (top-left). Select 2–4 vehicles to reveal a
  floating **compare bar** (Clear · Compare specs).
- **`ComparisonModal`** — side-by-side spec table (vehicles as columns; Status, Capacity,
  Max Lift, Max Ramp Grade, Max Speed, Battery, Charge Time, Payloads, Transfer as rows).
  Differing cells are highlighted. Closes on Escape / ✕ / backdrop / selection < 2.
- **`src/lib/vehicleDisplay.ts`** — extracted the card's inline spec formatters into shared
  pure functions so card and modal render identical strings; `VehicleCard` now imports them.
- Comparison is informational only — never selects a vehicle (ARCHITECTURE.md).

## 2026-06-13 — Card front-in-flow height fix · remove spec-row gap

- **Flip-card height fix.** Front face now sits in normal flow (drives card height); only
  the back face is absolutely positioned. Removes the brittle fixed `min-height` that was
  clipping the Transfer row and "View details" footer.
- **Removed large gap** below spec rows: dropped `margin-top:auto` on `.veh-foot` and the
  front `min-height`, added `align-items:start` to the grid so cards hug their content.

## 2026-06-13 — Remove load dimension gates · fix card content clipping

- **Load dimension gates removed.** `load_length`, `load_width`, and `load_height` hard
  gates have been removed from the gate engine. Physical deck dimensions are no longer
  evaluated — the engineer handles physical fit assessment. Related `GatePill` labels on
  Load Length / Load Width / Load Height in Step 1 removed.
- **Vehicle card min-height increased to 800px** so all 7 spec rows and the "View
  details →" footer are always visible without clipping.

## 2026-06-13 — Vehicle card visual overhaul: colored borders, larger traffic lights, image fix

- **Always-visible status border.** Removed the thin `veh-status-bar` strip. Cards now
  have a colored 1.5 px border (4 px top accent) in green / yellow / red at all times —
  not just on hover. Hover adds a subtle glow ring.
- **Image no longer compressed.** Added `flex-shrink: 0` to `.veh-img-area` so the hero
  photo stays at its natural 16:9 height even when the spec list grows.
- **Traffic light dots enlarged.** `.tl-dot` 10 px → 14 px; glow radius increased from
  4 px to 8 px; label weight 600 → 700.
- **Headroom ratio removed from Capacity row.** The `× 1.8× your load` annotation has
  been removed — was clutter when no weight had been entered yet.
- **Card `min-height` increased** from 600 px to 720 px to accommodate seven spec rows
  without the image compressing.

## 2026-06-13 — Gate indicator pills · vehicle card battery/charge/ramp rows · speed units

- **Gate indicator pills on Step 1 field labels.** Every field that feeds the gate engine
  now carries an inline `gate` pill (hard gates, TAL red) or `soft` pill (certifications,
  amber). The pill is a sharp 2 px-radius rectangle with `8px / 0.13em` Toyota Type,
  current-color border, and a background tint — sits at label baseline without disrupting
  form density. Aisle width (informational only) explicitly has no pill.
- **Vehicle cards — new spec rows:** Battery (`kWh · Ah` e.g. `25.6 kWh · 533 Ah`),
  Charge (`chargeTimeMin min (opp|swap)`). Speed units changed to dual-unit:
  `ft/s (mph)` imperial / `m/s (km/h)` metric.
- **Non-lift vehicle row.** Row 2 (formerly always "Max Lift") is now contextual:
  lift-capable vehicles (CB18, 8HBC40A) show Max Lift; non-lift vehicles show **Max Ramp**
  (`vehicle.specs.maxRampGrade %`) — a hard gate value that meaningfully differentiates
  the floor-only fleet (3 %–5 % spread across the library).

## 2026-06-13 — Step 2 card redesign · ROI card rewrite · no-lift vehicle gate + card fix

- **Step 2 vehicle cards redesigned.** Each card front now leads with a **verdict
  line** (one sentence: first failing gate reason, or "Meets all N requirements") and a
  **segmented gate bar** (one colored segment per gate: green pass / red hard-fail /
  amber soft-miss / dimmed skip + N/M count). Spec rows trimmed to four: Capacity
  (with headroom ratio), Max Lift (or Max Speed for non-lift vehicles), Payloads,
  Transfer. OEM / Integration / Fleet Software rows removed.
- **ROI card (`RomEconomics`) rewritten with local state.** The previous controlled
  component depended on the parent `costs` memo and a legacy `numberOfOperators`
  override field that was being pinned to 0 by a Zod `.default(0)` — causing the labor
  offset to always show $0. The new card owns `operatorsPerShift` and
  `fullyBurdenedRateUsdPerYear` as local `useState`; computation runs inline from local
  values, so the display updates on every keystroke regardless of the storage/render
  cycle. `useEffect` re-syncs when external project changes arrive. The schema field
  `numberOfOperators` is now `.optional()` (no default) and the ROI card clears it on
  edit so the derived product is always authoritative.
- **Burdened-cost input displays as currency.** The `type="text"` input shows `$65,000`
  at rest (via `Intl.NumberFormat`) and reverts to the raw number on focus for editing.
- **No-lift vehicles in the lift gate.** When `vehicle.calc.maxLiftHeightFt === null`
  (e.g. 8TB50A Automated Tugger) and a lift height is required, the `lift_height` gate
  now returns `passed: false, reason: "No lift capability — floor-level transport only"`
  instead of the misleading "Lifts to 0 ft". In the skipped path (lift not required),
  `vehicleValue` renders as "No lift" not "0 ft". The card spec row swaps "Max Lift"
  for "Max Speed" (`speedLoadedFps` → mph / km/h) for no-lift vehicles.

## 2026-06-12 — ROM dashboard scrolling layout · simple ROI · header KPI band removed

- **Step 4 matches the questionnaire/Fleet-Engine pattern**: the four view tabs
  (Overview/Cost/Operations/Methodology) become always-visible numbered sections on
  one scrolling page with a sticky scroll-spy rail (payback figure in the rail's top
  slot). Shared `ScrollSpyNav`/`ScrollSection` components extracted (Step 3's
  engine-local versions deleted); the segmented `es-tab` pill CSS is now fully
  orphaned and removed.
- **Simple ROI**: payback = total system cost ÷ (operators displaced × fully-burdened
  cost). OPEX is informational only (no netting); payback chart rises by the offset.
- **Header KPI band deleted** (Total Fleet/CAPEX/Utilization/Schedule placeholders) —
  the header is logo/meta/nav only. On Step 3 the engine hero (total vehicles) is
  now sticky below the header, with the side rail sticking beneath it.
- **Charging section**: shift coverage (shifts × hours) is inline-editable, writing
  the same Step 1 fields.
- **Export to PowerPoint + Excel.** Header menu gains `Export deck (.pptx)` (4-slide
  dark TAL proposal: title, requirements, fleet build-up, ROM/payback) and
  `Export workbook (.xlsx)` (Summary/Requirements/Flows/Fleet/ROM sheets). Both
  client-side (pptxgenjs / SheetJS, dynamically imported) over the new shared
  `computeFleetModel` (`src/lib/fleetModel.ts`), which mirrors `useFleetData`'s
  derivation chain (covered by `fleetModel.test.ts`).


## 2026-06-12 — Fleet Engine: staged wizard → scrolling page; buffer presets

- **All three sub-stages are now always visible** — `01 Raw Fleet · 02 Charging ·
  03 Buffer` render as stacked sections on one scrolling page with a sticky
  questionnaire-style scroll-spy nav (new `EngineNav`/`EngineSection` in
  `src/components/engine/`, reusing the `.section-nav`/`.form-section` styles). The
  stage rail, Back/Next, "Step N of 3", unvisited dots, and the View Transitions
  stage morphing are removed (orphaned CSS + `viewTransitionName` props deleted —
  duplicate names on simultaneously-visible rows would be invalid anyway). Hero now
  always shows the bound TOTAL with every build-up segment lit.
- **Buffer % is a preset dropdown** — `Standard (10%) · Medium (20%) ·
  Conservative (25%) · Custom…` (Custom reveals a % input; legacy non-preset values
  display as Custom). Replaces the free slider; `bufferPct` schema unchanged.

## 2026-06-12 — Multiple loads (matrix-only) + Step 1 multi-flow capture + porting defaults

- **Step 1 captures multiple flows.** Section 06 (Throughput & distance) is now a
  flow-row list (Origin · Destination · Distance one-way · Moves/hr) editing the SAME
  `flows[]` array Step 3 uses — Step 1 ↔ Step 3 porting is live in both directions.
  No vehicle column (hard rule: vehicles assigned only by the engineer in Step 3).
  The old single `requiredThroughputPerHour`/`avgDistanceFt`/`distanceType` inputs and
  Step 3's "seed from Step 1" button are retired (legacy fields stay schema-only;
  legacy projects synthesize one prefilled row).
- **Multiple load types, for the vehicle matrix only.** New `loads: LoadSpec[]` (≤4):
  per-load unit type, dims, optional weight. The 5 load-coupled hard gates run per
  load; rollup GREEN = all loads pass, YELLOW = some (named), RED = none. Flows/Step 3
  carry no load info. `loads[0]` mirrors to legacy singular fields; `effectiveLoads`
  synthesizes from legacy on read. Single-load results identical to before.
- **Porting defaults (never locks):** ROM `operatingDaysPerYear` now defaults from the
  operating-days pattern (Mon–Fri 260 · Mon–Sat 312 · Mon–Sun 364 · Custom n×52) via
  `defaultOperatingDaysPerYear`; `chargeRegime` becomes optional in the schema and
  defaults to `continuous` when the schedule covers 24 h/day (else `overnight`) —
  explicit choices always win.

## 2026-06-12 — Step 1 bug fixes: poisoned saves, dead checkboxes, missing Custom days

User-reported during first-use testing of the tiered form:

- **One invalid field no longer kills every save (app-wide data-loss class).**
  `updateProject`/`createProject` validated patches with `partialProjectSchema.parse`,
  which **throws** on any out-of-range value (e.g. `shiftsPerDay: 4`, capped at 3;
  `hoursPerShift` below 4) — and the Step 1 watch-save sends the whole form every
  keystroke with a silent catch, so one bad field anywhere meant *nothing* saved from
  then on ("type in weight and it doesn't stick" to the Step 2 matrix). New
  `salvageParse` falls back to per-key validation and applies the valid fields.
  Regression tests in `src/lib/__tests__/storage.partialSave.test.ts`.
- **Certifications/interlocks checkboxes toggle once per click.** The toggle handler
  lived on the chip `<label>`'s onClick; a label forwards a second click to its inner
  checkbox, so a single user click could fire the toggle twice (on→off — checkbox
  appears dead). The toggle now lives on the input's `onChange` (fires once per
  activation).
- **Custom operating days finally has an input.** Selecting the `Custom` pattern now
  reveals a Mon–Sun day-chip multi-select bound to `operatingDaysCustom` (the schema
  and PDF export supported the field since the beginning, but the form never rendered
  an input for it). Days store in canonical Mon→Sun order.
- **Temp 0 no longer REDs the matrix.** The temp gates evaluated at a requirement of
  0 °F (`present: () => true`), unlike every other numeric gate where 0/empty means
  "no requirement given" — so a stray stored 0 (residue of the poisoned-save bug
  and `parseImperialInput`'s NaN→0 fallback, both also fixed) failed every vehicle on
  Min Temperature. Temps now follow the sentinel convention (`present: r => r !== 0`);
  real freezer requirements are negative °F (plus the freezer flag). The readiness
  meter matches (0 not counted as answered), and `parseImperialInput` now propagates
  NaN (cleared) instead of fabricating 0.

## 2026-06-10 — Step 1 stratified into 3 tiers + qualification-matrix vocabulary fixes

**Step 1 questionnaire** restructured from 13 flat sections into three labeled tiers —
VEHICLE QUALIFICATION (4 sections: load, transfer, environment & site, certifications),
FLEET SIZING & ECONOMICS (3: schedule, throughput, labor), PROPOSAL DETAILS (5,
collapsed: site details, integration incl. WMS, dealer & contact, timeline, notes).
No field deleted; every schema key, storage path, and PDF slot unchanged. SectionNav
gains tier headers and the progress meter is redefined as **qualification readiness**
("N of 11–12 qualification inputs"; lift height counts only when the delivery pattern
requires it; 0 °F counts as answered). Design doc:
`docs/superpowers/specs/2026-06-10-step1-questionnaire-stratification-design.md`.

**Matrix alignment fixes** (audit: Step 1 ↔ vehicle JSON ↔ Step 2 cards):
- `TRANSFER_METHODS` re-valued from `Fork / Tow-Tugger / Conveyor Interface / Lift
  Platform` (matched **zero** vehicles — any selection turned the whole matrix RED) to
  the actual vehicle vocabulary `Lift / Pin / Conveyor / Custom / Powered Conveyor
  Cart`. **Legacy projects holding an old value must re-select Transfer Method.**
- `ml2.json` cert `ANSI/RIA R15.08-1` → canonical `RIA R15.08` (form token); ML2 no
  longer falsely YELLOW when RIA R15.08 is required.
- `CERTIFICATIONS` list moved from `ApplicationForm.tsx` into `constants/enums.ts`.
- New `enumAlignment.test.ts` asserts the three vocabularies stay aligned with the JSONs.
- Step 2 card "Payload Type" row now shows the gate basis `payloadTypes.join(', ')`
  instead of the single `display.typicalLoad`.

## 2026-06-08 — Codebase review cleanup: UX persistence, a11y, dedup

Review-driven fixes (no behavioral spec change; 129 tests pass, tsc clean, lint 21→16 — remainder pre-existing):

- **Unit system & theme now persist across pages/sessions.** New shared `src/lib/uiPrefs.ts`
  (`useUnitSystem`, `useTheme`) backs all five step pages and the header via `localStorage`,
  replacing five per-page `useState('imperial')` copies. Fixes: Imperial/Metric resetting on every
  navigation, and the theme toggle desyncing (icon/logo wrong) because the header remounted to `dark`
  while the document kept the chosen `data-theme`.
- **Undo is meaningful again.** `storage.ts` coalesces rapid Step-1 autosaves (per-keystroke) into a
  single undo snapshot via a 1.5 s window, so Undo reverts a whole edit burst rather than one character.
- **Accessibility (PersistentHeader).** Inline meta editors no longer nest an `<input>` inside a
  `<button>`; the opportunity-number field is now keyboard-activatable (Enter/Space).
- **Dedup.** `deliveryPatternRequiresLift()` exported from `src/calc/trafficLight.ts` and reused by the
  Step-1 form (was duplicated, with a redundant `!== 'Floor-Floor'` clause).
- **Hygiene.** Removed dead `BOTTOM_BOARDS` constant; header prefetch now iterates real steps (was
  prefetching non-existent `/step5`,`/step6`); escaped JSX apostrophes; aligned step0 copy
  ("Flows" → "Fleet Engine"); test fixtures matched to current types; documented `next/image` opt-outs.

## 2026-06-07 — Step 4 ROM Dashboard (1/n): pricing, OPEX/payback, export

### Added
- Step 4 ROM Dashboard: fleet KPIs, ROM CAPEX pricing range, annual OPEX + simple
  payback, and proposal PDF/JSON export — fed by the Fleet Engine total. Economics
  driven by four persisted assumptions (labor rate, energy cost, maintenance %,
  operating days/yr). New pure calc module `src/calc/rom.ts`.

## 2026-06-07 — Fleet Engine pipeline (4/n): directional column slide + build-up bar

iOS motion polish (per frontend-design + ui-ux-pro-max — transform/opacity only, reduced-motion gated):
- **Directional column FLIP.** The Cycle-Time and Vehicle-Count cells carry matching
  `view-transition-name`s across Flows↔Charging, so on Next they **slide left** to their settled
  position (spring ease-out `cubic-bezier(0.32,0.72,0,1)`, 360 ms) while inputs cross-fade out and the
  battery columns cross-fade in. `::view-transition-group(*)` drives the slide.
- **Hero build-up bar.** The build-up line becomes a 4-section bar — `BASE + CHARGING × BUFFER = TOTAL`
  — whose segments scale/fade in as each stage is reached (Total in TAL red). No calc/schema change.

## 2026-06-07 — Fleet Engine pipeline (3/n): buffer stage + per-flow waterfall

The Buffer stage is now a **per-flow pipeline view** (`BufferPipeline`): the project buffer slider up
top, then each flow's vehicle waterfall `base → +charging → ×buffer → fleet (sold)`. Retires the
per-vehicle `FleetTab`. The hero build-up now **accumulates** an adder per stage (base only on Flows;
+charging at Charging; ×buffer at Buffer) with a transform/opacity entrance (reduced-motion gated).
SPECIFICATION updated to the staged pipeline. No calc/schema change; 107 tests pass.

## 2026-06-06 — Fleet Engine pipeline (2/n): stage morph + per-flow charging view

The charging stage is now a **per-flow pipeline view** (`ChargingPipeline`) — the same per-flow rows,
inputs collapsed, each showing its vehicle's battery profile (cycle · vehicles · runtime · recharge ·
availability · +charging) with the recharge-window regime (project) and per-vehicle method editable
inline. Stage changes morph via the **View Transitions API** (`document.startViewTransition` + a
`flushSync` React commit) — a GPU cross-fade, **never animating width** (per ui-ux-pro-max), with an
instant fallback when the API is unavailable or `prefers-reduced-motion`. Replaces/retires the
per-vehicle `ChargingTab`. No calc/schema change; 107 tests pass.

## 2026-06-06 — Fleet Engine → staged pipeline (1/n): stage rail + progressive hero

First increment of the progressive "Pipeline" redesign. The Flows/Charging/Fleet sub-tabs become a
3-**stage** progression — **Flows · Charging · Buffer** — driven by a stage rail (numbered chips +
"Step N of 3" + Back/Next, 44px targets, keyboard-focusable, unvisited dot). The hero summary is now
**progressive**: the headline grows with the stage (base → with-charging → total) and the
`base · +charging · ×buffer` segments brighten as you advance. Content per stage still uses the
existing components; the per-flow **column morph** (View Transitions, transform/opacity per
ui-ux-pro-max) lands in the next increments. No calc/schema change; 107 tests pass.

## 2026-06-04 — Fleet Calc Engine: Flows + Charging + Buffer combined; Ah battery model

Unified the sizing pipeline into one **Fleet Engine** tab (Step 3) with sub-tabs **Flows · Charging ·
Fleet**, sharing a single recompute `flows → base → +charging → ×buffer → TOTAL`. Navigation collapsed
to `0 Start · 1 Application · 2 Vehicles · 3 Fleet Engine · 4 ROM Dashboard`; old step4 (Charging) /
step5 (KPIs) / step6 (ROM) routes removed (ROM → step4, KPIs now belong to the ROM dashboard). This
**supersedes `ARCHITECTURE.md`'s per-step-page rule** for steps 3–4.

- **Battery model → amp-hours / amps.** `VehicleCalc` now `ratedAh` + `voltageV` + `dischargeA` +
  `chargeA` (dropped `batteryKwh` / `energyKwhPerFt` / `chargeKw`). All 6 vehicle JSONs migrated
  (estimates — see provenance). Energy kWh derives as `voltageV × ratedAh / 1000` for display.
- **New pure `src/calc/fleet.ts`**: `chargingForGroup` (runHr = usableAh ÷ dischargeA; plugged
  availability = runHr/(runHr+chargeHr), opportunity = chargeA/(chargeA+dischargeA); Overnight gate
  zeroes the delta when a charge lasts the operating day), `fleetSummary` (waterfall), plus
  `defaultChargeMethod`. New types + `DEFAULT_DOD = 0.80`. Tested in `__tests__/fleet.test.ts`.
- **Settings:** `chargeRegime` (overnight/continuous), `bufferPct` (default 0.10), per-vehicle
  `chargeMethods` (opportunity/plugged). Charging derives no longer depend on Step-3 distances.

## 2026-06-04 — Step 3 per-flow fleet-math derivation panel

- New **Σ "fleet math"** icon in each flow's action cluster (beside duplicate/delete) opens a
  `DerivationPanel` (on the shared `FloatingPanel`) showing the live, value-substituted formulas
  that derive the flow's fleet demand: travel `distance ÷ (speed × pace)` out/back, load/unload from
  the transfer method, lift `height ÷ lift speed`, then **Cycle time** = sum and **Vehicle count** =
  `throughput × cycle ÷ 3600` (emphasized). Each row reads *label · symbolic · substituted → result*.
  Values come straight from the engine's `CycleBreakdown` + flow inputs (live as you edit); imperial
  (one-way leg · seconds). Trigger disabled when the cycle is undefined. New `formula` (Σ) icon; the
  action column widened to fit the third button. Presentational only — no calc/schema change.

## 2026-06-03 — Step 3 group ribbon shows total vehicle demand

- Each group header row now shows its **total vehicle demand** beside the flow count —
  `Σ rawVehicles` over the group's flows (the per-flow Vehicle-Count math, summed; fractional,
  informational). The binding integer fleet still pools per `vehicleId` project-wide (`FleetRibbon`).
- Added a shared **pure** `effectiveGroups(flowGroups, flows)` helper (declared groups first, then
  legacy `sectionName`, deduped) used by both `FlowsTable` and unit-tested. No fleet-sizing or
  schema change.

## 2026-06-03 — Fix partial-update data loss + user-selectable group colors

- **Bug fix (data loss, app-wide).** `updateProject` merged a Zod-validated partial patch with
  `{ ...existing, ...data }`, but Zod v4 `.partial()` does **not** strip `.default()` — so parsing a
  patch like `{ flowGroups: [...] }` re-injected `flows: []` (and `certifications: []`, `interlocks: []`,
  ramp/break/AGV defaults), clobbering existing stored values. Symptoms: adding a Step 3 group wiped all
  flows; adding/editing a flow wiped the groups, so multiple groups could never accumulate. Fix: apply
  only the keys actually present in the caller's `input` (validated values), never Zod-injected defaults.
  Regression tests added in `src/lib/__tests__/storage.flows.test.ts`.
- **User-selectable group colors.** Each Step 3 group header swatch is now a button opening a preset
  palette popover (the existing 6 color-blind-safe brand colors via new `GROUP_PALETTE`; TAL red stays
  reserved). New project field `flowGroupColors: Record<groupName, hex>` (Zod `.default({})`); absent →
  `sectionColor(name)` hash fallback. The override follows a group across inline rename and is removed on
  delete. No fleet-sizing/flow-schema change. Reuses `FloatingPanel`.

## 2026-05-28 — In-app help drawer + per-vehicle spec-sheet download

- **`?` Help drawer.** New `HelpDrawer` (right-side panel + backdrop) opened by a
  `?` button in the persistent header (`hero-actions`). Context-aware (defaults to
  the current step's guide) with a left rail covering App Overview + every step
  (0–6). Content lives as data in `src/content/help.ts` (`HelpSection[]`); Steps 4–6
  are stubbed with planned purpose (`status: 'coming'`). New `help` icon. Closes on
  outside-click / Esc / ×.
- **Spec-sheet download (Step 2).** Each vehicle JSON gains a `display.cutsheet`
  path; manufacturer PDFs added under `public/cutsheets/{id}.pdf` (8TB50A/8HBC40A
  brochure duplicated for both ids). The back-face title of a flipped card shows a
  `Spec sheet ⤓` link in the top-right that downloads the correct PDF; the click
  calls `stopPropagation()` so it does not re-flip the card.
- New optional `cutsheet?: string` on `VehicleDisplay`; no calc/schema changes.

## 2026-05-27 — Performance: kill app-wide lag (storage cache + drop 1 Hz header poll)

Code-review pass on a "page feels laggy/slow" report. Two shared hot paths dominated:

- **`PersistentHeader` polled `canUndo()` every second** on every step — each tick parsed
  all of localStorage and re-rendered the header. Replaced with an event-driven
  subscription (`subscribeProjects`); undo state now refreshes only on real mutations.
- **`storage.ts` re-parsed the whole projects blob on every read and re-serialized it on
  every keystroke** (Step 1 `watch` save + Step 3 `onPatch`). Added an in-memory cache
  (parse once; session source of truth — survives client-side step navigation, so the old
  Step 1 "save-before-nav race" is gone) and **coalesced disk writes** on a 300 ms timer
  with `beforeunload`/`pagehide` flush and cross-tab `storage`-event invalidation. New
  exports: `subscribeProjects`, `flushProjects`.
- Step 3: `projectFlowSummary` was recomputing `groupSummary` per vehicle that the page's
  `groups` memo already produced — totals now reuse `groups`. Drag `dragover` handlers skip
  state updates when the target/position is unchanged.

**Deferred (follow-ups):** `React.memo(FlowRow)` (needs per-flow memoization of
`flowDerived` to be effective, since the derived map rebuilds each keystroke) and shipping
small vehicle-image thumbnails (Step 2 cards + Step 3 dots still decode multi-MB heroes).
No calc/schema change; 91 tests pass.

## 2026-05-27 — Vehicle library corrected from manufacturer cutsheets

All six `src/content/vehicles/*.json` corrected against the cutsheets in `Vehicle Cutsheets/`
(read via pypdf; metric → imperial). Four were mis-categorized: **M10** is a Bastian "Tunnel Type"
tugger (was a Toyota fork truck — manufacturer→Bastian, partnership→TAL Integrated, BlueBotics ANT,
T-Hive on); **E7/Ebase7** is an Oppent "Unit Load" lift-platform AGV (was a tugger — capacity 15,000→2,645 lb,
nav magnetic→natural, ramp 12→3%, temp/dims fixed); **8TB50A** is a Toyota "Automated Tugger" tow tractor
(was a reach truck — no lift, towing capacity 10,000 lb); **8HBC40A** is a Toyota "Automated Pallet Truck"
with a 6-inch lift (was a 25-ft reach truck). Speeds use automated full-load max for both loaded and empty
(M10 was ~2.5× too fast). Names/categories: CB18 AGF, ML2 Mini Load, M10 Tunnel Type, E7 Unit Load,
8TB50A Automated Tugger, 8HBC40A Automated Pallet Truck.

**Accessories (transfer methods)** set per engineer: CB18 = Lift · ML2 = Conveyor/Lift/Pin/Custom ·
M10 = Pin · E7 = Lift/Pin · 8TB50A = Custom/Powered Conveyor Cart · 8HBC40A = Lift. `Lift` flagged
`lifts: true`; handling times are estimates.

Off-sheet fields (price, charge, energy/ft, lift speeds, handling times, some battery kWh) kept as
estimates — flagged in new `docs/VEHICLE-DATA-PROVENANCE.md`. Step 3 verification table refreshed for the
corrected CB18/ML2 speeds (empty now equals loaded); total base fleet stays 13 (CB18 now ~0.1% headroom).

**Step 2 cards:** Oppent (E7), 8TB50A, and 8HBC40A are now `TAL 3rd Party` (was 3rd Party / OEM) so the
**TAL logo** shows alongside their OEM brand; `isTAL()` now treats `TAL 3rd Party` as TAL-badged. Added a
`display.order` field and sort the library by it so cards appear **CB18 · ML2 · E7 · M10 · 8TB50A · 8HBC40A**
(`vehicleLibrary.ts`). The 8TB50A and 8HBC40A hero images were swapped (files renamed: the `.jpg` is the
8TB50A, the `.png` is the 8HBC40A) — they had been showing each other's photo.

## 2026-05-26 — Step 3 round 9: speed tier picker + lift-height popover + summary alignment

- **Route Average Speed → tier picker.** Trigger shows **High / Medium / Low**; a click-through panel explains each tier (`High — Open lanes, few turns · 70%`, etc.). Beneath the trigger the cell now shows both the **Avg** speed and the vehicle's **Max** (rated) speed, loaded/empty, in ft/s or m/s — the real numbers behind the tier. `routeLayout` enum + `ROUTE_LAYOUT_FACTORS` unchanged (presentation only).
- **Lift height → click-to-open popover.** The Transfer Type cell now reads uniformly as `Method +Ns` for every method (like a fixed accessory). For lifting methods the `+Ns` badge opens a small popover to set the height (accent dot hints when height is 0); the always-visible inline height input is gone.
- **Summary TOTAL alignment.** Restructured the fleet-summary rows into a left label + a right-aligned figures group, so the `TOTAL` integer lines up in the same column as the per-vehicle integers above it.
- New shared `FloatingPanel` (anchored, `position: fixed` so it escapes the table cell's `overflow: hidden`; closes on outside-click / Escape / scroll / resize) powers both popovers. Removed orphaned `.flow-method-h*` and `.speeds-used-select` CSS.

## 2026-05-26 — Step 3 round 8: drag-to-reorder + borderless gutters

- **Drag to reorder flows.** A grip handle in the `#` gutter (native HTML5 DnD, no new dependency) drags a flow to a new position; an insertion line shows the landing spot (before/after by cursor half). Dropping onto another group's rows or onto a group header moves the flow into that group — so drag also serves as the regroup gesture (filling the gap left when the per-row group dropdown was removed). New `grip` icon.
- **`#` and action columns are borderless gutters** outside the bordered data grid — no cell borders, no shading. The grid (Vehicle … Vehicle Count) keeps its dividers.
- **Row action buttons fixed.** Delete is now the same SVG `x` icon as duplicate (was a text `×` with a different baseline), both 24×24, borderless, color-only hover. The action `<td>` is a real table cell again with an inner flex wrapper — flexing the `<td>` directly had knocked the icons off their row's centerline.

## 2026-05-25 — Step 3 round 7: grouping rework + transfer-type single-line + unit-aware speed + centered table

Engineer feedback on R6. Same-day follow-up.

- **Grouping reworked from vertical tabs → group header rows.** No grouping UI shows until a group exists (zero groups = plain flat table). `+Group` creates a group with a placeholder name and focuses its header for **inline rename** (text input committed on blur/Enter — the `prompt()` dialogs are gone). Each group is a full-width header row (swatch · inline name · count · its own **`+ Add flow`** button). The rotated vertical tabs and the per-row group dropdown are removed; the `#` cell shows the row number only. Deleting a group ungroups its flows. Pooling is unchanged (per `vehicleId`). `GroupSelect` deleted; new `GroupHeader` component.
- **Transfer Type is now a single constant-height cell.** Trailing `+Ns` badge = load + unload + height-derived lift time. Lifting methods reveal a **compact inline height field** on the same line, so per-height transfers take no more vertical room than fixed ones (replaces the stacked preset dropdown).
- **Copy Flow → per-row duplicate.** The top-right "Copy Flow" is gone; each row has a duplicate control (inserts a copy with a fresh id right after it), so the engineer copies the specific flow they want.
- **Route Average Speed shows ft/s or m/s** per the active unit system (was always `fps`).
- **Table centered** on the page (`margin-inline: auto`).
- Removed orphaned CSS for the old vertical tabs, per-row group select, and bulk/selection/zone styles.

## 2026-05-25 — Step 3 round 6: route-average speed (70% ceiling) + named Groups + table re-band

**Motivation:** Engineer mockup review of R5. Three substantive changes plus a layout pass.

**1. Route-average speed model correction (calc change).** The route-layout factor was being read as an instantaneous speed cap with `high = 0.9`. It is actually a **route average** — a vehicle accelerates, decelerates, and rounds corners, so it never sustains rated cruise end-to-end. **70% is the realistic best-case average ceiling.** Re-valued `ROUTE_LAYOUT_FACTORS` from `{ low: 0.5, medium: 0.7, high: 0.9 }` to **`{ low: 0.3, medium: 0.5, high: 0.7 }`**. The `routeLayout` enum and all of `flowMetrics.ts` are unchanged — only the constants move.
- **This shifts the numbers on existing saved projects** (a `medium` flow drops 70% → 50%, `high` drops 90% → 70%; cycle times rise, fleet counts can rise). Intended correction.
- Verification fixture (all `medium`) moves: CB18 `baseFleet` 7 → **10**, ML2 2 → **3**, total 9 → **13**. Spec verification table + acceptance criteria + Vitest factor cases recomputed to match.
- The `SpeedsUsedSelect` dropdown is re-skinned to **Route Average Speed**: a tiered, highest-first list — `70% · Open, low traffic` / `50% · Mixed traffic` / `30% · Congested, many turns` — still showing the resulting effective fps.

**2. Named Groups (organizational zones).** Adds project-level `flowGroups: string[]` (ordered, Zod `.default([])`). Groups are visual zones (e.g. ASRS, Dock) and do **not** change sizing — fleet still pools per `vehicleId` project-wide. Each flow references a group via the existing `flow.sectionName` (no flow-schema change). New `+Group` button creates an inline-renamable group; rows render contiguously under a colored vertical tab; a per-row dropdown reassigns a flow's group. Deleting a group un-assigns its flows. Legacy projects carrying only `sectionName` still display (effective list = `flowGroups ∪ distinct sectionName`).

**3. Table re-band + formatting.** Three column bands — **Vehicle** / **Route Input** / **Output** (Output visually distinct). Vehicle cell shows the `heroImage` thumbnail (dot fallback). Cycle Time renders as `234s`; Vehicle Count as `2.34 vehicles` (2 dp). Action cluster moved top-right: `+Group` · `+Flow` · `Copy Flow` (Copy duplicates selected rows, or the last flow, with fresh ids). FleetRibbon restructured into a top-left summary box: `CB18: 9.31 → 10 / ML2: 2.68 → 3 / TOTAL: 13` + flows + moves/hour.

**Back-compat:** No flow-schema change. `flowGroups` defaults to `[]` for old exports. `sectionName` semantics preserved.

## 2026-05-24 — Step 3 round 5: canonical column lineup + bulk sections + lift inline time + header polish

**Motivation:** R4 (`93ea057`) landed visual cohesion + named sections (via per-row pill) + FleetRibbon. First-use feedback pushed back on a few things: the table accreted columns engineers don't actually use, the THRU/HR label reads abrasive, the per-row section picker is clumsy, lift height has no visible time consequence, and Imperial/Metric doesn't fit the TAL header aesthetic. R5 rebuilds toward the canonical shape engineers would draw on paper: Vehicle Type · Transfer Method · Origin · Destination · Distance · Throughput per Hour · Speeds Used · Cycle · Demand.

**Changes (incremental rollout across this and following commits):**
- **Delay column gone.** `customDelaySec` removed from Flow, CycleBreakdown, flowSchema, and the calc. Cycle = travel + load + unload + lift. Old exports with `customDelaySec` parse cleanly (Zod strips it).
- **Route Layout pills replaced with Speeds Used.** Same `routeLayout` data field, new dropdown UI labeled by route conditions with the resulting effective fps shown alongside (e.g. `Mixed traffic — 6.9 / 8.1 fps`).
- **Lift inline time.** When the active transfer method lifts, the height input now has a `→ 6.2s` chip next to it showing the derived seconds the lift adds.
- **Canonical column lineup + full-word labels.** "Thru/hr" → "Throughput per Hour"; "Raw veh" → "Demand"; "Vehicle" → "Vehicle Type"; "Method" → "Transfer Method." Zone labels: `Vehicle · Route · Pace · Fleet Need`.
- **Header hierarchy.** Zone band gains accent red color and heavier weight; column labels sit in sentence case + smaller / muted secondary. Distinct visual languages.
- **Sections wholesale redesign.** Per-row SectionPicker pill + popover GONE. In-table section header rows GONE. Replaced by row checkboxes + a contextual `[N selected] [Group as ▾] [Ungroup] [Delete] [Clear]` toolbar that appears when any row is selected. Per-row section badge under the vehicle picker shows the assigned name.
- **Imperial/Metric segmented pill.** PersistentHeader's floating switch becomes a small `[Imperial | Metric]` segmented pill matching the TAL header aesthetic.

**Back-compat:** Zod silently strips legacy `customDelaySec`. `sectionName` (added in R4) is preserved.

## 2026-05-23 — Step 3 round 3: route-layout travel model + UI redesign

**Motivation:** Round 2 (`dd6c299`) added the Method picker, custom delay, and cycle popover. First-use feedback surfaced more problems: the Method + Lift columns felt redundant (the lift value is required for lifting methods but nothing in the UI couples them); engineers don't actually count "90°+ turns"; the travel calc undercounts on short flows because it ignores acceleration; and the round-trip behavior of the cycle is invisible in the UI.

**Decision: replace the turn penalty with a per-flow `routeLayout` factor.** Rather than chase physically-correct acceleration models (more JSON fields per vehicle, more complex calc), use a simple categorical: engineers pick **Low / Medium / High** per flow, which scales the rated cruise speed by 50% / 70% / 90%. Captures real-world variation (busy aisles vs open lanes) with one input instead of two (turns + accel). The Low/Med/High labels are tooltipped with geometry guidance: "lots of turns" → Low, "mostly straightaways" → High.

**Calc changes:**
- Flow loses `turns`; gains `routeLayout: 'low' | 'medium' | 'high'`.
- `CycleBreakdown` loses `turnPenaltySec`; gains `routeLayout` + `routeLayoutFactor` (display-only) for popover attribution.
- Travel time becomes `distanceFt / (vehicle.calc.speedLoadedFps × factor)` (and the symmetric empty version). All other components unchanged.
- New constants: `ROUTE_LAYOUT_FACTORS = { low: 0.5, medium: 0.7, high: 0.9 }`. `TURN_TIME_SEC` removed.
- New helper: `routeLayoutFactor(layout)`.

**Verification table shifts up.** Under the previous model (no derate), the spec's 8-row table produced CB18 baseFleet = 6, ML2 = 2 (total 8). Under the new model with `routeLayout = 'medium'`, CB18 = 7, ML2 = 2 (total 9). One additional CB18. This reflects the prior model's optimism — we'd rather size correctly than ship a number we already know undercounts.

**UI changes (round 3 — incremental rollout across this and following commits):**
- **Transfer Method + Lift merged into one column.** When the chosen method has `lifts: true`, a sub-row reveals a Lift input with a red-tinted left border when value is 0 ("← required"). When the method doesn't lift, the cell is single-line.
- **Route Layout column replaces Turns**, rendered as a three-pill segmented control (Low / Med / High). Header tooltip explains the geometry mapping.
- **Zone column headers** group the 11 columns into four conceptual zones: Vehicle / Route / Profile / Result. Vertical zone dividers reduce visual count from 11 to 4.
- **Inline cycle anatomy bar** — 4-px stacked horizontal bar above each Cycle number shows the component split (travel / transfer / lift / delay) at a glance. Popover stays for exact numbers.
- **Round-trip notation** — Distance header reads `Distance (ft) · one-way` with a tooltip; popover groups Travel loaded + empty under a `Round-trip travel` sub-header.
- **Header tooltips** on Distance, Thru/hr, Route Layout, Delay, and Raw veh explain each column's meaning + assumptions.

**Back-compat:** Old exported projects without `routeLayout` parse cleanly — Zod's `.default('medium')` covers it. Legacy `turns` field is silently dropped. Defensive `?? 'medium'` in `flowDerived` covers runtime gaps in stored data that pre-date this schema.

## 2026-05-23 — Step 3 round 2 revision

**Motivation:** Round 1 ($7dbf478$) replaced the original Step 3 implementation with weight-column removal, leftmost Vehicle column, transfer-method chips, and the Cycle popover. First-use feedback surfaced four problems addressed here: the chip-group picker hides each method's time cost and makes rows reshape; engineers have no way to model ad-hoc time (handoffs, elevator waits, queueing); the per-vehicle summary cards are too big and pop in late once any vehicle is assigned; and the colored dots don't tell engineers which vehicle they're looking at.

**Changes:**
- **Method becomes its own column.** New `MethodSelect` component. Options are scoped to the selected vehicle's `transferMethods` and each option's label shows its time impact (e.g. `Fork (+10s · lifts)`). Single-method vehicles render as static text. The chip group is gone; row heights are stable across vehicles.
- **Per-flow `customDelaySec`.** New `Delay (s)` column. Adds directly to the cycle. Surfaces in the Cycle breakdown popover.
- **Per-accessory popover.** Each load/unload/lift line in the Cycle popover is labeled with the active transfer method's name (e.g. `Fork — load 5.0s`); the lift row shows the engineer-entered `liftHeightFt` in parentheses.
- **Group summary becomes a compact strip.** One ~52 px horizontal row per vehicle group inside a single strip above the table. Placeholder row reserves the footprint when no flows exist, eliminating layout shift.
- **Vehicle thumbnails replace colored dots.** The row's Vehicle cell and the strip's leading segment render `vehicle.display.heroImage` at 16:9 with `loading="lazy"`. Falls back to the colored dot on image error.
- **Fork is now a lifting transfer method on counterbalance forklifts.** `cb18.json` and `8tb50a.json` gain `lifts: true` on their Fork entries — forks physically rise to clear the load, so the lift action consumes `liftHeightFt / liftSpeedFps` like Lift Platform already did.

**Back-compat:** Old exported projects without `customDelaySec` parse cleanly — Zod's `.default(0)` covers it. Same pattern that brought in `liftHeightFt` last revision.

**Follow-up tracked:** Optimized `*-thumb.webp` files for vehicles. Hero PNGs are 200 KB – 1.8 MB; `loading="lazy"` defers off-viewport loads but a future revision should ship dedicated thumbnails.

## 2026-05-23 — Step 3 table revision

**Motivation:** First-use feedback on the Step 3 table. Weight wasn't used in any calc — only by a dropdown disable that duplicates Step 2's qualification. Vehicle belongs on the left (it's the first thing the engineer decides). Vehicles with multiple transfer methods (CB18, 8tb50a) couldn't be modeled correctly because the picker was hidden. Cycle was opaque — a single number with no derivation.

**Changes:**
- Removed `weightLbs` from `Flow`, `flowSchema`, the table column, and the dropdown weight gate. Old exported projects with `weightLbs` still load (Zod strips unknown keys).
- Moved Vehicle to the leftmost editable column.
- Added a per-row transfer-method chip picker (`TransferMethodChips`). Switching vehicles resets `transferMethodIdx` to 0.
- Added a click-to-open Cycle breakdown popover (`CyclePopover`) anchored to the Cycle cell. Shows travel-loaded / travel-empty / load / unload / lift / turns / total.
- Calc layer gained a pure `cycleBreakdown()`; `cycleSeconds()` now delegates to it. Zero behavior change for existing callers.

**Pipeline preview unchanged:** Step 4 adds `chargingDelta`; Step 5 wraps the buffer.

## 2026-05-12 — Remove database, switch to browser-only state

**Motivation:** App is deployed to Vercel where SQLite cannot run (no writable filesystem). Use case is anonymous multi-user enterprise tool with no cross-session persistence requirement — DB is unnecessary.

**Changes:**
- Deleted `prisma/`, `src/generated/prisma/`, `src/lib/db.ts`, `prisma.config.ts`, `dev.db`
- Deleted `app/api/projects/` routes (POST/GET/PATCH for project records)
- Removed deps: `@prisma/client`, `@prisma/adapter-libsql`, `@prisma/adapter-pg`, `@libsql/client`, `pg`, `@types/pg`, `prisma`
- Added `src/lib/storage.ts` — `localStorage`-backed replacement (`listProjects`, `getProject`, `createProject`, `updateProject`, `deleteProject`, `downloadProject`, `importProjectFromJson`)
- Added Import/Export buttons in `PersistentHeader` (Step 1, Step 2) and on the home page
- Updated consumer files to use storage helpers instead of fetch:
  - `app/page.tsx` (now client component)
  - `app/projects/[id]/step1/page.tsx`
  - `app/projects/[id]/step2/page.tsx`
  - `src/components/PersistentHeader.tsx`
  - `src/components/step1/ApplicationForm.tsx`
- `/api/vehicles` retained — it reads bundled JSON files, works fine on Vercel
- Persistence between sessions/devices is now user-driven: Export → JSON file → re-Import

**User-visible behavior:**
- Projects persist within a single browser as long as `localStorage` is intact
- To share or back up a project, user clicks Export → downloads a `.json` file
- To resume on another device (or after clearing browser data), user clicks Import → picks the `.json` file
- No accounts, no sign-in, no shared server state — every user's data stays in their own browser

### Bottom board / pallet entry gate (2026-08-10)
- `palletEntryType`: new schema field (`stringer | block | not_sure`) — questionnaire §03
  conditional (appears when Standard Pallet selected).
- `palletEntryCompatibility`: new Vehicle JSON field listing which entry modes each vehicle
  supports. 8HBC40A = `["stringer"]` (pallet truck, 2-way only); CB18/ebase7 = both;
  ML2/M10/8TB50A omitted (tuggers, don't carry pallets directly).
- New soft gate `pallet_entry`: YELLOW when vehicle entry modes don't include stated type.
- Questionnaire: pallet subtype selection auto-fills loadLengthIn/loadWidthIn (GMA/Euro/CHEP).
- Pallet bottom board field prints in PDF when set.
