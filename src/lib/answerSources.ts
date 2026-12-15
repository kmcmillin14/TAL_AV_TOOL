// The complexity fields (the answer bindings of complexity-questions.json) and where each answer came
// from — the questionnaire import, the intake, or Pricing (spec: Step 05, *Source on every row*).
// Pure: no React, no storage. `project.answerSources` is keyed by field; a stored answer is
// `pricingAnswers.<key>`.
import type { CxQuestion } from '@/src/calc/complexityInputs'
import { QUESTIONS, questionFields } from './complexityMatrix'
import type { StoredProject } from './storage'

export type AnswerSource = 'questionnaire' | 'intake' | 'pricing'
type P = Partial<StoredProject>

const STORE = 'pricingAnswers.'

const fieldsOf = (qs: CxQuestion[]) => [...new Set(qs.flatMap(questionFields))]

/** Fields the Software and Installation (Professional services) scores read. */
export const COMPLEXITY_FIELDS = {
  software: fieldsOf(QUESTIONS.software),
  installation: fieldsOf(QUESTIONS.integration),
} as const
export const ALL_COMPLEXITY_FIELDS: readonly string[] = [...new Set([...COMPLEXITY_FIELDS.software, ...COMPLEXITY_FIELDS.installation])]

/** A field's value, `pricingAnswers.<key>` included. */
export const valueAt = (p: P, f: string): unknown =>
  f.startsWith(STORE) ? p.pricingAnswers?.[f.slice(STORE.length)] : (p as Record<string, unknown>)[f]
const hasAnswer = (v: unknown) => v != null && v !== '' && !(Array.isArray(v) && v.length === 0)
const same = (a: unknown, b: unknown) =>
  a === b || (typeof a === 'object' || typeof b === 'object' ? JSON.stringify(a ?? null) === JSON.stringify(b ?? null) : (a ?? null) === (b ?? null))

/** A Yes/No that reads one value of a shared list (`inList` — e.g. *Pedestrian traffic* is
 *  'Pedestrians' in sharedTrafficTypes) is sourced by `field=value`, so answering one traffic question
 *  doesn't re-credit its siblings on the same list. */
const elementKey = (q: CxQuestion): string | undefined =>
  typeof q.answer?.inList === 'string' ? `${q.answer.inList}=${q.answer.value}` : undefined
const ELEMENT_KEYS = [...QUESTIONS.software, ...QUESTIONS.integration].map(elementKey).filter((k): k is string => !!k)

/** `patch` with `answerSources` updated: every complexity field it changes is marked `source` (or
 *  unmarked when cleared), and every shared-list value it adds or removes. Unchanged when it changes none. */
export function withSource<T extends P>(prev: P, patch: T, source: AnswerSource): T {
  const next = { ...prev, ...patch }
  const sources = { ...(prev.answerSources ?? {}) }
  let changed = false
  for (const f of ALL_COMPLEXITY_FIELDS) {
    const was = valueAt(prev, f), v = valueAt(next, f)
    if (same(was, v)) continue
    changed = true
    if (hasAnswer(v)) sources[f] = source
    else delete sources[f]
    if (Array.isArray(was) || Array.isArray(v)) {
      const a = new Set(Array.isArray(was) ? was as string[] : []), b = new Set(Array.isArray(v) ? v as string[] : [])
      for (const e of [...a, ...b]) if (a.has(e) !== b.has(e)) sources[`${f}=${e}`] = source
    }
  }
  return changed ? { ...patch, answerSources: sources } : patch
}

/** Every complexity answer a project carries, marked as coming from the questionnaire — each shared-list
 *  value the questions read included, whether ticked (Yes) or not (No). */
export function questionnaireSources(p: P): Record<string, AnswerSource> {
  const answered = ALL_COMPLEXITY_FIELDS.filter(f => hasAnswer(valueAt(p, f)))
  const elements = ELEMENT_KEYS.filter(k => answered.includes(k.slice(0, k.indexOf('='))))
  return Object.fromEntries([...answered, ...elements].map(f => [f, 'questionnaire' as const]))
}

/** Where a question's answer came from: Pricing if any of its fields was answered there, else the
 *  intake, else the questionnaire; undefined when none of its fields carries a source. A shared-list
 *  question reads its own value's source first. */
export function questionSource(q: CxQuestion, p: P): AnswerSource | undefined {
  const src = p.answerSources ?? {}
  const own = elementKey(q)
  const fields = questionFields(q).map(f => own && f === q.answer?.inList && src[own] ? own : f)
  const marks = new Set(fields.map(f => src[f]))
  return (['pricing', 'intake', 'questionnaire'] as const).find(s => marks.has(s))
}
