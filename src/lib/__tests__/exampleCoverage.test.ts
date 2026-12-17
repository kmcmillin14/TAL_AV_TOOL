import { describe, it, expect } from 'vitest'
import { partialProjectSchema } from '../validations/schemas'
import type { StoredProject } from '../storage'
import { EXAMPLE_ANSWERS } from '../questionnaire/exampleAnswers'
import { bindingFields, complexityAnswersFromProject, isAnswered, isOn, picksOf, QUESTIONS } from '../complexityMatrix'
import { pricingGate, pricingInputConfidence } from '../romComplexityFromProject'

const project = partialProjectSchema.parse(EXAMPLE_ANSWERS) as unknown as StoredProject
const get = (path: string) => path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], project)

/** The questionnaire example is the full answer set testers export and re-import: it must answer
 *  every complexity question the price scores, and every follow-up of a question answered Yes. */
describe('the questionnaire example covers pricing', () => {
  it('leaves no pricing input unknown and no price withheld', () => {
    expect(pricingInputConfidence(project).missing).toEqual([])
    const g = pricingGate(project)
    expect([g.missingIntegration, g.missingSoftware]).toEqual([[], []])
  })

  it('answers every complexity question and every follow-up of a Yes', () => {
    const answers = complexityAnswersFromProject(project)
    const gaps: string[] = []
    for (const q of [...QUESTIONS.software, ...QUESTIONS.integration]) {
      if (q.kind === 'fleet') continue // from Sizing, not the questionnaire
      if (q.kind === 'yesno' && !isAnswered(q, project)) gaps.push(q.id)
      if (q.kind === 'number' && answers[q.id].value == null) gaps.push(q.id)
      if (q.kind === 'any' && picksOf(q.answer ?? {}, project, q.options ?? []).length === 0) gaps.push(q.id)
      if (q.kind !== 'yesno' || !isOn(q, project)) continue
      for (const fu of q.followUps ?? []) {
        // A read-only follow-up shows a Step 1 number (e.g. pallets per stack): answered once that field is.
        const answered = fu.readonly ? bindingFields(fu.answer).every(f => get(f) != null) : (answers[q.id].picks[fu.id] ?? []).length > 0
        if (!answered) gaps.push(`${q.id}.${fu.id}`)
      }
    }
    expect(gaps).toEqual([])
  })
})
