// Shared TypeScript types for the calculation engine
// Pure types only — no React, no I/O imports

// INCOMPLETE = qualification not finished: no hard gate fails, but at least one
// hard gate is still unanswered, so the vehicle can't be confirmed Compatible yet.
export type TrafficLightStatus = 'GREEN' | 'YELLOW' | 'RED' | 'INCOMPLETE'
export type Severity = 'hard' | 'soft'

/** The vertical-handling need (derived from the Step 1 transfer type):
 *  lift a load up to a height (forklift), transfer at a matched height (lift
 *  table / forklift), or floor-to-floor (any vehicle). */
export type LiftTypeNeeded = 'to_height' | 'matched_height' | 'floor'

/** Step 1 "Transfer type" — one field named by what the vehicle is. Drives both
 *  the transfer-method and lift gates via TRANSFER_TYPE_SPEC (in gates.ts). */
export type TransferType =
  | 'forklift' | 'lift_table' | 'pallet_truck' | 'conveyor' | 'tow_cart' | 'custom'

export interface GateResult {
  gateId: string                  // stable key, e.g. 'weight', 'lift_height'
  name: string                    // human label
  severity: Severity
  passed: boolean
  skipped: boolean                // true when requirement absent — gate did not run
  skipReason?: string             // 'No requirement provided'
  /** A review only because the question is blank (not skipped: the blank counts against the result). */
  unanswered?: boolean
  vehicleValue: string            // display string
  requiredValue: string           // display string
  vehicleNumeric?: number         // for sorting/ranking
  requiredNumeric?: number
  unit?: string                   // 'lbs' | 'ft' | '°F' | '%' | 'in'
  delta?: number                  // numeric headroom (vehicle - required); negative when failing
  reason: string                  // ALWAYS populated (pass, fail, or skip)
  /** The load or move it was run for, when there are several (`name` then ends with its label), and whether the
   *  vehicle takes that one. */
  part?: { label: string; passed: boolean }
  /** Skipped because the vehicle file has no figure for it. */
  noData?: boolean
}

/** One load the application moves — evaluated independently against the
 *  load-coupled gates (payload type, weight, load size). Matrix-evaluation only:
 *  flows never reference a load. */
export interface LoadSpec {
  loadId: string
  unitType: string
  /** How the forms name the load ("Pallet 1 · GMA"); falls back to unitType. */
  label?: string
  lengthIn?: number | null
  widthIn?: number | null
  heightIn?: number | null
  /** Per-load weight; absent → the project-wide maxLoadWeightLbs applies. */
  weightLbs?: number | null
}

/** Per-load verdict for the multi-load rollup (display detail for Step 2). */
export interface LoadVerdict {
  loadId: string
  unitType: string
  label: string
  passed: boolean
  /** Passes the hard gates but a soft one (load size) asks for review. */
  review: boolean
  /** Nothing to check yet — every hard gate for this load is unanswered. */
  skipped: boolean
  /** gateIds of the load-coupled hard gates this load failed. */
  failedGates: string[]
  /** The failing (or review) gates' reasons, joined — empty when it fits. */
  reason: string
}

/** One pick-up / drop-off set — evaluated against the transfer-coupled gates
 *  (transfer method, lift). The first set is the project's own fields. */
export interface TransferSpec {
  transferId: string
  label: string
  transferType?: TransferType | null
  pickHeightFt?: number | null
  dropHeightFt?: number | null
  pickContext?: string
  dropContext?: string
  /** The load this move carries (a LoadSpec's loadId); absent → any of them. */
  loadId?: string | null
}

/** Per-set verdict for the multi-transfer rollup (display detail for Step 2). */
export interface TransferVerdict {
  transferId: string
  label: string
  passed: boolean
  skipped: boolean
  /** Passed, but something about the move asks for a review. */
  review: boolean
  failedGates: string[]
  reason: string
}

export interface QualificationResult {
  status: TrafficLightStatus
  hardGates: GateResult[]
  softPreferences: GateResult[]
  /** Present when evaluated against ≥1 declared load; one entry per load. */
  perLoad?: LoadVerdict[]
  /** Present when the project has 2+ pick-up / drop-off sets; one entry per set. */
  perTransfer?: TransferVerdict[]
}

export interface ApplicationRequirements {
  maxLoadWeightLbs: number
  typicalUnitType: string
  /** Step 1 "Transfer type" (forklift / lift table / pallet truck / conveyor / tow
   *  cart / custom). When set it is the primary driver of the transfer-method AND
   *  lift gates (see TRANSFER_TYPE_SPEC). Legacy projects leave it null and fall back
   *  to `transferMethod` + pick/drop heights below. */
  transferType?: TransferType | null
  /** The transfer height (ft) for a forklift (lift-to-height) or lift table. */
  transferHeightFt?: number | null
  /** Legacy transfer mechanism string — fallback when `transferType` is unset. */
  transferMethod: string
  deliveryPattern: string
  /** Legacy explicit lift need — fallback when `transferType` is unset. */
  liftTypeNeeded?: LiftTypeNeeded | null
  /** Legacy single "lift to" requirement — fallback when pick/drop are unset. */
  maxLiftHeightFt?: number | null
  /** Transfer heights above floor (ft). The lift gate compares the elevation
   *  change |drop − pick| and the higher of the two against the vehicle's
   *  {@link LiftClass}. Unset/0 → floor-to-floor, gate skipped. */
  pickHeightFt?: number | null
  dropHeightFt?: number | null
  certifications?: string[]
  tempMinF?: number | null
  tempMaxF?: number | null
  /** Whether the site has any ramp; `maxRampGrade` then decides. Falls back to `maxRampGrade > 0` for legacy projects. */
  rampRequired?: boolean
  maxRampGrade?: number
  outdoorRequired?: boolean
  /** Legacy boolean freezer requirement — superseded by temperatureEnvironment. */
  freezerCapable?: boolean
  /** Temperature environment the application operates in. `refrigerated` is a
   *  soft (YELLOW) gate; `freezer` is a hard (RED) gate; `ambient`/unset skips. */
  temperatureEnvironment?: 'ambient' | 'refrigerated' | 'freezer'
  /** Pallet bottom-board construction — drives the soft pallet_entry gate. */
  palletEntryType?: 'stringer' | 'block' | 'not_sure'
  palletStacking?: 'yes' | 'no' | 'not_sure'
  palletStackingType?: 'pin_post' | 'cup_cap' | 'flat' | 'other'
  /** Site answers (owner, 2026-12-22): Wi-Fi along the routes, floor, dust / wash-down, special work. */
  networkReady?: boolean
  floorCondition?: string
  dustMoisture?: string[]
  specialtyApplications?: string[]
  trailerWork?: boolean
  /** Where the (first) move picks up and drops off. */
  pickContext?: string
  dropContext?: string
  /** With 2+ moves: the load this move is tied to. */
  transferLoadId?: string | null
  wrapOverPockets?: boolean
  /** Bottom boards run across where the forks and wheels go in. */
  bottomBoardsBlock?: 'yes' | 'no' | 'not_sure'
  /** The narrowest aisle only travelled through, ft. */
  driveAisleWidthFt?: number | null
  /** The aisle a vehicle turns in to place into racking, ft. Checked only on a move with a racking stop. */
  rackingAisleWidthFt?: number | null
  /** The cart train of a tow-cart move: the whole train's loaded weight, and one cart's size and the clear
   *  space under it (for a vehicle that drives underneath). */
  cartsPerTrain?: number | null
  trainWeightLbs?: number | null
  cartLengthIn?: number | null
  cartWidthIn?: number | null
  cartClearHeightIn?: number | null
  cartClearWidthIn?: number | null
  /** Questions answered "Not sure" (field names). */
  unsureAnswers?: string[]
  loadLengthIn?: number | null
  loadWidthIn?: number | null
  loadHeightIn?: number | null
  /** Declared loads. Empty/absent → one load is synthesized from the legacy
   *  singular fields above, preserving single-load behavior bit-for-bit. */
  loads?: LoadSpec[]
  /** Pick-up / drop-off sets when there are 2+; [0] is the fields above (evaluated
   *  unchanged, legacy fallbacks included). Absent → the fields above, once. */
  transfers?: TransferSpec[]
}

// ---- Step 3: Material Flows ----

export type RouteLayout = 'low' | 'medium' | 'high'

/** Turns and stops on a route: 0–2, 3–6, 7 or more. */
export type Turns = 'few' | 'some' | 'many'
/** What shares the route: nothing much, people and trucks, or a crowded aisle. */
export type Traffic = 'clear' | 'shared' | 'busy'

export interface Flow {
  id: string
  origin: string
  destination: string
  distanceFt: number           // ≥ 0; one-way (cycle multiplies by 2 for round-trip)
  thruPerHr: number            // cycles/hr, ≥ 0
  /** The pace chosen before speed was worked out from the route; used only while `turns` is unset (older projects). */
  routeLayout?: RouteLayout
  /** With the distance and vehicle, sets the average speed. New flows start at `some`. */
  turns?: Turns
  /** This route's traffic where it differs from the site's. */
  traffic?: Traffic
  /** An average speed typed by hand; wins over the route. */
  avgSpeedFps?: number
  liftHeightFt: number         // ft, ≥ 0; total vertical travel per cycle
  /** Nothing to lift: a height of 0 is the answer, not a blank. */
  floorLevel?: boolean
  vehicleId?: string
  transferMethodIdx?: number   // defaults to 0
  /** Seconds to take / set the load at this station, where they differ from the vehicle's attachment. */
  loadSec?: number
  unloadSec?: number
  /** Additional waiting at each end: a stretch wrapper, a door, a queue. */
  pickWaitSec?: number
  dropWaitSec?: number
  sectionName?: string         // optional engineer-named section for visual grouping
  /** 'layout' when the flow was drawn on a Simulation layout (the Simulation branch): `distanceFt` and
   *  `liftHeightFt` were measured there and stay read-only in Sizing, so the two never disagree. */
  distanceSource?: 'layout'
}

export interface CycleBreakdown {
  travelLoadedSec: number
  travelEmptySec: number
  /** Each whole stop: drive up + take or set the load + pull away + additional waiting. */
  pickSec: number
  dropSec: number
  liftTimeSec: number
  totalSec: number
  // Display-only context (not used in any sum)
  loadSec: number
  unloadSec: number
  pickWaitSec: number
  dropWaitSec: number
  attachment: string
  liftHeightFt: number
  avgLoadedFps: number
  avgEmptyFps: number
  /** Where the average speed comes from, e.g. "3–6 turns, shared traffic". */
  speedBasis: string
}

export interface FlowDerived {
  cycleSeconds: number | null
  rawVehicles: number | null   // fractional; demand-only
  breakdown: CycleBreakdown | null
}

export interface GroupSummary {
  vehicleId: string
  flowsCount: number
  baseThru: number
  avgCycleSec: number | null
  groupRaw: number             // Σ rawVehicles
  baseFleet: number            // ceil(groupRaw)
  headroom: number | null      // (baseFleet − groupRaw) / baseFleet
}

export interface ProjectFlowSummary {
  totalFlows: number
  totalThru: number
  totalRawFleet: number
  totalBaseFleet: number
}

// ---- Fleet Engine: charging + buffer ----

export type ChargeMethod = 'opportunity' | 'plugged'
export type ChargeRegime = 'overnight' | 'continuous'

/** Per-vehicle-group charging outcome. `chargingDelta` is the extra vehicles
 *  needed so charging downtime doesn't starve the operation (≥ 0). Nulls mean
 *  inputs were insufficient — display "—", never NaN. */
export interface ChargingResult {
  method: ChargeMethod
  runHr: number | null        // hours one charge sustains  = usable / draw
  chargeHr: number | null     // hours to put it back       = usable / charge
  availability: number | null // A ∈ (0,1] — share of the staffed window workable
  dutyRatio: number | null    // charge/(charge+draw) — the floor if charging ever un-staggers
  offShiftCharge: number | null // fraction of a full charge the off-shift delivers
  usableKwh: number | null
  /** The draw/charge figures behind this are back-derived, not measured. */
  provisional: boolean
  sustainable: boolean        // false when inputs invalid/zero
  reason: string              // human explanation
}

/** Which cause set `fleetSold`. v4: one constraint, so this says whether
 *  charging contributed at all. */
export type FleetBinding = 'charging' | 'utilization'

export interface FleetGroup {
  vehicleId: string
  groupRaw: number             // peak demand in vehicle-equivalents
  baseFleet: number            // ⌈groupRaw⌉ — the physical floor
  charging: ChargingResult
  /** Fleet once charging downtime is covered, before utilization headroom:
   *  max(baseFleet, ⌈raw / A⌉). Charging is costed FIRST so this stays a pure
   *  platform property — it does not move when the utilization dial moves. */
  fleetWithCharging: number
  /** Pre-ceil demand = groupRaw / (availability × targetUtilization). The SINGLE
   *  source for the constraint arithmetic — display layers read it, never
   *  re-derive it. */
  demand: number
  /** fleetWithCharging − baseFleet. Vehicles bought BECAUSE of charging. */
  chargingDelta: number
  /** fleetSold − fleetWithCharging. Vehicles bought for headroom. */
  utilizationDelta: number
  fleetSold: number
  binding: FleetBinding
}

export interface FleetSummary {
  groups: FleetGroup[]
  totalBaseFleet: number
  totalChargingDelta: number
  totalUtilizationDelta: number
  totalFleetSold: number
  targetUtilization: number
}

/** Project-level fleet settings consumed by the engine. `dailyOpHr` is derived
 *  from Step 1 (shiftsPerDay × hoursPerShift, capped at 24). */
export interface FleetSettings {
  regime: ChargeRegime            // legacy — kept for the engine UI's display toggle only
  /** Share of AVAILABLE working time the fleet should run at, ∈ (0,1]. Not of
   *  the clock: charging downtime is not usable slack, so headroom sits on top
   *  of availability. v4 renamed this from the inverse `bufferPct` so one
   *  vocabulary runs end to end. */
  targetUtilization: number
  /** The site's traffic, for every flow without its own; resolved in fleetModel.ts. */
  siteTraffic: Traffic
  dailyOpHr: number               // H = min(24, shifts × hours)
  chargeMethods: Record<string, ChargeMethod>
}

/** Fixed at every stop, whatever the vehicle (owner, 2026-12-26). The 5 s is a starting figure until TAL confirms it. */
export const DRIVE_UP_SEC = 5
export const PULL_AWAY_SEC = 5

/** Turns modelled for each answer. */
export const TURN_COUNTS: Record<Turns, number> = { few: 2, some: 4, many: 8 }
export const TURN_LABELS: Record<Turns, string> = { few: '0–2', some: '3–6', many: '7+' }

/** Share of the traffic-free average speed left in traffic. Starting figures, set so a typical route comes out near the
 *  pace it replaces (open 70%, mixed 50%, congested 30% of top speed), until TAL confirms measured ones. */
export const TRAFFIC_FACTORS: Record<Traffic, number> = { clear: 0.8, shared: 0.6, busy: 0.45 }

/** The route a speed is estimated over until the flow has a distance (owner, 2026-12-26). Shown only; the flow still waits. */
export const TYPICAL_ROUTE_FT = 200

/** Fallbacks where a vehicle's file has no figure: acceleration and braking, and turning speed as a share of top speed. */
export const DEFAULT_ACCEL_FPS2 = 2.3
export const DEFAULT_TURN_SPEED_SHARE = 0.5

/** Older projects' route pace as a share of top speed; a flow uses it only until its turns are chosen. */
export const ROUTE_LAYOUT_FACTORS: Record<RouteLayout, number> = {
  low: 0.3,
  medium: 0.5,
  high: 0.7,
}

/**
 * Fleet headroom is a TARGET UTILIZATION, stored and computed as one number in
 * one vocabulary (v4, 2026-10-09). It used to be stored as the inverse "buffer
 * multiplier" and displayed as utilization, so the same field appeared on screen
 * under three names — "target utilization", "buffer" and "headroom". "Headroom"
 * now names only the DELTA (the +N vehicles it costs), never the dial.
 *
 * Default 90% (owner decision, 2026-10-09; was 80%). The throughput the engineer
 * enters is PEAK, not average — Step 1 says so on the field — so the fleet is
 * already sized for the spike. A 20% headroom on top of a peak-sized fleet let it
 * sustain 126% of the stated peak, which is the same insurance bought twice. At
 * 90% the headroom covers what peak demand does NOT: maintenance, availability,
 * and operational friction.
 *
 * KNOWN TENSION, left deliberately: fleet capacity behaves like an M/M/c queue,
 * so past ~85% utilization blocking and wait time climb non-linearly. That is a
 * CONGESTION effect and it belongs in cycle time (route layout factor), not in
 * fleet count — but it is a real reason 90% is aggressive if the route factor is
 * ever calibrated upward. Revisit the two together, never one alone.
 *
 * The UI presents utilization; the calc keeps the buffer multiplier.
 */
export const DEFAULT_TARGET_UTILIZATION = 0.90

/** Usable depth-of-discharge fraction — display/ROM only (SoC chart floor, energy
 *  OPEX kW, battery-energy figures). The v3 charging calc uses cutsheet hours
 *  (`runTimeHr`/`chargeTimeMin`) directly and needs no DOD. */
export const DEFAULT_DOD = 0.80
