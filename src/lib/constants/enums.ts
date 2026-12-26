// Canonical enums shared between Step 1 form, calc engine, and vehicle JSONs.
// Single source of truth — never re-declare these arrays inline.
import type { TransferType } from '@/src/calc/types'

export const TRANSFER_METHODS = [
  'Lift',
  'Pin',
  'Conveyor',
  'Custom',
  'Powered Conveyor Cart',
] as const

/** Step 1 "Transfer type" options — one field named by what the vehicle is. Drives
 *  the transfer + lift gates (see `TRANSFER_TYPE_SPEC` in calc/gates.ts); the height
 *  comes from the pick-off / drop-off heights (src/lib/pickDrop.ts). */
export const TRANSFER_TYPE_OPTIONS: ReadonlyArray<{ value: TransferType; label: string }> = [
  { value: 'forklift', label: 'Forklift — lifts to height' },
  { value: 'lift_table', label: 'Lift table — transfers at deck height' },
  { value: 'pallet_truck', label: 'Pallet truck — floor-to-floor' },
  { value: 'conveyor', label: 'Conveyor' },
  { value: 'tow_cart', label: 'Tow cart (tugger)' },
  { value: 'custom', label: 'Custom' },
]

export const TYPICAL_UNIT_TYPES = [
  'Standard Pallet',
  'Tote',
  'Cart',
  'Roll',
  'Rack',
  'Other',
] as const

/** Pallet subtype options (the load table's Pallet size). */
export const PALLET_SUBTYPES = ['GMA (48×40)', 'Euro (47.2×31.5)', 'CHEP (45.9×45.9)', 'Custom'] as const

export const CERTIFICATIONS = [
  'ISO 3691-4',
  'ANSI B56.1',
  'ANSI B56.5',
  'RIA R15.08',
  'Cleanroom',
  'Food Grade',
  'ATEX',
  'IECEx',
  'VDA 5050',
] as const

/** Customer-questionnaire specialty applications of interest. */
export const SPECIALTY_APPLICATIONS = [
  'Trailer loading',
  'Trailer unloading',
  'High reach',
  'VNA',
  'Outdoor',
  'Freezer',
] as const

/** Floor condition and dust / moisture, on both forms. 'Rough', 'Wash-down required' and 'Dusty environment'
 *  are fit checks (site_conditions in calc/gates.ts). "Outdoor exposure" isn't offered: Indoor / Outdoor asks it. */
export const FLOOR_CONDITIONS = ['Smooth', 'Standard', 'Rough'] as const
export const TEMPERATURES = [
  { value: 'ambient', label: 'Ambient' }, { value: 'refrigerated', label: 'Refrigerated' }, { value: 'freezer', label: 'Freezer' },
] as const
/** The coldest and warmest temperature are asked for a cold site only. One already stored shows, as the fit check reads it. */
export const asksTempRange = (v: { temperatureEnvironment?: string | null; tempMinF?: number | null; tempMaxF?: number | null }): boolean =>
  v.temperatureEnvironment === 'refrigerated' || v.temperatureEnvironment === 'freezer' || v.tempMinF != null || v.tempMaxF != null
export const OPERATING_DAYS = ['Mon–Fri', 'Mon–Sat', 'Mon–Sun', 'Custom'] as const
export const DUST_MOISTURE_OPTS = ['None', 'Dusty environment', 'Wash-down required', 'High humidity'] as const

/** The specialty applications asked as chips on both forms; trailer work is its own answer (`trailerWork`). */
export const ASKED_SPECIALTIES = [{ value: 'VNA', label: 'Very narrow aisles (VNA)' }] as const

/** Why the customer is automating — drives the questionnaire's driver chips. */
export const PROJECT_DRIVERS = [
  'Labor availability',
  'Labor cost',
  'Safety',
  'Throughput / capacity',
  'Quality / consistency',
  'Ergonomics',
  '24/7 operation',
  'Other',
] as const

/** Customer-questionnaire: who is submitting (§01). */
export const SUBMISSION_TYPES = [
  { value: 'customer', label: 'End User' },
  { value: 'dealer', label: 'Toyota or Raymond dealer' },
  { value: 'internal', label: 'TAL employee' },
  { value: 'partner', label: 'Partner company' },
] as const

/** §04 charging strategy preference (customer view — informational). */
export const CHARGING_STRATEGIES = [
  { value: 'plug_in', label: 'Plug in' },
  { value: 'opportunity', label: 'Opportunity charging' },
  { value: 'hydrogen', label: 'Hydrogen refueling' },
] as const

/** §09 equipment the fleet must interlock with (multi-select). Shared by the
 *  Step 1 intake form and the customer questionnaire — it lived as a private
 *  copy in each, which is how two lists drift apart.
 *
 *  NOTE: only 'PLC Systems' currently scores complexity
 *  (`hasPlcInterlock` → `automationInterface`, +3 software). Adding an option
 *  here does NOT change any price on its own.
 *
 *  'None' is load-bearing, not filler: the field defaults to `[]`, so without
 *  an explicit none-of-these answer an empty list means both "no interlocks"
 *  and "never asked". The pricing gate (src/lib/romComplexityFromProject.ts)
 *  has to tell those apart before it can suppress a price, so picking 'None'
 *  is how a customer says "asked and answered". Mirrors SHARED_TRAFFIC_TYPES,
 *  which has carried a 'None' option for the same reason. */
export const INTERLOCKS = [
  'High-Speed Doors', 'Elevators', 'Conveyors', 'PLC Systems', 'Fire Alarms', 'None', 'Other',
] as const

/** Questionnaire: how the vehicles talk to the PLC (multi-select). */
export const PLC_PROTOCOLS = ['OPC UA', 'Modbus', 'EtherNet/IP', 'API', 'Not sure'] as const

/** §05 shared traffic in the operating area (multi-select). */
export const SHARED_TRAFFIC_TYPES = [
  'Pedestrians', 'Manual forklifts', 'Other AGVs', 'None',
] as const

/** §05 VNA guidance type. */
export const GUIDANCE_TYPES = [
  { value: 'wire', label: 'Wire' },
  { value: 'rail', label: 'Rail' },
] as const

/** §09 REST API availability tri-state. */
export const REST_API_OPTIONS = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'not_sure', label: 'Not sure' },
] as const

/** §09 WMS interface type. */
export const WMS_INTERFACE_TYPES = [
  { value: 'rest_api', label: 'REST API' },
  { value: 'file', label: 'File exchange (CSV/flat file)' },
  { value: 'middleware', label: 'Middleware' },
  { value: 'other', label: 'Other' },
] as const

/** §09 tagging / scan method. */
export const TAGGING_SCAN_METHODS = [
  { value: 'barcode', label: 'Barcode' },
  { value: 'qr', label: 'QR' },
  { value: 'rfid', label: 'RFID' },
  { value: 'none', label: 'None' },
] as const

/** §03 load types — the questionnaire's load-row type select (same options as the singular list). */
export const UNIT_LOAD_TYPE_OPTIONS = TYPICAL_UNIT_TYPES

/** Kinds of vehicle a customer can name before any specific model (questionnaire). */
export const VEHICLE_TYPES = [
  'Automated forklift', 'Tugger', 'Unit load', 'Mini load', 'Pallet truck', 'Cart mover',
  'Tunnel', 'VNA', 'Reach truck', 'Stacker', 'Not sure',
] as const

export type TransferMethod = typeof TRANSFER_METHODS[number]
export type TypicalUnitType = typeof TYPICAL_UNIT_TYPES[number]

/** Load types that can be stacked, so the stack/destack question applies.
 *  Totes, carts and rolls are handled one at a time by this fleet. */
export const STACKABLE_UNIT_TYPES: ReadonlySet<string> = new Set(['Standard Pallet', 'Rack', 'Other'])

/** Tri-state answers ("AGV required to stack or destack pallets?", "Boards across
 *  the bottom?"). "Not sure" is a real answer that must not pass a gate, because
 *  what it stands in for might be the case that fails. */
export const YES_NO_UNSURE_ANSWERS = [
  { value: 'no', label: 'No' },
  { value: 'yes', label: 'Yes' },
  { value: 'not_sure', label: 'Not sure' },
] as const
export const YES_NO_UNSURE_LABELS: Record<string, string> = Object.fromEntries(YES_NO_UNSURE_ANSWERS.map(o => [o.value, o.label]))

/** How a pallet stack interlocks. Severity is a property of the construction,
 *  not of the forklift (the only vehicle that stacks at all): an interlocked stack (pin-and-post, cup-and-cap) cannot
 *  be split or handled by the fleet as it stands, so it fails hard; a flat or
 *  unknown stack is a site-walk review. See the palletStacking gate in
 *  src/calc/gates.ts. */
export const PALLET_STACKING_TYPES = [
  { value: 'pin_post', label: 'Pin and post' },
  { value: 'cup_cap', label: 'Cup and cap' },
  { value: 'flat', label: 'Flat bottom' },
  { value: 'other', label: 'Other' },
] as const

export const PALLET_STACKING_LABELS: Record<string, string> =
  Object.fromEntries(PALLET_STACKING_TYPES.map(t => [t.value, t.label]))

/** One-line stacking answer for the exported requirement tables (deck + PDF):
 *  "Yes — 3 high, Flat bottom", "No", "Not sure". Null when unanswered. */
export function stackingSummary(p: { palletStacking?: 'yes' | 'no' | 'not_sure'; palletStackingType?: string; palletStackCount?: number }): string | null {
  if (p.palletStacking === 'no') return 'No'
  if (p.palletStacking === 'not_sure') return 'Not sure'
  if (p.palletStacking !== 'yes') return null
  const detail = [p.palletStackCount ? `${p.palletStackCount} high` : null,
    p.palletStackingType ? PALLET_STACKING_LABELS[p.palletStackingType] : null].filter(Boolean)
  return detail.length ? `Yes — ${detail.join(', ')}` : 'Yes'
}

/** The locations that ARE racking — "picking from racking?" is derived from these, not asked. */
export const RACKING_LOCATIONS: ReadonlySet<string> = new Set(['Selective racking', 'Gravity flow rack', 'Pushback rack', 'Drive-in rack'])
