import { describe, it, expect } from 'vitest'
import {
  FORM_SECTIONS,
  qualificationInputsTotal,
  qualificationInputsFilled,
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

describe('qualification readiness meter', () => {
  it('counts 8 inputs (temps left 2026-07-11 with the numeric temperature gates)', () => {
    expect(qualificationInputsTotal({})).toBe(8)
    expect(qualificationInputsTotal({ transferType: 'forklift' })).toBe(8)
  })

  it('counts answered strings and nonzero numbers (0 = unset sentinel)', () => {
    expect(qualificationInputsFilled({})).toBe(0)
    expect(qualificationInputsFilled({ maxLoadWeightLbs: 2000 })).toBe(1)
    expect(qualificationInputsFilled({ tempMinF: -10 })).toBe(0)     // temps no longer counted (informational)
    expect(qualificationInputsFilled({ maxRampGrade: 0 })).toBe(0)   // 0 = unset sentinel
    expect(qualificationInputsFilled({ typicalUnitType: '  ' })).toBe(0) // blank string is not
    expect(qualificationInputsFilled({ maxLoadWeightLbs: NaN })).toBe(0) // cleared field is not
  })

  it('counts transfer type but not the optional transfer height or legacy fields', () => {
    expect(qualificationInputsFilled({ transferType: 'forklift' })).toBe(1)
    expect(qualificationInputsFilled({ transferHeightFt: 14 })).toBe(0)        // height is optional, not a gap
    expect(qualificationInputsFilled({ deliveryPattern: 'Floor-Height' })).toBe(0) // legacy field no longer counted
    expect(qualificationInputsFilled({ transferMethod: 'Lift' })).toBe(0)     // legacy field no longer counted
  })
})
