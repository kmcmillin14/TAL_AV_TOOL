// How complete the intake answers are, as a % (spec: Step 1, *Completeness*). One list of key questions — the
// intake's required fields plus the complexity questions Pricing scores — counts in both the Intake panel and the
// customer questionnaire's, so the two can't disagree on what matters. Informational: nothing blocks. Pure.
import type { ProjectFormData } from '@/src/lib/validations/schemas'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { QUESTIONS, bindingFields } from '@/src/lib/complexityMatrix'
import { STACKABLE_UNIT_TYPES } from '@/src/lib/constants/enums'
import { FORM_SECTIONS, type SectionMeta } from '@/src/lib/constants/sections'
import { mirrorFirstLoad } from '@/src/lib/mirrorFirstLoad'

type Values = Partial<ProjectFormData>
export interface Progress { done: number; total: number }

/** 'optional' = the section holds no key question that applies, not that its answers are blank. */
export type SectionStatus = 'complete' | 'partial' | 'untouched' | 'optional'

const PART_A = new Set<string>(FORM_SECTIONS.flatMap(s => s.requiredFields))
/** An axis's Yes/No and number questions, less those Part A asks (stacking, ramps). Follow-ups never count. */
const axisFields = (axis: GateAxis): string[] => [...new Set(
  QUESTIONS[axis].filter(q => q.kind === 'yesno' || q.kind === 'number').flatMap(q => bindingFields(q.answer)),
)].filter(f => !PART_A.has(f))

const fieldsOf = (s: SectionMeta): string[] =>
  s.flows ? ['flows'] : s.axis ? axisFields(s.axis) : s.requiredFields
const KEY_FIELDS = new Set(FORM_SECTIONS.flatMap(fieldsOf))

/** `false` is a deliberate No, so it counts; 0 is the app-wide unset number. */
function isFilled(value: unknown): boolean {
  if (typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value) && value > 0
  if (typeof value === 'string') return value.trim().length > 0
  return Array.isArray(value) && value.length > 0
}

/** The pallet questions count until the load types rule them out. */
function applies(field: string, v: Values): boolean {
  if (field !== 'palletEntryType' && field !== 'palletStacking') return true
  const types = (v.loads?.length ? v.loads.map(l => l.unitType) : [v.typicalUnitType]).filter(Boolean) as string[]
  if (types.length === 0) return true
  if (field === 'palletEntryType') return types.includes('Standard Pallet')
  return types.some(t => STACKABLE_UNIT_TYPES.has(t)) || v.palletStacking === 'yes' || v.palletStacking === 'not_sure'
}

/** Progress over some fields; those that aren't key questions are ignored. `customer` = the questionnaire, where
 *  "Not sure" is an answer and overall averages stand in for a flow. In the app both still wait for the engineer. */
function progressOf(fields: Iterable<string>, values: Values, customer: boolean): Progress {
  const v = mirrorFirstLoad(values)
  const unsure = new Set(customer ? v.unsureAnswers : [])
  const p: Progress = { done: 0, total: 0 }
  for (const f of new Set(fields)) {
    if (!KEY_FIELDS.has(f) || !applies(f, v)) continue
    if (f === 'flows') {   // a distance and a rate, from the flow that is furthest along
      const flows = [...(v.flows ?? []), ...(customer ? [{ distanceFt: v.avgDistanceFt, thruPerHr: v.requiredThroughputPerHour }] : [])]
      p.total += 2
      p.done += Math.max(0, ...flows.map(x => Number(isFilled(x.distanceFt)) + Number(isFilled(x.thruPerHr))))
      continue
    }
    p.total++
    // A dotted field (`pricingAnswers.brownfield`) is one stored answer.
    const value = f.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], v)
    // The questionnaire asks the interlocks as "PLC communication?".
    const isUnsure = unsure.has(f === 'interlocks' ? 'plcRequired' : f)
    if (isUnsure || (isFilled(value) && (customer || value !== 'not_sure'))) p.done++
  }
  return p
}

/** One intake section, and all of them (a question two sections share counts once). */
export const sectionProgress = (s: SectionMeta, v: Values): Progress => progressOf(fieldsOf(s), v, false)
export const intakeProgress = (v: Values): Progress => progressOf(KEY_FIELDS, v, false)
/** The questionnaire's: the key questions among the fields a section holds, or among all of them. */
export const questionnaireProgress = (fields: Iterable<string>, v: Values): Progress => progressOf(fields, v, true)

/** Whole %; 100 only once everything is answered. */
export const percentOf = ({ done, total }: Progress): number =>
  total === 0 ? 0 : done === total ? 100 : Math.min(99, Math.round((done / total) * 100))

export function sectionStatus(s: SectionMeta, v: Values): SectionStatus {
  const { done, total } = sectionProgress(s, v)
  return total === 0 ? 'optional' : done === total ? 'complete' : done > 0 ? 'partial' : 'untouched'
}
