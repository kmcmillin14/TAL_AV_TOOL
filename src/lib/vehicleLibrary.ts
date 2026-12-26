import fs from 'fs'
import path from 'path'

const VEHICLES_DIR = path.join(process.cwd(), 'src/content/vehicles')

export interface TransferMethod {
  /** The name the fit check matches on. */
  method: string
  /** What Sizing calls it (*Forks*, *Lift table*), where that differs. */
  attachment?: string
  /** Seconds to take / set the load alone; driving up and pulling away are added at every stop (`DRIVE_UP_SEC`). */
  loadTimeSec: number
  unloadTimeSec: number
  /** True when this transfer method lifts the load vertically. When true, Step 3
   *  derives an additional lift time from the per-flow `liftHeightFt` and the
   *  vehicle's `calc.liftSpeedFps`. Defaults to false. */
  lifts?: boolean
  /** How the vehicle meets a pick/drop with this method (Fleet Simulation, spec §4.3).
   *  Absent → the simulation uses the method default (Lift→rear, Conveyor→left, Pin→under) and flags it. */
  orientation?: TransferOrientation
}

export type TransferOrientation = 'rear' | 'front' | 'left' | 'right' | 'under'
export type TravelEnd = 'forksLeading' | 'forksTrailing' | 'any'

/** Fleet Simulation data (`calc.sim`, spec §4.3). Every value is `null` until it is sourced —
 *  `null` means "not specified in vehicle data", never zero; the simulation uses a stated,
 *  flagged fallback. Provenance goes in `dataNote`, as for the battery block. */
export interface VehicleSimData {
  /** Footprint length including forks/attachments, ft. */
  overallLengthFt?: number | null
  forkLengthFt?: number | null
  /** Point that stays on the path, ft from the footprint centre (+x = body, −x = forks). */
  pathRefPointFt?: { x: number; y: number } | null
  accelFps2?: number | null
  decelFps2?: number | null
  turnSpeedFps?: number | null
  approachSpeedFps?: number | null
  approachDistanceFt?: number | null
  reverseSpeedFps?: number | null
  /** bi: either way at full speed · limited: either way, reverse slower · single: one way only. */
  travelDirection?: 'single' | 'limited' | 'bi' | null
  /** Which way it faces driving into a pick or drop point: forward (body first), reverse (load end
   *  first) or either. */
  pickDropOrientation?: 'forward' | 'reverse' | 'both' | null
  preferredTravel?: { loaded: TravelEnd; empty: TravelEnd } | null
  reorientSec?: number | null
  /** Can work double-deep racking. Null → treated as NOT capable. */
  doubleDeep?: boolean | null
  availabilityPct?: number | null
  tugger?: { maxCarts: number; cartLengthFt: number; couplingSec: number; trainLengthFt: number } | null
  spriteAsset?: string | null
  spriteRefPx?: { x: number; y: number } | null
  /** True while any value is an assumption rather than measured/sourced. */
  provisional?: boolean
  /** Where the values came from; open items. */
  dataNote?: string
}

export type Partnership = 'TAL Integrated' | 'TAL 3rd Party' | 'OEM' | '3rd Party'
/** Labels in vehicleDisplay.ts (NAVIGATION_LABEL). */
export type NavigationType =
  | 'lidar_slam' | 'natural' | 'camera' | 'laser_triangulation' | 'qr' | 'magnetic' | 'hybrid'
export type ChargerType = 'opportunity' | 'shift_swap' | 'manual'

export interface VehicleDisplay {
  manufacturer: string
  partnership: Partnership
  /** Runs on TAL's T-One fleet-management platform.
   *
   *  Renamed from `tHive` 2026-10-09 — T-Hive and T-One are the same product,
   *  and carrying both names meant the quote could say one while the spec sheet
   *  said the other.
   *
   *  T-One ships with BlueBotics, so this tracks the FLEET SOFTWARE, not the
   *  chassis: every BlueBotics vehicle is `true`. It was wrong on 8TB50A and
   *  8HBC40A, which are BlueBotics ANT but were flagged false. The invariant
   *  `tOne === fleetSoftware includes "BlueBotics"` is pinned by
   *  src/calc/__tests__/tOnePlatform.test.ts so the two cannot drift. */
  tOne: boolean
  fleetSoftware: string
  heroImage: string
  /** Top-down artwork for the Fleet Simulation map (Run mode), load end facing left (the forks /
   *  tow hitch trail). Drawn at the vehicle's true length × width; without it, a plain outline. */
  topImage?: string
  typicalLoad: string
  category: string
  navigationType?: NavigationType
  /** Number of safety-rated scanners on the vehicle. */
  safetyScannerCount?: number | null
  /** Safety field coverage in degrees (360 = all round). Null → not known. */
  safetyFieldDeg?: number | null
  /** Where the safety values came from. */
  safetyNote?: string
  /** Path under /public to the manufacturer cutsheet PDF (downloadable from the
   *  Step 2 card back face). */
  cutsheet?: string
  /** Explicit display order for the Step 2 card grid (ascending). Vehicles
   *  without it sort after, by name. */
  order?: number
  /** 3D model for the card's *View in 3D* viewer. Without it the card shows no button. */
  model3d?: Model3d
}

/** A vehicle's 3D model (GLB under /public/models). Frame: feet, Y up, floor at y = 0, x along the
 *  vehicle. A mast truck has root nodes `body`, `car` (carriage + forks), `st2`, `st3` (inner mast
 *  stages) with the fork face at x = 0 and the body toward +x; free-lift comes from
 *  `calc.freeLiftHeightFt`. A lift-table vehicle has `body`, `deck` (rises by `calc.liftStrokeFt`) and
 *  optionally `bellows` (origin at its bottom; stretches to fill the gap). A model with neither `car`
 *  nor `deck` (e.g. the ML2: one `body` node) has no lift controls. A pallet truck has `body`, `car`
 *  (platform + fork heel, lifts), `fmid` (the forks' straight run, origin at its body end), `ftip` (fork
 *  tips) and `lw` (load wheels, stay on the floor); with `forkLengthsIn` the viewer offers those fork
 *  lengths by stretching `fmid` and sliding `ftip` and `lw` (display only — no gate reads it). A mast
 *  truck with `forkLengthsIn` (CB18) has its forks as one mesh on `car` — the one reaching furthest toward
 *  −x — stretched from the fork face. */
interface Model3d {
  src: string
  /** The fork length the model is drawn with (in). */
  forkLengthIn?: number
  /** Standard fork lengths to offer in the viewer (in). */
  forkLengthsIn?: number[]
  /** The point the vehicle turns about, ft along x in the model's frame: a steered truck's fixed axle, or the
   *  centre of one that spins in place. With it the viewer offers *Drive route*. With `fmid` forks (a pallet
   *  truck) it moves with the load wheels as the fork length changes. */
  pivotXFt?: number
  /** The end that takes the load, when it is not −x (the 8TB50A's hitch end is +x). */
  loadEnd?: '+x'
  /** Tops to fit on it in the viewer (display only: no gate or price reads them). One entry per variant. */
  toppers?: Topper3d[]
  /** What is where on it: the viewer's *Components* list. */
  parts?: Part3d[]
}

/** A component of the vehicle to point out on its 3D model. */
export interface Part3d {
  id: string
  name: string
  /** What it does, in a sentence. */
  note: string
  /** Where each one sits, in the model's frame (ft). */
  atFt: [number, number, number][]
  /** Half the size of the box around each (ft): what stays solid when it is picked and the rest fades. */
  halfFt: [number, number, number]
  /** The part of the model it is on and moves with: the carriage or platform, the lift table, or the topper fitted. */
  on?: 'car' | 'deck' | 'top'
  /** At the end of the forks: follows the fork length. */
  forkTip?: boolean
  /** Where a topper mounts: shows the one fitted instead. */
  mount?: boolean
}

/** A top for a vehicle's 3D model, in the vehicle model's own frame (made by scripts/topper-from-step.py; the
 *  E7's by topper-e7.py). A conveyor takes the place of a lift table (the model's `deck`). */
export type Topper3d = { id: string; name: string; src: string } & (
  | {
    kind: 'conveyor'
    /** The vehicle's overall size with it fitted. */
    sizeFt: { length: number; width: number; height: number }
    /** Where each load sits: its bottom centre on the rollers (x, y, z). */
    loadsAtFt: [number, number, number][]
    /** Where it hands loads over: a side (each load across its own lane), or the front (`-x`, all in one line). */
    side: '-z' | '+z' | '-x'
    /** No stop at the far end: loads can leave by either one. Gives its thumbnail two-headed arrows. */
    bothEnds?: true
    /** Between its guides: the longest load that passes sideways, or the widest over the front. */
    openingIn: number
    /** The tote it was drawn for, when the viewer's standard one is too long for a lane. */
    toteIn?: { lengthIn: number; widthIn: number; heightIn: number }
  }
  /** A pin that rises from the deck into a cart; the model has a `pin` node, drawn raised. */
  | { kind: 'pin'; cartSrc: string; pinTravelFt: number })

/** How a vehicle transfers a load vertically:
 *  - `forklift`: lifts pick→drop to any height up to `maxLiftHeightFt` (stacking).
 *  - `lift_table`: transfers within its deck range (`calc.deckHeightFt`), e.g. a stand or conveyor.
 *  - `floor`: floor-to-floor only; no above-floor transfer. */
export type LiftClass = 'forklift' | 'lift_table' | 'floor'

export interface VehicleCalc {
  maxWeightLbs: number
  widthFt: number
  lengthFt?: number
  heightFt?: number
  turningRadiusFt?: number
  /** Vertical-transfer class — drives the lift gate (see {@link LiftClass}). */
  liftClass: LiftClass
  maxLiftHeightFt: number | null
  /** Carriage travel before the mast stages start to extend (feet). Shown in *View in 3D*. */
  freeLiftHeightFt?: number
  /** A lift table's deck travel (feet) — shown in *View in 3D* only; no gate reads it (a lift table
   *  transfers at a matched height). E7: 100 mm max per Oppent's data sheet Rev.BS. */
  liftStrokeFt?: number
  /** The transfer heights a lift table's deck can be built to (feet above floor). The lift gate reads it;
   *  absent → the height is a review. */
  deckHeightFt?: { min: number; max: number }
  /** The bare space a fork vehicle needs to turn 90° and place a pallet into racking (feet), before the B56.5
   *  clearance. Calculated from the drawn model (the viewer's right-angle aisle less 6 in each side). */
  rackingTurnFt?: number
  /** A load larger than this (inches) is ruled out instead of reviewed. */
  maxReviewLoadIn?: { length: number; width: number; height: number }
  maxLoadLengthIn?: number | null
  maxLoadWidthIn?: number | null
  maxLoadHeightIn?: number | null
  speedLoadedFps: number
  speedUnloadedFps?: number
  /** Vertical lift speed in feet per second. Required when any transfer method
   *  on this vehicle has `lifts: true`. Step 3 uses it to derive lift cycle time. */
  liftSpeedFps?: number
  /** Battery rated capacity (amp-hours) and nominal voltage. Energy kWh = voltageV × ratedAh / 1000. */
  ratedAh: number
  voltageV: number
  /** Hours of operation per full charge. THE single most sensitive input in the
   *  charging model — fleet size moves further on this than on any modelling
   *  choice. Source: the owner's battery/charging sheet ("Typical Runtime"). */
  runTimeHr: number
  /** Time to a full charge (min). When present, the authoritative recharge time. */
  chargeTimeMin?: number
  chargerType?: ChargerType

  // ── Battery & charging spec (owner sheet, 2026-10-09) ────────────────────
  // `null` means the cell was BLANK on the sheet — a placeholder to be filled,
  // never a measured zero. See docs/VEHICLE-DATA-PROVENANCE.md for per-field
  // provenance and the open-questions list.

  /** Determines the charging profile and usable capacity. */
  batteryChemistry?: 'Li-ion' | 'TPPL' | 'AGM' | null
  /** Share of rated capacity actually usable (%). Per platform — this is what
   *  `DEFAULT_DOD` was standing in for with one global 80%. */
  usableCapacityPct?: number | null
  avgCurrentDrawA?: number | null
  avgPowerDrawKw?: number | null
  /** Worst-case loading. */
  peakCurrentDrawA?: number | null
  idlePowerDrawW?: number | null
  /** Charge-start threshold (%). */
  minSocPct?: number | null
  /** Charge-stop target (%). */
  maxSocPct?: number | null
  /** Opportunity-charging window, 20→80% SOC (min). */
  chargeTime20to80Min?: number | null
  /** Full recharge, 0→100% SOC (hours). */
  chargeTime0to100Hr?: number | null
  /** Charger spec as written on the sheet — a range for some platforms, so a string. */
  chargerVoltage?: string | null
  chargerOutputA?: number | null
  chargerPowerKw?: number | null
  /** True when `avgPowerDrawKw` / `chargerPowerKw` were BLANK on the owner sheet and
   *  are back-derived from this platform's own [estimate] runtime and charge time.
   *  The fleet still sizes, but every surface must say the figures are provisional —
   *  silently sizing on a guess is worse than sizing on nothing. */
  batterySpecProvisional?: boolean
  /** Unreconciled conflicts / unverified cells for this platform's battery data. */
  batteryDataNote?: string
  /** Fleet Simulation data — see {@link VehicleSimData}. */
  sim?: VehicleSimData
  /** MSRP (USD) — the vehicle's list price, and the extended warranty's basis. Absent = not priced
   *  (left out of the quote). */
  msrp?: number
  /** What the Total Hardware Price adds on top of the MSRP (owner, 2026-12-21): battery, vehicle
   *  charging, charger, forks, camera, as applicable. Total Hardware Price = MSRP + Σ `usd` — the
   *  Hardware line's unit price (src/calc/sellPriceRom.ts → vehicleUnitPrice). */
  hardwareParts?: HardwarePart[]
}

/** One part of a vehicle's hardware price. `usd` is priced on top of the MSRP; `inMsrp` is already
 *  part of the MSRP (listed so the quote says so); `usd: null` is a part whose price is still to come —
 *  counted as 0 and flagged on the quote. */
export interface HardwarePart {
  label: string
  usd?: number | null
  inMsrp?: boolean
}

export interface VehicleSpecs {
  tempMinF: number
  tempMaxF: number
  outdoorCapable: boolean
  freezerCapable: boolean
  maxRampGrade: number
  /** Unit weight without battery, lbs (cutsheet). Optional — `null`/absent shows "—". */
  vehicleWeightLbs?: number | null
  certifications: string[]
}

export interface Vehicle {
  id: string
  name: string
  display: VehicleDisplay
  transferMethods: TransferMethod[]
  /** Transfers the fit check passes though the vehicle has no such attachment: the CB18's forks work at a conveyor. */
  alsoServes?: string[]
  /** Payload categories this vehicle can carry — matched against ApplicationRequirements.typicalUnitType. */
  payloadTypes: string[]
  /** Pallet bottom-board / stringer compatibility. 'stringer' = 2-way entry (forks from
   *  the end only); 'block' = 4-way entry; omit or leave empty = any / not applicable.
   *  Drives a soft (YELLOW) gate when the project's palletEntryType is set. */
  palletEntryCompatibility?: ('stringer' | 'block')[]
  /** This vehicle tows carts rather than carrying the load directly (tugger). */
  towsCarts?: boolean
  /** It drives under the cart to hitch, so the space there has to clear it (M10). */
  drivesUnderCart?: boolean
  /** The option it needs to tow (ML2: a pin topper). Said in the fit check's reasons; no result depends on it. */
  towingRequires?: string
  /** What the towed carts can carry. Matched in the payload gate (a project whose unit
   *  type is here qualifies via the cart) and shown as "Tows carts → …". Entries must be
   *  in TYPICAL_UNIT_TYPES. */
  cartPayloads?: string[]
  calc: VehicleCalc
  specs: VehicleSpecs
}

export async function loadVehicleLibrary(): Promise<Vehicle[]> {
  const files = fs.readdirSync(VEHICLES_DIR)
  return files
    .filter(f => f.endsWith('.json'))
    .map(f => {
      const raw = fs.readFileSync(path.join(VEHICLES_DIR, f), 'utf-8')
      return JSON.parse(raw) as Vehicle
    })
    .sort((a, b) => {
      const ao = a.display.order ?? Number.MAX_SAFE_INTEGER
      const bo = b.display.order ?? Number.MAX_SAFE_INTEGER
      return ao - bo || a.name.localeCompare(b.name)
    })
}

/** A vehicle with its price (MSRP) removed — what an anonymous caller may see. The questionnaire-only
 *  deployment serves `/api/vehicles` without sign-in, and its vehicle picker needs
 *  names, photos and specs, never prices. */
export type PublicVehicle = Omit<Vehicle, 'calc'> & { calc: Omit<VehicleCalc, 'msrp' | 'hardwareParts'> }

export function withoutPricing(v: Vehicle): PublicVehicle {
  const pub: Omit<Vehicle, 'calc'> & { calc: Partial<VehicleCalc> } = structuredClone(v)
  delete pub.calc.msrp
  delete pub.calc.hardwareParts
  return pub as PublicVehicle
}

export async function getVehicleById(id: string): Promise<Vehicle | null> {
  const vehicles = await loadVehicleLibrary()
  return vehicles.find(v => v.id === id) || null
}
