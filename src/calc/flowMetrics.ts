import type { TransferMethod, Vehicle } from '@/src/lib/vehicleLibrary'
import {
  DEFAULT_ACCEL_FPS2, DEFAULT_TURN_SPEED_SHARE, DRIVE_UP_SEC, PULL_AWAY_SEC, ROUTE_LAYOUT_FACTORS, TRAFFIC_FACTORS, TURN_COUNTS, TURN_LABELS,
} from './types'
import type { Flow, FlowDerived, CycleBreakdown, GroupSummary, ProjectFlowSummary, Traffic } from './types'

type CycleVehicle = Pick<Vehicle, 'calc' | 'transferMethods'>

/** Lift seconds for a vertical travel — 0 unless the method lifts and the vehicle
 *  declares a positive `liftSpeedFps`. Shared by the Fleet Engine and the simulation. */
export function liftSeconds(heightFt: number | undefined, transfer: TransferMethod, liftSpeedFps?: number): number {
  return transfer.lifts && liftSpeedFps && liftSpeedFps > 0 ? (heightFt || 0) / liftSpeedFps : 0
}

/** A flow's saved transfer method as a position in the vehicle's list today: a method since taken off the
 *  vehicle (ML2 and E7 towing, the CB18's conveyor) falls back to the last one left. */
export const methodIndex = (vehicle: Pick<Vehicle, 'transferMethods'> | null | undefined, saved: number | undefined) =>
  Math.max(0, Math.min(saved ?? 0, (vehicle?.transferMethods?.length ?? 1) - 1))

/** Seconds over a straight of `leg` ft between two speeds, never faster than `top`. */
function legSec(leg: number, from: number, to: number, top: number, accel: number, decel: number): number {
  const peak = Math.min(top, Math.max(from, to, Math.sqrt((2 * accel * decel * leg + decel * from ** 2 + accel * to ** 2) / (accel + decel))))
  const ramps = (peak ** 2 - from ** 2) / (2 * accel) + (peak ** 2 - to ** 2) / (2 * decel)
  return (peak - from) / accel + (peak - to) / decel + Math.max(0, leg - ramps) / peak
}

/** Average speed over a route: start and stop at rest, slow for each turn, then the traffic. Turns are spread evenly;
 *  bunching them after one long straight moves a trip by 2 s at most. */
export function routeSpeedFps(distanceFt: number, topFps: number, sim: Vehicle['calc']['sim'], turns: number, traffic: Traffic): number {
  const accel = sim?.accelFps2 || DEFAULT_ACCEL_FPS2, decel = sim?.decelFps2 || accel
  const leg = distanceFt / (turns + 1)
  const corner = Math.min(topFps, sim?.turnSpeedFps || topFps * DEFAULT_TURN_SPEED_SHARE, Math.sqrt(2 * Math.min(accel, decel) * leg))
  let sec = 0
  for (let i = 0; i <= turns; i++) sec += legSec(leg, i > 0 ? corner : 0, i < turns ? corner : 0, topFps, accel, decel)
  return (distanceFt / sec) * TRAFFIC_FACTORS[traffic]
}

type SpeedFlow = Pick<Flow, 'distanceFt' | 'routeLayout' | 'turns' | 'traffic' | 'avgSpeedFps'>

/** A flow's average speeds and where they come from: typed by hand, worked out from the route, or an older project's
 *  pace. Null while the route has no distance to work from, or the vehicle no speed. */
export function averageSpeed(flow: SpeedFlow, calc: Vehicle['calc'], siteTraffic: Traffic): { loaded: number; empty: number; basis: string } | null {
  const top = { loaded: calc.speedLoadedFps, empty: calc.speedUnloadedFps }
  if (!top.loaded || !top.empty || top.loaded < 0 || top.empty < 0) return null
  const each = (f: (t: number) => number, basis: string) => ({ loaded: f(top.loaded!), empty: f(top.empty!), basis })
  if (flow.avgSpeedFps) return each(t => Math.min(t, flow.avgSpeedFps!), 'set by hand')
  if (!flow.turns) {
    const factor = ROUTE_LAYOUT_FACTORS[flow.routeLayout ?? 'medium']
    return each(t => t * factor, `${Math.round(factor * 100)}% of top speed`)
  }
  if (!(flow.distanceFt > 0)) return null
  const traffic = flow.traffic ?? siteTraffic
  return each(t => routeSpeedFps(flow.distanceFt, t, calc.sim, TURN_COUNTS[flow.turns!], traffic), `${TURN_LABELS[flow.turns]} turns, ${traffic} traffic`)
}

/** One flow's stops. The load times follow the vehicle and its attachment unless this station's are typed in. */
export function stopTimes(flow: Pick<Flow, 'loadSec' | 'unloadSec' | 'pickWaitSec' | 'dropWaitSec'>, transfer: TransferMethod) {
  const loadSec = flow.loadSec ?? transfer.loadTimeSec, unloadSec = flow.unloadSec ?? transfer.unloadTimeSec
  const pickWaitSec = flow.pickWaitSec ?? 0, dropWaitSec = flow.dropWaitSec ?? 0
  const fixed = DRIVE_UP_SEC + PULL_AWAY_SEC
  return { loadSec, unloadSec, pickWaitSec, dropWaitSec, pickSec: fixed + loadSec + pickWaitSec, dropSec: fixed + unloadSec + dropWaitSec }
}

/** A lifting attachment whose height is not given; *Floor level* is an answer, and so is a 0 measured on a layout. */
export const needsLiftHeight = (flow: Pick<Flow, 'liftHeightFt' | 'floorLevel' | 'distanceSource'>, transfer: TransferMethod) =>
  !!transfer.lifts && !flow.liftHeightFt && !flow.floorLevel && flow.distanceSource !== 'layout'

/** The name shown for a transfer method: the attachment, where the vehicle's file names one. Only the fit check reads `method`. */
export const attachmentName = (m: TransferMethod) => m.attachment ?? m.method

/**
 * One round trip, part by part. Pure.
 *
 *   travel out + travel back + pick up + drop off + lift = total
 *
 * Null when a figure is negative or the vehicle has no speed or transfer method.
 */
export function cycleBreakdown(
  flow: SpeedFlow & Pick<Flow, 'liftHeightFt' | 'transferMethodIdx' | 'loadSec' | 'unloadSec' | 'pickWaitSec' | 'dropWaitSec'>,
  vehicle: CycleVehicle,
  siteTraffic: Traffic,
): CycleBreakdown | null {
  const { distanceFt } = flow, liftHeightFt = flow.liftHeightFt || 0
  if (distanceFt < 0 || liftHeightFt < 0) return null
  const transfer = vehicle.transferMethods?.[methodIndex(vehicle, flow.transferMethodIdx)]
  const speed = averageSpeed(flow, vehicle.calc, siteTraffic)
  if (!transfer || !speed) return null

  const travelLoadedSec = distanceFt / speed.loaded, travelEmptySec = distanceFt / speed.empty
  const stops = stopTimes(flow, transfer)
  const liftTimeSec = liftSeconds(liftHeightFt, transfer, vehicle.calc.liftSpeedFps)
  return {
    travelLoadedSec, travelEmptySec, ...stops, liftTimeSec,
    totalSec: travelLoadedSec + travelEmptySec + stops.pickSec + stops.dropSec + liftTimeSec,
    attachment: attachmentName(transfer), liftHeightFt,
    avgLoadedFps: speed.loaded, avgEmptyFps: speed.empty, speedBasis: speed.basis,
  }
}

/**
 * Fractional raw vehicle demand for a flow. No factors applied.
 *
 * Returns `null` when cycle is null. Returns 0 when demand is 0 or negative.
 */
export function rawVehicles(
  thruPerHr: number,
  cycleSec: number | null,
): number | null {
  if (cycleSec == null) return null
  if (thruPerHr <= 0) return 0
  return (thruPerHr * cycleSec) / 3600
}

export const NOT_SIZED: FlowDerived = { cycleSeconds: null, rawVehicles: null, breakdown: null }

/**
 * Compose `cycleBreakdown` and `rawVehicles` for one flow. Pure wrapper.
 * The breakdown is precomputed once per flow so the UI can render the
 * per-component popover without recomputing.
 */
export function flowDerived(
  flow: Flow,
  vehicle: Vehicle | undefined,
  siteTraffic: Traffic,
): FlowDerived {
  // A distance of 0 is one not given yet (owner, 2026-12-26): the flow waits instead of counting as a 0 ft trip.
  if (!vehicle || !(flow.distanceFt > 0)) return NOT_SIZED
  const breakdown = cycleBreakdown(flow, vehicle, siteTraffic)
  const cycle = breakdown?.totalSec ?? null
  return {
    cycleSeconds: cycle,
    rawVehicles: rawVehicles(flow.thruPerHr, cycle),
    breakdown,
  }
}

/** What a started flow still needs before it can be sized; nothing for a finished flow or an untouched one. */
export function flowMissing(f: Flow): ('vehicle' | 'distance' | 'moves')[] {
  if (!f.vehicleId && !f.origin && !f.destination && !f.distanceFt && !f.thruPerHr) return []
  return [
    ...(f.vehicleId ? [] : ['vehicle' as const]),
    ...(f.distanceFt > 0 ? [] : ['distance' as const]),
    ...(f.thruPerHr > 0 ? [] : ['moves' as const]),
  ]
}

/** The flows a fleet is sized for: each has a vehicle, a distance and its moves. Pricing and the deck read only these. */
export const sizedFlows = (flows: Flow[]) => flows.filter(f => !!f.vehicleId && f.distanceFt > 0 && f.thruPerHr > 0)

/** How many started flows still wait for an answer; while any does, the fleet and its price are "so far". */
export const waitingFlows = (flows: Flow[]) => flows.filter(f => flowMissing(f).length > 0).length

/** Moves an hour of the flows the fleet is sized for. */
export const sizedMovesPerHr = (flows: Flow[]) => sizedFlows(flows).reduce((s, f) => s + f.thruPerHr, 0)

/** Vehicles these flows need, before rounding up. */
export const rawDemand = (flows: Flow[], derivedByFlowId: Map<string, FlowDerived>) =>
  flows.reduce((s, f) => s + (derivedByFlowId.get(f.id)?.rawVehicles ?? 0), 0)

/** Vehicles to cover a demand: rounded up, but not for the floating-point dust on an exact number (7.000000000000001 is 7). */
export const wholeVehicles = (demand: number) => Math.max(0, Math.ceil(demand - 1e-9))

/**
 * Aggregate per-vehicle group summary. `derivedByFlowId` is precomputed by
 * the caller so React doesn't recompute cycles inside this function.
 *
 *   groupRaw     = Σ rawVehicles  over flows of this vehicleId
 *   baseFleet    = ceil(groupRaw)
 *   headroom     = (baseFleet − groupRaw) / baseFleet  (null when baseFleet === 0)
 *   avgCycleSec  = Σ(thru × cycle) / Σ thru             (null when no demand)
 */
export function groupSummary(
  vehicleId: string,
  flows: Flow[],
  derivedByFlowId: Map<string, FlowDerived>,
): GroupSummary {
  const inGroup = flows.filter(f => f.vehicleId === vehicleId)

  let baseThru = 0
  let demandSecPerHr = 0
  let groupRaw = 0

  for (const f of inGroup) {
    const d = derivedByFlowId.get(f.id)
    if (d?.cycleSeconds == null) continue   // not sized yet: it would drag the average cycle down
    baseThru += f.thruPerHr
    demandSecPerHr += f.thruPerHr * d.cycleSeconds
    if (d.rawVehicles != null) groupRaw += d.rawVehicles
  }

  const baseFleet = wholeVehicles(groupRaw)
  const avgCycleSec = baseThru > 0 ? demandSecPerHr / baseThru : null
  const headroom = baseFleet > 0 ? (baseFleet - groupRaw) / baseFleet : null

  return {
    vehicleId,
    flowsCount: inGroup.length,
    baseThru,
    avgCycleSec,
    groupRaw,
    baseFleet,
    headroom,
  }
}

/**
 * Ordered, de-duplicated effective group list: declared `flowGroups` first,
 * then any name used by a flow's `sectionName` but not declared (legacy
 * projects). Shared by the Step 3 table and the zone summary so they never
 * drift. Pure — no I/O.
 */
export function effectiveGroups(flowGroups: string[], flows: Flow[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  const push = (n: string | undefined) => {
    if (n && !seen.has(n)) { seen.add(n); out.push(n) }
  }
  for (const g of flowGroups) push(g)
  for (const f of flows) push(f.sectionName)
  return out
}

/** The flows as Sizing shows them: each group's in turn, then those without one. `groups` is `effectiveGroups`. */
export const flowsInOrder = (groups: string[], flows: Flow[]) =>
  [...groups.flatMap(g => flows.filter(f => f.sectionName === g)), ...flows.filter(f => !f.sectionName)]

/** Next free "Group N" name given the current groups. */
export function nextGroupName(groups: string[]): string {
  let n = groups.length + 1
  let name = `Group ${n}`
  while (groups.includes(name)) name = `Group ${++n}`
  return name
}

/**
 * Project-wide totals across all groups. Sums baseFleet (each ceiled per
 * group) so the displayed total reflects the actual integer fleet.
 */
export function projectFlowSummary(
  flows: Flow[],
  derivedByFlowId: Map<string, FlowDerived>,
): ProjectFlowSummary {
  const ids: string[] = []
  for (const f of flows) {
    if (f.vehicleId && !ids.includes(f.vehicleId)) ids.push(f.vehicleId)
  }
  let totalRawFleet = 0
  let totalBaseFleet = 0
  for (const vid of ids) {
    const g = groupSummary(vid, flows, derivedByFlowId)
    totalRawFleet += g.groupRaw
    totalBaseFleet += g.baseFleet
  }
  return {
    totalFlows: flows.length,
    totalThru: flows.reduce((s, f) => s + f.thruPerHr, 0),
    totalRawFleet,
    totalBaseFleet,
  }
}
