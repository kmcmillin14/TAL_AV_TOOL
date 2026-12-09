# Copilot instructions — TAL Fleet Calculator

The project's rules live in **`CLAUDE.md`** (and `AGENTS.md`, `ARCHITECTURE.md`). Read them before any change;
this file only points at them so there is one source to keep current.

Non-negotiables, in short (CLAUDE.md is authoritative):

- Docs first: update `docs/SPECIFICATION.md` and `docs/CHANGELOG.md`, then the code.
- Imperial storage and math (lb, in, ft, °F); convert only for display.
- Vehicle data only in `src/content/vehicles/*.json`; calculations in `src/calc/` are pure functions.
- No backend database: project state is browser `localStorage` (`src/lib/storage.ts`) plus JSON import/export.
- A step page never imports another step's internals; check with `npm run check:arch`.
- Toyota Type is the only font (`var(--tal-font-family)` / `var(--tal-font-numeric)`).
- Simplicity: fold, derive or disclose — never remove functionality to simplify.
- Feature switch: Fleet Simulation shows only when the build sets `NEXT_PUBLIC_SIMULATION=1` (`src/lib/features.ts`).
- Before a push: `npx tsc --noEmit`, `npx vitest run`, `npm run check:arch`. Run `git config core.hooksPath .githooks` once per clone.
- Never push without the owner's approval of a change summary.
