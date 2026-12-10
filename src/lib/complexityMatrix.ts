// The complexity questions on Pricing (spec: Step 05 — Pricing, *Configure rows*), read from
// content/pricing/complexity-questions.json. Each answer binding names the project field the answer
// lives in — the SAME field Step 1 uses where Step 1 asks it, never a second copy; answers with no
// Step 1 field live in `project.pricingAnswers`. This module is the only reader/writer of those
// bindings: the price (complexityAnswersFromProject → buildTriggers) and the configure card both go
// through it, so the card can't disagree with the price.
import { pointTable, type ComplexityAnswers, type CxBinding, type CxFollowUp, type CxQuestion } from '@/src/calc/complexityInputs'
import type { TierPointTable } from '@/src/calc/scoreTier'
import { COMPLEXITY_QUESTIONS, PRICING_ASSUMPTIONS } from '@/src/lib/pricingContent'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import type { StoredProject } from '@/src/lib/storage'

type P = Partial<StoredProject>
type Patch = Partial<StoredProject>

export const QUESTIONS: Record<GateAxis, CxQuestion[]> = {
  software: COMPLEXITY_QUESTIONS.software as CxQuestion[],
  integration: COMPLEXITY_QUESTIONS.integration as CxQuestion[],
}

/** What each section scores against: the question list's points, the assumptions file's cut-offs. */
export const SCORING: Record<GateAxis, TierPointTable> = {
  software: { points: pointTable(QUESTIONS.software), thresholds: PRICING_ASSUMPTIONS.softwareScoring.thresholds },
  integration: { points: pointTable(QUESTIONS.integration), thresholds: PRICING_ASSUMPTIONS.integrationScoring.thresholds },
}

/** A list answer ('None' means "asked, none apply"): add or remove one value. Removing the last one
 *  leaves 'None' — unticking is an answer, never a blank. */
export function toggleIn(list: string[] | undefined, value: string, on: boolean): string[] {
  const rest = (list ?? []).filter(v => v !== value && v !== 'None')
  const next = on ? [...rest, value] : rest
  return next.length ? next : ['None']
}

// ── bindings ────────────────────────────────────────────────────────────────
const field = (p: P, f: unknown) => (p as Record<string, unknown>)[f as string]
const list = (p: P, f: unknown) => (field(p, f) as string[] | undefined) ?? []
const stored = (p: P, k: unknown) => p.pricingAnswers?.[k as string]
const store = (p: P, k: unknown, v: string | string[] | boolean | undefined): Patch => {
  const next = { ...(p.pricingAnswers ?? {}) }
  if (v === undefined || (Array.isArray(v) && v.length === 0)) delete next[k as string]
  else next[k as string] = v
  return { pricingAnswers: next }
}
const asList = (v: unknown): string[] => Array.isArray(v) ? v : typeof v === 'string' ? [v] : []

/** A Yes/No question's answer. */
export function isAnswered(q: CxQuestion, p: P): boolean {
  const b = q.answer ?? {}
  if ('inList' in b) return list(p, b.inList).length > 0
  if ('store' in b) return stored(p, b.store) !== undefined
  const f = b.bool ?? b.not ?? b.enumYes
  return f !== undefined && field(p, f) !== undefined
}

/** Yes — what the price scores now. An unanswered question shows how it is counted until answered. */
export function isOn(q: CxQuestion, p: P): boolean {
  const b = q.answer ?? {}
  if (!isAnswered(q, p)) return q.unansweredCounts === true
  if ('inList' in b) return list(p, b.inList).includes(b.value as string)
  if ('store' in b) return stored(p, b.store) === true
  if ('not' in b) return field(p, b.not) === false
  if ('enumYes' in b) return field(p, b.enumYes) === 'yes'
  return field(p, b.bool) === true
}

/** The patch that answers a Yes/No question. */
export function setOn(q: CxQuestion, p: P, on: boolean): Patch {
  const b = q.answer ?? {}
  if ('inList' in b) return { [b.inList as string]: toggleIn(list(p, b.inList), b.value as string, on) }
  if ('store' in b) return store(p, b.store, on)
  if ('not' in b) return { [b.not as string]: !on }
  if ('enumYes' in b) return { [b.enumYes as string]: on ? 'yes' : 'no' }
  return { [b.bool as string]: on }
}

/** Picks the project's own Step 1 fields hold for a choose-any binding — shown ticked and fixed here. */
export function fixedPicks(b: CxBinding, p: P): string[] {
  return 'union' in b ? (b.union as string[]).map(f => field(p, f)).filter((v): v is string => typeof v === 'string' && v !== '') : []
}

/** The options picked for a follow-up (or a choose-any question). */
export function picksOf(b: CxBinding, p: P, options: Array<{ value: string }>): string[] {
  if ('enum' in b) { const v = field(p, b.enum); return typeof v === 'string' ? [v] : [] }
  if ('list' in b) return list(p, b.list)
  if ('atLeast' in b) {
    const n = Number(field(p, b.atLeast) ?? 0)
    if (!(n > 0)) return []
    const hit = [...options].sort((x, y) => Number(y.value) - Number(x.value)).find(o => n >= Number(o.value))
    return hit ? [hit.value] : []
  }
  const own = asList(stored(p, b.store))
  return [...new Set([...fixedPicks(b, p), ...own])]
}

/** The patch that sets a follow-up's (or choose-any question's) picks. Fixed Step 1 picks and values
 *  outside the option list (e.g. 'PLC Systems' on the interlocks list) are kept. */
export function setPicks(b: CxBinding, p: P, options: Array<{ value: string }>, pick: 'one' | 'any', values: string[]): Patch {
  if ('enum' in b) return { [b.enum as string]: values[0] }
  if ('list' in b) {
    const own = new Set(options.map(o => o.value))
    const next = [...list(p, b.list).filter(v => !own.has(v) && v !== 'None'), ...values]
    return { [b.list as string]: next.length ? next : ['None'] }
  }
  const fixed = new Set(fixedPicks(b, p))
  const own = values.filter(v => !fixed.has(v))
  return store(p, b.store, pick === 'one' ? own[0] : own)
}

/** Every question's answer, resolved for the price. */
export function complexityAnswersFromProject(project: P): ComplexityAnswers {
  const out: ComplexityAnswers = {}
  for (const q of [...QUESTIONS.software, ...QUESTIONS.integration]) {
    const picks: Record<string, string[]> = {}
    if (q.kind === 'any' && q.answer) picks[''] = picksOf(q.answer, project, q.options ?? [])
    for (const fu of q.followUps ?? []) picks[fu.id] = picksOf(fu.answer, project, fu.options)
    const num = q.kind === 'number' ? field(project, q.answer?.number) : null
    out[q.id] = {
      on: q.kind === 'yesno' || q.kind === 'load' ? isOn(q, project) : false,
      picks,
      value: typeof num === 'number' ? num : null,
    }
  }
  return out
}

/** The questions asked as Yes/No on the card (the load question is decided on Step 1). */
const asked = (axis: GateAxis) => QUESTIONS[axis].filter(q => q.kind === 'yesno')

/** "Unticked = No": the patch answering every still-unanswered Yes/No of a section as it shows —
 *  an unticked one No, one ticked by its default Yes — so confirming never moves the score. Questions
 *  that share a field (the traffic types) are applied in turn, so each sees the one before. */
export function answerRestAsShown(axis: GateAxis, project: P): Patch {
  let work: P = project, patch: Patch = {}
  for (const q of asked(axis)) {
    if (isAnswered(q, work)) continue
    const step = setOn(q, work, isOn(q, work))
    work = { ...work, ...step }; patch = { ...patch, ...step }
  }
  return patch
}

/** Any Yes/No of the section still unanswered. */
export const hasUnanswered = (axis: GateAxis, project: P): boolean => asked(axis).some(q => !isAnswered(q, project))

/** Any question of the section still unanswered — a Yes/No or a typed number. What the status line
 *  offers a Configure button for. Follow-ups never count: unanswered, a question keeps its Yes points. */
export const needsAnswers = (axis: GateAxis, project: P): boolean =>
  hasUnanswered(axis, project) || QUESTIONS[axis].some(q => q.kind === 'number' && field(project, q.answer?.number) == null)

export type { CxFollowUp, CxQuestion }
