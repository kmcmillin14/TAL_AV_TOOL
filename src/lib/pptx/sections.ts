// Maps the TAL customer-deck structure: which template slides belong to which
// selectable section, and which slide is each vehicle chassis's overview.
// This is TEMPLATE structure (slide indices), not vehicle data — vehicle names
// come from the JSON library at render time.
// An executive summary opens the deck; assumptions and the timeline follow the prices (2026-12-23).
// Between them the body tells one story in eight slides (2026-12-16; the route table moved to the
// appendix 2026-12-23): application · vehicle fit · every vehicle checked · fleet · route diagram ·
// complexity · investment and payback · investment summary. The sections with no template slide of their own
// are S18 clones moved into place (`clone` sections). S20, S22–S26
// and S28 are retired.

export interface PptxSection {
  key: string
  label: string
  slides: number[]      // 1-based template slide numbers
  /** No template slide — an S18 clone placed by CLONE_BEFORE. */
  clone?: true
  /** In the list but not ticked: a ROM deck stays short (owner, 2026-12-23). */
  off?: true
}

/** Sections in deck order. Product Overviews (S11–S17) are handled separately
 *  via VEHICLE_SLIDE (per-vehicle, fleet-filtered). S35 (the appendix divider) is
 *  owned by no section. A `clone` section has no template slide: the exporter
 *  clones S18 and moves it before the first surviving slide of `before`. */
export const PPTX_SECTIONS: readonly PptxSection[] = [
  { key: 'cover',        label: 'Cover',                    slides: [1] },
  { key: 'summary',      label: 'Executive summary',        slides: [], clone: true },
  { key: 'company',      label: 'Company & Approach',       slides: [2, 3, 4, 5, 6, 7, 8, 9, 10] },
  { key: 'appReq',       label: 'Your application',         slides: [18] },
  { key: 'matrix',       label: 'The vehicle that fits',    slides: [19] },
  { key: 'compat',       label: 'Every vehicle checked',    slides: [], clone: true },
  { key: 'fleetEngine',  label: 'Your fleet',               slides: [21] },
  { key: 'flowMap',      label: 'How loads move',           slides: [], clone: true },
  { key: 'complexity',   label: 'What shapes the project',  slides: [], clone: true },
  { key: 'investment',   label: 'Investment and payback',   slides: [27] },
  { key: 'investDetail', label: 'Investment summary',       slides: [], clone: true },
  { key: 'assumptions',  label: 'Project assumptions',      slides: [], clone: true },
  { key: 'timeline',     label: 'Project timeline',         slides: [], clone: true },
  { key: 'services',     label: 'Services & Support',       slides: [29] },
  { key: 'servicesMore', label: 'Training, maintenance, support', slides: [30, 31, 32], off: true },
  { key: 'whyTal',       label: 'Why TAL',                  slides: [33] },
  { key: 'contact',      label: 'Thank You / Contact',      slides: [34] },
]

/** Where a cloned body slide goes: before the first of these template slides still in the deck —
 *  every template slide of the sections after it (the vehicle overviews sit after Company), then S35 (the appendix divider, never removed).
 *  Derived from the section order, so a reordered or added section can't misplace a clone. */
export function cloneBefore(key: string): number[] {
  const i = PPTX_SECTIONS.findIndex(s => s.key === key)
  return [...PPTX_SECTIONS.slice(i + 1).flatMap(s => s.key === 'company' ? [...s.slides, ...ALL_VEHICLE_SLIDES] : s.slides), 35]
}

/** app vehicleId → its overview slide number. Cleanfix (S17) has no app vehicle
 *  and is always dropped. */
export const VEHICLE_SLIDE: Readonly<Record<string, number>> = {
  '8tb50a': 11,
  '8hbc40a': 12,
  'm10': 13,
  'ml2': 14,
  'ebase7': 15,
  'cb18': 16,
}

/** Template slides the deck never uses: the gate grid (S20, now *Every vehicle
 *  checked*), the charging/buffer tier math (S22/S23, appendix), the KPI grid
 *  (S26), Financials (S25) and ROI (S28) — both merged into Investment and
 *  payback on S27 (2026-12-16). Always removed. */
export const RETIRED_SLIDES: readonly number[] = [20, 22, 23, 24, 25, 26, 28]

/** Semantic slide numbers the content fillers write into — single source of
 *  truth so `content.ts`/`tables.ts` never hardcode literals that can drift
 *  from the section map above. */
export const ROM_SLIDE = {
  requirements: 18,    // Your application (six facts); also the shell every clone copies
  vehicles: 19,        // The vehicle that fits (assigned chassis only)
  fleetSizing: 21,     // Your fleet
  investment: 27,      // Investment and payback
  divider: 35,         // The end slide (TAL logo) — labelled Appendix ahead of the appendix
} as const

/** Every product-overview slide (used to compute the default "remove" set). */
export const ALL_VEHICLE_SLIDES: readonly number[] = [11, 12, 13, 14, 15, 16, 17]

export const TOTAL_SLIDES = 35

/** The appendix slides the exporter adds after Thank you, in deck order. Each can be left out
 *  (owner, 2026-12-10: every slide is selectable). Cycle math is one key for all its pages. */
export const APPENDIX_SLIDES = [
  { key: 'routes', label: 'The routes in detail' },
  { key: 'verdicts', label: 'Vehicle screening — verdicts' },
  { key: 'RAW FLEET', label: 'Fleet sizing — raw fleet' },
  { key: 'CHARGING', label: 'Fleet sizing — charging' },
  { key: 'FLEET BUILD-UP', label: 'Fleet sizing — fleet build-up' },
  { key: 'method', label: 'Methodology — how the fleet is calculated' },
  { key: 'math', label: 'Cycle math — per flow' },
  { key: 'cost', label: 'Cost model detail' },
  { key: 'sell', label: 'ROM sell price — internal detail' },
] as const
export type AppendixKey = typeof APPENDIX_SLIDES[number]['key']

/** A user's section/vehicle/appendix selections, by key/id. */
export interface PptxSelection {
  sections: Record<string, boolean>     // section key → included
  vehicles: Record<string, boolean>     // app vehicleId → included
  /** Appendix key → included. A missing key = included, except those in `DEFAULT_OFF`. */
  appendix?: Partial<Record<AppendixKey, boolean>>
}

/** Appendix slides left out unless ticked. In: the routes, how the fleet adds up and the cost model — what a
 *  customer asks about a ROM (owner, 2026-12-23). Out: the working behind them, and the ROM sell price, which is
 *  TAL's own build-up (2026-12-16). */
const DEFAULT_OFF: ReadonlySet<AppendixKey> = new Set<AppendixKey>(['verdicts', 'RAW FLEET', 'CHARGING', 'method', 'math', 'sell'])

/** Whether an appendix slide is in the export. */
export const appendixOn = (sel: PptxSelection, key: AppendixKey): boolean =>
  sel.appendix?.[key] ?? !DEFAULT_OFF.has(key)

/**
 * Resolve which 1-based slide numbers to REMOVE for a given selection.
 * Keeps: selected sections, selected fleet vehicles, and
 * any slide not owned by a section/vehicle (e.g. trailing S35). Removes the rest
 * — including every non-selected vehicle overview and always Cleanfix (S17).
 */
export function slidesToRemove(selection: PptxSelection): number[] {
  const keep = new Set<number>()
  for (const s of PPTX_SECTIONS) {
    if (selection.sections[s.key]) s.slides.forEach(n => keep.add(n))
  }
  for (const [id, slide] of Object.entries(VEHICLE_SLIDE)) {
    if (selection.vehicles[id]) keep.add(slide)
  }
  // Slides owned by NO section and NO vehicle stay by default (e.g. S35).
  const owned = new Set<number>([
    ...PPTX_SECTIONS.flatMap(s => s.slides),
    ...ALL_VEHICLE_SLIDES,
  ])
  const remove: number[] = [...RETIRED_SLIDES]
  for (let n = 1; n <= TOTAL_SLIDES; n++) {
    if (owned.has(n) && !keep.has(n)) remove.push(n)
  }
  return remove
}
