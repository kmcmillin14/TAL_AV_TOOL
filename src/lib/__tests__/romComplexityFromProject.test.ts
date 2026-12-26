import { describe, it, expect } from 'vitest'
import { pricingInputConfidence, pricingGate } from '../romComplexityFromProject'
import { hasUnanswered } from '../complexityMatrix'
import { reviewQuestions } from '../complexityMatrix'
import type { StoredProject } from '../storage'

/** The status line offers a Configure button per section with questions left (hasUnanswered), in
 *  place of Step 1 links — so a blank project must read as needing answers on both sections. */
const BLANK_PROJECT = {} as StoredProject

describe('status line reach', () => {
  it('a blank project needs answers on both sections', () => {
    expect(pricingInputConfidence(BLANK_PROJECT).missing.length).toBeGreaterThan(0)
    expect(pricingGate(BLANK_PROJECT).missingAll.length).toBeGreaterThan(0)
    expect(hasUnanswered('software', BLANK_PROJECT)).toBe(true)
    expect(hasUnanswered('integration', BLANK_PROJECT)).toBe(true)
  })
})

describe('pallet stacking and stops (owner, 2026-12-23)', () => {
  const held = (p: object) => pricingGate(p as StoredProject).missingIntegration.includes('Pallet stacking')
  const loads = (unitType: string) => [{ id: 'l', unitType }]
  it('holds the services price only while a stackable load has no Yes or No', () => {
    expect(held({ loads: loads('Standard Pallet') })).toBe(true)
    expect(held({ loads: loads('Standard Pallet'), palletStacking: 'not_sure' })).toBe(true)
    expect(held({ loads: loads('Standard Pallet'), palletStacking: 'no' })).toBe(false)
    expect(held({ loads: loads('Standard Pallet'), palletStacking: 'yes' })).toBe(false)
    expect(held({ loads: loads('Tote') })).toBe(false)
    expect(held({})).toBe(false)
  })
  it('a Stack stop adds 4 points', () => {
    const style = (dropContext: string) => reviewQuestions('integration', { dropContext } as StoredProject, 1).find(q => q.id === 'pickDropStyle')!
    expect(style('Stack').points).toBe(4)
    expect(style('Pushback rack').points).toBe(0)
  })
})
