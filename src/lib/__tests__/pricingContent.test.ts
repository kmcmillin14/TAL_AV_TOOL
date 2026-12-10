import { describe, it, expect } from 'vitest'
import { PRICING_ASSUMPTIONS, ROM_OPTIONS } from '../pricingContent'

describe('pricingContent', () => {
  it('loads and validates global-assumptions.json', () => {
    expect(PRICING_ASSUMPTIONS.integrationMultipliers).toEqual({ '1': 1.0, '2': 1.8, '3': 3.0 })
    expect(PRICING_ASSUMPTIONS.romBand.low).toBeLessThan(0)
    expect(PRICING_ASSUMPTIONS.romBand.high).toBeGreaterThan(0)
  })

  it('loads the short ROM option list (2026-12-10)', () => {
    expect(ROM_OPTIONS.options.map(o => o.id)).toEqual([
      'extendedWarranty', 'remoteSupport', 'goLiveSupport24h', 'additionalVehicle', 'additionalTraining',
    ])
    const years = ROM_OPTIONS.options.filter(o => o.unit === 'year')
    for (const o of years) expect(o.choices).toEqual([2, 3, 4, 5])
  })
})
