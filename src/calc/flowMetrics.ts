import type { TransferMethod, Vehicle } from '@/src/lib/vehicleLibrary'
import { ROUTE_LAYOUT_FACTORS } from './types'
import type {
  Flow,
  FlowDerived,
  CycleBreakdown,
  GroupSummary,
  ProjectFlowSummary,
  RouteLayout,
} from './types'

export function routeLayoutFactor(layout: RouteLayout): number {
  return ROUTE_LAYOUT_FACTORS[layout]
}

/**
 * Load / unload seconds for one transfer method — the single rule shared by the
 * Fleet Engine cycle and the simulation's pick/drop handling.
 *
 * An engineer override replaces the method's total load+unload and is split
 * 50/50. The 'Custom' method is engineer-defined by design: it contributes 0 s
 * until the engineer supplies the time (the UI flags the missing input).
 */
export function transferSeconds(
  transfer: TransferMethod,
  transferSecOverride?: number,
): { loadSec: number; unloadSec: number; overridden: boolean } {
  const overridden = transferSecOverride != null && transferSecOverride > 0
  const isCustom = transfer.method === 'Custom'
  return {
    loadSec: overridden ? transferSecOverride / 2 : isCustom ? 0 : transfer.loadTimeSec,
    unloadSec: overridden ? transferSecOverride / 2 : isCustom ? 0 : transfer.unloadTimeSec,
    overridden,
  }
}

/** Lift seconds for a vertical travel — 0 unless the method lifts and the vehicle
 *  declares a positive `liftSpeedFps`. Shared by the Fleet Engine and the simulation. */
export function liftSeconds(heightFt: number | undefined, transfer: TransferMethod, liftSpeedFps?: number): number {
  return transfer.lifts && liftSpeedFps && liftSpeedFps > 0 ? (heightFt || 0) / liftSpeedFps : 0
}

/** A flow's saved transfer method as a position in the vehicle's list today: a method since taken off the
 *  vehicle (ML2 and E7 towing) falls back to the last one left. */
export const methodIndex = (vehicle: Pick<Vehicle, 'transferMethods'> | null | undefined, saved: number | undefined) =>
  Math.max(0, Math.min(saved ?? 0, (vehicle?.transferMethods?.length ?? 1) - 1))

/**
 * Per-component breakdown of a flow's round-trip cycle time. Pure.
 *
 *   travelLoaded + travelEmpty + load + unload + lift = total
 *
 * Travel speed is rated cruise scaled by the per-flow route-layout factor
 * (ROUTE_LAYOUT_FACTORS), which already absorbs accel/decel and cornering as a
 * route-average haircut — there is no discrete "turns" term.
 *
 * `liftTimeSec` is 0 unless the chosen transfer method has `lifts: true`
 * AND the vehicle declares a positive `liftSpeedFps`. Returns `null` for
 * the same input conditions that make `cycleSeconds` undefined.
 */
export function cycleBreakdown(
  distanceFt: number,
  vehicle: Pick<Vehicle, 'calc' | 'transferMethods'>,
  routeLayout: RouteLayout,
  liftHeightFt: number,
  transferMethodIdx: number = 0,
  transferSecOverride?: number,
): CycleBreakdown | null {
  if (distanceFt < 0) return null
  if (liftHeightFt < 0) return null
  if (!vehicle.transferMethods || vehicle.transferMethods.length === 0) return null
  const transfer = vehicle.transferMethods[methodIndex(vehicle, transferMethodIdx)]
  if (!transfer) return null

  const sLoaded = vehicle.calc.speedLoadedFps
  const sEmpty = vehicle.calc.speedUnloadedFps
  if (!sLoaded || sLoaded <= 0) return null
  if (!sEmpty || sEmpty <= 0) return null

  const factor = routeLayoutFactor(routeLayout)
  const effectiveLoaded = sLoaded * factor
  const effectiveEmpty = sEmpty * factor
  const travelLoadedSec = distanceFt / effectiveLoaded
  const travelEmptySec = distanceFt / effectiveEmpty
  const { loadSec, unloadSec, overridden } = transferSeconds(transfer, transferSecOverride)
  const liftTimeSec = liftSeconds(liftHeightFt, transfer, vehicle.calc.liftSpeedFps)
  const totalSec =
    travelLoadedSec + travelEmptySec +
    loadSec + unloadSec +
    liftTimeSec

  return {
    travelLoadedSec,
    travelEmptySec,
    loadSec,
    unloadSec,
    liftTimeSec,
    totalSec,
    transferOverridden: overridden,
    methodName: transfer.method,
    liftHeightFt,
    routeLayout,
    routeLayoutFactor: factor,
  }
}

/**
 * Round-trip cycle time in seconds. Thin delegate over `cycleBreakdown`.
 *
 *   cycle = (distance / speedLoaded) + (distance / speedUnloaded)
 *         + load + unload
 *         + (lifts ? liftHeightFt / liftSpeedFps : 0)
 *
 * Returns `null` when inputs make the calculation undefined. Callers display
 * "—" rather than render a number.
 */
export function cycleSeconds(
  distanceFt: number,
  vehicle: Pick<Vehicle, 'calc' | 'transferMethods'>,
  routeLayout: RouteLayout,
  liftHeightFt: number,
  transferMethodIdx: number = 0,
  transferSecOverride?: number,
): number | null {
  return cycleBreakdown(distanceFt, vehicle, routeLayout, liftHeightFt, transferMethodIdx, transferSecOverride)?.totalSec ?? null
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
): FlowDerived {
  // A distance of 0 is one not given yet (owner, 2026-12-26): the flow waits instead of counting as a 0 ft trip.
  if (!vehicle || !(flow.distanceFt > 0)) return NOT_SIZED
  // Defensive `?? 0` on each numeric flow field: stored projects from prior
  // schema versions may have missing keys at runtime even though TS sees them
  // as required. Zod's .default(0) covers parses, but localStorage reads on
  // pre-existing data don't currently re-parse.
  const breakdown = cycleBreakdown(
    flow.distanceFt,
    vehicle,
    flow.routeLayout ?? 'medium',
    flow.liftHeightFt ?? 0,
    flow.transferMethodIdx ?? 0,
    flow.transferSecOverride,
  )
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
