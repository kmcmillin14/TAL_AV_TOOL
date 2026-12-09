import { describe, expect, it } from 'vitest'
import { loadVehicleLibrary, withoutPricing } from '@/src/lib/vehicleLibrary'

describe('withoutPricing', () => {
  it('removes every price from every vehicle and keeps the rest', async () => {
    const vehicles = await loadVehicleLibrary()
    for (const v of vehicles) {
      const pub = withoutPricing(v)
      const json = JSON.stringify(pub)
      expect(json).not.toMatch(/priceRange|minUsd|maxUsd|romInputs|"accessories"/)
      expect(pub.id).toBe(v.id)
      expect(pub.calc.lengthFt).toBe(v.calc.lengthFt)
      expect(v.calc.priceRange).toBeDefined()   // the source object is not mutated
    }
  })
})
