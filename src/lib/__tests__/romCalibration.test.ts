// The ROM calibration fixtures (2026-12-21): five real jobs scored through the shipped content and
// engine, plus the option and license arithmetic from the calibration brief.
import { describe, it, expect } from 'vitest'
import { resolveFleetComplexityBaseline } from '../romSellPriceLine'
import { PRICING_ASSUMPTIONS, ROM_OPTIONS } from '../pricingContent'
import { priceLicenses, priceOptions, withAdditionalVehicles, type OptionVehicle } from '@/src/calc/romOptions'
import { aggregateFleetSellPrice } from '@/src/calc/fleetSellPrice'
import type { StoredProject } from '../storage'

const A = PRICING_ASSUMPTIONS
const ps = (tier: number) => A.integrationBasePrice * A.integrationMultipliers[String(tier) as '1' | '2' | '3']
const sw = (tier: number) => A.softwareBasePrice * A.softwareMultipliers[String(tier) as '1' | '2' | '3']

/** Every job below has run AGVs before (the brief scores no "new to AGVs" points) and has Wi-Fi and a
 *  CAD layout, so only the listed inputs score. */
const job = (p: Partial<StoredProject>) =>
  ({ id: 'j', hasAgvExperience: true, networkReady: true, cadAvailable: true, ...p }) as StoredProject

const fixtures: Array<{ name: string; fleet: number; project: StoredProject; psPts: number; psTier: number; swPts: number; swTier: number }> = [
  { name: 'MACI (2 × 8TB50A)', fleet: 2, project: job({ pickContext: 'Floor', dropContext: 'Floor' }),
    // The brief says ≈1; floor pick/drop scores 0 and fleet 1–3 scores 0. Tier 1 either way.
    psPts: 0, psTier: 1, swPts: 0, swTier: 1 },
  { name: 'Meissner (1 × CB18)', fleet: 1, project: job({ pickContext: 'Conveyor', dropContext: 'Selective racking', wmsRequired: true }),
    psPts: 4, psTier: 1, swPts: 5, swTier: 2 },
  { name: 'Bayer (6 × CB18)', fleet: 6, project: job({ wmsRequired: true }),
    psPts: 8, psTier: 2, swPts: 5, swTier: 2 },
  { name: 'Ardagh (5 × 8TB50A)', fleet: 5,
    project: job({
      pickContext: 'Conveyor', pickDropLocationCount: 12, unitLoadTypes: ['Other'], interlocks: ['PLC Systems', 'Conveyors'],
      pricingAnswers: { brownfield: true, productionDuringInstall: 'running' },
    } as Partial<StoredProject>),
    // The brief lists conveyor 2 + brownfield 4 + running 3 + 12 locations 1 + custom load 2 + fleet 4–5 2 = 14
    // (it states 16). Tier 2 either way.
    psPts: 14, psTier: 2, swPts: 4, swTier: 1 },
  { name: 'Trane (15 × 8TB50A)', fleet: 15,
    project: job({ rampRequired: true, pricingAnswers: { installWindow: ['weekends'] } } as Partial<StoredProject>),
    psPts: 29, psTier: 3, swPts: 0, swTier: 1 },
]

describe('ROM calibration fixtures (2026-12-21)', () => {
  for (const f of fixtures) {
    it(`${f.name}: PS ${f.psPts} → T${f.psTier} → ${ps(f.psTier)}; SW ${f.swPts} → T${f.swTier} → ${sw(f.swTier)}`, () => {
      const { integration, software } = resolveFleetComplexityBaseline(f.project, f.fleet)
      expect([integration.score, integration.tier]).toEqual([f.psPts, f.psTier])
      expect([software.score, software.tier]).toEqual([f.swPts, f.swTier])
    })
  }

  it('prices each tier at the calibrated base × multiplier', () => {
    expect([1, 2, 3].map(ps)).toEqual([90_000, 162_000, 270_000])
    expect([1, 2, 3].map(sw)).toEqual([6_800, 34_000, 51_000])
  })

  it('band is ±15%, rounded to $5K', () => {
    expect(A.romBand).toEqual({ low: -0.15, high: 0.15 })
    expect(A.rounding).toBe(5_000)
  })
})

const vehicle = (qty: number, extra: Partial<OptionVehicle> = {}): OptionVehicle =>
  ({ vehicleId: '8tb50a', name: '8TB50A', qty, unitPrice: 237_500, msrp: 77_000, tOne: true, ...extra })
const price = (sel: Record<string, number>, vehicles: OptionVehicle[]) =>
  priceOptions(ROM_OPTIONS.options, sel, vehicles, A.licenses)
const total = (sel: Record<string, number>, vehicles: OptionVehicle[]) => price(sel, vehicles).reduce((s, l) => s + l.total, 0)

describe('ROM options and licenses (2026-12-21)', () => {
  it('extra shift coverage: (days + 2) × 1,920 + 750', () => {
    expect(total({ extraShift: 14 }, [vehicle(5)])).toBe(31_470)
    expect(total({ extraShift: 28 }, [vehicle(5)])).toBe(58_350)
    expect(price({ extraShift: 14 }, [vehicle(5)])[0].label).toBe('Go-Live extra shift coverage – one additional resource on site (14 days)')
  })

  it('remote support: max(1,000 × vehicles, 6,000) per additional year', () => {
    const noTOne = { tOne: false }
    expect(total({ remoteSupport: 2 }, [vehicle(5, noTOne)])).toBe(12_000)
    expect(total({ remoteSupport: 2 }, [vehicle(10, noTOne)])).toBe(20_000)
  })

  it('extended warranty: MSRP × term rate × vehicles', () => {
    const [w] = price({ extendedWarranty: 3 }, [vehicle(5)])
    expect(w.total).toBeCloseTo(13_475, 6)
    expect(w.label).toBe('Extended warranty (3 years)')
  })

  it('a vehicle with no MSRP is left out of the warranty and named', () => {
    const [w] = price({ extendedWarranty: 3 }, [vehicle(5), vehicle(2, { vehicleId: 'cb18', name: 'CB18', msrp: null })])
    expect(w.total).toBeCloseTo(13_475, 6)
    expect(w.notPriced).toEqual(['CB18'])
  })

  it('T-One license per vehicle, and updates follow remote support years', () => {
    const v = [vehicle(5)]
    expect(priceLicenses(A.licenses, withAdditionalVehicles(ROM_OPTIONS.options, {}, v), true))
      .toEqual([
        { id: 'antServer', label: 'ANT Server license', qty: 1, unitPrice: 15_000, total: 15_000 },
        { id: 'tOne', label: 'T-One license', qty: 5, unitPrice: 5_100, total: 25_500 },
      ])
    expect(price({ remoteSupport: 2 }, v).find(l => l.id === 'tOneUpdates')?.total).toBe(10_200)
    expect(price({}, v).find(l => l.id === 'tOneUpdates')).toBeUndefined()
    expect(price({ remoteSupport: 2 }, [vehicle(5, { tOne: false })]).find(l => l.id === 'tOneUpdates')).toBeUndefined()
  })

  it('additional vehicles add to vehicleQty for every per-vehicle option and license', () => {
    const sel = { 'additionalVehicle:8tb50a': 2, remoteSupport: 1 }
    const lines = price(sel, [vehicle(5)])
    expect(lines.find(l => l.id === 'additionalVehicle:8tb50a')).toMatchObject({ label: 'Additional 8TB50A', qty: 2, total: 475_000 })
    expect(lines.find(l => l.id === 'remoteSupport')?.total).toBe(7_000)
    const lic = priceLicenses(A.licenses, withAdditionalVehicles(ROM_OPTIONS.options, sel, [vehicle(5)]), true)
    expect(lic.find(l => l.id === 'tOne')?.qty).toBe(7)
  })

  it('a pick the menu does not offer prices nothing', () => {
    expect(price({ extraShift: 10, remoteSupport: 9, extendedWarranty: 1 }, [vehicle(5)])).toEqual([])
  })

  it('licenses and options are set prices: added once, never banded', () => {
    const pricing = { hardwareSellTotal: 1_000_000, integrationSellTotal: 90_000, softwareSellTotal: 6_800, lineSubtotal: 0, sellPerUnit: 0,
      band: { lowTotal: 0, highTotal: 0, lowPerUnit: 0, highPerUnit: 0 } }
    const t = aggregateFleetSellPrice(
      [{ vehicleId: 'a', pricing, qty: 5, fleetManagerPlatform: 'ANT', integrationTier: 1 }],
      { licenses: [{ id: 'tOne', label: 'T-One license', qty: 5, total: 25_500 }], options: [{ id: 'x', label: 'X', qty: 1, total: 31_470 }] },
      A,
    )
    expect(t.licensesTotal).toBe(25_500)
    expect(t.sellTotal).toBe(1_000_000 + 90_000 + 6_800 + 25_500 + 31_470)
    const setPrices = 1_000_000 + 25_500 + 31_470
    expect(t.band.lowTotal).toBe(setPrices + t.softwareRange.low + t.integrationRange.low)
    expect(t.integrationRange).toEqual({ low: 75_000, high: 105_000 }) // 90,000 ± 15% → $5K
  })
})
