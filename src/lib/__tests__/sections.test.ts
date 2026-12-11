import { describe, it, expect } from 'vitest'
import {
  FORM_SECTIONS,
} from '../constants/sections'

describe('FORM_SECTIONS tiers', () => {
  it('renders tiers contiguously in order qualification → sizing → proposal', () => {
    const tiers = FORM_SECTIONS.map(s => s.tier)
    const firstSizing = tiers.indexOf('sizing')
    const firstProposal = tiers.indexOf('proposal')
    expect(tiers.slice(0, firstSizing).every(t => t === 'qualification')).toBe(true)
    expect(tiers.slice(firstSizing, firstProposal).every(t => t === 'sizing')).toBe(true)
    expect(tiers.slice(firstProposal).every(t => t === 'proposal')).toBe(true)
  })

  it('has 10 sections: 4 qualification, 3 sizing, 3 proposal', () => {
    expect(FORM_SECTIONS).toHaveLength(10)
    expect(FORM_SECTIONS.filter(s => s.tier === 'qualification')).toHaveLength(4)
    // Interlocks and Software & integration left for the Pricing configure
    // cards 2026-12-10 — complexity questions are asked once, there.
    expect(FORM_SECTIONS.filter(s => s.tier === 'sizing')).toHaveLength(3)
    expect(FORM_SECTIONS.filter(s => s.tier === 'proposal')).toHaveLength(3)
  })

  it('starts every section expanded — nothing on Step 1 hides behind a disclosure', () => {
    // The old interlocks/software sections were collapsed AND badged "not matched in any downstream calc"
    // while holding the biggest pricing drivers in the app; the proposal
    // sections were collapsed too. An engineer should read the whole intake top to bottom.
    for (const sec of FORM_SECTIONS) {
      expect(sec.startCollapsed, `${sec.id} must start expanded`).toBeFalsy()
    }
  })

  it('asks no complexity-only question — those live in the Pricing configure cards', () => {
    const pricingOnly = ['interlocks', 'wmsRequired', 'barcodeScanningRequired', 'storageTrackingRequired', 'hasAgvExperience']
    const asked = FORM_SECTIONS.flatMap(s => s.requiredFields as string[])
    for (const f of pricingOnly) expect(asked, f).not.toContain(f)
    expect(FORM_SECTIONS.map(s => s.num)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'])
  })
})
