// What each slide SAYS — title claim, facts, cards, tiles, tables, captions — as plain data.
// One source for two renderers: the PowerPoint fillers (tables.ts writes it into the template)
// and the on-screen preview on 06 ROM Presentation (PresentationReview.tsx draws it). So the
// preview can't drift from the export. Pure: no zip, no DOM, no fetch.
//
// The body is one customer story in eight slides (spec: Branded PowerPoint, 2026-12-16):
// application · vehicle fit · every vehicle checked · fleet · route diagram · route table ·
// complexity · investment and payback. The appendix list is built here too (appendixSlides), so
// the exporter and the preview number and order it the same way.
import type { StoredProject } from '@/src/lib/storage'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { FleetModel } from '@/src/lib/fleetModel'
import type { RouteLayout } from '@/src/calc/types'
import { qualifyVehicle } from '@/src/calc/trafficLight'
import { GATES } from '@/src/calc/gates'
import { appRequirementsFromProject } from '@/src/lib/appRequirements'
import { money } from '@/src/lib/vehicleDisplay'
import { stackingSummary } from '@/src/lib/constants/enums'
import { METHODOLOGY } from '@/src/content/methodology'
import type { RomSellPriceLine } from '@/src/lib/romSellPriceLine'
import { resolveFleetComplexityBaseline, resolveFleetTiers } from '@/src/lib/romSellPriceLine'
import type { FleetSellPriceTotal } from '@/src/calc/fleetSellPrice'
import type { PricingGate } from '@/src/lib/romComplexityFromProject'
import { reviewQuestions, type CxReviewRow } from '@/src/lib/complexityMatrix'
import { cycleDerivation, chargingDerivation, bufferDerivation, type Derivation } from '@/src/lib/derivation'
import { TAL_RED, type TableCell } from './ooxml'
import { usd, pct, priced, NOT_PRICED, type TileSpec } from './layout'
import { VEHICLE_SLIDE, type AppendixKey } from './sections'
import { flowMapLayout, type FlowMapLayout } from './flowMap'
import {
  requirementsTitle, vehiclesTitle, fleetTitle, flowTitle, investmentTitle, complexityTitle, FALLBACK_TITLE,
} from './takeaways'

export interface SlideTable {
  colW: number[]
  rows: TableCell[][]
  rowH?: number
}

/** A large figure with a plain label (the application facts). */
export interface Fact { value: string; label: string }

/** What a vehicle can do against what the site needs, drawn as a bar with a mark. */
export interface FitBar { label: string; have: number; need: number | null; text: string }
export type PillTone = 'pass' | 'review' | 'fail'
export interface FitPill { t: string; tone: PillTone }

export interface VehicleCard {
  id: string
  name: string
  category: string
  /** The library photo — the preview shows it; the exporter embeds the fetched PNG. */
  img?: string
  served: string
  bars: FitBar[]
  specs: Array<[label: string, value: string]>
  pills: FitPill[]
}

/** The fleet as vehicles: one picture per unit (per chassis). */
export interface FleetUnit { id: string; name: string; img?: string; count: number }

/** One complexity section: its priced tier and every question with its outcome. */
export interface CxPanel { title: string; tier: 1 | 2 | 3; rows: CxReviewRow[] }

/** Investment and payback, priced. (Not priced, the slide shows two facts instead.) */
export interface InvestBlock {
  total: string
  parts: Array<{ label: string; amount: number; text: string }>
  offset: string
  /** Draw the payback chart (priced only — its y-axis is the investment). */
  chart: boolean
}

export interface SlideContent {
  /** The takeaway claim, or null when it isn't computable (the fallback title is used). */
  claim: string | null
  fallback: string
  facts?: Fact[]
  cards?: VehicleCard[]
  units?: FleetUnit[]
  tiles?: TileSpec[]
  tilesH?: number
  /** The route diagram (flowMap.ts) — drawn as a picture. */
  map?: FlowMapLayout
  cx?: CxPanel[]
  invest?: InvestBlock
  table?: SlideTable
  caption?: string | string[]
}

export const slideTitle = (c: SlideContent): string => c.claim ?? c.fallback

const BODY_W = 10820400
const ft = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} ft`
const TEMP_LABEL: Record<string, string> = { ambient: 'Ambient', refrigerated: 'Refrigerated', freezer: 'Freezer' }
const ROUTE_LABEL: Record<RouteLayout, string> = { low: 'Congested', medium: 'Mixed', high: 'Open' }
const redCell = (t: string, align: TableCell['align'] = 'r'): TableCell => ({ t, align, fill: TAL_RED, color: 'FFFFFF', bold: true })
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Verdict palette — gate glyphs, check pills and verdict cells (pass · review · fail · incomplete). */
export const STATUS_COLOR = { GREEN: '2E7D32', YELLOW: 'C77700', RED: 'C62828', INCOMPLETE: '8A8A8E' } as const

export const WATERFALL_H = 1300000
const MAX_FLOW_ROWS = 8
const MAX_FACTS = 6
/** Units drawn one picture each; above this, one picture per chassis with "× N". */
export const MAX_UNIT_PICTURES = 12

/** Highest pick or drop the site asks for (ft), or null. */
function highestLift(project: StoredProject): number | null {
  const h = Math.max(project.pickHeightFt ?? 0, project.dropHeightFt ?? 0, project.maxLiftHeightFt ?? 0)
  return h > 0 ? h : null
}

/** Your application — up to six large facts. `empty` = nothing answered yet on Intake. */
export function requirementsSlide(project: StoredProject, model?: FleetModel): SlideContent & { empty: boolean } {
  const facts: Fact[] = []
  const add = (value: string | null | undefined, label: string) => { if (value) facts.push({ value, label }) }
  const unit = project.typicalUnitType?.trim()
  if ((project.maxLoadWeightLbs ?? 0) > 0) {
    add(`${project.maxLoadWeightLbs!.toLocaleString()} lbs`, unit ? `Heaviest load, ${unit.toLowerCase()}` : 'Heaviest load')
  }
  const flows = model?.flows ?? []
  const thru = Math.round(flows.reduce((s, fl) => s + (fl.thruPerHr || 0), 0))
  if (thru > 0) add(String(thru), `Loads an hour across ${plural(flows.length, 'route')}`)
  const hrPerDay = Math.min(24, (project.shiftsPerDay ?? 0) * (project.hoursPerShift ?? 0))
  if (hrPerDay > 0) add(`${hrPerDay} hr`, `A day, ${plural(project.shiftsPerDay!, 'shift')} of ${project.hoursPerShift} hr`)
  const lift = highestLift(project)
  if (lift != null) add(ft(lift), 'Highest pick or drop')
  const env = project.temperatureEnvironment ?? (project.freezerCapable ? 'freezer' : undefined)
  if (project.outdoorRequired != null || env) {
    add(project.outdoorRequired ? 'Outdoor' : 'Indoor', env ? `${TEMP_LABEL[env] ?? env} temperature` : 'Operating environment')
  }
  if (project.rampRequired != null || (project.maxRampGrade ?? 0) > 0) {
    const grade = project.maxRampGrade ?? 0
    if (grade > 0) add(`${grade}%`, 'Steepest ramp on the route')
    else add(project.rampRequired ? 'Yes' : 'None', 'Ramps on the route')
  }
  // Backfill when the headline facts aren't answered yet.
  add(project.transferMethod?.trim(), 'Transfer method')
  add(stackingSummary(project), 'Stacking')
  const empty = facts.length === 0
  return {
    claim: requirementsTitle(project), fallback: FALLBACK_TITLE.requirements,
    facts: facts.slice(0, MAX_FACTS),
    caption: empty ? 'No requirements captured yet (Intake).' : 'Captured in discovery — the project file holds the full input set',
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

/** Per-vehicle qualification, in deck-overview order (8TB · 8HBC · M10 · ML2 · E7 · CB18). */
export function qualifyAll(project: StoredProject, vehicles: Vehicle[]) {
  const app = appRequirementsFromProject(project)
  const order = Object.keys(VEHICLE_SLIDE)
  const rank = (id: string) => { const i = order.indexOf(id); return i < 0 ? order.length : i }
  const ordered = [...vehicles].sort((a, b) => rank(a.id) - rank(b.id))
  return ordered.map(v => ({ vehicle: v, q: qualifyVehicle(v, app) }))
}

interface GateCell { passed: boolean; skipped: boolean; severity: string; required: string; need?: number }

/** A vehicle's results by gate id — a gate that runs per load passes only when every load passes. */
function gateMap(q: ReturnType<typeof qualifyVehicle>): Map<string, GateCell> {
  const map = new Map<string, GateCell>()
  for (const g of [...q.hardGates, ...q.softPreferences]) {
    const prev = map.get(g.gateId)
    map.set(g.gateId, prev
      ? {
          passed: prev.passed && g.passed, skipped: prev.skipped && g.skipped, severity: g.severity,
          required: prev.skipped ? g.requiredValue : prev.required,
          need: Math.max(prev.need ?? 0, g.skipped ? 0 : g.requiredNumeric ?? 0) || undefined,
        }
      : { passed: g.passed, skipped: g.skipped, severity: g.severity, required: g.requiredValue, need: g.skipped ? undefined : g.requiredNumeric })
  }
  return map
}

const toneOf = (r: GateCell): PillTone => (r.passed ? 'pass' : r.severity === 'soft' ? 'review' : 'fail')

/** The vehicle that fits — per assigned chassis (4 max): photo, capability bars against the site,
 *  battery and one pill per check. No cards → the exporter drops the slide (the tool never picks). */
export function vehiclesSlide(project: StoredProject, vehicles: Vehicle[]): SlideContent {
  const vById = new Map(vehicles.map(v => [v.id, v]))
  const assigned = assignedVehicleIds(project).filter(id => vById.has(id))
  const flowsTotal = (project.flows ?? []).length
  const app = appRequirementsFromProject(project)
  const cards: VehicleCard[] = assigned.slice(0, 4).map(id => {
    const v = vById.get(id)!
    const gates = gateMap(qualifyVehicle(v, app))
    // What the site needs, as the screening read it (the lift need may come from the routes).
    const need = gates.get('lift_height')?.need ?? highestLift(project)
    const served = (project.flows ?? []).filter(fl => fl.vehicleId === id).length
    const bars: FitBar[] = []
    const load = project.maxLoadWeightLbs ?? 0
    bars.push({
      label: 'Capacity', have: v.calc.maxWeightLbs, need: load > 0 ? load : null,
      text: `${v.calc.maxWeightLbs.toLocaleString()} lbs${load > 0 ? ` — your heaviest load ${load.toLocaleString()} lbs` : ''}`,
    })
    const floor = v.calc.liftClass === 'floor' || v.calc.maxLiftHeightFt == null
    if (!floor) {
      bars.push({
        label: 'Lift', have: v.calc.maxLiftHeightFt!, need,
        text: `To ${ft(v.calc.maxLiftHeightFt!)}${need != null ? ` — your highest pick ${ft(need)}` : ''}`,
      })
    }
    const pills = GATES.flatMap(spec => {
      const r = gates.get(spec.id)
      return r && !r.skipped ? [{ t: spec.name, tone: toneOf(r) }] : []
    })
    return {
      id, name: v.name, category: v.display.category, img: v.display.heroImage,
      served: `Runs ${served} of ${plural(flowsTotal, 'route')}`,
      bars,
      specs: [
        ...(floor ? [['Lift', 'Floor-to-floor'] as [string, string]] : []),
        ['Transfer', v.transferMethods.map(m => m.method).join(', ')],
        ['Battery', `${v.calc.voltageV} V, ${v.calc.ratedAh} Ah`],
      ],
      pills,
    }
  })
  return {
    claim: vehiclesTitle(assigned.length), fallback: FALLBACK_TITLE.vehicles,
    cards,
    caption: `Green: a check it passes for your site. Amber: one to confirm. Every vehicle in the library, checked the same way, follows.`,
  }
}

/** Every vehicle checked — one row per active check with the site's requirement, one column per
 *  library vehicle (assigned chassis first, in bold) and a verdict row. */
export function compatSlide(project: StoredProject, vehicles: Vehicle[]): SlideContent {
  const assigned = assignedVehicleIds(project)
  const all = qualifyAll(project, vehicles)
  const byVeh = [...all.filter(v => assigned.includes(v.vehicle.id)), ...all.filter(v => !assigned.includes(v.vehicle.id))]
    .map(({ vehicle, q }) => ({ vehicle, q, map: gateMap(q), mine: assigned.includes(vehicle.id) }))
  const activeGates = GATES.filter(spec => byVeh.some(v => !(v.map.get(spec.id)?.skipped ?? true)))
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
  const required = (id: string) => cap(byVeh.map(v => v.map.get(id)).find(r => r && !r.skipped)?.required ?? '—')
  const rows: TableCell[][] = [[
    { t: 'Check' }, { t: 'Your site' },
    ...byVeh.map(v => ({ t: shortName(v.vehicle.name), align: 'ctr' as const, ...(v.mine ? { color: TAL_RED } : {}) })),
  ]]
  for (const spec of activeGates) {
    rows.push([{ t: spec.name, bold: true }, { t: required(spec.id) }, ...byVeh.map(v => glyphCell(v.map.get(spec.id)))])
  }
  if (activeGates.length === 0) rows.push([{ t: 'No requirements captured yet (Intake).' }, { t: '' }, ...byVeh.map(() => ({ t: '' }))])
  const VERDICT: Record<string, [string, string]> = {
    GREEN: ['Fits', STATUS_COLOR.GREEN], YELLOW: ['Review', STATUS_COLOR.YELLOW],
    RED: ['Ruled out', STATUS_COLOR.RED], INCOMPLETE: ['To confirm', STATUS_COLOR.INCOMPLETE],
  }
  rows.push([{ t: 'Verdict', bold: true }, { t: '' }, ...byVeh.map(v => {
    const [t, color] = VERDICT[v.q.status as string] ?? VERDICT.INCOMPLETE
    return { t, align: 'ctr' as const, color, bold: true }
  })])
  const vehColW = Math.round((BODY_W - 2400000 - 2200000) / Math.max(1, byVeh.length))
  const mine = byVeh.filter(v => v.mine).map(v => v.vehicle.name)
  return {
    claim: `${plural(byVeh.length, 'vehicle')} checked against your site`, fallback: FALLBACK_TITLE.compat,
    table: { colW: [2400000, 2200000, ...byVeh.map(() => vehColW)], rows, rowH: 330000 },
    caption: (mine.length ? `In red: ${mine.join(', ')}, the vehicle${mine.length === 1 ? '' : 's'} configured for you. ` : '')
      + '✓ passes   ~ to review   ✗ ruled out   – not checked (no requirement given)',
  }
}

/** Your fleet — the fleet drawn as vehicles, with the sizing in plain figures. A charging or
 *  headroom adder shows only when it adds a vehicle. */
export function fleetSizingSlide(model: FleetModel, names: Record<string, string>, vehicles: Vehicle[] = []): SlideContent {
  const { fleet, flows, settings } = model
  const img = new Map(vehicles.map(v => [v.id, v.display.heroImage]))
  const thru = Math.round(flows.reduce((s, fl) => s + (fl.thruPerHr || 0), 0))
  const raw = fleet.groups.reduce((s, g) => s + g.groupRaw, 0)
  const chg = fleet.totalChargingDelta
  const head = fleet.totalUtilizationDelta
  const tiles: TileSpec[] = [
    { value: String(fleet.totalBaseFleet), label: 'Vehicles of work', compact: true,
      desc: `to carry ${thru} loads an hour across ${plural(flows.length, 'route')}` },
  ]
  if (fleet.totalFleetSold > 0 && raw > 0) {
    tiles.push({ value: pct(raw / fleet.totalFleetSold), label: 'Of each shift working', compact: true,
      desc: 'the rest is charging, headroom and waiting' })
  }
  tiles.push(chg > 0
    ? { value: `+${chg}`, label: 'For charging', compact: true, desc: 'keeps the fleet moving while batteries recover' }
    : { value: 'None', label: 'Extra for charging', compact: true, desc: 'charges between shifts' })
  if (head > 0) {
    tiles.push({ value: `+${head}`, label: 'Headroom', compact: true,
      desc: `to run at ${Math.round(settings.targetUtilization * 100)}% of available time` })
  }
  tiles.push({ value: String(fleet.totalFleetSold), label: 'Recommended fleet', accent: true, compact: true,
    desc: fleet.groups.map(g => `${names[g.vehicleId] ?? g.vehicleId} × ${g.fleetSold}`).join(', ') })
  return {
    claim: fleetTitle(model), fallback: FALLBACK_TITLE.fleet,
    units: fleet.groups.filter(g => g.fleetSold > 0)
      .map(g => ({ id: g.vehicleId, name: names[g.vehicleId] ?? g.vehicleId, img: img.get(g.vehicleId), count: g.fleetSold })),
    tiles, tilesH: WATERFALL_H,
    caption: flows.length === 0
      ? 'Assign vehicles to material flows (Sizing) to size the fleet.'
      : 'Sized from your throughput, distances and shift pattern — the worked sizing is in the appendix',
  }
}

/** Each flow's share of the fleet (raw + its share of charging) ÷ target utilization, by flow id. */
function flowVehicles(model: FleetModel): Map<string, number | null> {
  const { flows, fleet, settings, derivedByFlowId } = model
  const groupByVeh = new Map(fleet.groups.map(g => [g.vehicleId, g]))
  return new Map(flows.map(flow => {
    const raw = derivedByFlowId.get(flow.id)?.rawVehicles ?? null
    const grp = flow.vehicleId ? groupByVeh.get(flow.vehicleId) : undefined
    const chg = raw != null && grp && grp.groupRaw > 0 ? grp.chargingDelta * (raw / grp.groupRaw) : 0
    return [flow.id, raw != null ? (raw + chg) / settings.targetUtilization : null]
  }))
}

/** How loads move — the route diagram. */
export function flowMapSlide(model: FleetModel): SlideContent {
  const map = flowMapLayout(model.flows, flowVehicles(model))
  return {
    claim: flowTitle(model), fallback: FALLBACK_TITLE.flowMap,
    map,
    caption: model.flows.length === 0 ? 'No material flows defined yet (Sizing).'
      : 'Line weight shows loads an hour. Schematic, not to scale.'
        + (map.more > 0 ? ` The ${plural(map.more, 'quieter route')} ${map.more === 1 ? 'is' : 'are'} in the table that follows.` : ''),
  }
}

/** The routes in detail — the flow table with the per-route vehicle chain and a TOTAL row. A column
 *  that is zero on every row (+ Charging) or the same on every row (Vehicle) is left out. */
export function materialFlowSlide(model: FleetModel, names: Record<string, string>): SlideContent {
  const { flows, fleet, settings, derivedByFlowId } = model
  const groupByVeh = new Map(fleet.groups.map(g => [g.vehicleId, g]))
  const n2 = (x: number | null) => (x == null ? '—' : x.toFixed(2))
  const chassis = [...new Set(flows.map(f => f.vehicleId ?? ''))]
  const showVeh = chassis.length > 1 || chassis[0] === ''
  const showChg = fleet.totalChargingDelta > 0
  const COLS: Array<{ h: TableCell; w: number; on: boolean }> = [
    { h: { t: '#', align: 'ctr' }, w: 430000, on: true },
    { h: { t: 'Route' }, w: 2300000, on: true },
    { h: { t: 'Distance', align: 'r' }, w: 950000, on: true },
    { h: { t: 'Moves/hr', align: 'r' }, w: 900000, on: true },
    { h: { t: 'Layout', align: 'ctr' }, w: 900000, on: true },
    { h: { t: 'Lift', align: 'r' }, w: 750000, on: true },
    { h: { t: 'Vehicle' }, w: 1560000, on: showVeh },
    { h: { t: 'Work (vehicles)', align: 'r' }, w: 1150000, on: true },
    { h: { t: '+ Charging', align: 'r' }, w: 1000000, on: showChg },
    { h: { t: 'Vehicles', align: 'r' }, w: 1000000, on: true },
  ]
  const keep = (row: TableCell[]) => row.filter((_, i) => COLS[i].on)
  const rows: TableCell[][] = [keep(COLS.map(c => c.h))]
  flows.slice(0, MAX_FLOW_ROWS).forEach((flow, i) => {
    const raw = derivedByFlowId.get(flow.id)?.rawVehicles ?? null
    const grp = flow.vehicleId ? groupByVeh.get(flow.vehicleId) : undefined
    const chg = raw != null && grp && grp.groupRaw > 0 ? grp.chargingDelta * (raw / grp.groupRaw) : null
    const buffered = raw != null ? (raw + (chg ?? 0)) / settings.targetUtilization : null
    rows.push(keep([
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
    ]))
  })
  const width = rows[0].length
  const filler = (t: string) => [{ t: '', align: 'ctr' as const }, { t }, ...Array(width - 2).fill({ t: '' })]
  if (flows.length === 0) rows.push(filler('No material flows defined yet (Sizing).'))
  if (flows.length > MAX_FLOW_ROWS) {
    const more = flows.length - MAX_FLOW_ROWS
    rows.push(filler(`+ ${more} more route${more === 1 ? '' : 's'} (full list in the project file)`))
  }
  if (flows.length > 0) {
    const totThru = Math.round(flows.reduce((s, fl) => s + (fl.thruPerHr || 0), 0))
    const totRaw = fleet.groups.reduce((s, g) => s + g.groupRaw, 0)
    rows.push(keep([
      redCell('', 'ctr'), redCell('TOTAL', 'l'), redCell(''), redCell(String(totThru)),
      redCell('', 'ctr'), redCell(''), redCell(''),
      redCell(totRaw > 0 ? totRaw.toFixed(2) : '—'),
      redCell(`+${fleet.totalChargingDelta}`),
      redCell(String(fleet.totalFleetSold)),
    ]))
  }
  const kept = COLS.filter(c => c.on)
  const sum = kept.reduce((s, c) => s + c.w, 0)
  const notes = [
    !showVeh && chassis[0] ? `Every route runs on the ${names[chassis[0]] ?? chassis[0]}.` : '',
    !showChg && flows.length > 0 ? 'No vehicles are added for charging.' : '',
    'Per-route figures are unrounded; each chassis total rounds up. Cycle math is in the appendix.',
  ].filter(Boolean)
  return {
    claim: null, fallback: FALLBACK_TITLE.flow,
    table: { colW: kept.map(c => Math.round((c.w / sum) * BODY_W)), rows, rowH: 320000 },
    caption: notes.join(' '),
  }
}

/** What shapes the project — software and site/integration tiers and every question reviewed. */
export function complexitySlide(project: StoredProject, model: FleetModel): SlideContent {
  const size = model.fleet.totalFleetSold
  const tiers = resolveFleetTiers(resolveFleetComplexityBaseline(project, size), project.romTierOverrides)
  const cx: CxPanel[] = [
    { title: 'Software', tier: tiers.software.tier, rows: reviewQuestions('software', project, size) },
    { title: 'Site and integration', tier: tiers.integration.tier, rows: reviewQuestions('integration', project, size) },
  ]
  const confirm = cx.reduce((n, p) => n + p.rows.filter(r => r.outcome === 'confirm').length, 0)
  return {
    claim: complexityTitle(tiers.integration.tier, tiers.software.tier), fallback: FALLBACK_TITLE.complexity,
    cx,
    caption: confirm > 0
      ? `${plural(confirm, 'answer')} still to confirm. Until then the investment range is held back or widened.`
      : 'Every question answered. The tier sets the software and professional services in the investment.',
  }
}

/** Investment and payback — the total range, its parts and the payback curve; or, not priced, the
 *  labor offset alone (it doesn't depend on the price). */
export function investSlide(model: FleetModel): SlideContent {
  const { rom, gate } = model
  const { total } = model.quote
  const blocked = gate.blocked
  const offset = rom.payback.annualLaborOffset > 0 ? usd(rom.payback.annualLaborOffset) : '—'
  const priced = !blocked && total.band.highTotal > 0
  const mid = (r: { low: number; high: number }) => (r.low + r.high) / 2
  const parts = priced ? [
    { label: 'Vehicles', amount: total.hardwareTotal, text: usd(total.hardwareTotal) },
    { label: 'Software', amount: mid(total.softwareRange), text: `${usd(total.softwareRange.low)} – ${usd(total.softwareRange.high)}` },
    { label: 'Professional services', amount: mid(total.integrationRange), text: `${usd(total.integrationRange.low)} – ${usd(total.integrationRange.high)}` },
    { label: 'Options', amount: total.optionsTotal, text: usd(total.optionsTotal) },
  ].filter(p => p.amount > 0) : []
  const claim = investmentTitle(model)
  if (!priced) {
    // Not priced: the two figures the deck can stand behind, nothing drawn from the investment.
    return {
      claim, fallback: FALLBACK_TITLE.investment,
      facts: [
        { value: 'Site survey', label: 'Sets your investment range' },
        { value: offset, label: 'Labor offset a year' },
      ],
      caption: blocked
        ? `The range is set once the ${gate.blockedLabels.join(' and ').toLowerCase()} answers are confirmed (see What shapes the project). The labor offset doesn't depend on it.`
        : 'Assign vehicles to material flows (Sizing) to price the fleet.',
    }
  }
  return {
    claim, fallback: FALLBACK_TITLE.investment,
    invest: {
      total: `${usd(total.band.lowTotal)} – ${usd(total.band.highTotal)}`,
      parts, offset, chart: rom.pricing.totalMid > 0,
    },
    caption: 'Budgetary estimate from TAL standard options. Final pricing follows a site survey; this is not a quote. Labor offset is gross of operating cost; payback is simple and undiscounted.',
  }
}

/** Appendix — the Pricing step's investment, line by line (a range, never a single quote). */
export function investmentDetailSlide(model: FleetModel): SlideContent {
  const { lines, total } = model.quote
  const { gate } = model
  const blocked = gate.blocked
  const head = (t: string): TableCell => ({ t, bold: true })
  const range = (r: { low: number; high: number }) => `${money(r.low)} – ${money(r.high)}`
  const rows: TableCell[][] = [[
    { t: 'Item' }, { t: 'Qty', align: 'ctr' }, { t: 'Unit price', align: 'r' }, { t: 'Amount', align: 'r' },
  ]]
  if (lines.length === 0) {
    rows.push([{ t: '—' }, { t: '', align: 'ctr' }, { t: '' }, { t: 'Assign vehicles to material flows (Sizing).', align: 'r' }])
  } else {
    rows.push([head('Hardware'), { t: '', align: 'ctr' }, { t: '' }, { t: priced(blocked, money(total.hardwareTotal)), align: 'r', bold: true }])
    for (const l of lines) {
      const unit = l.qty > 0 ? l.pricing.hardwareSellTotal / l.qty : 0
      rows.push([
        { t: `  ${l.vehicleName}` }, { t: String(l.qty), align: 'ctr' },
        { t: priced(blocked, money(unit)), align: 'r' }, { t: priced(blocked, money(l.pricing.hardwareSellTotal)), align: 'r' },
      ])
    }
    rows.push([head('Software'), { t: '', align: 'ctr' }, { t: '' },
      { t: gate.softwareReady ? priced(blocked, range(total.softwareRange)) : NOT_PRICED, align: 'r', bold: true }])
    rows.push([head('Professional services'), { t: '', align: 'ctr' }, { t: '' },
      { t: gate.integrationReady ? priced(blocked, range(total.integrationRange)) : NOT_PRICED, align: 'r', bold: true }])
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
    claim: null, fallback: 'Investment — line by line',
    table: { colW: [4200000, 1200000, 2710200, 2710200], rows, rowH: 340000 },
    caption: 'Budgetary estimate from TAL standard options. Final pricing follows a site survey; this is not a quote.',
  }
}

/** Appendix — the full per-chassis verdict table: why each vehicle was ruled out or needs review. */
export function verdictsSlide(project: StoredProject, vehicles: Vehicle[]): SlideContent {
  const rows: TableCell[][] = [[{ t: 'Vehicle' }, { t: 'Verdict', align: 'ctr' }, { t: 'Notes' }]]
  for (const { vehicle, q } of qualifyAll(project, vehicles)) {
    const hardFails = q.hardGates.filter(g => !g.skipped && !g.passed).map(g => g.name)
    const softFails = q.softPreferences.filter(g => !g.skipped && !g.passed).map(g => g.name)
    const status: string = q.status   // widened: INCOMPLETE is tolerated
    const notes = status === 'RED' ? `Fails: ${dedupe(hardFails).join(', ')}`
      : status === 'YELLOW' ? `Review: ${dedupe([...softFails, ...partialLoadNote(q)]).join(', ')}`
      : status === 'INCOMPLETE' ? 'Screening incomplete — some requirements not yet captured'
      : 'All checks pass'
    rows.push([
      { t: vehicle.name, bold: true },
      { t: q.status, align: 'ctr', fill: STATUS_COLOR[q.status], color: 'FFFFFF', bold: true },
      { t: notes },
    ])
  }
  return {
    claim: null, fallback: 'Vehicle screening — verdicts',
    table: { colW: [3000000, 2000000, 5820400], rows },
    caption: 'Every chassis in the library, screened against the captured requirements',
  }
}

function dedupe(xs: string[]): string[] {
  return [...new Set(xs)].filter(Boolean)
}

/** When only some declared loads pass, surface it as a review note. */
function partialLoadNote(q: ReturnType<typeof qualifyVehicle>): string[] {
  if (!q.perLoad || q.perLoad.every(l => l.passed) || !q.perLoad.some(l => l.passed)) return []
  return [`${q.perLoad.filter(l => !l.passed).length} load(s) don't fit`]
}

/** Pass/review/fail/skip glyph for a gate-grid cell. */
function glyphCell(r?: GateCell): TableCell {
  if (!r || r.skipped) return { t: '–', align: 'ctr', color: 'BBBBBB' }
  if (r.passed) return { t: '✓', align: 'ctr', color: STATUS_COLOR.GREEN, bold: true }
  if (r.severity === 'soft') return { t: '~', align: 'ctr', color: STATUS_COLOR.YELLOW, bold: true }
  return { t: '✗', align: 'ctr', color: STATUS_COLOR.RED, bold: true }
}

/** Shorten a vehicle name for a narrow grid column header. */
function shortName(name: string): string {
  return name.length > 12 ? name.split(/\s|–|-/)[0] : name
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
    claim: null, fallback: `Fleet sizing — ${tier.name.toLowerCase()}`,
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
    claim: null, fallback: `Cycle math — per flow${page}`,
    table: { colW: [3000000, 4000000, 1000000, 2820400], rows, rowH: 360000 },
  }
}

/** Calc stages per methodology page — the full table runs off one slide. */
export const STAGES_PER_METHOD_SLIDE = 4

/** Appendix — the calc stages: formula · variables · why (from src/content/methodology.ts). With no
 *  argument, every stage on one slide; the exporter and preview page it by STAGES_PER_METHOD_SLIDE. */
export function methodologySlide(stages: typeof METHODOLOGY = METHODOLOGY, page = ''): SlideContent {
  const firstSentence = (s: string) => { const i = s.indexOf('. '); return i < 0 ? s : s.slice(0, i + 1) }
  const rows: TableCell[][] = [[{ t: 'Stage' }, { t: 'Formula' }, { t: 'Variables' }, { t: 'Why' }]]
  for (const t of stages) {
    rows.push([
      { t: `${t.num}  ${t.title}`, bold: true },
      { t: t.formula },
      { t: t.variables.map(v => `${v.sym} = ${v.name}`).join('  \xb7  ') },
      { t: firstSentence(t.why) },
    ])
  }
  return {
    claim: null, fallback: `How the fleet is calculated${page}`,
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
    claim: null, fallback: 'ROM sell price — internal detail',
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
    claim: null, fallback: 'Cost model detail',
    table: { colW: [5000000, 5820400], rows, rowH: 360000 },
    caption: blocked
      ? 'Not priced — an unanswered complexity input scores as "simple", so quoting now would under-price the job'
      : 'Labor offset is gross of operating cost; ROM pricing is a range pending final configuration',
  }
}

/** One appendix slide in deck order: its include key and what it shows. */
export interface AppendixSlide { key: AppendixKey; id: string; c: SlideContent }

/** Page a list into chunks, with a " (i/n)" suffix when there is more than one page. */
function paged<T>(items: T[], size: number): Array<{ items: T[]; page: string }> {
  const pages: T[][] = []
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size))
  return pages.map((p, i) => ({ items: p, page: pages.length > 1 ? ` (${i + 1}/${pages.length})` : '' }))
}

/** Every appendix slide this project can show, in deck order — the exporter clones one shell per
 *  included slide and the preview lists the same list, so the A1, A2… numbering matches. */
export function appendixSlides(
  project: StoredProject, model: FleetModel, vehicles: Vehicle[], names: Record<string, string>,
): AppendixSlide[] {
  const out: AppendixSlide[] = []
  const add = (key: AppendixKey, c: SlideContent, id: string = key) => out.push({ key, id, c })
  add('verdicts', verdictsSlide(project, vehicles))
  for (const tier of buildTierDerivations(model, vehicles, names)) if (tier.deriv) add(tier.name, derivationSlide(tier))
  paged([...METHODOLOGY], STAGES_PER_METHOD_SLIDE).forEach((p, i) => add('method', methodologySlide(p.items, p.page), `method${i}`))
  const flows = flowMathPages(model)
  flows.forEach((f, i) => add('math', flowMathSlide(model, vehicles, names, f, flows.length > 1 ? ` (${i + 1}/${flows.length})` : ''), `math${i}`))
  if (model.quote.lines.length > 0) add('invest', investmentDetailSlide(model))
  if (model.rom.pricing.totalMid > 0) add('cost', costDetailSlide(model, project.serviceLifeYears ?? 10))
  const sell = romSellPriceSlide(model.quote.lines, model.quote.total, model.gate)
  if (sell) add('sell', sell)
  return out
}

/** An appendix slide's numbered title: "A3 Fleet sizing — charging". */
export const appendixTitle = (n: number, c: SlideContent): string => `A${n} ${slideTitle(c)}`
