import { describe, expect, it } from 'vitest'
import { loadVehicleLibrary } from '@/src/lib/vehicleLibrary'
import { vehicleUnitPrice } from '@/src/calc/sellPriceRom'
import { hardwareLines } from '@/src/lib/quoteItems'

// Owner's figures, 2026-12-21: Total Hardware Price = MSRP + battery + vehicle charging + charger
// + forks + camera (as applicable). The extended warranty stays on MSRP alone.
const EXPECTED: Record<string, { msrp: number; total: number }> = {
  '8tb50a': { msrp: 77_000, total: 93_884 },
  '8hbc40a': { msrp: 87_000, total: 103_884 },  // charger 4,083, same as the 8TB50A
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

  it('lists the chassis (MSRP) first, naming what it includes, then each part — summing to the total', async () => {
    const byId = new Map((await loadVehicleLibrary()).map(v => [v.id, v]))
    expect(hardwareLines(byId.get('m10')!.calc)).toEqual([
      { label: 'Chassis, incl. battery and vehicle charging (MSRP)', usd: 50_000 },
      { label: 'Charger', usd: 1_012 },
    ])
    for (const id of Object.keys(EXPECTED)) {
      const v = byId.get(id)!
      expect(hardwareLines(v.calc).reduce((s, l) => s + (l.usd ?? 0), 0), id).toBe(vehicleUnitPrice(v))
    }
  })
})
