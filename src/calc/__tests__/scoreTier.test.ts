import { describe, it, expect } from 'vitest'
import { scoreTier, type TierPointTable } from '../scoreTier'

const table: TierPointTable = {
  points: { a: 1, b: 2, c: 5 },
  thresholds: { tier2: 3, tier3: 6 },
}

describe('scoreTier', () => {
  it('sums points for triggered boolean keys and skips false/absent ones', () => {
    const r = scoreTier({ a: true, b: false, c: true }, table)
    expect(r.score).toBe(6)
    expect(r.reasons).toEqual([{ label: 'a', points: 1 }, { label: 'c', points: 5 }])
    expect(r.notTriggered).toEqual(['b'])
  })

  it('derives tier 1 below tier2 threshold', () => {
    const r = scoreTier({ a: true }, table)
    expect(r.score).toBe(1)
    expect(r.tier).toBe(1)
  })

  it('derives tier 2 at the tier2 boundary', () => {
    const r = scoreTier({ b: true, a: true }, table) // 2 + 1 = 3
    expect(r.score).toBe(3)
    expect(r.tier).toBe(2)
  })

  it('derives tier 3 at the tier3 boundary', () => {
    const r = scoreTier({ c: true, a: true }, table) // 5 + 1 = 6
    expect(r.score).toBe(6)
    expect(r.tier).toBe(3)
  })

  it('flags engineering review at or above the review line, without changing the tier', () => {
    const t: TierPointTable = { points: { a: 10, b: 10 }, thresholds: { tier2: 5, tier3: 12, review: 20 } }
    expect(scoreTier({ a: true }, t)).toMatchObject({ tier: 2, needsReview: false })
    expect(scoreTier({ a: true, b: true }, t)).toMatchObject({ tier: 3, needsReview: true })
    expect(scoreTier({ a: true, b: true }, { ...t, thresholds: { tier2: 5, tier3: 12 } }).needsReview).toBe(false)
  })
})
