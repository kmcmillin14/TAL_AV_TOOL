// What each slide SAYS — title claim, facts, groups, cards, fleet, tables, captions — as plain data.
// One source for two renderers: the PowerPoint fillers (tables.ts writes it into the template)
// and the on-screen preview on 06 Presentation (PresentationReview.tsx draws it). So the
// preview can't drift from the export. Pure: no zip, no DOM, no fetch.
//
// An executive summary opens the deck and assumptions + timeline follow the prices (2026-12-23).
// The body is one customer story in eight slides (spec: Branded PowerPoint, 2026-12-16):
// application · vehicle fit · every vehicle checked · fleet · route diagram ·
// complexity · investment and payback · investment summary. The appendix list is built here too (appendixSlides), so
// the exporter and the preview number and order it the same way.
import { costPerMove } from '@/src/calc/rom'
import type { StoredProject } from '@/src/lib/storage'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { ASSUMED_HOURS, ASSUMED_SHIFTS, type FleetModel } from '@/src/lib/fleetModel'
import type { RouteLayout, TrafficLightStatus } from '@/src/calc/types'
import { qualifyVehicle } from '@/src/calc/trafficLight'
import { GATES } from '@/src/calc/gates'
import { fitChecks, type FitCheck } from '@/src/lib/fitChecks'
import { heaviestLoadLbs } from '@/src/lib/mirrorFirstLoad'
import { appRequirementsFromProject, rampOf } from '@/src/lib/appRequirements'
import { money } from '@/src/lib/vehicleDisplay'
import { stackingSummary } from '@/src/lib/constants/enums'
import { METHODOLOGY } from '@/src/content/methodology'
import SCOPE from '@/src/content/deck-scope.json'
import type { RomSellPriceLine } from '@/src/lib/romSellPriceLine'
import { resolveFleetComplexityBaseline, resolveFleetTiers } from '@/src/lib/romSellPriceLine'
import type { FleetSellPriceTotal } from '@/src/calc/fleetSellPrice'
import type { PricedLine } from '@/src/calc/romOptions'
import type { PricingGate } from '@/src/lib/romComplexityFromProject'
import { reviewQuestions, QUESTIONS, type CxReviewRow } from '@/src/lib/complexityMatrix'
import { SCORING } from '@/src/lib/pricingContent'
import { maxScore } from '@/src/calc/complexityInputs'
import { cycleDerivation, chargingDerivation, bufferDerivation, type Derivation } from '@/src/lib/derivation'
import { TAL_RED, type TableCell } from './ooxml'
import { usd, usdRange, pct, plural, priced, NOT_PRICED } from './layout'
import { VEHICLE_SLIDE, type AppendixKey } from './sections'
import { narrowestAisleFt, transferSets } from '../pickDrop'
import { flowMapLayout, flowShares, routeName, type FlowMapLayout } from './flowMap'
import {
  requirementsTitle, vehiclesTitle, fleetTitle, flowTitle, investmentTitle, complexityTitle, FALLBACK_TITLE,
} from './takeaways'

export interface SlideTable {
  colW: number[]
  rows: TableCell[][]
  rowH?: number
}

/** A large figure with a plain label (the unpriced investment slide). */
export interface Fact { value: string; label: string }

/** A titled column of label → value rows (the application slide). */
export interface InfoGroup { title: string; rows: Array<[label: string, value: string]> }

/** What a vehicle can do against what the site needs, drawn as a bar with a mark. */
/** `haveFrac`/`needFrac` place the bar end and the need mark on a track scaled to the larger plus 12%. */
export interface FitBar { label: string; have: number; need: number | null; text: string; haveFrac: number; needFrac: number | null }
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

/** One chassis in the fleet: its picture and how many. */
export interface FleetUnit { id: string; name: string; img?: string; count: number }

/** One bar of *What the vehicles are doing*, in vehicles: a route's work, charging or headroom. */
/** `frac` = bar length, against the longest bar. */
export interface WorkRow { label: string; vehicles: number; kind: 'route' | 'charging' | 'headroom'; frac: number }

/** Your fleet: the chassis × count, and the fleet split by what it does (the bars add to `total`). */
export interface FleetBlock { units: FleetUnit[]; total: number; work: WorkRow[] }

/** One complexity section: its priced tier, the score behind it and every question with its outcome.
 *  `scored` is the tier the answers score; `tier` differs only when TAL engineering set it. */
export interface CxPanel {
  title: string
  tier: 1 | 2 | 3
  scored: 1 | 2 | 3
  score: number
  /** Where Tier 2 and Tier 3 start, and the most the section can score. */
  tier2: number
  tier3: number
  max: number
  rows: CxReviewRow[]
}

/** Investment and payback, priced. (Not priced, the slide shows two facts instead.) */
export interface InvestBlock {
  total: string
  parts: Array<{ label: string; amount: number; text: string }>
  offset: string
  /** Draw the payback chart (priced only — its y-axis is the investment). */
  chart: boolean
}

/** One step of the project timeline; `weeks` is an example length. */
export interface Phase { name: string; detail: string; weeks: string }

/** A titled column of bullet points. */
export interface BulletList { title: string; points: string[] }

export interface SlideContent {
  /** The takeaway claim, or null when it isn't computable (the fallback title is used). */
  claim: string | null
  fallback: string
  facts?: Fact[]
  groups?: InfoGroup[]
  cards?: VehicleCard[]
  fleet?: FleetBlock
  /** The fleet pictured beside its routes. */
  hero?: { units: FleetUnit[]; map: FlowMapLayout }
  /** The route diagram (flowMap.ts) — drawn as a picture. */
  map?: FlowMapLayout
  cx?: CxPanel[]
  invest?: InvestBlock
  phases?: Phase[]
  lists?: BulletList[]
  /** A web address under the content. */
  link?: { label: string; url: string }
  table?: SlideTable
  caption?: string | string[]
}

export const slideTitle = (c: SlideContent): string => c.claim ?? c.fallback

const BUDGETARY = 'Budgetary estimate from TAL standard options. Final pricing follows a site survey; this is not a quote.'

const BODY_W = 10820400
const ft = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} ft`
const TEMP_LABEL: Record<string, string> = { ambient: 'Ambient', refrigerated: 'Refrigerated', freezer: 'Freezer' }
const ROUTE_LABEL: Record<RouteLayout, string> = { low: 'Congested', medium: 'Mixed', high: 'Open' }
const redCell = (t: string, align: TableCell['align'] = 'r'): TableCell => ({ t, align, fill: TAL_RED, color: 'FFFFFF', bold: true })

/** Verdict palette — gate glyphs, check pills and verdict cells (pass · review · fail · incomplete). */
export const STATUS_COLOR = { GREEN: '2E7D32', YELLOW: 'C77700', RED: 'C62828', INCOMPLETE: '8A8A8E' } as const

const MAX_FLOW_ROWS = 8
const MAX_LOAD_ROWS = 3
/** Routes drawn on the executive summary (the busiest). */
const MAX_SUMMARY_ROUTES = 6
/** Routes drawn as their own bar on *Your fleet*; the rest share one "other routes" bar. */
const MAX_WORK_ROUTES = 6
/** Chassis pictured on *Your fleet* (the slide has room for three). */
const MAX_FLEET_PHOTOS = 3

/** A figure as printed: a metric entry is stored as a long fraction. */
const r1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString()
const inch = (n: number | null | undefined) => (n ? r1(n) : '?')

/** Highest pick or drop the site asks for (ft), or null. */
function highestLift(project: StoredProject): number | null {
  const h = Math.max(project.maxLiftHeightFt ?? 0, ...transferSets(project).flatMap(t => [t.pickHeightFt ?? 0, t.dropHeightFt ?? 0]))
  return h > 0 ? h : null
}

/** Your application — what you move, how much and how often, and where it runs: three columns of
 *  label → value rows, each row only when answered. `empty` = nothing answered yet. */
export function requirementsSlide(project: StoredProject, model?: FleetModel): SlideContent & { empty: boolean } {
  const flows = model?.flows ?? []
  const row = (rows: Array<[string, string]>, label: string, value: string | null | undefined) => { if (value) rows.push([label, value]) }

  const move: Array<[string, string]> = []
  const loads = project.loads ?? []
  loads.slice(0, MAX_LOAD_ROWS).forEach((l, i) => {
    const name = [l.unitType?.trim(), l.palletSubtype?.trim() && `(${l.palletSubtype.trim()})`].filter(Boolean).join(' ') || `Load ${i + 1}`
    const dims = l.lengthIn || l.widthIn || l.heightIn ? `${inch(l.lengthIn)} × ${inch(l.widthIn)} × ${inch(l.heightIn)} in` : ''
    const lbs = l.weightLbs ? `${Math.round(l.weightLbs).toLocaleString()} lbs` : ''
    row(move, name, [dims, lbs].filter(Boolean).join(', '))
  })
  if (loads.length > MAX_LOAD_ROWS) move.push(['More loads', `${loads.length - MAX_LOAD_ROWS} more in the project file`])
  if (move.length === 0 && (project.maxLoadWeightLbs ?? 0) > 0) row(move, 'Heaviest load', `${project.maxLoadWeightLbs!.toLocaleString()} lbs`)
  row(move, 'Stacking', stackingSummary(project))
  row(move, 'Transfer', project.transferMethod?.trim())
  const lift = Math.max(highestLift(project) ?? 0, ...flows.map(f => f.liftHeightFt || 0))
  if (lift > 0) row(move, 'Highest lift', ft(lift))

  const often: Array<[string, string]> = []
  const thru = Math.round(flows.reduce((s, fl) => s + (fl.thruPerHr || 0), 0))
  if (thru > 0) row(often, 'Loads an hour', String(thru))
  if (flows.length > 0) row(often, 'Routes', String(flows.length))
  const longest = Math.max(0, ...flows.map(f => f.distanceFt || 0))
  if (longest > 0) row(often, 'Longest route', `${Math.round(longest).toLocaleString()} ft`)
  // A sized fleet rests on a schedule, so one not filled in is shown as assumed.
  const assumed = project.shiftsPerDay == null || project.hoursPerShift == null
  if (!assumed || flows.length > 0) {
    row(often, 'Schedule', `${plural(project.shiftsPerDay ?? ASSUMED_SHIFTS, 'shift')} × ${project.hoursPerShift ?? ASSUMED_HOURS} hr${assumed ? ' (assumed)' : ''}`)
  }

  const where: Array<[string, string]> = []
  row(where, 'Site', project.facilityLocation?.trim())
  if ((project.facilitySizeSqFt ?? 0) > 0) row(where, 'Floor area', `${project.facilitySizeSqFt!.toLocaleString()} sq ft`)
  const env = project.temperatureEnvironment ?? (project.freezerCapable ? 'freezer' : undefined)
  if (project.outdoorRequired != null || env) {
    row(where, 'Environment', [project.outdoorRequired ? 'Outdoor' : project.outdoorRequired === false ? 'Indoor' : '',
      env ? (TEMP_LABEL[env] ?? env) : ''].filter(Boolean).join(', '))
  }
  row(where, 'Floor', project.floorCondition?.trim())
  const aisle = narrowestAisleFt(project)
  if (aisle) row(where, 'Narrowest aisle', ft(aisle))
  const grade = rampOf(project)?.gradePct
  if (grade) row(where, 'Steepest ramp', `${grade}%`)
  else if (project.rampRequired != null) row(where, 'Ramps', project.rampRequired ? 'Yes' : 'None')
  if (project.certifications?.length) row(where, 'Standards', project.certifications.join(', '))

  const groups = [
    { title: 'What you move', rows: move },
    { title: 'How much, how often', rows: often },
    { title: 'Where it runs', rows: where },
  ].filter(g => g.rows.length > 0)
  const empty = groups.length === 0
  return {
    claim: requirementsTitle(project), fallback: FALLBACK_TITLE.requirements,
    groups,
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

/** A check's mark on the slides; null = it doesn't apply or wasn't answered. A miss on one
 *  load or move still shows as that miss, even when the vehicle takes the others. */
const toneOf = (c: FitCheck): PillTone | null => {
  const s = c.partial ?? c.state
  return s === 'pass' || s === 'fail' ? s : s === 'soft' ? 'review' : null
}

const VERDICT: Record<TrafficLightStatus, { t: string; color: string }> = {
  GREEN: { t: 'Fits', color: STATUS_COLOR.GREEN }, YELLOW: { t: 'Review', color: STATUS_COLOR.YELLOW },
  RED: { t: 'Ruled out', color: STATUS_COLOR.RED }, INCOMPLETE: { t: 'To confirm', color: STATUS_COLOR.INCOMPLETE },
}

/** The vehicle that fits — per assigned chassis (4 max): photo, capability bars against the site,
 *  battery and one pill per check. No cards → the exporter drops the slide (the tool never picks). */
export function vehiclesSlide(project: StoredProject, vehicles: Vehicle[]): SlideContent {
  const vById = new Map(vehicles.map(v => [v.id, v]))
  const assigned = assignedVehicleIds(project).filter(id => vById.has(id))
  const flowsTotal = (project.flows ?? []).length
  const app = appRequirementsFromProject(project)
  const results = new Map(assigned.map(id => [id, qualifyVehicle(vById.get(id)!, app)]))
  const ruledOut = [...results.values()].filter(q => q.status === 'RED').length
  const cards: VehicleCard[] = assigned.slice(0, 4).map(id => {
    const v = vById.get(id)!
    const q = results.get(id)!
    // What the site needs, as the screening read it (the lift need may come from the routes).
    const lifts = q.hardGates.filter(g => g.gateId === 'lift_height' && !g.skipped).map(g => g.requiredNumeric ?? 0)
    const need = Math.max(0, ...lifts) || highestLift(project)
    const served = (project.flows ?? []).filter(fl => fl.vehicleId === id).length
    const bars: FitBar[] = []
    const bar = (b: Omit<FitBar, 'haveFrac' | 'needFrac'>) => {
      const scale = Math.max(b.have, b.need ?? 0) * 1.12 || 1
      bars.push({ ...b, haveFrac: b.have / scale, needFrac: b.need != null ? b.need / scale : null })
    }
    const load = heaviestLoadLbs(project)
    bar({
      label: 'Capacity', have: v.calc.maxWeightLbs, need: load > 0 ? load : null,
      text: `${v.calc.maxWeightLbs.toLocaleString()} lbs${load > 0 ? ` — your heaviest load ${load.toLocaleString()} lbs` : ''}`,
    })
    const floor = v.calc.liftClass === 'floor' || v.calc.maxLiftHeightFt == null
    if (!floor) {
      bar({
        label: 'Lift', have: v.calc.maxLiftHeightFt!, need,
        text: `To ${ft(v.calc.maxLiftHeightFt!)}${need != null ? ` — your highest pick ${ft(need)}` : ''}`,
      })
    }
    let pills = fitChecks(q).flatMap(c => { const tone = toneOf(c); return tone ? [{ t: c.name, tone }] : [] })
    // Side by side there isn't room to name every check: count the passes, name the rest.
    const passed = pills.filter(p => p.tone === 'pass').length
    if (assigned.length > 1 && passed) pills = [{ t: `${plural(passed, 'check')} pass${passed === 1 ? 'es' : ''}`, tone: 'pass' }, ...pills.filter(p => p.tone !== 'pass')]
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
    claim: vehiclesTitle(assigned.length, ruledOut), fallback: FALLBACK_TITLE.vehicles,
    cards,
    caption: `Green: a check it passes for your site. Amber: one to confirm. ${ruledOut ? 'Red: one it fails. ' : ''}Every vehicle in the library, checked the same way, follows.`,
  }
}

/** Every vehicle checked — one row per active check with the site's requirement, one column per
 *  library vehicle (assigned chassis first, in bold) and a verdict row. */
export function compatSlide(project: StoredProject, vehicles: Vehicle[]): SlideContent {
  const assigned = assignedVehicleIds(project)
  const all = qualifyAll(project, vehicles)
  const byVeh = [...all.filter(v => assigned.includes(v.vehicle.id)), ...all.filter(v => !assigned.includes(v.vehicle.id))]
    .map(({ vehicle, q }) => ({ vehicle, q, tones: new Map(fitChecks(q).map(c => [c.key, toneOf(c)])), mine: assigned.includes(vehicle.id) }))
  const activeGates = GATES.filter(spec => byVeh.some(v => v.tones.get(spec.id)))
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
  const required = (id: string) => cap(byVeh.flatMap(v => [...v.q.hardGates, ...v.q.softPreferences]).find(g => g.gateId === id && !g.skipped)?.requiredValue ?? '—')
  const rows: TableCell[][] = [[
    { t: 'Check' }, { t: 'Your site' },
    ...byVeh.map(v => ({ t: shortName(v.vehicle.name), align: 'ctr' as const, ...(v.mine ? { color: TAL_RED } : {}) })),
  ]]
  for (const spec of activeGates) {
    rows.push([{ t: spec.name, bold: true }, { t: required(spec.id) }, ...byVeh.map(v => glyphCell(v.tones.get(spec.id)))])
  }
  if (activeGates.length === 0) rows.push([{ t: 'No requirements captured yet (Intake).' }, { t: '' }, ...byVeh.map(() => ({ t: '' }))])
  rows.push([{ t: 'Verdict', bold: true }, { t: '' }, ...byVeh.map(v => ({ ...VERDICT[v.q.status], align: 'ctr' as const, bold: true }))])
  const vehColW = Math.round((BODY_W - 2400000 - 2200000) / Math.max(1, byVeh.length))
  const mine = byVeh.filter(v => v.mine).map(v => v.vehicle.name)
  return {
    claim: `${plural(byVeh.length, 'vehicle')} checked against your site`, fallback: FALLBACK_TITLE.compat,
    table: { colW: [2400000, 2200000, ...byVeh.map(() => vehColW)], rows, rowH: 330000 },
    caption: (mine.length ? `In red: ${mine.join(', ')}, the vehicle${mine.length === 1 ? '' : 's'} configured for you. ` : '')
      + '✓ passes   ~ to review   ✗ ruled out   – not checked (no requirement given)',
  }
}

/** The chassis pictured on *Your fleet*: up to MAX_FLEET_PHOTOS, the rest folded into one
 *  "N other vehicles" entry so the counts always add up to the fleet. */
function fleetUnits(groups: FleetModel['fleet']['groups'], names: Record<string, string>, img: Map<string, string | undefined>): FleetUnit[] {
  const units = groups.filter(g => g.fleetSold > 0)
    .map(g => ({ id: g.vehicleId, name: names[g.vehicleId] ?? g.vehicleId, img: img.get(g.vehicleId), count: g.fleetSold }))
  if (units.length <= MAX_FLEET_PHOTOS) return units
  const rest = units.slice(MAX_FLEET_PHOTOS - 1)
  return [...units.slice(0, MAX_FLEET_PHOTOS - 1), { id: 'other', name: plural(rest.length, 'other vehicle type'), count: rest.reduce((s, u) => s + u.count, 0) }]
}

/** Your fleet — each chassis × its count, and the fleet split by what it does: the vehicles each
 *  route keeps busy (the busiest MAX_WORK_ROUTES on their own bar), charging, and headroom (the
 *  margin to the target utilization, and rounding up to whole vehicles). The bars add to the fleet. */
export function fleetSizingSlide(model: FleetModel, names: Record<string, string>, vehicles: Vehicle[] = []): SlideContent {
  const { fleet, flows, derivedByFlowId } = model
  const img = new Map(vehicles.map(v => [v.id, v.display.heroImage]))
  const total = fleet.totalFleetSold
  const routes = flows
    .map(f => ({ label: routeName(f), vehicles: derivedByFlowId.get(f.id)?.rawVehicles ?? 0, kind: 'route' as const, frac: 0 }))
    .filter(r => r.vehicles > 0)
    .sort((a, b) => b.vehicles - a.vehicles)
  const work: WorkRow[] = routes.slice(0, MAX_WORK_ROUTES)
  const rest = routes.slice(MAX_WORK_ROUTES)
  if (rest.length) work.push({ label: plural(rest.length, 'other route'), vehicles: rest.reduce((s, r) => s + r.vehicles, 0), kind: 'route', frac: 0 })
  const raw = routes.reduce((s, r) => s + r.vehicles, 0)
  const chg = fleet.totalChargingDelta
  if (chg > 0) work.push({ label: 'Charging', vehicles: chg, kind: 'charging', frac: 0 })
  const head = total - raw - chg
  if (head > 0.005) work.push({ label: 'Headroom', vehicles: head, kind: 'headroom', frac: 0 })
  const scale = Math.max(...work.map(r => r.vehicles), 1)
  return {
    claim: fleetTitle(model), fallback: FALLBACK_TITLE.fleet,
    fleet: {
      units: fleetUnits(fleet.groups, names, img),
      total, work: total > 0 ? work.map(r => ({ ...r, frac: r.vehicles / scale })) : [],
    },
    caption: flows.length === 0
      ? 'Assign vehicles to material flows (Sizing) to size the fleet.'
      : `Vehicles, averaged over a shift: ${raw > 0 && total > 0 ? `${pct(raw / total)} of the fleet's time carries loads; ` : ''}`
        + `headroom keeps it at ${Math.round(model.settings.targetUtilization * 100)}% of available time and rounds up to whole vehicles. The worked sizing is in the appendix`,
  }
}

/** How loads move — one row per route: from, to, loads an hour (arrow weight) and vehicles. */
export function flowMapSlide(model: FleetModel): SlideContent {
  const map = flowMapLayout(model.flows, flowShares(model))
  return {
    claim: flowTitle(model), fallback: FALLBACK_TITLE.flowMap,
    map,
    caption: model.flows.length === 0 ? 'No material flows defined yet (Sizing).'
      : 'Arrow weight shows loads an hour; vehicles include each route\'s share of charging and headroom.'
        + (map.more > 0 ? ` The ${plural(map.more, 'quieter route')} ${map.more === 1 ? 'is' : 'are'} ${
          model.flows.length > MAX_FLOW_ROWS ? 'in the project file' : 'in the appendix'}.` : ''),
  }
}

/** The routes in detail — the flow table with the per-route vehicle chain and a TOTAL row. A column
 *  that is zero on every row (+ Charging) or the same on every row (Vehicle) is left out. */
export function materialFlowSlide(model: FleetModel, names: Record<string, string>): SlideContent {
  const { flows, fleet } = model
  const shares = flowShares(model)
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
    const { raw, chg, total: buffered } = shares.get(flow.id)!
    rows.push(keep([
      { t: String(i + 1), align: 'ctr' },
      { t: routeName(flow) },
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
    'Per-route figures are unrounded; each chassis total rounds up.',
  ].filter(Boolean)
  return {
    claim: null, fallback: FALLBACK_TITLE.flow,
    table: { colW: kept.map(c => Math.round((c.w / sum) * BODY_W)), rows, rowH: 320000 },
    caption: notes.join(' '),
  }
}

/** A section's three tiers as point ranges ("Tier 2 · 5–10"), for the tier scale. */
export function tierBands(p: CxPanel): Array<{ tier: 1 | 2 | 3; label: string }> {
  return [
    { tier: 1, label: `Tier 1 · 0–${p.tier2 - 1} pts` },
    { tier: 2, label: `Tier 2 · ${p.tier2}–${p.tier3 - 1} pts` },
    { tier: 3, label: `Tier 3 · ${p.tier3}+ pts` },
  ]
}

/** Where the score sits on a scale of three equal bands, 0–1: its place within its own band. */
export function scorePos(p: CxPanel): number {
  const top = Math.max(p.max, p.tier3 + 1, p.score + 1)
  const [from, to, band] = p.score >= p.tier3 ? [p.tier3, top, 2] : p.score >= p.tier2 ? [p.tier2, p.tier3, 1] : [0, p.tier2, 0]
  return (band + (p.score - from) / (to - from)) / 3
}

/** A complexity panel's words — one wording for the deck and the preview. */
export interface CxText {
  score: string
  /** Set when TAL engineering priced a tier other than the one the answers score. */
  note: string | null
  heading: string
  adds: Array<{ id: string; points: string; label: string; detail: string }>
  confirm: { head: string; list: string } | null
  none: { head: string; list: string } | null
}

export function cxText(p: CxPanel): CxText {
  const of = (o: CxReviewRow['outcome']) => p.rows.filter(r => r.outcome === o)
  const adds = of('adds'), confirm = of('confirm'), none = of('none')
  return {
    score: plural(p.score, 'point'),
    note: p.tier !== p.scored ? `Set to Tier ${p.tier} by TAL engineering — the answers score Tier ${p.scored}.` : null,
    heading: adds.length ? 'What adds complexity' : 'Nothing adds complexity',
    adds: adds.map(r => ({
      id: r.id, points: `+${r.points}`, label: r.label,
      detail: r.answer && r.answer !== 'Yes' && r.answer !== 'No' ? ` — ${r.answer}` : '',
    })),
    confirm: confirm.length ? {
      head: `To confirm · ${confirm.length}`,
      list: confirm.map(r => r.label + (r.points ? ` (+${r.points} counted)` : '')).join(', '),
    } : null,
    none: none.length ? { head: `Answered, adds nothing · ${none.length}`, list: none.map(r => r.label).join(', ') } : null,
  }
}

const OUTCOME_ORDER: Record<CxReviewRow['outcome'], number> = { adds: 0, confirm: 1, none: 2 }

/** What shapes the project — software and site/integration tiers and every question reviewed. */
export function complexitySlide(project: StoredProject, model: FleetModel): SlideContent {
  const size = model.fleet.totalFleetSold
  const baseline = resolveFleetComplexityBaseline(project, size)
  const tiers = resolveFleetTiers(baseline, project.romTierOverrides)
  const panel = (axis: 'software' | 'integration', title: string): CxPanel => ({
    title, tier: tiers[axis].tier, scored: baseline[axis].tier, score: baseline[axis].score,
    ...SCORING[axis].thresholds, max: maxScore(QUESTIONS[axis]),
    // What adds first, heaviest first; then what's still to confirm, then what adds nothing.
    rows: reviewQuestions(axis, project, size)
      .sort((a, b) => OUTCOME_ORDER[a.outcome] - OUTCOME_ORDER[b.outcome] || b.points - a.points),
  })
  const cx = [panel('software', 'Software'), panel('integration', 'Site and integration')]
  const confirm = cx.reduce((n, p) => n + p.rows.filter(r => r.outcome === 'confirm').length, 0)
  return {
    claim: complexityTitle(tiers.integration.tier, tiers.software.tier), fallback: FALLBACK_TITLE.complexity,
    cx,
    caption: confirm > 0
      ? `${plural(confirm, 'answer')} still to confirm. Until then the investment range is held back or widened.`
      : 'Every question answered. The tier sets the software and professional services in the investment.',
  }
}

/** Why nothing is priced when the gate isn't blocking: no fleet yet, or the fleet's vehicles have
 *  no pricing configured. */
const unpricedNote = (model: FleetModel): string => model.fleet.totalFleetSold > 0
  ? 'Pricing for these vehicles is not configured yet (TAL engineering).'
  : 'Assign vehicles to material flows (Sizing) to price the fleet.'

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
    { label: 'Software', amount: mid(total.softwareRange), text: usdRange(total.softwareRange.low, total.softwareRange.high) },
    { label: 'Professional services', amount: mid(total.integrationRange), text: usdRange(total.integrationRange.low, total.integrationRange.high) },
    { label: 'Licenses', amount: total.licensesTotal, text: usd(total.licensesTotal) },
    { label: 'Options', amount: total.optionsTotal, text: usd(total.optionsTotal) },
  ].filter(p => p.amount > 0) : []
  // The title reads the same figures as the body: no payback or range claim over an unpriced body.
  const claim = priced || blocked ? investmentTitle(model) : null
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
        : unpricedNote(model),
    }
  }
  return {
    claim, fallback: FALLBACK_TITLE.investment,
    invest: {
      total: usdRange(total.band.lowTotal, total.band.highTotal),
      parts, offset, chart: rom.pricing.totalMid > 0,
    },
    caption: `${BUDGETARY} Labor offset is gross of operating cost; payback is simple and undiscounted.`,
  }
}

/** Investment summary — the Pricing step's investment, line by line (a range, never a single quote). */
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
    rows.push([{ t: '—' }, { t: '', align: 'ctr' }, { t: '' }, { t: unpricedNote(model), align: 'r' }])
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
    const setBucket = (name: string, amount: number, items: PricedLine[]) => {
      if (items.length === 0) return
      rows.push([head(name), { t: '', align: 'ctr' }, { t: '' }, { t: priced(blocked, money(amount)), align: 'r', bold: true }])
      for (const o of items) {
        rows.push([
          { t: `  ${o.label}` }, { t: String(o.qty), align: 'ctr' },
          { t: o.unitPrice != null ? priced(blocked, `${money(o.unitPrice)}${o.unitSuffix ? ` ${o.unitSuffix}` : ''}`) : '', align: 'r' },
          { t: priced(blocked, money(o.total)), align: 'r' },
        ])
      }
    }
    setBucket('Licenses', total.licensesTotal, total.licenses)
    setBucket('Options', total.optionsTotal, total.options)
  }
  rows.push([redCell('TOTAL INVESTMENT', 'l'), redCell(String(total.totalQty || model.fleet.totalFleetSold), 'ctr'), redCell('', 'l'),
    redCell(priced(blocked, `${money(total.band.lowTotal)} – ${money(total.band.highTotal)}`), 'r')])
  return {
    claim: null, fallback: FALLBACK_TITLE.investDetail,
    table: { colW: [4200000, 1200000, 2710200, 2710200], rows, rowH: 340000 },
    caption: BUDGETARY,
  }
}

/** Executive summary — the application on one page: the vehicles and the routes they run, pictured, over the load, the
 *  pace, the hours and the site, each only when known. No prices (owner, 2026-12-23): those have their own slides. */
export function summarySlide(project: StoredProject, model: FleetModel, names: Record<string, string>, vehicles: Vehicle[] = []): SlideContent {
  const { fleet, flows } = model
  const facts: Fact[] = []
  const loads = project.loads ?? []
  const lbs = heaviestLoadLbs(project)
  if (lbs > 0) {
    const [l] = loads
    const dims = l?.lengthIn && l.widthIn && l.heightIn ? `${inch(l.lengthIn)} × ${inch(l.widthIn)} × ${inch(l.heightIn)} in` : ''
    facts.push({ value: `${lbs.toLocaleString()} lbs`, label: loads.length === 1 ? [l.unitType?.trim(), dims].filter(Boolean).join(', ') || 'Load' : 'Heaviest load' })
  }
  const thru = Math.round(flows.reduce((s, f) => s + (f.thruPerHr || 0), 0))
  if (thru > 0) facts.push({ value: plural(thru, 'load'), label: `An hour, on ${plural(flows.length, 'route')}` })
  const hours = Math.round(Math.min(24, (project.shiftsPerDay ?? 0) * (project.hoursPerShift ?? 0)) * 10) / 10
  if (hours > 0) facts.push({ value: plural(hours, 'hour'), label: `A day, in ${plural(project.shiftsPerDay!, 'shift')}` })
  const env = project.temperatureEnvironment ?? (project.freezerCapable ? 'freezer' : undefined)
  const site = [
    project.outdoorRequired ? 'Outdoor' : project.outdoorRequired === false ? 'Indoor' : '',
    env ? (TEMP_LABEL[env] ?? env) : '',
    project.facilitySizeSqFt ? `${project.facilitySizeSqFt.toLocaleString()} sq ft` : '',
  ].filter(Boolean)
  if (site.length) facts.push({ value: site[0], label: site.slice(1).join(', ') || 'Site' })
  const img = new Map(vehicles.map(v => [v.id, v.display.heroImage]))
  return {
    claim: null, fallback: FALLBACK_TITLE.summary,
    hero: flows.length ? { units: fleetUnits(fleet.groups, names, img), map: flowMapLayout(flows, flowShares(model), MAX_SUMMARY_ROUTES) } : undefined,
    facts,
  }
}

/** Project assumptions — TAL's fixed wording and a link to its terms (deck-scope.json). */
export const assumptionsSlide = (): SlideContent =>
  ({ claim: null, fallback: FALLBACK_TITLE.assumptions, lists: SCOPE.assumptions, link: SCOPE.terms })

/** Project timeline — an example schedule (deck-scope.json): never a real date, never a commitment (owner, 2026-12-23). */
export const timelineSlide = (): SlideContent => ({
  claim: null, fallback: FALLBACK_TITLE.timeline, phases: SCOPE.phases,
  caption: 'Example only, not a committed schedule. Your schedule is set in the firm proposal.',
})

/** Appendix — the full per-chassis verdict table: why each vehicle was ruled out or needs review. */
export function verdictsSlide(project: StoredProject, vehicles: Vehicle[]): SlideContent {
  const rows: TableCell[][] = [[{ t: 'Vehicle' }, { t: 'Verdict', align: 'ctr' }, { t: 'Notes' }]]
  for (const { vehicle, q } of qualifyAll(project, vehicles)) {
    const checks = fitChecks(q)
    const named = (...tones: PillTone[]) => checks.filter(c => tones.some(t => t === toneOf(c))).map(c => (c.partial ? `${c.name} (${c.badge.toLowerCase()})` : c.name)).join(', ')
    const { status } = q, verdict = VERDICT[status]
    const notes = status === 'RED' ? `Fails: ${named('fail')}`
      : status === 'YELLOW' ? `Review: ${named('review', 'fail')}`
      : status === 'INCOMPLETE' ? 'Screening incomplete — some requirements not yet captured'
      : 'All checks pass'
    rows.push([
      { t: vehicle.name, bold: true },
      { t: verdict.t, align: 'ctr', fill: verdict.color, color: 'FFFFFF', bold: true },
      { t: notes },
    ])
  }
  return {
    claim: null, fallback: 'Vehicle screening — verdicts',
    table: { colW: [3000000, 2000000, 5820400], rows },
    caption: 'Every chassis in the library, screened against the captured requirements',
  }
}

/** Pass/review/fail/skip glyph for a gate-grid cell. */
function glyphCell(tone?: PillTone | null): TableCell {
  if (!tone) return { t: '–', align: 'ctr', color: 'BBBBBB' }
  if (tone === 'pass') return { t: '✓', align: 'ctr', color: STATUS_COLOR.GREEN, bold: true }
  if (tone === 'review') return { t: '~', align: 'ctr', color: STATUS_COLOR.YELLOW, bold: true }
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
  rows.push([{ t: 'Licenses (fleet-wide)' }, { t: '' }, { t: '' }, { t: '' }, { t: '' }, { t: usd(fleetTotal.licensesTotal), align: 'r' }])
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
      : `ROM — budgetary estimate, pricing to be confirmed \xb7 ${tierNote}`,
  }
}

/** Appendix — the financial figures relocated off S25: net benefit, OPEX, TCO at service life, cost
 *  per move. Net benefit and OPEX are withheld with the price: OPEX = CAPEX mid × maintenance %, so
 *  printing them would let a reader divide the withheld CAPEX back out. */
export function costDetailSlide(model: FleetModel, serviceLifeYears: number): SlideContent {
  const { rom, flows, settings, costs } = model
  const blocked = model.gate.blocked
  const opex = rom.opex.annualOpex
  const { tco: tcoAtLife, costPerMove: perMove } = costPerMove(rom, flows, settings.dailyOpHr, costs, serviceLifeYears)
  const rows: TableCell[][] = [[{ t: 'Metric' }, { t: 'Value', align: 'r' }]]
  const add = (k: string, v: string) => rows.push([{ t: k, bold: true }, { t: v, align: 'r' }])
  add('Net benefit / yr', priced(blocked, usd(rom.payback.annualLaborOffset - opex)))
  add('Annual operating cost', priced(blocked, usd(opex)))
  add(`TCO @ ${serviceLifeYears} yr`, priced(blocked, usd(tcoAtLife)))
  add('Cost per move', priced(blocked, perMove == null ? '—' : `$${perMove.toFixed(2)}`))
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
  if (model.flows.length > 0) add('routes', materialFlowSlide(model, names))
  add('verdicts', verdictsSlide(project, vehicles))
  for (const tier of buildTierDerivations(model, vehicles, names)) if (tier.deriv) add(tier.name, derivationSlide(tier))
  paged([...METHODOLOGY], STAGES_PER_METHOD_SLIDE).forEach((p, i) => add('method', methodologySlide(p.items, p.page), `method${i}`))
  const flows = flowMathPages(model)
  flows.forEach((f, i) => add('math', flowMathSlide(model, vehicles, names, f, flows.length > 1 ? ` (${i + 1}/${flows.length})` : ''), `math${i}`))
  if (model.rom.pricing.totalMid > 0) add('cost', costDetailSlide(model, project.serviceLifeYears ?? 10))
  const sell = romSellPriceSlide(model.quote.lines, model.quote.total, model.gate)
  if (sell) add('sell', sell)
  return out
}

/** An appendix slide's numbered title: "A3 Fleet sizing — charging". */
export const appendixTitle = (n: number, c: SlideContent): string => `A${n} ${slideTitle(c)}`
