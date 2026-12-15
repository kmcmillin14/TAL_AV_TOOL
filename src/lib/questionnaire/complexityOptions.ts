// The customer questionnaire's option lists for complexity answers, read from the ONE question list
// (content/pricing/complexity-questions.json via complexityMatrix) so they can't drift from the intake
// and Pricing. Labels and values only — no points reach the customer.
import type { CxBinding } from '@/src/calc/complexityInputs'
import { asList, QUESTIONS } from '@/src/lib/complexityMatrix'

export type StoredOption = { value: string; label: string }

/** pricingAnswers key → the options of the question or follow-up stored under it. */
const BY_KEY = new Map<string, StoredOption[]>()
for (const q of [...QUESTIONS.software, ...QUESTIONS.integration]) {
  for (const { answer, options } of [{ answer: q.answer, options: q.options ?? [] }, ...(q.followUps ?? [])]) {
    const key = (answer as CxBinding | undefined)?.store
    if (typeof key === 'string' && !BY_KEY.has(key)) BY_KEY.set(key, options.map(({ value, label }) => ({ value, label })))
  }
}

/** The options of the question or follow-up whose answer is stored under `key` in pricingAnswers. */
export function storedOptions(key: string): StoredOption[] {
  const opts = BY_KEY.get(key)
  if (!opts) throw new Error(`complexity-questions.json has no question stored as "${key}"`)
  return opts
}

/** A stored answer in its option labels (Yes/No for a stored Yes/No), '—' when unanswered. */
export function storedLabels(key: string, v: unknown): string {
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  const list = asList(v)
  return list.length ? list.map(x => storedOptions(key).find(o => o.value === x)?.label ?? x).join(' · ') : '—'
}

/** The shared-traffic types that open a follow-up, and where it is stored — one table for the form
 *  and the PDF. */
export const TRAFFIC_FOLLOWUPS = [
  { type: 'Pedestrians', key: 'pedestrianLevel', label: 'How much pedestrian traffic?' },
  { type: 'Manual forklifts', key: 'forkliftMeet', label: 'Where do forklifts and the vehicles meet?' },
  { type: 'Other AGVs', key: 'agvSharing', label: 'How do the AGV fleets share the site?' },
] as const
