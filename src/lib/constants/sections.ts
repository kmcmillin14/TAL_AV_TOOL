import type { ProjectFormData } from '@/src/lib/validations/schemas'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'

// All 12 sections of the Step 1 intake form, in four tiers (owner, 2026-12-15): Part A vehicle
// qualification (feeds Compatibility) → Part B software & installation (Pricing's complexity score) →
// fleet sizing → proposal detail. The order here is the order they render on the
// page and in the SectionNav, and `num` is derived from it. `requiredFields` are the
// answers completeness counts. Part B sections carry an `axis` instead: their questions are the complexity list's own,
// so they can't drift. How much of a section is answered: `src/lib/completeness.ts`.

export type SectionTier = 'qualification' | 'complexity' | 'sizing' | 'proposal'

export const TIER_LABELS: Record<SectionTier, string> = {
  qualification: 'Part A · Vehicle qualification',
  complexity: 'Part B · Software & installation',
  sizing: 'Fleet sizing',
  proposal: 'Proposal details',
}

/** The main questions of a section; a list within it counts as one, answered by any of them. */
export type MainFields = ReadonlyArray<string | readonly string[]>

export interface SectionMeta {
  id: string                                // anchor id (e.g. 'section-01')
  num: string                               // display number ('01') — its position in the list
  label: string                             // full label
  short: string                             // short label for nav
  tier: SectionTier
  requiredFields: Array<keyof ProjectFormData>
  /** Fills the ring of a section without key questions (completeness.ts). */
  mainFields?: MainFields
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
    tier: 'qualification', requiredFields: ['maxLoadWeightLbs', 'typicalUnitType', 'loadLengthIn', 'loadWidthIn', 'loadHeightIn', 'palletEntryType'] },
  { id: 'section-02', label: 'How is it transferred?', short: 'Transfer',
    tier: 'qualification', requiredFields: ['transferType', 'palletStacking'] },
  // 'Environment & site' and the old Tier-2 'Site details' were merged 2026-09-14 to mirror the
  // customer questionnaire's 'General Site Info'.
  { id: 'section-03', label: 'General Site Info', short: 'Site',
    tier: 'qualification', requiredFields: ['outdoorRequired', 'temperatureEnvironment', 'rampRequired', 'networkReady'] },
  { id: 'section-04', label: 'Certifications', short: 'Certs',
    tier: 'qualification', requiredFields: [], mainFields: ['certifications'] },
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
    tier: 'sizing', requiredFields: [], mainFields: ['operatorsPerShift'] },
  // ── PROPOSAL DETAILS — feed no gate, fleet or price, so they start collapsed (2026-12-15) ──
  { id: 'section-10', label: 'Dealer & contact', short: 'Dealer',
    tier: 'proposal', requiredFields: [], mainFields: ['facilityLocation', 'bastianRep', 'proposalDate', 'oemDealer'], startCollapsed: true },
  { id: 'section-11', label: 'Timeline', short: 'Timeline',
    tier: 'proposal', requiredFields: [], mainFields: ['desiredInstallDate'], startCollapsed: true },
  { id: 'section-12', label: 'Project notes', short: 'Notes',
    tier: 'proposal', requiredFields: [], mainFields: ['projectNotes'], startCollapsed: true },
]

export const FORM_SECTIONS: ReadonlyArray<SectionMeta> =
  SECTION_DEFS.map((d, i) => ({ ...d, num: String(i + 1).padStart(2, '0') }))
