import { describe, expect, it } from 'vitest'
import { aisleClearance, B56_5_RULE } from '../aisleClearance'

describe('aisleClearance (B56.5)', () => {
  it('uses 0.5 m per side at or above 1.2 m/s', () => {
    const r = aisleClearance(48, 9.84, 'one')
    expect(r).toMatchObject({ clearanceIn: 19.69, fullSpeed: true })
    expect(r.aisleIn).toBeCloseTo(48 + 2 * 19.69)
  })
  it('uses 6 in per side below 1.2 m/s', () => {
    expect(aisleClearance(14.6, 2.72, 'one')).toMatchObject({ clearanceIn: 6, fullSpeed: false, aisleIn: 26.6 })
  })
  it('the threshold itself is full speed', () => {
    expect(aisleClearance(40, B56_5_RULE.thresholdFps, 'one').fullSpeed).toBe(true)
  })
  it('a two-way aisle shares the middle clearance: two envelopes, three clearances', () => {
    expect(aisleClearance(40, 3, 'two').aisleIn).toBe(2 * 40 + 3 * 6)
    expect(aisleClearance(40, 5.9, 'two').aisleIn).toBeCloseTo(80 + 3 * 19.69)
  })
  it('a different passing vehicle brings its own envelope', () => {
    expect(aisleClearance(50, 9.84, 'two', 24).aisleIn).toBeCloseTo(74 + 3 * 19.69)
    expect(aisleClearance(50, 9.84, 'one', 24).aisleIn).toBeCloseTo(50 + 2 * 19.69)
  })
})
