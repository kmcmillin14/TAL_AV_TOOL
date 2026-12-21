// What drives complexity: the scored answers behind both axes, one row per question, with the points
// it adds to Software and to Professional services. Read from the tier results the quote already
// prices with (TierResult.reasons), so the table can't disagree with the tiers.
import type { CxQuestion } from '@/src/calc/complexityInputs'
import type { TierResult } from '@/src/calc/scoreTier'
import type { GateAxis } from './romComplexityFromProject'
import { QUESTIONS } from './complexityMatrix'

export interface ComplexityDriver {
  /** The question, as the configure card words it. */
  label: string
  /** What was answered, when the question is more than a Yes (a pick, a band). */
  detail?: string
  software: number
  integration: number
}

/** The question a point key belongs to, and what the key picked: `q`, a band key, `q.option` or
 *  `q.followUp.option` (see optionKey in src/calc/complexityInputs.ts). */
function describe(questions: CxQuestion[], key: string): { label: string; detail?: string } | undefined {
  for (const q of questions) {
    if (key === q.id) return { label: q.label }
    const band = q.bands?.find(b => b.key === key)
    if (band) return { label: q.label, detail: band.label }
    if (!key.startsWith(`${q.id}.`)) continue
    const rest = key.slice(q.id.length + 1)
    const own = q.options?.find(o => o.value === rest)
    if (own) return { label: q.label, detail: own.label }
    for (const fu of q.followUps ?? []) {
      const o = rest.startsWith(`${fu.id}.`) && fu.options.find(x => x.value === rest.slice(fu.id.length + 1))
      if (o) return { label: q.label, detail: o.label }
    }
  }
  return undefined
}

/** Every scoring answer once, merged across the two axes by question, heaviest first. */
export function complexityDrivers(results: Record<GateAxis, TierResult>): ComplexityDriver[] {
  const rows = new Map<string, ComplexityDriver>()
  for (const axis of ['software', 'integration'] as const) {
    for (const r of results[axis].reasons) {
      if (r.points <= 0) continue
      const d = describe(QUESTIONS[axis], r.label) ?? { label: r.label }
      const row = rows.get(d.label) ?? { label: d.label, software: 0, integration: 0 }
      row[axis] += r.points
      const details = new Set([...(row.detail?.split(', ') ?? []), ...(d.detail ? [d.detail] : [])])
      row.detail = details.size ? [...details].join(', ') : undefined
      rows.set(d.label, row)
    }
  }
  return [...rows.values()].sort((a, b) => b.software + b.integration - (a.software + a.integration))
}
