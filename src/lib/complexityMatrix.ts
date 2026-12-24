// The complexity questions on Pricing (spec: Step 05 — Pricing, *Configure rows*), read from
// content/pricing/complexity-questions.json. Each answer binding names the project field the answer
// lives in — the SAME field Step 1 uses where Step 1 asks it, never a second copy; answers with no
// Step 1 field live in `project.pricingAnswers`. This module is the only reader/writer of those
// bindings: the price (complexityAnswersFromProject → buildTriggers) and the configure card both go
// through it, so the card can't disagree with the price.
import { pointTable, buildTriggers, bandFor, type ComplexityAnswers, type CxBinding, type CxFollowUp, type CxQuestion } from '@/src/calc/complexityInputs'
import { COMPLEXITY_QUESTIONS } from '@/src/lib/complexityQuestions'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import type { StoredProject } from '@/src/lib/storage'

type P = Partial<StoredProject>
type Patch = Partial<StoredProject>

export const QUESTIONS: Record<GateAxis, CxQuestion[]> = {
  software: COMPLEXITY_QUESTIONS.software as CxQuestion[],
  integration: COMPLEXITY_QUESTIONS.integration as CxQuestion[],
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
const list = (p: P, f: unknown) =>
  // The load types are the load rows' own; the stored list is the questionnaire's copy.
  (f === 'unitLoadTypes' && p.loads?.length ? p.loads.map(l => l.unitType).filter(Boolean) : field(p, f) as string[] | undefined) ?? []
const stored = (p: P, k: unknown) => p.pricingAnswers?.[k as string]
const store = (p: P, k: unknown, v: string | string[] | boolean | undefined): Patch => {
  const next = { ...(p.pricingAnswers ?? {}) }
  if (v === undefined || (Array.isArray(v) && v.length === 0)) delete next[k as string]
  else next[k as string] = v
  return { pricingAnswers: next }
}
/** A stored answer (one pick or several) as a list. */
export const asList = (v: unknown): string[] => Array.isArray(v) ? v : typeof v === 'string' ? [v] : []

/** Every question is asked in the positive ("Wi-Fi available on the route?"); `scoresWhen: "no"` marks
 *  the ones where the No answer is the one that adds work. */
const scoresOnNo = (q: CxQuestion) => q.scoresWhen === 'no'

/** A Yes/No question's answer as asked — undefined until answered. */
export function answerOf(q: CxQuestion, p: P): boolean | undefined {
  const b = q.answer ?? {}
  if ('inList' in b) { const l = list(p, b.inList); return l.length ? l.includes(b.value as string) : undefined }
  if ('store' in b) { const v = stored(p, b.store); return typeof v === 'boolean' ? v : undefined }
  if ('enumYes' in b) { const v = field(p, b.enumYes); return v === 'yes' ? true : v === 'no' ? false : undefined }   // "Not sure" is not a No
  const v = field(p, b.bool); return typeof v === 'boolean' ? v : undefined
}

export const isAnswered = (q: CxQuestion, p: P): boolean => answerOf(q, p) !== undefined

/** The question scores: what the price counts now. Unanswered, it never does. */
export function isOn(q: CxQuestion, p: P): boolean {
  const a = answerOf(q, p)
  if (a === undefined) return false
  return scoresOnNo(q) ? !a : a
}

/** How an answer — or an unanswered question, as the price counts it — reads as asked. */
export const shownAnswer = (q: CxQuestion, p: P): boolean => answerOf(q, p) ?? scoresOnNo(q)

/** The patch that answers a Yes/No question as asked. */
export function setAnswer(q: CxQuestion, p: P, yes: boolean): Patch {
  const b = q.answer ?? {}
  if ('inList' in b) return { [b.inList as string]: toggleIn(list(p, b.inList), b.value as string, yes) }
  if ('store' in b) return store(p, b.store, yes)
  if ('enumYes' in b) return { [b.enumYes as string]: yes ? 'yes' : 'no' }
  return { [b.bool as string]: yes }
}

/** The patch that makes a question score (`on`) or not. */
export const setOn = (q: CxQuestion, p: P, on: boolean): Patch => setAnswer(q, p, scoresOnNo(q) ? !on : on)

/** Picks the project's own Step 1 fields hold for a choose-any binding — shown ticked and fixed here.
 *  The union fields are pick-up / drop-off fields, so they are read from every set (extraTransfers too). */
export function fixedPicks(b: CxBinding, p: P): string[] {
  if (!('union' in b)) return []
  const sets = [p, ...(p.extraTransfers ?? [])]
  const picks = sets.flatMap(src => (b.union as string[]).map(f => field(src as P, f)))
  return [...new Set(picks.filter((v): v is string => typeof v === 'string' && v !== ''))]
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
    const step = setAnswer(q, work, shownAnswer(q, work))
    work = { ...work, ...step }; patch = { ...patch, ...step }
  }
  return patch
}

/** Any Yes/No of the section still unanswered. */
export const hasUnanswered = (axis: GateAxis, project: P): boolean => asked(axis).some(q => !isAnswered(q, project))

/** Nothing to show a tier for yet: no question of the section answered, and no points from the project itself. */
export const notStarted = (axis: GateAxis, project: P, score: number): boolean =>
  score === 0 && !project.romTierOverrides?.[axis] && !QUESTIONS[axis].some(q =>
    q.kind === 'yesno' ? isAnswered(q, project)
      : q.kind === 'number' ? field(project, q.answer?.number) != null
        : q.kind === 'any' && picksOf(q.answer ?? {}, project, q.options ?? []).length > 0)

/** Any question of the section still unanswered — a Yes/No or a typed number. What the status line
 *  offers a Configure button for. Follow-ups never count: unanswered, a question keeps its Yes points. */
export const needsAnswers = (axis: GateAxis, project: P): boolean =>
  hasUnanswered(axis, project) || QUESTIONS[axis].some(q => q.kind === 'number' && field(project, q.answer?.number) == null)

/** The project fields one answer binding reads (a choose-any `union` reads its fixed fields too); a
 *  stored answer is `pricingAnswers.<key>`. The one place, beside the readers above, that knows every
 *  binding kind. */
export function bindingFields(b: CxBinding | undefined): string[] {
  if (!b) return []
  const out: string[] = []
  for (const k of ['bool', 'enum', 'list', 'inList', 'number', 'enumYes', 'atLeast'] as const) {
    if (typeof b[k] === 'string') out.push(b[k] as string)
  }
  if (Array.isArray(b.union)) out.push(...(b.union as string[]))
  if (typeof b.store === 'string') out.push(`pricingAnswers.${b.store}`)
  return out
}

/** Every field a question (and its follow-ups) reads. */
export const questionFields = (q: CxQuestion): string[] =>
  [...bindingFields(q.answer), ...(q.followUps ?? []).flatMap(f => bindingFields(f.answer))]

/** A section's progress over its questions: complete when nothing is left to answer (needsAnswers),
 *  partial once any question — Yes/No, number or choose-any — has an answer. */
export function axisStatus(axis: GateAxis, project: P): 'complete' | 'partial' | 'untouched' {
  if (!needsAnswers(axis, project)) return 'complete'
  const touched = QUESTIONS[axis].some(q =>
    q.kind === 'yesno' ? isAnswered(q, project)
      : q.kind === 'number' ? field(project, q.answer?.number) != null
        : q.kind === 'any' && picksOf(q.answer ?? {}, project, q.options ?? []).length > 0)
  return touched ? 'partial' : 'untouched'
}

/** What one question did to the price, in customer words: it adds work, it was answered and adds
 *  nothing, or it still needs an answer. */
export type CxOutcome = 'adds' | 'none' | 'confirm'
/** `points` = what the answer adds to the section's score (0 unless it adds). */
export interface CxReviewRow { id: string; label: string; answer: string; outcome: CxOutcome; points: number }

/** Every question of a section with its answer and outcome — the deck's *What shapes the project*
 *  slide, in the question list's order (the slide sorts them). Unanswered = confirm, even when a default
 *  already counts. */
export function reviewQuestions(axis: GateAxis, project: P, totalFleetSize: number): CxReviewRow[] {
  const answers = complexityAnswersFromProject(project)
  const triggers = buildTriggers(QUESTIONS[axis], answers, totalFleetSize)
  // Only keys worth points count — a 0-point band (e.g. under 50K sq ft) is answered, not adding.
  const worth = pointTable(QUESTIONS[axis])
  const hit = Object.keys(triggers).filter(k => (worth[k] ?? 0) > 0)
  return QUESTIONS[axis].map(q => {
    const a = answers[q.id]
    let answer = ''
    let answered: boolean
    if (q.kind === 'number' || q.kind === 'fleet') {
      const v = q.kind === 'fleet' ? (totalFleetSize > 0 ? totalFleetSize : null) : a.value
      answered = v != null
      answer = v == null ? '' : bandFor(q.bands, v)?.label ?? `${v.toLocaleString()}${q.unit ? ` ${q.unit}` : ''}`
    } else if (q.kind === 'any') {
      const picks = a.picks[''] ?? []
      answered = picks.length > 0
      const labels = (q.options ?? []).filter(o => picks.includes(o.value)).map(o => o.label)
      answer = labels.length ? labels.join(', ') : answered ? 'None' : ''
    } else {
      const v = answerOf(q, project)
      answered = v !== undefined
      answer = v === undefined ? '' : v ? 'Yes' : 'No'
    }
    const mine = hit.filter(k => k === q.id || k.startsWith(`${q.id}.`) || (q.bands ?? []).some(b => b.key === k))
    const points = mine.reduce((s, k) => s + worth[k], 0)
    return { id: q.id, label: q.label, answer, outcome: !answered ? 'confirm' : mine.length ? 'adds' : 'none', points }
  })
}

export type { CxFollowUp, CxQuestion }

/** A typed count (locations, square feet) as stored: whole, never negative; null when the box holds no number. */
export function wholeCount(raw: string): number | null {
  const n = raw.trim() === '' ? NaN : Math.round(Number(raw))
  return Number.isFinite(n) ? Math.max(0, n) : null
}
