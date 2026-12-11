// What each data slide SAYS — title claim, eyebrow, tiles, table rows, caption — as plain data.
// One source for two renderers: the PowerPoint fillers (tables.ts / content.ts write it into the
// template) and the on-screen preview on 06 ROM Presentation (PresentationReview.tsx draws it).
// So the preview can't drift from the export. Pure: no zip, no DOM, no fetch.
import type { StoredProject } from '@/src/lib/storage'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { FleetModel } from '@/src/lib/fleetModel'
import type { RouteLayout } from '@/src/calc/types'
import { money } from '@/src/lib/vehicleDisplay'
import { stackingSummary } from '@/src/lib/constants/enums'
import { METHODOLOGY } from '@/src/content/methodology'
import type { RomSellPriceLine } from '@/src/lib/romSellPriceLine'
import type { FleetSellPriceTotal } from '@/src/calc/fleetSellPrice'
import type { PricingGate } from '@/src/lib/romComplexityFromProject'
import { cycleDerivation, chargingDerivation, bufferDerivation, type Derivation } from '@/src/lib/derivation'
import { TAL_RED, type TableCell } from './ooxml'
import { usd, usdRange, priced, NOT_PRICED, type TileSpec } from './layout'
import {
  requirementsTitle, vehiclesTitle, fleetTitle, flowTitle, financialsTitle,
  investmentTitle, roiTitle, FALLBACK_TITLE,
} from './takeaways'

export interface SlideTable {
  colW: number[]
  rows: TableCell[][]
  center?: boolean
  rowH?: number
}

export interface VehicleCard {
  id: string
  name: string
  category: string
  specs: Array<[label: string, value: string]>
  served: string
}

export interface SlideContent {
  /** The takeaway claim, or null when it isn't computable (the fallback title is used). */
  claim: string | null
  fallback: string
  eyebrow: string
  tiles?: TileSpec[]
  tilesH?: number
  /** ROI only: the payback chart sits between the rule and the table. */
  chart?: boolean
  cards?: VehicleCard[]
  table?: SlideTable
  caption?: string | string[]
  /** Appendix slides carry no red rule under the eyebrow. */
  rule?: false
}

export const slideTitle = (c: SlideContent): string => c.claim ?? c.fallback

const ft = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} ft`
const TEMP_LABEL: Record<string, string> = { ambient: 'Ambient', refrigerated: 'Refrigerated', freezer: 'Freezer' }
const ROUTE_LABEL: Record<RouteLayout, string> = { low: 'Congested', medium: 'Mixed', high: 'Open' }
const redCell = (t: string, align: TableCell['align'] = 'r'): TableCell => ({ t, align, fill: TAL_RED, color: 'FFFFFF', bold: true })

const MAX_REQ_ROWS = 8
export const WATERFALL_H = 1600000
const MAX_FLOW_ROWS = 6

/** S18 — the ~8 requirements that drive the design. An empty table means Step 1 has no answers. */
export function requirementsSlide(project: StoredProject): SlideContent & { empty: boolean } {
  const rows: TableCell[][] = [[{ t: 'Requirement' }, { t: 'Value' }]]
  const add = (k: string, v?: string | null) => {
    if (v && rows.length <= MAX_REQ_ROWS) rows.push([{ t: k, bold: true }, { t: v }])
  }
  if ((project.maxLoadWeightLbs ?? 0) > 0) add('Max load', `${project.maxLoadWeightLbs!.toLocaleString()} lbs`)
  add('Payload / unit type', project.typicalUnitType?.trim())
  add('Stacking', stackingSummary(project))
  add('Transfer method', project.transferMethod?.trim())
  const pick = project.pickHeightFt, drop = project.dropHeightFt
  if (pick != null || drop != null) add('Lift / transfer', `${ft(pick ?? 0)} → ${ft(drop ?? 0)}`)
  else if ((project.maxLiftHeightFt ?? 0) > 0) add('Lift / transfer', `to ${ft(project.maxLiftHeightFt!)}`)
  const hrPerDay = Math.min(24, (project.shiftsPerDay ?? 0) * (project.hoursPerShift ?? 0))
  if (hrPerDay > 0) add('Schedule', `${hrPerDay} hr/day (${project.shiftsPerDay} × ${project.hoursPerShift})`)
  const env = project.temperatureEnvironment ?? (project.freezerCapable ? 'freezer' : undefined)
  if (env) add('Temperature', TEMP_LABEL[env] ?? env)
  if (project.outdoorRequired != null) add('Operating environment', project.outdoorRequired ? 'Outdoor' : 'Indoor')
  if (project.rampRequired != null || (project.maxRampGrade ?? 0) > 0) {
    const yes = project.rampRequired === true || (project.maxRampGrade ?? 0) > 0
    add('Ramp on site', yes ? ((project.maxRampGrade ?? 0) > 0 ? `Yes — ${project.maxRampGrade}% grade` : 'Yes') : 'No')
  }
  const empty = rows.length === 1
  if (empty) rows.push([{ t: '—' }, { t: 'No requirements captured yet (Step 1).' }])
  return {
    claim: requirementsTitle(project), fallback: FALLBACK_TITLE.requirements, eyebrow: '01 — APPLICATION',
    table: { colW: [3600000, 7220400], rows, rowH: 360000 },
    caption: 'Captured in discovery · the project file holds the full input set',
    empty,
  }
}

/** Distinct chassis the engineer assigned to flows, in first-assignment order. */
export function assignedVehicleIds(project: StoredProject): string[] {
  const ids: string[] = []
  for (const fl of project.flows ?? []) {
    if (fl.vehicleId && !ids.includes(fl.vehicleId)) ids.push(fl.vehicleId)
  }
  return ids
}

/** S19 — one card per assigned chassis (4 max). No cards → the exporter drops the slide. */
export function vehiclesSlide(project: StoredProject, vehicles: Vehicle[]): SlideContent {
  const vById = new Map(vehicles.map(v => [v.id, v]))
  const assigned = assignedVehicleIds(project).filter(id => vById.has(id))
  const flowsTotal = (project.flows ?? []).length
  const cards: VehicleCard[] = assigned.slice(0, 4).map(id => {
    const v = vById.get(id)!
    const lift = v.calc.liftClass === 'floor' || v.calc.maxLiftHeightFt == null ? 'Floor-to-floor' : `To ${v.calc.maxLiftHeightFt} ft`
    const served = (project.flows ?? []).filter(fl => fl.vehicleId === id).length
    return {
      id, name: v.name, category: v.display.category,
      specs: [
        ['Capacity', `${v.calc.maxWeightLbs.toLocaleString()} lbs`],
        ['Transfer', v.transferMethods.map(m => m.method).join(', ')],
        ['Lift', lift],
        ['Battery', `${v.calc.voltageV} V · ${v.calc.ratedAh} Ah`],
      ],
      served: `Serves ${served} of ${flowsTotal} flow${flowsTotal === 1 ? '' : 's'}`,
    }
  })
  const screenedOut = vehicles.length - assigned.length
  return {
    claim: vehiclesTitle(assigned.length), fallback: FALLBACK_TITLE.vehicles, eyebrow: '02 — VEHICLE SELECTION',
    cards,
    caption: `Selected from ${vehicles.length} chassis screened`
      + (screenedOut > 0 ? ` (${screenedOut} not selected)` : '')
      + ' · screening matrix in appendix',
  }
}

/** S21 — Workload + Charging + Headroom = Fleet. */
export function fleetSizingSlide(model: FleetModel, names: Record<string, string>): SlideContent {
  const { fleet, flows, settings } = model
  const thru = Math.round(flows.reduce((s, fl) => s + (fl.thruPerHr || 0), 0))
  const chg = fleet.totalChargingDelta
  const mix = fleet.groups.map(g => `${names[g.vehicleId] ?? g.vehicleId} ×${g.fleetSold}`).join('   ·   ')
  return {
    claim: fleetTitle(model), fallback: FALLBACK_TITLE.fleet, eyebrow: '03 — FLEET SIZING',
    tiles: [
      { value: String(fleet.totalBaseFleet), label: 'WORKLOAD', compact: true,
        desc: `vehicles to carry ${thru} moves/hr across ${flows.length} flow${flows.length === 1 ? '' : 's'}` },
      { value: chg > 0 ? `+${chg}` : '+0', label: '+ CHARGING', compact: true,
        desc: 'keeps the fleet moving while batteries recover' },
      { value: fleet.totalUtilizationDelta > 0 ? `+${fleet.totalUtilizationDelta}` : '+0', label: '+ HEADROOM', compact: true,
        desc: `headroom to run at ${Math.round(settings.targetUtilization * 100)}% of available time` },
      { value: String(fleet.totalFleetSold), label: '= FLEET', accent: true, compact: true,
        desc: 'recommended fleet size' },
    ],
    tilesH: WATERFALL_H,
    caption: [
      mix ? `Fleet mix — ${mix}` : 'Assign vehicles to material flows (Step 3) to size the fleet.',
      'Sized from your throughput, distances, and shift pattern · full derivation in appendix',
    ],
  }
}

/** S24 — the trimmed flow list with the per-flow output chain and a TOTAL row. */
export function materialFlowSlide(model: FleetModel, names: Record<string, string>): SlideContent {
  const { flows, fleet, settings, derivedByFlowId } = model
  const groupByVeh = new Map(fleet.groups.map(g => [g.vehicleId, g]))
  const n2 = (x: number | null) => (x == null ? '—' : x.toFixed(2))
  const rows: TableCell[][] = [[
    { t: '#', align: 'ctr' }, { t: 'Route' }, { t: 'Distance', align: 'r' },
    { t: 'Moves/hr', align: 'r' }, { t: 'Layout', align: 'ctr' }, { t: 'Lift', align: 'r' },
    { t: 'Vehicle' }, { t: 'Raw', align: 'r' }, { t: '+ Chg', align: 'r' }, { t: 'Vehicles', align: 'r' },
  ]]
  flows.slice(0, MAX_FLOW_ROWS).forEach((flow, i) => {
    const raw = derivedByFlowId.get(flow.id)?.rawVehicles ?? null
    const grp = flow.vehicleId ? groupByVeh.get(flow.vehicleId) : undefined
    const chg = raw != null && grp && grp.groupRaw > 0 ? grp.chargingDelta * (raw / grp.groupRaw) : null
    const buffered = raw != null ? (raw + (chg ?? 0)) / settings.targetUtilization : null
    rows.push([
      { t: String(i + 1), align: 'ctr' },
      { t: `${flow.origin || '—'} → ${flow.destination || '—'}` },
      { t: ft(flow.distanceFt), align: 'r' },
      { t: String(flow.thruPerHr ?? 0), align: 'r' },
      { t: ROUTE_LABEL[flow.routeLayout] ?? flow.routeLayout, align: 'ctr' },
      { t: ft(flow.liftHeightFt), align: 'r' },
      { t: flow.vehicleId ? (names[flow.vehicleId] ?? flow.vehicleId) : 'Unassigned' },
      { t: n2(raw), align: 'r' },
      { t: chg == null ? '—' : `+${chg.toFixed(2)}`, align: 'r' },
      { t: n2(buffered), align: 'r', bold: true },
    ])
  })
  if (flows.length === 0) rows.push([{ t: '—', align: 'ctr' }, { t: 'No material flows defined yet (Step 3).' }, ...Array(8).fill({ t: '' })])
  if (flows.length > MAX_FLOW_ROWS) {
    const more = flows.length - MAX_FLOW_ROWS
    rows.push([{ t: '' }, { t: `+ ${more} more material flow${more === 1 ? '' : 's'}…` }, ...Array(8).fill({ t: '' })])
  }
  if (flows.length > 0) {
    const totThru = Math.round(flows.reduce((s, fl) => s + (fl.thruPerHr || 0), 0))
    const totRaw = fleet.groups.reduce((s, g) => s + g.groupRaw, 0)
    const chgTot = fleet.totalChargingDelta
    rows.push([
      redCell('', 'ctr'), redCell('TOTAL', 'l'), redCell(''), redCell(String(totThru)),
      redCell('', 'ctr'), redCell(''), redCell(''),
      redCell(totRaw > 0 ? totRaw.toFixed(2) : '—'),
      redCell(chgTot > 0 ? `+${chgTot}` : '+0'),
      redCell(String(fleet.totalFleetSold)),
    ])
  }
  return {
    claim: flowTitle(model), fallback: FALLBACK_TITLE.flow, eyebrow: '04 — MATERIAL FLOW',
    table: { colW: [430000, 2100400, 950000, 900000, 900000, 750000, 1560000, 830000, 830000, 1570000], rows, rowH: 320000 },
    caption: 'Per-flow figures are unrounded; charging and buffer are allocated by share of raw demand · chassis totals round up · full cycle math in the appendix',
  }
}

/** S25 — ROM investment · labor offset/yr · simple payback. */
export function financialsSlide(model: FleetModel): SlideContent {
  const { rom } = model
  const blocked = model.gate.blocked
  const payback = rom.payback.paybackYears
  return {
    claim: financialsTitle(model), fallback: FALLBACK_TITLE.financials, eyebrow: '05 — FINANCIALS',
    tiles: [
      { value: priced(blocked, usdRange(rom.pricing.totalMin, rom.pricing.totalMax)), label: 'ROM INVESTMENT', accent: true, figSz: 2400 },
      // Labor offset is CAPEX-free, so it survives the gate.
      { value: rom.payback.annualLaborOffset > 0 ? usd(rom.payback.annualLaborOffset) : '—', label: 'LABOR OFFSET / YR', figSz: 2400 },
      { value: priced(blocked, payback == null ? '—' : payback.toFixed(1)), unit: blocked ? undefined : 'yr', label: 'SIMPLE PAYBACK' },
    ],
    tilesH: 1500000,
    caption: blocked
      ? `Not priced — ${model.gate.blockedLabels.join(' and ')} need the intake answers listed in the appendix`
      : 'ROM estimate pending final configuration · cost detail in appendix',
  }
}

/** S27 — per-line CAPEX pricing (a range, never a single quote) with a TOTAL row. */
export function investmentSlide(model: FleetModel): SlideContent {
  const { lines, total } = model.quote
  const { gate } = model
  const blocked = gate.blocked
  const head = (t: string): TableCell => ({ t, bold: true })
  const range = (r: { low: number; high: number }) => `${money(r.low)} – ${money(r.high)}`
  const rows: TableCell[][] = [[
    { t: 'Item' }, { t: 'Qty', align: 'ctr' }, { t: 'Unit price', align: 'r' }, { t: 'Amount', align: 'r' },
  ]]
  if (lines.length === 0) {
    rows.push([{ t: '—' }, { t: '', align: 'ctr' }, { t: '' }, { t: 'Assign vehicles to material flows (Step 3).', align: 'r' }])
  } else {
    // The Pricing step's investment summary, bucket by bucket (spec: S27).
    rows.push([head('Hardware'), { t: '', align: 'ctr' }, { t: '' }, { t: priced(blocked, money(total.hardwareTotal)), align: 'r', bold: true }])
    for (const l of lines) {
      const unit = l.qty > 0 ? l.pricing.hardwareSellTotal / l.qty : 0
      rows.push([
        { t: `  ${l.vehicleName}` }, { t: String(l.qty), align: 'ctr' },
        { t: priced(blocked, money(unit)), align: 'r' }, { t: priced(blocked, money(l.pricing.hardwareSellTotal)), align: 'r' },
      ])
    }
    rows.push([head('Software'), { t: '', align: 'ctr' }, { t: '' },
      { t: gate.softwareReady ? priced(blocked, range(total.softwareRange)) : 'Not priced', align: 'r', bold: true }])
    rows.push([head('Professional services'), { t: '', align: 'ctr' }, { t: '' },
      { t: gate.integrationReady ? priced(blocked, range(total.integrationRange)) : 'Not priced', align: 'r', bold: true }])
    if (total.selectedOptions.length > 0) {
      rows.push([head('Options'), { t: '', align: 'ctr' }, { t: '' }, { t: priced(blocked, money(total.optionsTotal)), align: 'r', bold: true }])
      for (const o of total.selectedOptions) {
        const perYear = o.unit === 'year'
        rows.push([
          { t: `  ${o.label}${perYear ? ` (${o.qty} years)` : ''}` }, { t: String(perYear ? 1 : o.qty), align: 'ctr' },
          { t: priced(blocked, `${money(o.total / o.qty)}${perYear ? ' / yr' : ''}`), align: 'r' }, { t: priced(blocked, money(o.total)), align: 'r' },
        ])
      }
    }
  }
  rows.push([redCell('TOTAL INVESTMENT', 'l'), redCell(String(total.totalQty || model.fleet.totalFleetSold), 'ctr'), redCell('', 'l'),
    redCell(priced(blocked, `${money(total.band.lowTotal)} – ${money(total.band.highTotal)}`), 'r')])
  return {
    claim: investmentTitle(model), fallback: FALLBACK_TITLE.investment, eyebrow: '06 — INVESTMENT',
    table: { colW: [4200000, 1200000, 2710200, 2710200], rows, center: true },
    caption: 'Budgetary estimate from TAL standard options \xb7 final pricing follows a site survey \u2014 not a quote',
  }
}

/** S28 — payback chart over a 3-row metrics table. The chart is omitted while prices are withheld. */
export function roiSlide(model: FleetModel, serviceLifeYears: number): SlideContent {
  const { rom } = model
  const blocked = model.gate.blocked
  const payback = rom.payback.paybackYears
  return {
    claim: roiTitle(model, serviceLifeYears), fallback: FALLBACK_TITLE.roi, eyebrow: '06 — RETURN ON INVESTMENT',
    chart: !blocked,
    table: {
      colW: [5000000, 5820400],
      rows: [
        [{ t: 'Metric' }, { t: 'Value', align: 'r' }],
        [{ t: 'Simple payback', bold: true }, { t: priced(blocked, payback == null ? '—' : `${payback.toFixed(1)} years`), align: 'r' }],
        [{ t: 'Annual labor offset', bold: true }, { t: money(rom.payback.annualLaborOffset), align: 'r' }],
        [{ t: 'Annual operating cost', bold: true }, { t: priced(blocked, money(rom.opex.annualOpex)), align: 'r' }],
      ],
      rowH: 320000,
    },
    caption: 'Labor offset is gross of operating cost \xb7 simple payback, undiscounted',
  }
}

// ── Appendix: how the fleet is sized ─────────────────────────────────────────

// Worked-derivation table: Step · What it means · Calculation · Result.
const DERIV_COL = [2600000, 3400000, 3220400, 1600000]

export interface TierDerivation {
  name: 'RAW FLEET' | 'CHARGING' | 'FLEET BUILD-UP'
  meaning: string
  deriv: Derivation | null
  example: string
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

/** Appendix — one tier's worked derivation: Step · What it means · Calculation · Result. */
export function derivationSlide(tier: TierDerivation): SlideContent {
  const inputs = (tier.deriv?.steps ?? []).filter(s => s.kind === 'input')
  return {
    claim: null, fallback: `Fleet sizing — ${tier.name.toLowerCase()}`, eyebrow: 'APPENDIX — SIZING DERIVATION', rule: false,
    table: {
      colW: DERIV_COL, rowH: 260000,
      rows: tier.deriv ? derivationRows(tier.deriv)
        : [[{ t: 'How it’s calculated' }], [{ t: 'Assign vehicles to material flows (Step 3) to show the worked calculation.' }]],
    },
    caption: [
      tier.meaning + (tier.example ? `   \xb7   ${tier.example}` : ''),
      ...(inputs.length ? [`Inputs — ${inputs.map(s => `${s.label} ${s.result}`).join('  \xb7  ')}`] : []),
    ],
  }
}

/** A Derivation → table rows (section/input rows dropped — inputs go in the caption; emphasis steps in red). */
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

/** Flows per cycle-math appendix page. */
export const FLOWS_PER_MATH_SLIDE = 9

/** The flows the cycle-math appendix lists (assigned, with a cycle), split into pages. */
export function flowMathPages(model: FleetModel): FleetModel['flows'][] {
  const flows = model.flows.filter(f => f.vehicleId && model.derivedByFlowId.get(f.id)?.breakdown)
  const pages: FleetModel['flows'][] = []
  for (let i = 0; i < flows.length; i += FLOWS_PER_MATH_SLIDE) pages.push(flows.slice(i, i + FLOWS_PER_MATH_SLIDE))
  return pages
}

/** Appendix — each flow's cycle and vehicle count, worked. `page` is e.g. " (1/2)". */
export function flowMathSlide(
  model: FleetModel, vehicles: Vehicle[], names: Record<string, string>, flows: FleetModel['flows'], page = '',
): SlideContent {
  const vById = new Map(vehicles.map(v => [v.id, v]))
  const nm = (id: string) => names[id] ?? id
  const rows: TableCell[][] = [[
    { t: 'Material flow' }, { t: 'Cycle = out + back + load + unload + lift  (s)' },
    { t: 'Cycle', align: 'r' }, { t: 'Vehicles = Q \xd7 cycle \xf7 3600', align: 'r' },
  ]]
  for (const fl of flows) {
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
  return {
    claim: null, fallback: `Cycle math — per flow${page}`, eyebrow: 'APPENDIX — CYCLE MATH', rule: false,
    table: { colW: [3000000, 4000000, 1000000, 2820400], rows, rowH: 360000 },
  }
}

/** Appendix — every calc stage: formula · variables · why (from src/content/methodology.ts). */
export function methodologySlide(): SlideContent {
  const firstSentence = (s: string) => { const i = s.indexOf('. '); return i < 0 ? s : s.slice(0, i + 1) }
  const rows: TableCell[][] = [[{ t: 'Stage' }, { t: 'Formula' }, { t: 'Variables' }, { t: 'Why' }]]
  for (const t of METHODOLOGY) {
    rows.push([
      { t: `${t.num}  ${t.title}`, bold: true },
      { t: t.formula },
      { t: t.variables.map(v => `${v.sym} = ${v.name}`).join('  \xb7  ') },
      { t: firstSentence(t.why) },
    ])
  }
  return {
    claim: null, fallback: 'Methodology — how the fleet is calculated', eyebrow: 'APPENDIX — METHODOLOGY', rule: false,
    table: { colW: [1700000, 3300000, 3300000, 2520400], rows },
  }
}

/** Appendix — the internal ROM sell price: Vehicle · Qty · Hardware · Integration · Software · Subtotal
 *  per chassis, one fleet-wide Options row and a red TOTAL. Null when no chassis is priced. A withheld
 *  category prints $0 (the column stays money) and the caption says why; no total while withheld. */
export function romSellPriceSlide(lines: RomSellPriceLine[], fleetTotal: FleetSellPriceTotal, gate?: PricingGate): SlideContent | null {
  if (lines.length === 0) return null
  const rows: TableCell[][] = [[
    { t: 'Vehicle' }, { t: 'Qty', align: 'r' }, { t: 'Hardware', align: 'r' },
    { t: 'Integration', align: 'r' }, { t: 'Software', align: 'r' }, { t: 'Subtotal', align: 'r' },
  ]]
  const intOk = !gate || gate.integrationReady
  const swOk = !gate || gate.softwareReady
  for (const l of lines) {
    const { hardwareSellTotal, integrationSellTotal, softwareSellTotal, lineSubtotal } = l.pricing
    const subtotal = hardwareSellTotal + (intOk ? integrationSellTotal : 0) + (swOk ? softwareSellTotal : 0)
    rows.push([
      { t: l.vehicleName }, { t: String(l.qty), align: 'r' },
      { t: usd(hardwareSellTotal), align: 'r' },
      { t: usd(intOk ? integrationSellTotal : 0), align: 'r' },
      { t: usd(swOk ? softwareSellTotal : 0), align: 'r' },
      { t: usd(gate?.blocked ? subtotal : lineSubtotal), align: 'r' },
    ])
  }
  rows.push([{ t: 'Options (fleet-wide)' }, { t: '' }, { t: '' }, { t: '' }, { t: '' }, { t: usd(fleetTotal.optionsTotal), align: 'r' }])
  rows.push([
    redCell(gate?.blocked ? 'HARDWARE SUBTOTAL' : 'TOTAL', 'l'),
    redCell(String(fleetTotal.totalQty)),
    redCell(usd(fleetTotal.hardwareTotal)),
    redCell(usd(intOk ? fleetTotal.integrationTotal : 0)),
    redCell(usd(swOk ? fleetTotal.softwareTotal : 0)),
    // No project total while a category is withheld — a total that quietly omits services reads as the whole job.
    redCell(gate?.blocked ? NOT_PRICED : usd(fleetTotal.sellTotal)),
  ])
  const tierNote = lines.map(l => `${l.vehicleName}: Integration T${l.integrationResult.tier} \xb7 Software T${l.softwareResult.tier}`).join(' \xb7 ')
  return {
    claim: null, fallback: 'ROM sell price — internal detail', eyebrow: 'APPENDIX — ROM SELL PRICE', rule: false,
    table: { colW: [1900000, 700000, 1300000, 1300000, 1200000, 1400000], rows, rowH: 340000 },
    caption: gate?.blocked
      ? `Not priced — ${gate.blockedLabels.join(' and ')} show $0 until these are answered on Step 1: ${gate.missingAll.join(', ')}`
      : `ROM — budgetary estimate, placeholder pricing pending Kyle \xb7 ${tierNote}`,
  }
}

/** Appendix — the financial figures relocated off S25: net benefit, OPEX, TCO at service life, cost
 *  per move. Net benefit and OPEX are withheld with the price: OPEX = CAPEX mid × maintenance %, so
 *  printing them would let a reader divide the withheld CAPEX back out. */
export function costDetailSlide(model: FleetModel, serviceLifeYears: number): SlideContent {
  const { rom, flows, settings, costs } = model
  const blocked = model.gate.blocked
  const throughput = Math.round(flows.reduce((s, fl) => s + (fl.thruPerHr || 0), 0))
  const opex = rom.opex.annualOpex
  const tcoAtLife = rom.pricing.totalMid + opex * serviceLifeYears
  const lifetimeMoves = throughput * settings.dailyOpHr * costs.operatingDaysPerYear * serviceLifeYears
  const costPerMove = lifetimeMoves > 0 ? tcoAtLife / lifetimeMoves : null
  const rows: TableCell[][] = [[{ t: 'Metric' }, { t: 'Value', align: 'r' }]]
  const add = (k: string, v: string) => rows.push([{ t: k, bold: true }, { t: v, align: 'r' }])
  add('Net benefit / yr', priced(blocked, usd(rom.payback.annualLaborOffset - opex)))
  add('Annual operating cost', priced(blocked, usd(opex)))
  add(`TCO @ ${serviceLifeYears} yr`, priced(blocked, usd(tcoAtLife)))
  add('Cost per move', priced(blocked, costPerMove == null ? '—' : `$${costPerMove.toFixed(2)}`))
  if (blocked) add('Still needed on Step 1', model.gate.missingAll.join(', '))
  return {
    claim: null, fallback: 'Cost model detail', eyebrow: 'APPENDIX — COST DETAIL', rule: false,
    table: { colW: [5000000, 5820400], rows, rowH: 360000 },
    caption: blocked
      ? 'Not priced — an unanswered complexity input scores as "simple", so quoting now would under-price the job'
      : 'Labor offset is gross of operating cost; ROM pricing is a range pending final configuration',
  }
}
