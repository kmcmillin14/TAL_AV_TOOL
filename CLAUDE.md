@AGENTS.md

# CLAUDE.md — Claude Code Project Instructions

TAL Fleet Calculator — Enterprise AGV/AMR fleet sizing tool. This file is the
single, version-controlled source of Claude Code instructions for the project
(the former copy in the parent folder has been removed to avoid drift).

## Before ANY Code Change

1. Read `ARCHITECTURE.md` — non-negotiable rules and the authoritative gate model
2. Read `docs/SPECIFICATION.md` — current spec (per-step behavior, source of truth)
3. Read `docs/CHANGELOG.md` — understand what has changed

## Rules That Must Never Be Violated

- Imperial-first: ALL storage and calculation in lbs, inches, feet, °F (convert only at display)
- Vehicle data comes from JSON files ONLY (`src/content/vehicles/`), never a database
- All calculations in `src/calc/` must be pure functions (no React, no I/O)
- No backend database — project state lives in browser `localStorage` (`src/lib/storage.ts`);
  cross-session/device persistence is JSON import/export only
- Configure-to-order, not custom: quotes are built only from TAL's standard options (see below)
- Each step is independent and modular — a step page never imports another step's internals
  (see `ARCHITECTURE.md` §4 module boundaries; the Fleet Engine sub-tab exception is noted there)
- Gates: see `ARCHITECTURE.md` §3 for the authoritative HARD (→ RED) vs SOFT (→ YELLOW) split.
  Hard gates have no tolerance; driving-aisle width is informational only (NOT a gate); the racking aisle is checked
- Step 2 is informational — no vehicle selection
- No required fields to advance between steps — every form field is optional (partial projects)
- Transfer methods are arrays per vehicle with individual load/unload times
- Hardware is a set price: each vehicle's Total Hardware Price (`calc.msrp` + `calc.hardwareParts`); the extended warranty is on MSRP alone; the ±range sits on Software and Professional services only
- Design system from Claude Design must be used for all UI
- Typography: Toyota Type is the ONLY font — `public/fonts/ToyotaType-*.otf`, via `@font-face`
  in `globals.css`, referenced as `var(--tal-font-family)` (body) / `var(--tal-font-numeric)`
  (numeric/labels). Never use Inter, Roboto, Arial, or system fonts as primary `font-family`.

## Configure-to-Order, Not Custom (owner rule, 2026-12-10)

**The tool configures TAL's own standard solutions; it does not design custom ones.** Every quote is
assembled from what TAL already sells: vehicles from the library (`src/content/vehicles/`), and
software and professional services from their fixed option catalogue, priced by tier.

1. **The user picks; the tool does not invent.** Inputs are choices among standard options (a vehicle,
   a software module, a service package, a Yes/No driver) — not free-text scope or bespoke line items.
2. **Site facts qualify, they don't customize.** Intake answers decide *which standard option fits*
   and *which complexity tier applies* — never a one-off build.
3. **Outside the catalogue is flagged, not priced.** A need no standard option covers (e.g. a custom
   load) shows as a review item for TAL engineering; the tool never prices a custom solution.
4. **Name things as configuration.** UI copy says *configure*, *choose*, *options* — not *design*,
   *custom*, *build your own*.

## Simplicity Is the Default (owner rule, 2026-10-03)

**Simple beats clever — in the interface, in the code, and in how the app
feels to move through.** This outranks completeness of presentation: a screen
that shows less but is understood in one pass is better than one that shows
everything.

Apply it in this order when the two conflict:

1. **Never remove functionality to achieve simplicity.** Fold it, derive it,
   or move it behind a disclosure — do not delete it. "Simplify" means fewer
   things to read and decide, never fewer things the tool can do.
2. **One question, asked once.** If the app can derive an answer from something
   already asked, derive it (e.g. "Picking from racking?" from the pick/drop
   context). Two fields describing one fact is a bug.
3. **Default to progressive disclosure.** Lead with the figure or control that
   is acted on; put the audit trail, the point math and the diligence detail
   one click away. The customer deck's split — three headline tiles, the rest
   in an appendix — is the pattern.
4. **Explain through structure, not prose.** Prefer a scale, a chip, or
   placement that makes the meaning obvious over a paragraph that describes it.
   Explanatory sub-text belongs in `src/content/help.ts` and the guided tour,
   which are opt-in; the working screens stay clean.
5. **Prefer deriving over storing, and one source over two.** A second list
   that must be kept in step with a first is a future inconsistency; collapse
   them (see `PRICING_GATE_INPUTS`, `STACKABLE_UNIT_TYPES`, `palletEntry.ts`).
6. **In code: fewer moving parts.** A container query that re-flows on its own
   beats a resize listener; a derived field beats a synced one; a shared
   component beats three near-copies.

When a change makes something simpler to look at but harder to do, it is the
wrong change — say so and propose the alternative.

## File Locations

- Architecture rules + gate model: `ARCHITECTURE.md`
- Specification: `docs/SPECIFICATION.md`
- Changelog: `docs/CHANGELOG.md`
- Vehicle library: `src/content/vehicles/*.json`
- Calculation engine: `src/calc/`
- Display formatters (shared by cards/modal/spec sheet): `src/lib/vehicleDisplay.ts`
- Design system: `src/design-system/`
- Browser storage (project state + import/export): `src/lib/storage.ts`
- Skills workflow: `docs/SKILLS.md`
- Long-task / autonomous-agent protocol (`/goal`): `docs/WORKFLOWS.md`

## When Adding Features

1. Update `docs/SPECIFICATION.md` first
2. Update `docs/CHANGELOG.md`
3. Check `ARCHITECTURE.md` for conflicts (if a rule changes, update ARCHITECTURE.md too)
4. Then implement code
5. Validate against acceptance criteria (`npm run build` / `npx vitest run`)

## Folder Structure Hygiene

- Delete files immediately when no longer imported/used — no orphaned components/utilities
- Never leave Next.js boilerplate files (`public/file.svg`, `globe.svg`, `next.svg`, etc.)
- Before creating a new file, check if an existing file can be edited instead
- If a refactor makes a file obsolete, delete it in the same commit
- After any significant refactor, grep for orphaned imports and remove them

## Skill Workflow (see docs/SKILLS.md)

Build (`/frontend-design` for new UI) → `/simplify` (pre-commit cleanup) → `/review`
(pre-merge) → commit → **summarize for approval** → push. Auto-commit is fine: after a set
of changes, stage all and commit with a summary message. **Auto-push is not** — pushing
always waits on the owner's approval of the change summary (Pre-Push Checklist step 8).

## Pre-Push Checklist (run before EVERY push)

Run this every push. The `.githooks/pre-push` hook automates the mechanical gates
(steps 2–4); the rest are judgment steps the hook can't do.

1. **Docs first** — update `docs/SPECIFICATION.md` (behavior) and `docs/CHANGELOG.md`
   for any feature/behavior change (per "When Adding Features").
2. **Typecheck / build** — `npx tsc --noEmit` (or `npm run build`) is clean.
3. **Tests** — `npx vitest run` all green.
4. **Architecture gate** — `npm run check:arch` passes.
5. **`/simplify`** — quality cleanup of the diff (reuse · dead code · altitude).
6. **`/review`** — correctness review of the diff.
7. **CSS edited?** — after editing `app/globals.css`, restart the dev server clean
   (`rm -rf .next` then `npm run dev`) so the served chunk isn't stale; hard-refresh
   the browser (the chunk URL can stay the same hash).
8. **Summarize for approval — then wait.** Before pushing, present a short summary of
   what changed and what it affects: the behavior change in plain English, anything whose
   *output* moves (quoted numbers, gate results, exported documents), files touched, and
   any known issue being left behind. **Do not push until the owner approves.** Staging
   and committing locally is fine without asking; `git push` is not.
9. On approval, push to `origin main`.

The `pre-push` hook enforces 2–4 and prints a reminder for the rest. Bypass with
`git push --no-verify` only for an intentional exception.

## Enforcement (run once per clone)

```
git config core.hooksPath .githooks
```

Enables **two** hooks:
- **pre-commit** — runs `npm run check:arch` (calc purity · module boundaries ·
  Toyota-Type-only · vehicle data in JSON — ARCHITECTURE.md §3/§6) and blocks a commit
  that changes the data model / architecture (`src/calc/`, `schemas.ts`,
  `src/content/vehicles/`, `ARCHITECTURE.md`) without a `docs/CHANGELOG.md` entry.
- **pre-push** — runs the Pre-Push Checklist gates (typecheck · `check:arch` · tests).

Bypass an intentional exception with `git commit --no-verify` / `git push --no-verify`.
CI can run the same gate via `npm run check:arch`.
