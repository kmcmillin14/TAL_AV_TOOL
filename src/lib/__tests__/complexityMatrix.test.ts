import { describe, expect, it } from 'vitest'
import { answerRestAsShown, hasUnanswered, MATRIX_ROWS, type TickRow } from '../complexityMatrix'
import { complexityAnswersFromProject, pricingGate } from '../romComplexityFromProject'
import { buildIntegrationTriggers, buildSoftwareTriggers } from '@/src/calc/complexityInputs'
import { PRICING_ASSUMPTIONS } from '../pricingContent'
import type { StoredProject } from '../storage'

const tick = (key: string) => [...MATRIX_ROWS.integration, ...MATRIX_ROWS.software].find(r => r.kind === 'tick' && r.key === key) as TickRow
const blank = { id: 'p' } as StoredProject

describe('Complexity matrix', () => {
  it('covers every point-table driver exactly once', () => {
    const keys = (axis: 'integration' | 'software') => MATRIX_ROWS[axis].flatMap(r => r.kind === 'tick' ? [r.key] : r.keys).sort()
    expect(keys('integration')).toEqual(Object.keys(PRICING_ASSUMPTIONS.integrationScoring.points).sort())
    expect(keys('software')).toEqual(Object.keys(PRICING_ASSUMPTIONS.softwareScoring.points).sort())
  })

  it('a ticked row is the trigger the price scores (same field as Step 1)', () => {
    for (const axis of ['integration', 'software'] as const) {
      for (const r of MATRIX_ROWS[axis]) {
        if (r.kind !== 'tick') continue
        const p = { ...blank, ...r.set(blank, true) }
        const answers = complexityAnswersFromProject(p)
        const triggers = axis === 'software' ? buildSoftwareTriggers(answers) : buildIntegrationTriggers(answers, 0)
        expect([r.key, triggers[r.key]]).toEqual([r.key, true])
        expect(r.on(p) && r.answered(p)).toBe(true)
      }
    }
  })

  it('unticking a list row answers it with None, and keeps the other values', () => {
    expect(tick('trafficPedestrian').set(blank, false)).toEqual({ sharedTrafficTypes: ['None'] })
    const both = { ...blank, sharedTrafficTypes: ['Pedestrians', 'Other AGVs'] }
    expect(tick('trafficPedestrian').set(both, false)).toEqual({ sharedTrafficTypes: ['Other AGVs'] })
    expect(tick('automationInterface').set({ ...blank, interlocks: ['None'] }, true)).toEqual({ interlocks: ['PLC Systems'] })
  })

  it('an unanswered row shows what the price scores now', () => {
    expect(tick('noAgvExperience').on(blank)).toBe(true)
    expect(tick('noAgvExperience').answered(blank)).toBe(false)
    expect(tick('wmsIntegration').on(blank)).toBe(false)
  })

  it('Unticked = No answers the rest as shown, without touching answered rows, and lifts the gate rows it covers', () => {
    const p = { ...blank, wmsRequired: true }
    const patch = answerRestAsShown('software', p)
    expect(patch).toEqual({ storageTrackingRequired: false, barcodeScanningRequired: false, sharedTrafficTypes: ['None'], interlocks: ['None'] })
    const done = { ...p, ...patch }
    expect(hasUnanswered('software', done)).toBe(false)
    expect(pricingGate(done).softwareReady).toBe(true)
  })

  it('keeps a traffic type ticked on one axis when the other axis answers the rest', () => {
    const p = { ...blank, ...tick('otherAgvTraffic').set(blank, true) }
    const done = { ...p, ...answerRestAsShown('integration', p) }
    expect(done.sharedTrafficTypes).toEqual(['Other AGVs'])
    expect(done.hasAgvExperience).toBe(false)  // shown ticked (scored as no experience) — confirmed, score unchanged
  })
})
