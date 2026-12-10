import { describe, it, expect } from 'vitest'
import { pricingInputConfidence, pricingGate } from '../romComplexityFromProject'
import { needsAnswers } from '../complexityMatrix'
import type { StoredProject } from '../storage'

/** The status line offers a Configure button per section with questions left (needsAnswers), in
 *  place of Step 1 links — so a blank project must read as needing answers on both sections. */
const BLANK_PROJECT = {} as StoredProject

describe('status line reach', () => {
  it('a blank project needs answers on both sections', () => {
    expect(pricingInputConfidence(BLANK_PROJECT).missing.length).toBeGreaterThan(0)
    expect(pricingGate(BLANK_PROJECT).missingAll.length).toBeGreaterThan(0)
    expect(needsAnswers('software', BLANK_PROJECT)).toBe(true)
    expect(needsAnswers('integration', BLANK_PROJECT)).toBe(true)
  })
})
