import { describe, it, expect } from 'vitest'
import { PRICING_ASSUMPTIONS, ROM_OPTIONS } from '../pricingContent'

describe('pricingContent', () => {
  it('loads and validates global-assumptions.json', () => {
    expect(PRICING_ASSUMPTIONS.integrationMultipliers).toEqual({ '1': 1.0, '2': 1.8, '3': 3.0 })
    expect(PRICING_ASSUMPTIONS.romBand.low).toBeLessThan(0)
    expect(PRICING_ASSUMPTIONS.romBand.high).toBeGreaterThan(0)
  })

  it('loads the ROM option list (2026-12-21)', () => {
    expect(ROM_OPTIONS.options.map(o => o.id)).toEqual([
      'extendedWarranty', 'remoteSupport', 'tOneUpdates', 'extraShift', 'additionalVehicle', 'additionalTraining',
    ])
    const choices = Object.fromEntries(ROM_OPTIONS.options.map(o => [o.id, 'choices' in o ? o.choices : null]))
    expect(choices).toMatchObject({ extendedWarranty: [2, 3, 4, 5], remoteSupport: [1, 2, 3, 4], tOneUpdates: null, extraShift: [7, 14, 21, 28] })
  })
})
