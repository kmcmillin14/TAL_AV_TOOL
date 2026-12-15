import { describe, it, expect } from 'vitest'
import { partialProjectSchema } from '../validations/schemas'
import { EXAMPLE_ANSWERS } from '../questionnaire/exampleAnswers'
import { derivedAnswers } from '../questionnaire/derivedAnswers'

describe('the questionnaire example', () => {
  it('is a valid answer set', () => {
    const r = partialProjectSchema.safeParse(EXAMPLE_ANSWERS)
    expect(r.success ? [] : r.error.issues).toEqual([])
  })
  it('already agrees with the derived answers (nothing jumps after it loads)', () => {
    expect(derivedAnswers(partialProjectSchema.parse(EXAMPLE_ANSWERS))).toEqual({})
  })
})
