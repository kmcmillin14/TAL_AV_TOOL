// Fills the P2 ROM step slides with native editable tables:
//   S18  Application Requirements  (requirement → value, ≤8 rows)
//   S19  Vehicle Selection          (fit cards — assigned chassis only)
//   S21  Fleet Sizing               (waterfall: Workload + Charging × Buffer = Fleet)
//   S24  Material Flow Diagram      (trimmed flow list: # · Route · Moves/hr · Vehicle)
//   S27  Investment Summary         (pricing table)
//   S28  ROI                        (payback chart + 3-row table)
// Tables are appended as native <a:tbl> graphic frames positioned in the slide
// body (the title/footer placeholders stay intact). Pure data → XML.
import type PizZip from 'pizzip'
import type { StoredProject } from '@/src/lib/storage'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { FleetModel } from '@/src/lib/fleetModel'
import { qualifyVehicle } from '@/src/calc/trafficLight'
import { GATES } from '@/src/calc/gates'
import { appRequirementsFromProject } from '@/src/lib/appRequirements'
import { cycleDerivation, chargingDerivation, bufferDerivation, type Derivation } from '@/src/lib/derivation'
import { METHODOLOGY } from '@/src/content/methodology'
import { VEHICLE_SLIDE, ROM_SLIDE } from './sections'
import {
  TAL_RED,
  type TableCell,
  type TextRun,
  textBox, addImage, containRect, pngSize, nextShapeId, appendShapesToSlide,
} from './ooxml'
import { frame, setTitle, BODY, GAP, GRAY, type Frame } from './layout'
import {
  requirementsSlide, vehiclesSlide, fleetSizingSlide, materialFlowSlide, investmentSlide, roiSlide,
  assignedVehicleIds, type SlideContent,
} from './slideContent'

const ROI_IMG_H = 1900000    // height reserved for the S28 payback chart

// Verdict palette — shared by the S19 verdict-cell fills and the gate grid glyphs
// (pass = GREEN, review = YELLOW, fail = RED).
// INCOMPLETE is tolerated for forward-compatibility with the qualification engine
// (widened TrafficLightStatus union); maps to muted gray so in-progress decks
// render honestly rather than falling through to the RED else-branch.
const STATUS_COLOR = { GREEN: '2E7D32', YELLOW: 'C77700', RED: 'C62828', INCOMPLETE: '8A8A8E' } as const

/** Draws a slide's shared content (slideContent.ts) through the layout frame: eyebrow → rule →
 *  tiles / image / table → caption. The cards slide draws its own body between rule and caption. */
function renderSlide(zip: PizZip, slide: number, c: SlideContent, body?: (f: Frame) => void): void {
  setTitle(zip, slide, c.claim, c.fallback)
  const f = frame(zip, slide)
  f.eyebrow(c.eyebrow)
  f.rule()
  if (c.tiles) f.tiles(c.tiles, { h: c.tilesH })
  body?.(f)
  if (c.table) f.table(c.table.colW, c.table.rows, { rowH: c.table.rowH, center: c.table.center })
  if (c.caption) f.caption(c.caption)
}

/** S18 — the ~8 requirements that drive the design, as one table. The claim is
 *  the title; the full captured input set stays in the app's project file. */
export function fillRequirements(zip: PizZip, project: StoredProject): void {
  renderSlide(zip, ROM_SLIDE.requirements, requirementsSlide(project))
}

// ── Vehicle Fit Cards (S19) + Screening Appendix ────────────────────────────

const CARD_IMG_H = 1500000    // vehicle photo zone per fit card
const CARD_TXT_H = 1900000    // name + verdict + why text zone

export { assignedVehicleIds }

/** S19 — one card per ASSIGNED chassis: photo · name · category · quick specs
 *  (Capacity · Transfer · Lift · Battery) · serves-N-flows. No qualification
 *  verdicts here — the engineer already selected these vehicles; screening
 *  verdicts live in the appendix. The tool never picks a vehicle: no
 *  assignments → the slide is left untouched (the exporter drops it).
 *  Photos are optional (text-only cards in non-DOM). */
export function fillVehicleCards(
  zip: PizZip, project: StoredProject, vehicles: Vehicle[],
  photos: Record<string, Uint8Array | null>,
): void {
  const c = vehiclesSlide(project, vehicles)
  const cards = c.cards ?? []
  if (cards.length === 0) return
  renderSlide(zip, ROM_SLIDE.vehicles, c, f => {
    const w = Math.round((BODY.cx - (cards.length - 1) * GAP) / cards.length)
    const yTop = f.y
    cards.forEach((card, i) => {
      const x = BODY.x + i * (w + GAP)
      const png = photos[card.id]
      if (png) {
        const { w: nw, h: nh } = pngSize(png)
        addImage(zip, ROM_SLIDE.vehicles, png, containRect(nw, nh, { x, y: yTop, cx: w, cy: CARD_IMG_H }))
      }
      const paras: TextRun[][] = [
        [{ t: card.name, bold: true, sz: 1400 }],
        [{ t: card.category, sz: 950, color: GRAY }],
        [],
        ...card.specs.map(([label, value]): TextRun[] => [{ t: `${label}   `, sz: 1000, color: GRAY }, { t: value, sz: 1000 }]),
        [],
        [{ t: card.served, sz: 950, color: GRAY }],
      ]
      appendShapesToSlide(zip, ROM_SLIDE.vehicles, textBox({
        id: nextShapeId(zip, ROM_SLIDE.vehicles),
        x, y: yTop + CARD_IMG_H + GAP, cx: w, cy: CARD_TXT_H, paras,
      }))
    })
    f.skip(CARD_IMG_H + GAP + CARD_TXT_H)
  })
}

/** Appendix — the full per-chassis verdict table (was body S19). */
export function fillVerdictAppendix(
  zip: PizZip, slide: number, project: StoredProject, vehicles: Vehicle[],
): void {
  const results = qualifyAll(project, vehicles)
  const rows: TableCell[][] = [[{ t: 'Vehicle' }, { t: 'Verdict', align: 'ctr' }, { t: 'Notes' }]]
  for (const { vehicle, q } of results) {
    const hardFails = q.hardGates.filter(g => !g.skipped && !g.passed).map(g => g.name)
    const softFails = q.softPreferences.filter(g => !g.skipped && !g.passed).map(g => g.name)
    const status: string = q.status   // widened; see fillVehicleCards
    const notes = status === 'RED' ? `Fails: ${dedupe(hardFails).join(', ')}`
      : status === 'YELLOW' ? `Review: ${dedupe([...softFails, ...partialLoadNote(q)]).join(', ')}`
      : status === 'INCOMPLETE' ? 'Screening incomplete — some requirements not yet captured'
      : 'All gates pass'
    rows.push([
      { t: vehicle.name, bold: true },
      { t: q.status, align: 'ctr', fill: STATUS_COLOR[q.status], color: 'FFFFFF', bold: true },
      { t: notes },
    ])
  }
  const f = frame(zip, slide)
  f.eyebrow('APPENDIX — VEHICLE SCREENING')
  f.table([3000000, 2000000, 5820400], rows)
  f.caption('Every chassis in the library, screened against the captured requirements')
}

/** Appendix — the gate × vehicle grid (was body S20). */
export function fillGateGrid(
  zip: PizZip, slide: number, project: StoredProject, vehicles: Vehicle[],
): void {
  const results = qualifyAll(project, vehicles)
  const byVeh = results.map(({ vehicle, q }) => {
    const map = new Map<string, { passed: boolean; skipped: boolean; severity: string }>()
    for (const g of [...q.hardGates, ...q.softPreferences]) {
      const prev = map.get(g.gateId)
      map.set(g.gateId, prev
        ? { passed: prev.passed && g.passed, skipped: prev.skipped && g.skipped, severity: g.severity }
        : { passed: g.passed, skipped: g.skipped, severity: g.severity })
    }
    return { vehicle, map }
  })
  const activeGates = GATES.filter(spec => byVeh.some(v => !(v.map.get(spec.id)?.skipped ?? true)))

  const header: TableCell[] = [{ t: 'Gate' }, ...byVeh.map(v => ({ t: shortName(v.vehicle.name), align: 'ctr' as const }))]
  const gridRows: TableCell[][] = [header]
  for (const spec of activeGates) {
    gridRows.push([
      { t: spec.name, bold: true },
      ...byVeh.map(v => glyphCell(v.map.get(spec.id))),
    ])
  }
  if (activeGates.length === 0) gridRows.push([{ t: 'No requirements captured yet (Step 1).' }, ...byVeh.map(() => ({ t: '' }))])

  const vehColW = Math.round((BODY.cx - 3000000) / byVeh.length)
  const f = frame(zip, slide)
  f.eyebrow('APPENDIX — VEHICLE SCREENING')
  f.table([3000000, ...byVeh.map(() => vehColW)], gridRows, { center: true, rowH: 340000 })
  f.caption('✓ pass   ·   ~ review   ·   ✗ fail   ·   –  not evaluated')
}

// ── Fleet Sizing Waterfall (S21) + Derivation Appendix ──────────────────────

// Worked-derivation table: Step · What it means · Calculation · Result.
const DERIV_COL = [2600000, 3400000, 3220400, 1600000]

export interface TierDerivation {
  name: 'RAW FLEET' | 'CHARGING' | 'FLEET BUILD-UP'
  meaning: string
  deriv: Derivation | null
  example: string
}

/** S21 — the whole sizing story on one slide: claim title, the
 *  Workload + Charging × Buffer = Fleet waterfall as explained tiles, and the
 *  fleet mix. The math lives in the sizing-derivation appendix. */
export function fillFleetSizing(zip: PizZip, model: FleetModel, names: Record<string, string>): void {
  renderSlide(zip, ROM_SLIDE.fleetSizing, fleetSizingSlide(model, names))
}

/** The three worked tier derivations (representative examples), for the appendix. */
export function buildTierDerivations(
  model: FleetModel, vehicles: Vehicle[], names: Record<string, string>,
): TierDerivation[] {
  const { flows, derivedByFlowId, fleet, settings } = model
  const vById = new Map(vehicles.map(v => [v.id, v]))
  const rawFlow = flows.find(fl => fl.vehicleId && derivedByFlowId.get(fl.id)?.breakdown)
  const rawVeh = rawFlow?.vehicleId ? vById.get(rawFlow.vehicleId) : undefined
  const rawBreak = rawFlow ? derivedByFlowId.get(rawFlow.id)?.breakdown : null
  const rawDeriv = rawFlow && rawVeh && rawBreak
    ? cycleDerivation(rawBreak, {
        distanceFt: rawFlow.distanceFt, thruPerHr: rawFlow.thruPerHr,
        speedLoadedFps: rawVeh.calc.speedLoadedFps,
        speedUnloadedFps: rawVeh.calc.speedUnloadedFps ?? rawVeh.calc.speedLoadedFps,
        liftSpeedFps: rawVeh.calc.liftSpeedFps ?? null,
        rawVehicles: derivedByFlowId.get(rawFlow.id)?.rawVehicles ?? null,
      })
    : null
  const grp = fleet.groups[0]
  const grpVeh = grp ? vById.get(grp.vehicleId) : undefined
  const grpExample = grp ? `Example: ${names[grp.vehicleId] ?? grp.vehicleId}` : ''
  return [
    { name: 'RAW FLEET', deriv: rawDeriv,
      meaning: 'Each material flow’s cycle time → vehicles needed (throughput \xd7 cycle \xf7 3600), summed per chassis and rounded up = raw base fleet.',
      example: rawFlow ? `Example: ${rawVeh?.name ?? rawFlow.vehicleId} \xb7 ${rawFlow.origin || '—'} → ${rawFlow.destination || '—'}` : '' },
    { name: 'CHARGING', deriv: grp && grpVeh ? chargingDerivation(grp, grpVeh, settings) : null,
      meaning: 'Battery capacity, average draw and charge input set availability — the duty ratio is charge ÷ (charge + draw), and the overnight charge is credited on top. Dividing demand by availability adds the vehicles that cover charging downtime.',
      example: grpExample },
    { name: 'FLEET BUILD-UP', deriv: grp ? bufferDerivation(grp, settings.targetUtilization) : null,
      meaning: 'Fleet = raw ÷ (availability × utilization), reported as base + charging + headroom, which add exactly. Charging is costed first so it stays a platform property; headroom sits on available time, not clock time.',
      example: grpExample },
  ]
}

/** One tier's worked derivation on an appendix slide (was a body tier slide). */
export function fillDerivation(zip: PizZip, slide: number, tier: TierDerivation): void {
  const f = frame(zip, slide)
  f.eyebrow('APPENDIX — SIZING DERIVATION')
  f.table(DERIV_COL,
    tier.deriv ? derivationRows(tier.deriv)
      : [[{ t: 'How it’s calculated' }], [{ t: 'Assign vehicles to material flows (Step 3) to show the worked calculation.' }]],
    { rowH: 260000 })
  const lines = [tier.meaning + (tier.example ? `   \xb7   ${tier.example}` : '')]
  const inputs = (tier.deriv?.steps ?? []).filter(s => s.kind === 'input')
  if (inputs.length) lines.push(`Inputs — ${inputs.map(s => `${s.label} ${s.result}`).join('  \xb7  ')}`)
  f.caption(lines)
}

/** A Derivation → table rows (section/input rows dropped — inputs go in the
 *  caption; emphasis steps in red). */
function derivationRows(d: Derivation): TableCell[][] {
  const rows: TableCell[][] = [[{ t: 'Step' }, { t: 'What it means' }, { t: 'Calculation' }, { t: 'Result', align: 'r' }]]
  for (const s of d.steps) {
    if (s.kind === 'section' || s.kind === 'input') continue
    rows.push([
      { t: s.label, bold: s.emphasis },
      { t: s.expr ?? '' },
      { t: s.sub ?? '—' },
      { t: (s.result ?? '') + (s.unit ? ` ${s.unit}` : ''), align: 'r', bold: s.emphasis, ...(s.emphasis ? { color: TAL_RED } : {}) },
    ])
  }
  return rows
}

// ── Per-vehicle qualification helpers (shared by S19 cards + appendix) ───────

/** Per-vehicle qualification, in deck-overview order (8TB · 8HBC · M10 · ML2 · E7 · CB18). */
function qualifyAll(project: StoredProject, vehicles: Vehicle[]) {
  const app = appRequirementsFromProject(project)
  const order = Object.keys(VEHICLE_SLIDE)
  const ordered = [...vehicles].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  return ordered.map(v => ({ vehicle: v, q: qualifyVehicle(v, app) }))
}


/** S24 — Material flows. Title claim + rule + the flow table showing the full
 *  inputs → output per flow (# · Route · Distance · Moves/hr · Layout · Lift ·
 *  Vehicle · Raw), then the compact RAW + CHARGING × BUFFER = FLEET build-up
 *  strip (same totals as S21). The canvas flow-network diagram was dropped
 *  2026-07-10: it duplicated this table and clipped with real data; the
 *  diagram remains a web-app feature. Cycle-level math stays in the appendix. */
export function fillMaterialFlow(
  zip: PizZip, model: FleetModel, names: Record<string, string>,
): void {
  renderSlide(zip, ROM_SLIDE.materialFlow, materialFlowSlide(model, names))
}

/** S27 Investment Summary — dynamic per-line CAPEX pricing table with a TOTAL row.
 *  Pricing is a range (unit & line min–max), never a single quote. */
export function fillInvestment(zip: PizZip, model: FleetModel, names: Record<string, string>): void {
  renderSlide(zip, ROM_SLIDE.investment, investmentSlide(model, names))
}

/** Methodology appendix slide — a reference table covering every calc stage:
 *  formula · variables (symbol = name) · why. Content from the shared
 *  src/content/methodology.ts (same source as the web Methodology panel). */
export function fillMethodology(zip: PizZip, slide: number): void {
  const firstSentence = (s: string) => { const i = s.indexOf('. '); return i < 0 ? s : s.slice(0, i + 1) }
  const rows: TableCell[][] = [[
    { t: 'Stage' }, { t: 'Formula' }, { t: 'Variables' }, { t: 'Why' },
  ]]
  for (const t of METHODOLOGY) {
    rows.push([
      { t: `${t.num}  ${t.title}`, bold: true },
      { t: t.formula },
      { t: t.variables.map(v => `${v.sym} = ${v.name}`).join('  \xb7  ') },
      { t: firstSentence(t.why) },
    ])
  }
  const f = frame(zip, slide)
  f.eyebrow('APPENDIX — METHODOLOGY')
  f.table([1700000, 3300000, 3300000, 2520400], rows)
}

/** Per-flow cycle-math appendix: each flow's substituted formula → cycle → demand,
 *  with the actual figures in the formula. Reuses `cycleDerivation` so the deck and
 *  the web panel show the same worked numbers. `flowsSubset` is this slide's page. */
export function fillFlowMath(
  zip: PizZip, slide: number, model: FleetModel, vehicles: Vehicle[],
  names: Record<string, string>, flowsSubset: FleetModel['flows'],
): void {
  const vById = new Map(vehicles.map(v => [v.id, v]))
  const nm = (id: string) => names[id] ?? id
  const rows: TableCell[][] = [[
    { t: 'Material flow' }, { t: 'Cycle = out + back + load + unload + lift  (s)' },
    { t: 'Cycle', align: 'r' }, { t: 'Vehicles = Q \xd7 cycle \xf7 3600', align: 'r' },
  ]]
  for (const fl of flowsSubset) {
    const v = fl.vehicleId ? vById.get(fl.vehicleId) : undefined
    const b = model.derivedByFlowId.get(fl.id)?.breakdown
    if (!v || !b) continue
    const d = cycleDerivation(b, {
      distanceFt: fl.distanceFt, thruPerHr: fl.thruPerHr,
      speedLoadedFps: v.calc.speedLoadedFps,
      speedUnloadedFps: v.calc.speedUnloadedFps ?? v.calc.speedLoadedFps,
      liftSpeedFps: v.calc.liftSpeedFps ?? null,
      rawVehicles: model.derivedByFlowId.get(fl.id)?.rawVehicles ?? null,
    })
    const cyc = d.steps.find(s => s.label === 'Cycle time')
    const cnt = d.steps.find(s => s.label === 'Vehicle count')
    rows.push([
      { t: `${nm(fl.vehicleId!)} \xb7 ${fl.origin || '—'} → ${fl.destination || '—'}`, bold: true },
      { t: cyc?.sub ?? '—' },
      { t: cyc?.result ?? '—', align: 'r' },
      { t: cnt ? `${cnt.sub} = ${cnt.result}` : '—', align: 'r' },
    ])
  }
  if (rows.length === 1) rows.push([{ t: 'No material flows with an assigned vehicle.' }, { t: '' }, { t: '' }, { t: '' }])
  const f = frame(zip, slide)
  f.eyebrow('APPENDIX — CYCLE MATH')
  f.table([3000000, 4000000, 1000000, 2820400], rows, { rowH: 360000 })
}

/** S28 ROI — title claim → eyebrow → rule → payback-curve chart (when rendered)
 *  → 3-row metrics table; table-only when no chart (non-DOM context). */
export function fillRoi(
  zip: PizZip, model: FleetModel, serviceLifeYears: number, paybackPng?: Uint8Array | null,
): void {
  const c = roiSlide(model, serviceLifeYears)
  // The payback curve is drawn from CAPEX — omit the chart entirely rather
  // than print a curve whose y-axis the deck is refusing to state.
  renderSlide(zip, ROM_SLIDE.roi, c, f => { if (paybackPng && c.chart) f.image(paybackPng, ROI_IMG_H) })
}

// ── helpers ──────────────────────────────────────────────────────────────────

function dedupe(xs: string[]): string[] {
  return [...new Set(xs)].filter(Boolean)
}

/** When only some declared loads pass, surface it as a review note. */
function partialLoadNote(q: ReturnType<typeof qualifyVehicle>): string[] {
  if (!q.perLoad || q.perLoad.every(l => l.passed) || !q.perLoad.some(l => l.passed)) return []
  return [`${q.perLoad.filter(l => !l.passed).length} load(s) don't fit`]
}

/** Pass/fail/review/skip glyph for the gate grid cell. */
function glyphCell(r?: { passed: boolean; skipped: boolean; severity: string }): TableCell {
  if (!r || r.skipped) return { t: '–', align: 'ctr', color: 'BBBBBB' }
  if (r.passed) return { t: '✓', align: 'ctr', color: STATUS_COLOR.GREEN, bold: true }
  if (r.severity === 'soft') return { t: '~', align: 'ctr', color: STATUS_COLOR.YELLOW, bold: true }
  return { t: '✗', align: 'ctr', color: STATUS_COLOR.RED, bold: true }
}

/** Shorten a vehicle name for a narrow grid column header. */
function shortName(name: string): string {
  return name.length > 12 ? name.split(/\s|–|-/)[0] : name
}
