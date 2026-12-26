// How complete the intake answers are, as a % (spec: Step 1, *Completeness*). One list of key questions — the
// intake's required fields plus the complexity questions Pricing scores — counts in both the Intake panel and the
// customer questionnaire's, so the two can't disagree on what matters. Informational: nothing blocks. Pure.
import type { ProjectFormData } from '@/src/lib/validations/schemas'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { QUESTIONS, bindingFields } from '@/src/lib/complexityMatrix'
import { valueAt } from '@/src/lib/answerSources'
import { FORM_SECTIONS, type MainFields, type SectionMeta } from '@/src/lib/constants/sections'
import { asksStacking, LOAD_FIELDS, loadTypesOf } from '@/src/lib/mirrorFirstLoad'

type Values = Partial<ProjectFormData>
export interface Progress { done: number; total: number }

/** 'optional' = the section holds no key question that applies, not that its answers are blank. */
export type SectionStatus = 'complete' | 'partial' | 'untouched' | 'optional'

const ASKED = new Set<string>(FORM_SECTIONS.flatMap(s => s.requiredFields))
/** An axis's Yes/No and number questions, less those another section asks (stacking, ramps, Wi-Fi). Follow-ups never count. */
const axisFields = (axis: GateAxis): string[] =>
  QUESTIONS[axis].filter(q => q.kind === 'yesno' || q.kind === 'number').flatMap(q => bindingFields(q.answer)).filter(f => !ASKED.has(f))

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

/** Pallet entry counts until the load types rule it out; stacking only where it is asked. */
function applies(field: string, v: Values): boolean {
  if (field === 'palletStacking') return asksStacking(v)
  if (field !== 'palletEntryType') return true
  const types = loadTypesOf(v)
  return types.length === 0 || types.includes('Standard Pallet')
}

/** A load answer is asked once per row: done when every row has it. Without rows, the older single-load field counts. */
const loadsHave = (field: string, v: Values): boolean | null =>
  field in LOAD_FIELDS && v.loads?.length ? v.loads.every(l => isFilled(l[LOAD_FIELDS[field as keyof typeof LOAD_FIELDS]])) : null

/** Progress over some fields; those that aren't key questions are ignored. `customer` = the questionnaire, where
 *  "Not sure" is an answer and overall averages stand in for a flow. In the app both still wait for the engineer. */
function progressOf(fields: Iterable<string>, v: Values, customer: boolean): Progress {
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
    const value = valueAt(v, f)
    // The questionnaire asks the interlocks as "PLC communication?".
    const isUnsure = unsure.has(f === 'interlocks' ? 'plcRequired' : f)
    if (isUnsure || ((loadsHave(f, v) ?? isFilled(value)) && (customer || value !== 'not_sure'))) p.done++
  }
  return p
}

/** One intake section, and all of them (a question two sections share counts once). */
export const sectionProgress = (s: SectionMeta, v: Values): Progress => progressOf(fieldsOf(s), v, false)
export const intakeProgress = (v: Values): Progress => progressOf(KEY_FIELDS, v, false)
/** The questionnaire's: the key questions among the fields a section holds, or among all of them. */
export const questionnaireProgress = (fields: Iterable<string>, v: Values): Progress => progressOf(fields, v, true)

/** A section's ring: its key questions, or for a section without any, its `mainFields`. Those fill the ring only, not the
 *  overall %, which stays with what decides the fit, the fleet or the price. */
export function ringProgress(key: Progress, v: Values, mainFields: MainFields = []): Progress {
  if (key.total > 0) return key
  const has = (f: string) => isFilled(valueAt(v, f)) || !!v.unsureAnswers?.includes(f)
  return { done: mainFields.filter(m => (typeof m === 'string' ? has(m) : m.some(has))).length, total: mainFields.length }
}

/** Whole %; 100 only once everything is answered. */
export const percentOf = ({ done, total }: Progress): number =>
  total === 0 ? 0 : done === total ? 100 : Math.min(99, Math.round((done / total) * 100))

export function sectionStatus(s: SectionMeta, v: Values): SectionStatus {
  const { done, total } = sectionProgress(s, v)
  return total === 0 ? 'optional' : done === total ? 'complete' : done > 0 ? 'partial' : 'untouched'
}
