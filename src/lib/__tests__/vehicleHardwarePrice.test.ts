import { describe, expect, it } from 'vitest'
import { loadVehicleLibrary } from '@/src/lib/vehicleLibrary'
import { vehicleUnitPrice } from '@/src/calc/sellPriceRom'
import { hardwareBreakdown } from '@/src/lib/quoteItems'

// Owner's figures, 2026-12-21: Total Hardware Price = MSRP + battery + vehicle charging + charger
// + forks + camera (as applicable). The extended warranty stays on MSRP alone.
const EXPECTED: Record<string, { msrp: number; total: number }> = {
  '8tb50a': { msrp: 77_000, total: 93_884 },
  '8hbc40a': { msrp: 87_000, total: 99_801 },   // + charger, price to come
  cb18: { msrp: 200_000, total: 254_127 },
  m10: { msrp: 50_000, total: 51_012 },
  ml2: { msrp: 112_500, total: 113_512 },        // topper open
}

describe('Total Hardware Price', () => {
  it('matches the owner figures: MSRP + parts priced on top', async () => {
    const byId = new Map((await loadVehicleLibrary()).map(v => [v.id, v]))
    for (const [id, want] of Object.entries(EXPECTED)) {
      const v = byId.get(id)!
      expect(v.calc.msrp, id).toBe(want.msrp)
      expect(vehicleUnitPrice(v), id).toBe(want.total)
    }
  })

  it('shows the MSRP, what it includes, and a part still to come', async () => {
    const byId = new Map((await loadVehicleLibrary()).map(v => [v.id, v]))
    expect(hardwareBreakdown(byId.get('m10')!.calc)).toBe('MSRP $50,000 (incl. Battery, Vehicle charging) + Charger $1,012')
    expect(hardwareBreakdown(byId.get('8hbc40a')!.calc)).toBe(
      'MSRP $87,000 (incl. Forks) + Battery $8,351 + Vehicle charging $4,450 + Charger: price to come')
  })
})
