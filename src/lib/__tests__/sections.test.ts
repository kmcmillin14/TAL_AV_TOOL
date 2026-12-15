import { describe, it, expect } from 'vitest'
import {
  FORM_SECTIONS,
} from '../constants/sections'

describe('FORM_SECTIONS tiers', () => {
  it('renders tiers contiguously: Part A → Part B → sizing → proposal', () => {
    const order = FORM_SECTIONS.map(s => s.tier).filter((t, i, a) => i === 0 || a[i - 1] !== t)
    expect(order).toEqual(['qualification', 'complexity', 'sizing', 'proposal'])
  })

  it('has 12 sections: 4 qualification, 2 complexity, 3 sizing, 3 proposal, numbered by position', () => {
    const count = (t: string) => FORM_SECTIONS.filter(s => s.tier === t).length
    expect([count('qualification'), count('complexity'), count('sizing'), count('proposal')]).toEqual([4, 2, 3, 3])
    expect(FORM_SECTIONS.map(s => s.num)).toEqual(FORM_SECTIONS.map((_, i) => String(i + 1).padStart(2, '0')))
  })

  it('starts collapsed only the sections that feed no gate, fleet or price (owner, 2026-12-15)', () => {
    for (const sec of FORM_SECTIONS) {
      expect(!!sec.startCollapsed, sec.id).toBe(sec.tier === 'proposal')
    }
  })

  it('Part B renders both complexity axes — the Pricing questions, asked on Intake too (2026-12-15)', () => {
    expect(FORM_SECTIONS.filter(s => s.tier === 'complexity').map(s => s.axis)).toEqual(['software', 'integration'])
  })
})
