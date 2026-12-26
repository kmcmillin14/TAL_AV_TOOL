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
  const by = (transferType: string, unitType = 'Standard Pallet') => ({ transferType, loads: [{ id: 'l', unitType }] })
  it('holds the services price only while a forklift moves a stackable load with no Yes or No', () => {
    expect(held(by('forklift'))).toBe(true)
    expect(held({ ...by('forklift'), palletStacking: 'not_sure' })).toBe(true)
    expect(held({ ...by('forklift'), palletStacking: 'no' })).toBe(false)
    expect(held({ ...by('forklift'), palletStacking: 'yes' })).toBe(false)
    expect(held(by('forklift', 'Tote'))).toBe(false)
    expect(held(by('conveyor'))).toBe(false)
    expect(held({ loads: by('').loads })).toBe(true)   // nobody has said how it is moved
    expect(held({})).toBe(false)
  })
  it('a Stack stop adds 4 points', () => {
    const style = (dropContext: string) => reviewQuestions('integration', { dropContext } as StoredProject, 1).find(q => q.id === 'pickDropStyle')!
    expect(style('Stack').points).toBe(4)
    expect(style('Pushback rack').points).toBe(0)
  })
})
