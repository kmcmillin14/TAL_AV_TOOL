import { describe, expect, it } from 'vitest'
import { loadVehicleLibrary } from '@/src/lib/vehicleLibrary'

// What a vehicle's MSRP covers (owner, 2026-12-21): chassis, battery, automatic charger, plus forks
// on a vehicle that has them. Shown under each Hardware line as "Includes …".
const WITH_FORKS = new Set(['cb18', '8hbc40a'])

describe('MSRP contents (display.includes)', () => {
  it('every priced vehicle lists chassis, battery, automatic charger — and forks only where it has them', async () => {
    for (const v of await loadVehicleLibrary()) {
      const expected = ['chassis', 'battery', 'automatic charger', ...(WITH_FORKS.has(v.id) ? ['forks'] : [])]
      expect(v.display.includes, v.id).toEqual(expected)
    }
  })
})
