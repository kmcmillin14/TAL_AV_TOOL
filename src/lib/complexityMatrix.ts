// The complexity matrix on Pricing (spec: Step 05 — Pricing gate, *Complexity matrix*): every driver of
// a complexity axis as one row, read from and written to the SAME project field Step 1 uses — never a
// second copy. Points come from the scored result (`TierResult`), so the matrix can't disagree with the
// price. See `complexityAnswersFromProject` for the field → driver mapping this mirrors.
import type { StoredProject } from '@/src/lib/storage'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'

type P = Pick<StoredProject, 'sharedTrafficTypes' | 'interlocks' | 'rampRequired' | 'hasAgvExperience'
  | 'wmsRequired' | 'storageTrackingRequired' | 'barcodeScanningRequired'>
type ListField = 'sharedTrafficTypes' | 'interlocks'
type BoolField = 'rampRequired' | 'hasAgvExperience' | 'wmsRequired' | 'storageTrackingRequired' | 'barcodeScanningRequired'

/** A yes/no driver: ticked when it applies. */
export interface TickRow {
  kind: 'tick'
  /** The point-table key (`global-assumptions.json`). */
  key: string
  label: string
  answered: (p: P) => boolean
  /** Ticked = what the price scores now — an unanswered row shows how it is counted until answered. */
  on: (p: P) => boolean
  /** The project patch that answers this row. */
  set: (p: P, on: boolean) => Partial<StoredProject>
}
/** A banded driver typed as its number (the fact, not the band). */
export interface NumberRow { kind: 'number'; field: 'facilitySizeSqFt' | 'pickDropLocationCount'; label: string; unit: string; keys: string[] }
/** A driver decided elsewhere: shown with its points, not edited here. */
export interface ShownRow { kind: 'fleet' | 'load'; label: string; keys: string[] }
export type MatrixRow = TickRow | NumberRow | ShownRow

/** A list answer ('None' means "asked, none apply"): add or remove one value. Removing the last one
 *  leaves 'None' — unticking is an answer, never a blank. */
export function toggleIn(list: string[] | undefined, value: string, on: boolean): string[] {
  const rest = (list ?? []).filter(v => v !== value && v !== 'None')
  const next = on ? [...rest, value] : rest
  return next.length ? next : ['None']
}

const inList = (field: ListField, value: string, key: string, label: string): TickRow => ({
  kind: 'tick', key, label,
  answered: p => (p[field] ?? []).length > 0,
  on: p => (p[field] ?? []).includes(value),
  set: (p, on) => ({ [field]: toggleIn(p[field], value, on) }),
})
const yes = (field: BoolField, key: string, label: string): TickRow => ({
  kind: 'tick', key, label,
  answered: p => p[field] !== undefined,
  on: p => p[field] === true,
  set: (_, on) => ({ [field]: on }),
})

export const MATRIX_ROWS: Record<GateAxis, MatrixRow[]> = {
  integration: [
    inList('sharedTrafficTypes', 'Pedestrians', 'trafficPedestrian', 'Pedestrian traffic'),
    inList('sharedTrafficTypes', 'Manual forklifts', 'trafficForklift', 'Manual forklift traffic'),
    yes('rampRequired', 'ramps', 'Ramps on the route'),
    { kind: 'tick', key: 'noAgvExperience', label: 'New to AGVs / AMRs',
      answered: p => p.hasAgvExperience !== undefined,
      // Unanswered scores as "no experience" (complexityAnswersFromProject), so it shows ticked.
      on: p => p.hasAgvExperience !== true,
      set: (_, on) => ({ hasAgvExperience: !on }) },
    { kind: 'number', field: 'facilitySizeSqFt', label: 'Facility size', unit: 'sq ft',
      keys: ['sqftBand100kTo250k', 'sqftBand250kTo500k', 'sqftBand500kPlus'] },
    { kind: 'number', field: 'pickDropLocationCount', label: 'Pick/drop locations', unit: 'locations',
      keys: ['pickDropBand10to25', 'pickDropBand25to50', 'pickDropBand50plus'] },
    { kind: 'fleet', label: 'Fleet size', keys: ['fleetBand6to10', 'fleetBand11to20', 'fleetBand21plus'] },
    { kind: 'load', label: 'Custom load', keys: ['customLoad'] },
  ],
  software: [
    yes('wmsRequired', 'wmsIntegration', 'WMS integration'),
    yes('storageTrackingRequired', 'storageTracking', 'Storage tracking'),
    yes('barcodeScanningRequired', 'barcodeScanning', 'Barcode scanning'),
    inList('sharedTrafficTypes', 'Other AGVs', 'otherAgvTraffic', 'Other AGV traffic'),
    inList('interlocks', 'PLC Systems', 'automationInterface', 'Automation interface (PLC)'),
  ],
}

/** "Unticked = No": the patch answering every still-unanswered tick row of an axis as it shows — an
 *  unticked row No, a row ticked by its default Yes — so confirming never moves the score. Rows that
 *  share a field (the traffic types) are applied in turn, so each sees the one before. */
export function answerRestAsShown(axis: GateAxis, project: P): Partial<StoredProject> {
  let work: P = project, patch: Partial<StoredProject> = {}
  for (const r of MATRIX_ROWS[axis]) {
    if (r.kind !== 'tick' || r.answered(work)) continue
    const step = r.set(work, r.on(work))
    work = { ...work, ...step }; patch = { ...patch, ...step }
  }
  return patch
}

/** Any tick row of the axis still unanswered. */
export const hasUnanswered = (axis: GateAxis, project: P): boolean =>
  MATRIX_ROWS[axis].some(r => r.kind === 'tick' && !r.answered(project))

/** Any question of the axis still unanswered — a tick row or a typed number. What the status line
 *  offers a Configure button for. */
export const needsAnswers = (axis: GateAxis, project: P & Pick<StoredProject, 'facilitySizeSqFt' | 'pickDropLocationCount'>): boolean =>
  MATRIX_ROWS[axis].some(r => r.kind === 'tick' ? !r.answered(project) : r.kind === 'number' && project[r.field] == null)
