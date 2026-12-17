// src/calc/complexityInputs.ts — scores the complexity question list
// (src/content/pricing/complexity-questions.json) into the trigger dictionary
// scoreTier() consumes, and derives the point table it scores against.
// PURE. No React, no fetch, no localStorage, no fs — the question list and the
// resolved answers are passed in; reading them off a project is src/lib's job
// (complexityAnswersFromProject in src/lib/complexityMatrix.ts).
//
// Owner decisions carried over: no door/elevator COUNTS ("no doors") and no
// multi-site scoring ("no site count") — equipment the fleet waits on is asked
// as types only.
//
// Unanswered inputs: an unanswered question resolves to `on: false` (unless it
// is marked `unansweredCounts`), which scores like "this site is simple" — the
// under-quoting direction. Scoring can't tell the difference, so the caller
// surfaces it: `pricingInputConfidence` / `pricingGate`
// (src/lib/romComplexityFromProject.ts) widen or withhold the price. An
// unanswered FOLLOW-UP is harmless by construction: the question keeps its Yes
// points until a follow-up replaces or adds to them.

export type CxFlag = 'review' | 'unavailable'

export interface CxOption {
  value: string
  label: string
  /** Absent = picking it leaves the score as it is (a flag-only option). */
  points?: number
  flag?: CxFlag
}

/** Where an answer lives on the project — interpreted by src/lib, opaque here. */
export type CxBinding = Record<string, unknown>

export interface CxFollowUp {
  id: string
  label: string
  pick: 'one' | 'any'
  /** replace = the picked option's points stand in for the Yes points; add = on top of them. */
  scores: 'replace' | 'add'
  /** Shows a Step 1 answer; not asked again here. */
  readonly?: boolean
  answer: CxBinding
  options: CxOption[]
}

export interface CxBand { min: number; key: string; label: string; points: number }

export interface CxQuestion {
  id: string
  label: string
  /** yesno = Yes/No with follow-ups · any = choose any options · number = a typed count, banded ·
   *  fleet = the sized fleet, banded · load = decided by Step 1's load types, shown here. */
  kind: 'yesno' | 'any' | 'number' | 'fleet' | 'load'
  /** A choose-any question with `pick: 'one'` takes a single option (e.g. install window: the
   *  windows overlap, so they don't add). Only the heaviest pick scores. */
  pick?: 'one' | 'any'
  answer?: CxBinding
  points?: number
  flag?: CxFlag
  /** Questions are asked in the positive; 'no' = the No answer is the one that scores
   *  (e.g. "Wi-Fi available on the route?" — No adds work). */
  scoresWhen?: 'yes' | 'no'
  /** Unanswered, the question scores (e.g. AGV experience — assume none until told). */
  unansweredCounts?: boolean
  unit?: string
  bands?: CxBand[]
  options?: CxOption[]
  followUps?: CxFollowUp[]
}

/** One question's answer, resolved off the project. `picks` is keyed by follow-up id; a choose-any
 *  question keeps its picks under `''`. */
export interface CxAnswer { on: boolean; picks: Record<string, string[]>; value: number | null }
export type ComplexityAnswers = Record<string, CxAnswer>

const NONE: CxAnswer = { on: false, picks: {}, value: null }

/** The point key of an option: `question.option` or `question.followUp.option`. */
export const optionKey = (q: CxQuestion, fu: CxFollowUp | null, o: CxOption) =>
  fu ? `${q.id}.${fu.id}.${o.value}` : `${q.id}.${o.value}`

const picked = (options: CxOption[], values: string[] | undefined) =>
  options.filter(o => (values ?? []).includes(o.value))

/** The band a value lands in — the highest whose minimum it meets — or none. */
export function bandFor(bands: CxBand[] | undefined, value: number | null): CxBand | undefined {
  if (value == null) return undefined
  return [...(bands ?? [])].sort((a, b) => b.min - a.min).find(b => value >= b.min)
}

/** Every point key the list can trigger, with its points. */
export function pointTable(questions: CxQuestion[]): Record<string, number> {
  const t: Record<string, number> = {}
  for (const q of questions) {
    if (q.points != null) t[q.id] = q.points
    for (const b of q.bands ?? []) t[b.key] = b.points
    for (const o of q.options ?? []) if (o.points != null) t[optionKey(q, null, o)] = o.points
    for (const fu of q.followUps ?? []) for (const o of fu.options) if (o.points != null) t[optionKey(q, fu, o)] = o.points
  }
  return t
}

/** The point keys an answered project triggers. `totalFleetSize` is the WHOLE program's fleet
 *  (FleetSummary.totalFleetSold): a 4+6+5 split across three chassis is one 15-unit install. */
export function buildTriggers(questions: CxQuestion[], answers: ComplexityAnswers, totalFleetSize: number): Record<string, boolean> {
  const t: Record<string, boolean> = {}
  for (const q of questions) {
    const a = answers[q.id] ?? NONE
    if (q.kind === 'number' || q.kind === 'fleet') {
      const b = bandFor(q.bands, q.kind === 'fleet' ? totalFleetSize : a.value)
      if (b) t[b.key] = true
      continue
    }
    if (q.kind === 'any') {
      const scoring = picked(q.options ?? [], a.picks['']).filter(o => o.points != null)
      const kept = q.pick === 'one' ? scoring.sort((x, y) => y.points! - x.points!).slice(0, 1) : scoring
      for (const o of kept) t[optionKey(q, null, o)] = true
      continue
    }
    if (!a.on) continue
    let base = q.points != null
    for (const fu of q.followUps ?? []) {
      const scoring = picked(fu.options, a.picks[fu.id]).filter(o => o.points != null)
      if (fu.scores === 'replace' && scoring.length) base = false
      for (const o of fu.scores === 'replace' ? scoring.slice(0, 1) : scoring) t[optionKey(q, fu, o)] = true
    }
    if (base) t[q.id] = true
  }
  return t
}

/** The most a list can score: every question at its heaviest answer. Sizes the Pricing gauge. */
export function maxScore(questions: CxQuestion[]): number {
  const pts = (os: CxOption[]) => os.map(o => o.points ?? 0)
  let total = 0
  for (const q of questions) {
    if (q.bands) { total += Math.max(0, ...q.bands.map(b => b.points)); continue }
    if (q.kind === 'any') { const p = pts(q.options ?? []); total += q.pick === 'one' ? Math.max(0, ...p) : p.reduce((s, n) => s + n, 0); continue }
    let base = q.points ?? 0
    for (const fu of q.followUps ?? []) {
      if (fu.scores === 'replace') base = Math.max(base, ...pts(fu.options))
      else total += fu.pick === 'any' ? pts(fu.options).reduce((s, n) => s + n, 0) : Math.max(0, ...pts(fu.options))
    }
    total += base
  }
  return total
}

/** What the answers flag instead of pricing: engineering review, or not currently available. */
export function flagsOf(questions: CxQuestion[], answers: ComplexityAnswers): Array<{ flag: CxFlag; label: string }> {
  const out: Array<{ flag: CxFlag; label: string }> = []
  for (const q of questions) {
    const a = answers[q.id] ?? NONE
    if (q.kind === 'any') {
      for (const o of picked(q.options ?? [], a.picks[''])) if (o.flag) out.push({ flag: o.flag, label: `${q.label}: ${o.label}` })
      continue
    }
    if (!a.on) continue
    if (q.flag) out.push({ flag: q.flag, label: q.label })
    for (const fu of q.followUps ?? []) {
      for (const o of picked(fu.options, a.picks[fu.id])) if (o.flag) out.push({ flag: o.flag, label: `${q.label}: ${o.label}` })
    }
  }
  return out
}
