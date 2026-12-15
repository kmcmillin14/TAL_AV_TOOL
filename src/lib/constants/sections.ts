import type { ProjectFormData } from '@/src/lib/validations/schemas'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { axisStatus } from '@/src/lib/complexityMatrix'
import type { StoredProject } from '@/src/lib/storage'

// All 12 sections of the Step 1 intake form, in four tiers (owner, 2026-12-15): Part A vehicle
// qualification (feeds Compatibility) → Part B software & installation (Pricing's complexity score) →
// fleet sizing → proposal detail. The order here is the order they render on the
// page and in the SectionNav, and `num` is derived from it. `requiredFields` mirrors the visible
// markers ONE FOR ONE — red asterisks (fit check) plus the grey Sizing tags on the schedule — that is
// the contract. Part B sections carry an `axis` instead: their status is the complexity list's own
// (answered / unanswered), so it can't drift from the questions they render.

export type SectionTier = 'qualification' | 'complexity' | 'sizing' | 'proposal'

export const TIER_LABELS: Record<SectionTier, string> = {
  qualification: 'Part A · Vehicle qualification',
  complexity: 'Part B · Software & installation',
  sizing: 'Fleet sizing',
  proposal: 'Proposal details',
}

export interface SectionMeta {
  id: string                                // anchor id (e.g. 'section-01')
  num: string                               // display number ('01') — its position in the list
  label: string                             // full label
  short: string                             // short label for nav
  tier: SectionTier
  requiredFields: Array<keyof ProjectFormData>
  /** Part B: the complexity axis whose questions the section renders. */
  axis?: GateAxis
  /** The flow-row list (shared with Step 3): status from the flows array. */
  flows?: boolean
  /** Section starts collapsed in the form — only sections that feed no gate, fleet or price. */
  startCollapsed?: boolean
  /** Fields here are captured for the proposal but aren't matched in any Step 2
   *  qualification check or downstream calc yet (see roadmap MX1). */
  notMatched?: boolean
}

type SectionDef = Omit<SectionMeta, 'num'>

const SECTION_DEFS: SectionDef[] = [
  // ── Part A — VEHICLE QUALIFICATION ───────────────────────────────────────
  { id: 'section-01', label: 'What are you moving?', short: 'Load',
    tier: 'qualification', requiredFields: ['maxLoadWeightLbs', 'typicalUnitType', 'loadLengthIn', 'loadWidthIn', 'loadHeightIn', 'palletEntryType', 'palletStacking'] },
  { id: 'section-02', label: 'How is it transferred?', short: 'Transfer',
    tier: 'qualification', requiredFields: ['transferType'] },
  // 'Environment & site' and the old Tier-2 'Site details' were merged 2026-09-14 to mirror the
  // customer questionnaire's 'General Site Info'.
  { id: 'section-03', label: 'General Site Info', short: 'Site',
    tier: 'qualification', requiredFields: ['outdoorRequired', 'temperatureEnvironment', 'rampRequired'] },
  { id: 'section-04', label: 'Certifications', short: 'Certs',
    tier: 'qualification', requiredFields: [] },
  // ── Part B — SOFTWARE & INSTALLATION (the complexity questions, shared with Pricing) ──
  { id: 'section-05', label: 'Software', short: 'Software',
    tier: 'complexity', requiredFields: [], axis: 'software' },
  { id: 'section-06', label: 'Installation', short: 'Install',
    tier: 'complexity', requiredFields: [], axis: 'integration' },
  // ── FLEET SIZING ───────────────────────────────────────────────────────
  { id: 'section-07', label: 'Operating schedule', short: 'Schedule',
    tier: 'sizing', requiredFields: ['shiftsPerDay', 'hoursPerShift', 'operatingDaysPattern'] },
  { id: 'section-08', label: 'Throughput & distance', short: 'Throughput',
    tier: 'sizing', requiredFields: [], flows: true },
  { id: 'section-09', label: 'Labor', short: 'Labor',
    tier: 'sizing', requiredFields: [] },
  // ── PROPOSAL DETAILS — feed no gate, fleet or price, so they start collapsed (2026-12-15) ──
  { id: 'section-10', label: 'Dealer & contact', short: 'Dealer',
    tier: 'proposal', requiredFields: [], startCollapsed: true },
  { id: 'section-11', label: 'Timeline', short: 'Timeline',
    tier: 'proposal', requiredFields: [], startCollapsed: true },
  { id: 'section-12', label: 'Project notes', short: 'Notes',
    tier: 'proposal', requiredFields: [], startCollapsed: true },
]

export const FORM_SECTIONS: ReadonlyArray<SectionMeta> =
  SECTION_DEFS.map((d, i) => ({ ...d, num: String(i + 1).padStart(2, '0') }))

/** 'partial' replaced 'in-progress' (2026-10-03): a section with ANY required
 *  field unanswered is partial, never complete. Previously section 03 reported
 *  COMPLETE on one of six marked fields, because requiredFields listed only the
 *  one that drives a hard gate while the form showed six asterisks. */
export type SectionStatus = 'complete' | 'partial' | 'untouched' | 'optional'

/** Whether a field has an answer.
 *
 *  `false` counts: these are tri-state booleans where undefined means "never
 *  asked" and `false` is a deliberate "No" (no ramps, no WMS, indoor). Treating
 *  `false` as blank would leave sections 03 and 09 permanently short of
 *  complete no matter what the engineer answered.
 *
 *  Numbers still need to be > 0 — 0 is the app-wide unset sentinel for weights,
 *  counts and sizes. The two fields where 0 is a real answer (pickHeightFt /
 *  dropHeightFt, floor-to-floor) are deliberately not in any requiredFields
 *  list, because unset and "floor" are indistinguishable there. */
function isFilled(value: unknown): boolean {
  if (value == null) return false
  if (typeof value === 'boolean') return true
  if (typeof value === 'string') return value.trim().length > 0
  if (typeof value === 'number') return Number.isFinite(value) && value > 0
  if (Array.isArray(value)) return value.length > 0
  return Boolean(value)
}

/**
 * A section's status from current form values.
 *
 * 'optional' means the section genuinely marks nothing required — not that its
 * required fields happen to be blank. Anything short of every required field
 * answered is 'partial'; only all of them earns 'complete'.
 */
export function sectionStatus(meta: SectionMeta, values: Partial<ProjectFormData>): SectionStatus {
  // The flow-row list — complete once any flow has both a distance and a
  // throughput (keyof-based requiredFields can't express this).
  if (meta.flows) {
    const flows = values.flows ?? []
    if (flows.some(f => (f.distanceFt ?? 0) > 0 && (f.thruPerHr ?? 0) > 0)) return 'complete'
    if (flows.length > 0) return 'partial'
    return 'untouched'
  }
  // Part B — complete once every question is answered (follow-ups never count; see needsAnswers).
  if (meta.axis) return axisStatus(meta.axis, values as Partial<StoredProject>)
  if (meta.requiredFields.length === 0) return 'optional'
  const filled = meta.requiredFields.filter(f => isFilled(values[f])).length
  if (filled === meta.requiredFields.length) return 'complete'
  return filled === 0 ? 'untouched' : 'partial'
}
