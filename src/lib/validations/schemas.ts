import { z } from 'zod'
import { DEFAULT_TARGET_UTILIZATION } from '@/src/calc/types'
import { simLayoutSchema, simSettingsSchema } from './simSchemas'

/** Bumped when the persisted project shape changes incompatibly. Lives here (not
 *  storage.ts) so the standalone questionnaire can read it without importing storage. */
export const SCHEMA_VERSION = 1

/** Limits on routes: far past any real site, and low enough that the sizing stays a number. */
export const MAX_FLOWS = 500, MAX_ROUTE_FT = 100_000, MAX_MOVES_PER_HR = 10_000, MAX_LIFT_FT = 100, MAX_TRANSFER_SEC = 3600, MAX_SPEED_FPS = 30
export const MAX_GROUPS = 100
/** The limit on each route figure, by field. */
export const FLOW_LIMITS = { distanceFt: MAX_ROUTE_FT, thruPerHr: MAX_MOVES_PER_HR, liftHeightFt: MAX_LIFT_FT, transferSecOverride: MAX_TRANSFER_SEC,
  loadSec: MAX_TRANSFER_SEC, unloadSec: MAX_TRANSFER_SEC, pickWaitSec: MAX_TRANSFER_SEC, dropWaitSec: MAX_TRANSFER_SEC, avgSpeedFps: MAX_SPEED_FPS }

export const projectHeaderSchema = z.object({
  projectName: z.string().optional(),
  customerName: z.string().optional(),
  facilityLocation: z.string().optional(),
  bastianRep: z.string().optional(),
})

export const flowSchema = z.object({
  id: z.string(),
  origin: z.string().default(''),
  destination: z.string().default(''),
  distanceFt: z.number().min(0).max(FLOW_LIMITS.distanceFt).default(0),
  thruPerHr: z.number().min(0).max(FLOW_LIMITS.thruPerHr).default(0),
  routeLayout: z.enum(['low', 'medium', 'high']).optional(),
  liftHeightFt: z.number().min(0).max(FLOW_LIMITS.liftHeightFt).default(0),
  vehicleId: z.string().optional(),
  transferMethodIdx: z.number().int().min(0).optional(),
  /** Older projects' one typed transfer time; read once into `loadSec` / `unloadSec` (storage.ts, `stopSeconds`). */
  transferSecOverride: z.number().min(0).max(FLOW_LIMITS.transferSecOverride).optional(),
  loadSec: z.number().min(0).max(FLOW_LIMITS.loadSec).optional(),
  unloadSec: z.number().min(0).max(FLOW_LIMITS.unloadSec).optional(),
  pickWaitSec: z.number().min(0).max(FLOW_LIMITS.pickWaitSec).optional(),
  dropWaitSec: z.number().min(0).max(FLOW_LIMITS.dropWaitSec).optional(),
  floorLevel: z.boolean().optional(),
  turns: z.enum(['few', 'some', 'many']).optional(),
  traffic: z.enum(['clear', 'shared', 'busy']).optional(),
  avgSpeedFps: z.number().min(0).max(FLOW_LIMITS.avgSpeedFps).optional(),
  sectionName: z.string().optional(),
  /** Per-flow distance semantics (questionnaire §07). Display/intake only —
   *  Step 3 sizing continues to use the flow's distanceFt directly. */
  distanceType: z.enum(['one_way', 'round_trip']).optional(),
  // ---- Fleet Simulation (spec v2 §3.4, §4.5) — all optional ----
  /** Pick and Drop points on the simulation layout. A flow linked to both measures its
   *  distance from the drawn routes (`distanceSource: 'layout'`). */
  fromPointId: z.string().optional(),
  toPointId: z.string().optional(),
  distanceSource: z.literal('layout').optional(),
  /** Share of the day's moves in each hour, 24 values (demand profile). */
  hourlyProfile: z.array(z.number().min(0)).length(24)
    .refine(h => h.some(x => x > 0), 'At least one hour needs demand').optional(),
  batchSize: z.number().int().min(1).max(100).optional(),
  priority: z.number().int().min(0).max(9).optional(),
})

/** A route's stored 0 means "not entered", so a form shows it as an empty box. Saving fills the 0 back in. */
export const blankZeros = <F extends { distanceFt: number; thruPerHr: number }>(f: F): F =>
  ({ ...f, distanceFt: f.distanceFt || undefined, thruPerHr: f.thruPerHr || undefined }) as F

/** One load the application moves — its own unit type, dims, and optional
 *  weight. Loads exist ONLY to evaluate the Step 2 matrix (and print in the
 *  PDF): flows never reference a load and Step 3 is untouched. `loads[0]`
 *  mirrors into the legacy singular fields on save for back-compat. */
export const loadSchema = z.object({
  id: z.string(),
  unitType: z.string().default(''),
  lengthIn: z.number().positive().optional().nullable(),
  widthIn: z.number().positive().optional().nullable(),
  heightIn: z.number().positive().optional().nullable(),
  /** Per-load weight; the weight gate falls back to project maxLoadWeightLbs. */
  weightLbs: z.number().min(0).optional().nullable(),
  palletSubtype: z.string().optional(),
  customDescription: z.string().optional(),
  otherDescription: z.string().optional(),
})

/** A second, third or fourth pick-up / drop-off set — the same questions as the
 *  project's own transferType / pickContext / pickHeightFt / … (set 1), which stay
 *  where they were. Step 2 runs the transfer and lift gates once per set. */
export const transferSetSchema = z.object({
  id: z.string(),
  transferType: z.enum(['forklift', 'lift_table', 'pallet_truck', 'conveyor', 'tow_cart', 'custom']).optional().nullable(),
  pickContext: z.string().optional(),
  pickContextCustom: z.string().optional(),
  pickHeightFt: z.number().min(0).optional().nullable(),
  dropContext: z.string().optional(),
  dropContextCustom: z.string().optional(),
  dropHeightFt: z.number().min(0).optional().nullable(),
  /** The load (loads[].id) this move carries; unset = any of them. */
  transferLoadId: z.string().optional().nullable(),
})

const tierOverrideSchema = z.object({
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
})

/** The facility's address, one field per line of it. `facilityLocation` is its one-line
 *  form (derived on change by src/lib/address.ts) — what the header, PDFs and deck print. */
export const addressSchema = z.object({
  street: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
})

/** The schedule's limits and steps, as every form offers them, and the target utilization's. */
export const SCHEDULE_LIMITS = { shiftsPerDay: { min: 1, max: 3, step: 1 }, hoursPerShift: { min: 4, max: 12, step: 0.5 } }
export const TARGET_UTILIZATION_LIMITS = { min: 0.5, max: 1 }

// Shown beside the field, so they say what to enter.
const SHIFTS_MSG = 'Enter 1, 2 or 3', HOURS_MSG = 'Enter 4 to 12 hours', WHOLE_MSG = 'Enter a whole number, 0 or more'
const wholeFrom = (min: number, msg: string) => z.number(msg).int(msg).min(min, msg)

export const projectSchema = z.object({
  projectName: z.string().optional(),
  customerName: z.string().optional(),
  facilityLocation: z.string().optional(),
  facilityAddress: addressSchema.optional(),
  bastianRep: z.string().optional(),
  opportunityNumber: z.string().optional(),
  opportunityType: z.enum(['opp', 'lead']).optional(),

  // Section 1
  loads: z.array(loadSchema).max(100).default([]),
  // Legacy singular load fields — kept for back-compat (old exports/parsers);
  // mirrored from loads[0] on save, synthesized into a load on read when
  // `loads` is empty (see effectiveLoads in src/lib/appRequirements.ts).
  maxLoadWeightLbs: z.number().min(0).optional(),
  typicalUnitType: z.string().optional(),
  palletBottomBoard: z.string().optional(),
  /** @deprecated Retired from both forms 2026-09-14 — "Stringer pallet?" and
   *  "Bottom board present?" described one thing (pallet construction) and fed
   *  nothing; `palletEntryType` below is what the gate reads and is now the
   *  single question. Kept in the schema so projects and exported JSON written
   *  before that date still round-trip; `palletHasStringer` is read as a
   *  fallback in effectivePalletEntryType (src/lib/appRequirements.ts). Do not
   *  render either in a form. */
  palletHasBottomBoard: z.boolean().optional(),
  /** @deprecated See palletHasBottomBoard above. */
  palletHasStringer: z.boolean().optional(),
  palletMaterial: z.string().optional(),
  /** Pallet bottom-board construction — drives the palletEntry soft gate in Step 2. */
  palletEntryType: z.enum(['stringer', 'block', 'not_sure']).optional(),
  /** Bottom boards run across where the forks and wheels go in (fork vehicles only; 2026-12-22). */
  bottomBoardsBlock: z.enum(['yes', 'no', 'not_sure']).optional(),
  /** Must the AGV stack or destack pallets itself? Drives the palletStacking
   *  gate. Tri-state rather than a boolean: "not sure" is a real answer here
   *  and cannot pass, because what it stands in for might be an interlocked
   *  stack, which fails hard. */
  palletStacking: z.union([
    z.enum(['yes', 'no', 'not_sure']),
    // The field briefly shipped as a boolean (2026-10-02); coerce so projects
    // saved in that window still load. z.preprocess does NOT survive
    // projectSchema.partial() in Zod 4 — a union with a transform does.
    z.boolean().transform(v => (v ? 'yes' : 'no') as 'yes' | 'no'),
  ]).optional(),
  /** How the stack interlocks. 'pin_post' and 'cup_cap' are RED (no vehicle in
   *  the library handles an interlocked stack); 'flat' and 'other' are YELLOW. */
  palletStackingType: z.enum(['pin_post', 'cup_cap', 'flat', 'other']).optional(),
  /** Pallets per stack — informational, sizes the handled unit. */
  palletStackCount: z.number().int().min(2).max(20).optional(),
  customPalletDescription: z.string().optional(),
  otherUnitTypeDescription: z.string().optional(),
  loadLengthIn: z.number().positive().optional().nullable(),
  loadWidthIn: z.number().positive().optional().nullable(),
  loadHeightIn: z.number().positive().optional().nullable(),

  // Section 2
  // Step 1 "Transfer type" — one field driving the transfer + lift gates.
  transferType: z.enum(['forklift', 'lift_table', 'pallet_truck', 'conveyor', 'tow_cart', 'custom']).optional().nullable(),
  /** @deprecated Superseded by pickHeightFt / dropHeightFt (2026-12-15); the lift gate's fallback for older projects. */
  transferHeightFt: z.number().min(0).optional().nullable(),
  // Legacy transfer fields — kept for back-compat; superseded by transferType.
  /** @deprecated Superseded by transferType; still read by the gates for old projects. */
  transferMethod: z.string().optional(),
  /** @deprecated Superseded by transferType. */
  deliveryPattern: z.string().optional(),
  /** @deprecated Superseded by transferType; still read by the gates for old projects. */
  liftTypeNeeded: z.enum(['to_height', 'matched_height', 'floor']).optional().nullable(),
  /** @deprecated Superseded by pickHeightFt / dropHeightFt; the lift gate's fallback for older projects. */
  maxLiftHeightFt: z.number().positive().optional().nullable(),
  // Transfer heights above floor (ft). Drive the lift / transfer gate.
  pickHeightFt: z.number().min(0).optional().nullable(),
  dropHeightFt: z.number().min(0).optional().nullable(),
  /** The load set 1 carries — see transferSetSchema. Read only when there are 2+ sets. */
  transferLoadId: z.string().optional().nullable(),
  /** Pick-up / drop-off sets 2–4 (set 1 is the fields above). */
  extraTransfers: z.array(transferSetSchema).max(3).optional(),

  // Section 3
  /** @deprecated Retired from the questionnaire 2026-10-02 — four of the
   *  pick/drop context options ARE racking, so the form could already answer
   *  this. Derived from pickContext/dropContext now. Kept so projects and
   *  exported JSON written before that date still round-trip; do not render. */
  pickingFromRacking: z.boolean().optional(),
  floorCondition: z.string().optional(),

  // Section 4
  shiftsPerDay: wholeFrom(SCHEDULE_LIMITS.shiftsPerDay.min, SHIFTS_MSG).max(SCHEDULE_LIMITS.shiftsPerDay.max, SHIFTS_MSG).optional(),
  hoursPerShift: z.number(HOURS_MSG).min(SCHEDULE_LIMITS.hoursPerShift.min, HOURS_MSG).max(SCHEDULE_LIMITS.hoursPerShift.max, HOURS_MSG).optional(),
  operatingDaysPattern: z.string().optional(),
  operatingDaysCustom: z.array(z.string()).optional().nullable(),
  breaksPerShift: wholeFrom(0, WHOLE_MSG).optional(),
  breakDurationMin: wholeFrom(0, WHOLE_MSG).optional(),

  // Section 5
  requiredThroughputPerHour: z.number().int().min(0).optional(),
  avgDistanceFt: z.number().min(0).optional(),
  distanceType: z.enum(['one_way', 'round_trip']).optional(),

  // Section 6
  operatorsPerShift: z.number().int().min(0).optional(),

  // Section 7
  rampRequired: z.boolean().optional(), // tri-state: unset / No / Yes
  rampDistanceFt: z.number().min(0).optional(),
  maxRampGrade: z.number().min(0).optional(),

  // Section 8
  desiredInstallDate: z.string().optional(),
  /** yyyy-mm-dd, as typed. Blank until chosen. */
  proposalDate: z.string().optional(),
  oemDealer: z.string().optional(),
  dealershipName: z.string().optional(),
  dealerRep: z.string().optional(),

  // Section 9
  certifications: z.array(z.string()).max(50).default([]),

  // Section 10
  interlocks: z.array(z.string()).max(50).default([]),
  flows: z.array(flowSchema).max(MAX_FLOWS).default([]),
  /** Ordered list of Step 3 group (zone) names, e.g. "ASRS", "Dock". Visual
   *  organization only — fleet sizing pools per vehicleId, not per group.
   *  Flows reference a group via flowSchema.sectionName. */
  flowGroups: z.array(z.string()).max(MAX_GROUPS).default([]),

  // ---- Fleet Engine: charging + buffer settings ----
  /** Daily recharge window assumption. 'overnight' = an off-shift window exists;
   *  'continuous' = 24/7, charging must happen during operations.
   *  Optional (no .default) so "never chosen" is representable — the effective
   *  regime then derives from shift coverage (useFleetData: 24 h/day schedules
   *  default to 'continuous'). An explicit choice always wins. */
  chargeRegime: z.enum(['overnight', 'continuous']).optional(),
  /** Fleet headroom: the share of AVAILABLE working time the fleet should run
   *  at. Stored as what the engineer sets — v4 (2026-10-09) retired the inverse
   *  `bufferPct`, which made the same field appear under three names on screen.
   *  Legacy `bufferPct` is migrated on read (see `migrateLegacyFields` in
   *  storage.ts). Clamped 0.5–1.0 so headroom stays sane. */
  targetUtilization: z.number().min(TARGET_UTILIZATION_LIMITS.min).max(TARGET_UTILIZATION_LIMITS.max).default(DEFAULT_TARGET_UTILIZATION),
  /** Per-vehicleId charge-method override ('opportunity' | 'plugged'). Absent →
   *  derived from the vehicle's chargerType. */
  chargeMethods: z.record(z.string(), z.enum(['opportunity', 'plugged'])).default({}),

  // ---- ROM Dashboard: economic assumptions (editable on Step 4) ----
  /** Operators the fleet displaces, and the fully-burdened annual cost per operator.
   *  Annual labor offset = numberOfOperators × fullyBurdenedRateUsdPerYear. */
  // Optional (no .default) — this is an OVERRIDE of the derived
  // operatorsPerShift × shiftsPerDay; a .default(0) was re-injected by Zod on
  // every parse (imports, explicit clears), permanently masking the derived
  // value with 0.
  numberOfOperators: z.number().int().min(0).optional(),
  // Same trap for every assumption below: a schema .default() gets PINNED into
  // storage on create/import, so the UI-level fallbacks (?? 65000, ?? 0.12,
  // ?? defaultOperatingDaysPerYear(...), ?? 7) can never apply. All optional;
  // the UI owns the defaults.
  fullyBurdenedRateUsdPerYear: z.number().min(0).optional(),
  annualMaintenancePctOfCapex: z.number().min(0).max(1).optional(),
  operatingDaysPerYear: z.number().int().min(1).max(366).optional(),
  /** Equipment service life (yr) used for TCO and payback projections. */
  serviceLifeYears: z.number().int().min(1).max(20).optional(),
  /** Customer's target payback period (yr) — informational for ROM framing. */
  roiTargetYears: z.number().int().min(1).max(20).optional(),

  otherAGVs: z.boolean().default(false),
  otherAGVVendor: z.string().optional(),

  // Section 11
  tempMinF: z.number().optional().nullable(),
  tempMaxF: z.number().optional().nullable(),
  outdoorRequired: z.boolean().optional(), // tri-state: unset / Indoor / Outdoor
  /** @deprecated Superseded by temperatureEnvironment. */
  freezerCapable: z.boolean().optional(),
  temperatureEnvironment: z.enum(['ambient', 'refrigerated', 'freezer']).optional(),
  dustMoisture: z.preprocess(
    v => (typeof v === 'string' ? (v ? [v] : []) : v),
    z.array(z.string()).optional()
  ),

  // Section 12
  wmsRequired: z.boolean().optional(),
  wmsVendor: z.string().optional(),

  // ---- Customer questionnaire: opportunity / sales context (informational only) ----
  vehicleInMind: z.string().optional(),
  vehiclesOfInterest: z.array(z.string()).max(50).default([]),
  /** Kinds of vehicle the customer has in mind (questionnaire, 2026-12-15) — VEHICLE_TYPES values. */
  vehicleTypesOfInterest: z.array(z.string()).max(20).default([]),
  /** "Interested in a specific TAL vehicle?" — Yes reveals the vehicle picker (vehiclesOfInterest). */
  specificVehicleInterest: z.boolean().optional(),
  // Questionnaire (2026-12-15): trailer work at all (the direction is the Trailer loading / unloading
  // specialty applications), and whether product height varies.
  trailerWork: z.boolean().optional(),
  productHeightVaries: z.boolean().optional(),
  // Questionnaire (2026-12-15): PLC communication (drives 'PLC Systems' in `interlocks`) and its
  // protocols; stretch wrap over the pallet pockets (drives the 'wrap' load check).
  plcRequired: z.boolean().optional(),
  plcProtocols: z.array(z.string()).max(10).optional(),
  stretchWrapOverPockets: z.boolean().optional(),
  pickContext: z.string().optional(),
  pickContextCustom: z.string().optional(),
  dropContext: z.string().optional(),
  dropContextCustom: z.string().optional(),
  peakThroughputPerHour: z.number().int().min(0).optional(),
  isRfq: z.boolean().optional(),
  rfqNumber: z.string().optional(),
  rfqDueDate: z.string().optional(),
  cadAvailable: z.boolean().optional(),
  cadNotes: z.string().optional(),
  projectStage: z.enum(['exploring', 'budgeting', 'approved', 'committed']).optional(),
  budgetStatus: z.enum(['budgetary', 'firm', 'allocated']).optional(),
  budgetRange: z.string().optional(),  // legacy free-text; superseded by budgetMin/budgetMax
  budgetMin: z.number().min(0).optional(),
  budgetMax: z.number().min(0).optional(),
  decisionDate: z.string().optional(),
  targetGoLiveDate: z.string().optional(),
  projectDrivers: z.array(z.string()).max(50).default([]),
  currentProcess: z.string().optional(),
  volumeGrowthNote: z.string().optional(),
  seasonalityNote: z.string().optional(),
  facilitySizeSqFt: z.number().min(0).optional().nullable(),
  dockDoors: z.number().int().min(0).optional().nullable(),
  networkReady: z.boolean().optional(),
  itContact: z.string().optional(),
  existingAutomation: z.string().optional(),
  siteWalkthroughAvailable: z.boolean().optional(),
  specialtyApplications: z.array(z.string()).max(50).default([]),
  customerContactName: z.string().optional(),
  customerContactRole: z.string().optional(),
  customerContactEmail: z.string().optional(),
  customerContactPhone: z.string().optional(),
  talRepName: z.string().optional(),
  talRepEmail: z.string().optional(),
  talRepPhone: z.string().optional(),
  talHistory: z.string().optional(),
  currentToyotaForklifts: z.string().optional(),
  toyotaRaymondPartnership: z.boolean().optional(),
  toyotaRaymondDealer: z.string().optional(),

  // ---- Customer questionnaire change-log additions (2026-08-07) ----
  // §01 submitter routing
  submissionType: z.enum(['customer', 'dealer', 'internal', 'partner']).optional(),
  partnerCompanyName: z.string().optional(),
  partnerRepContact: z.string().optional(),
  // Internal (TAL) submissions capture the CRM lead/opp via the existing
  // opportunityType + opportunityNumber fields (see top of projectSchema).
  // §03 load types (multi). Legacy singular `typicalUnitType` mirrors [0] on save.
  unitLoadTypes: z.array(z.string()).max(50).default([]),
  /** Yes/No questions answered "Not sure" on the questionnaire (field keys) — the engineer's
   *  list for the site visit. The answer itself stays blank. */
  unsureAnswers: z.array(z.string()).max(100).default([]),
  // §04 handling detail
  dwellTimeSec: z.number().min(0).optional().nullable(),
  dwellTimeMin: z.number().min(0).optional().nullable(), // legacy — superseded by dwellTimeSec
  chargingStrategyPreference: z.enum(['plug_in', 'opportunity', 'hydrogen', 'floor_contact', 'inductive', 'battery_swap', 'not_sure']).optional(),
  /** @deprecated Asked as the pick-off / drop-off height on a conveyor (2026-12-15); kept so older questionnaires load. */
  topOfRollerHeightFt: z.number().min(0).optional().nullable(),
  // §05 environment. An aisle only travelled through, and the aisle at the rack face; both are fit checks.
  driveAisleWidthFt: z.number().min(0).optional().nullable(),
  rackingAisleWidthFt: z.number().min(0).optional().nullable(),
  // The cart train, asked on a tow-cart move (2026-12-22).
  cartsPerTrain: z.number().int().min(1).max(20).optional().nullable(),
  trainWeightLbs: z.number().min(0).optional().nullable(),
  cartLengthIn: z.number().min(0).optional().nullable(),
  cartWidthIn: z.number().min(0).optional().nullable(),
  cartClearHeightIn: z.number().min(0).optional().nullable(),
  cartClearWidthIn: z.number().min(0).optional().nullable(),
  sharedTrafficTypes: z.array(z.string()).max(10).default([]),
  /** Sizing's traffic for every flow; blank follows `sharedTrafficTypes` (siteTraffic in src/lib/fleetModel.ts). */
  siteTraffic: z.enum(['clear', 'shared', 'busy']).optional(),
  guidanceType: z.enum(['wire', 'rail']).optional(),
  // §09 certs / controls
  hazardZoneClassification: z.string().optional(),
  restApiAvailable: z.enum(['yes', 'no', 'not_sure']).optional(),
  barcodeScanningRequired: z.boolean().optional(),
  wmsInterfaceType: z.enum(['rest_api', 'file', 'middleware', 'other']).optional(),
  taggingScanMethod: z.enum(['barcode', 'qr', 'rfid', 'none', 'other']).optional(),
  // §12 current-state. NOTE: the legacy free-text `existingAutomation` (brand/fleet)
  // field above stays — `hasExistingAutomation` is its structured boolean gate and
  // `existingAutomationInterop` the follow-up when true; keep all three.
  hasExistingAutomation: z.boolean().optional(),
  existingAutomationInterop: z.string().optional(),
  currentHeadcount: z.number().min(0).optional().nullable(),

  // ---- ROM pricing complexity inputs (2026-09-10 — additive) ----
  // Previously undefined for every project (see GAP_FIELDS in
  // src/calc/complexityInputs.ts) — now real, optional intake-form fields so
  // an engineer CAN answer them (§09 Integration, ApplicationForm.tsx). Still
  // optional — no required fields to advance (ARCHITECTURE.md) — but
  // answering all three clears the "complexity may be understated" flag on
  // Step 4/5's ROM pricing (see unresolvedComplexityGaps in
  // src/lib/romComplexityFromProject.ts). Tri-state: unset / No / Yes.
  storageTrackingRequired: z.boolean().optional(),
  hasAgvExperience: z.boolean().optional(),
  pickDropLocationCount: z.number().int().min(0).optional().nullable(),
  /** Pricing follow-up answers with no Step 1 field of their own (2026-12-10), keyed by the `store`
   *  binding in content/pricing/complexity-questions.json — e.g. `storageLocations: '100-500'`,
   *  `loadChecks: ['pocket']`, `installLive: true`. Questions that Step 1 already asks keep their own
   *  fields; this holds only the rest. */
  // A value may be undefined: a form clears an answer by unsetting it (JSON then drops the key).
  pricingAnswers: z.record(z.string(), z.union([z.string(), z.array(z.string()), z.boolean()]).optional()).optional(),
  /** Where each answer came from, keyed by field (`pricingAnswers.<key>` for stored answers): the
   *  questionnaire import, the intake, or Pricing. Shown on Pricing's matrix rows (spec: Step 05). */
  answerSources: z.record(z.string(), z.enum(['questionnaire', 'intake', 'pricing'])).optional(),

  // Section 13
  projectNotes: z.string().optional(),

  // ---- Internal ROM sell-price engine (2026-09-09 — additive) ----
  // Computed dollar amounts are NEVER persisted (recomputed live from the vehicle
  // price range + pricing content); only the engineer's choices are stored.
  /** Selected ROM options (content/pricing/rom-options.json, `<id>:<vehicleId>` for an additional
   *  vehicle) → the quantity, years or days picked. Absent / 0 = not added.
   *  Replaced `romSellPriceSelectedAdderIds` + `romSellPriceSelectedAccessoryIds` (2026-12-10;
   *  migrated on load in src/lib/storage.ts). */
  romOptions: z.record(z.string(), z.number().int().min(0).max(99)).optional(),
  /** The engineer's fleet-wide tier for a pricing axis. ONE tier per axis for the
   *  whole fleet — a single-type and a mixed fleet price the same way (2026-12-10; replaced the
   *  per-vehicle `romSellPriceOverrides`, migrated on load in src/lib/storage.ts). Absent → the
   *  scored tier. Still clamped up to the highest vehicle floor — a floor is a minimum. */
  romTierOverrides: z.object({
    integration: tierOverrideSchema.optional(),
    software: tierOverrideSchema.optional(),
  }).optional(),

  // ---- Fleet Simulation (spec v2 §4.5) — optional, no defaults, so projects without a
  // simulation parse and export exactly as before ----
  simLayout: simLayoutSchema.optional(),
  simSettings: simSettingsSchema.optional(),
})

export type ProjectFormData = z.infer<typeof projectSchema>

export const partialProjectSchema = projectSchema.partial()
export type PartialProjectFormData = z.infer<typeof partialProjectSchema>
