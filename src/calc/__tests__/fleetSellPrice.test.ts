import { describe, it, expect } from 'vitest'
import { aggregateFleetSellPrice, type FleetSellPriceLineInput, type RomOptionItem } from '../fleetSellPrice'
import type { RomPricingResult } from '../sellPriceRom'
import type { PricingAssumptions } from '@/src/lib/validations/pricingSchemas'

const assumptions: PricingAssumptions = {
  schemaVersion: 1,
  currency: 'USD',
  integrationMultipliers: { '1': 1.0, '2': 1.8, '3': 3.0 },
  softwareMultipliers: { '1': 1.0, '2': 1.6, '3': 2.5 },
  integrationScoring: { points: {}, thresholds: { tier2: 5, tier3: 11 } },
  softwareScoring: { points: {}, thresholds: { tier2: 4, tier3: 9 } },
  romBand: { low: -0.10, high: 0.25 },
  unknownInputPenalty: { highPctPerUnknown: 0.05, maxHighPct: 0.60 },
  rounding: 5000,
  cutsheetRepresentativeQty: [2, 6, 15],
}

const options: RomOptionItem[] = [
  { id: 'warranty', label: 'Extended warranty', unit: 'year', amount: 500, choices: [2, 3, 4, 5] },
  { id: 'training', label: 'Additional training', unit: 'each', amount: 4_000, choices: [1, 2, 3] },
  { id: 'unused', label: 'Unused option', unit: 'each', amount: 999, choices: [1] },
]
const none = {}
const agg = (ls: FleetSellPriceLineInput[], sel: Record<string, number> = none, unknown?: number) =>
  aggregateFleetSellPrice(ls, options, sel, assumptions, unknown)

/** Builds a minimal aggregator line input (bypasses computeSellPriceRom —
 *  this test isolates the aggregator, not the per-line calc). Defaults every
 *  line to its own unique platform (so pre-2026-09-10 tests that expect
 *  integration to sum across lines keep working); pass a shared `platform`
 *  to exercise the shared-integration rule. */
function line(
  vehicleId: string, hardware: number, integration: number, software: number, qty: number,
  platform = vehicleId, integrationTier = 1
): FleetSellPriceLineInput {
  const lineSubtotal = hardware + integration + software
  const pricing: RomPricingResult = {
    hardwareSellTotal: hardware,
    integrationSellTotal: integration,
    softwareSellTotal: software,
    lineSubtotal,
    sellPerUnit: lineSubtotal / qty,
    band: { lowTotal: 0, highTotal: 0, lowPerUnit: 0, highPerUnit: 0 }, // unused by the aggregator
  }
  return { vehicleId, pricing, qty, fleetManagerPlatform: platform, integrationTier }
}

describe('aggregateFleetSellPrice', () => {
  // Vehicle A mirrors cb18's qty-6 hand-check; Vehicle B is a second chassis
  // on a DIFFERENT platform — integration sums across distinct platforms.
  const lines = [
    line('a', 1_125_000, 90_000, 24_000, 6),
    line('b', 500_000, 39_000, 19_200, 3),
  ]

  it('sums Hardware/Software across every line; Integration sums across DISTINCT platforms', () => {
    const t = agg(lines)
    expect(t.hardwareTotal).toBe(1_625_000)
    expect(t.integrationTotal).toBe(129_000)
    expect(t.softwareTotal).toBe(43_200)
  })

  it('adds selected options EXACTLY ONCE regardless of fleet size, amount × qty', () => {
    const t = agg(lines, { warranty: 2, training: 1 })
    // warranty 500 × 2 years + training 4,000 × 1 = 5,000, once — not once per vehicle line.
    expect(t.optionsTotal).toBe(5_000)
    expect(t.selectedOptions.map(o => [o.id, o.qty, o.total])).toEqual([['warranty', 2, 1_000], ['training', 1, 4_000]])
  })

  it('ignores an unselected option, a 0, and a quantity the option does not offer', () => {
    expect(agg(lines, { warranty: 2 }).optionsTotal).toBe(1_000)
    expect(agg(lines, { warranty: 0 }).optionsTotal).toBe(0)
    expect(agg(lines, { warranty: 1, training: 9 }).optionsTotal).toBe(0)
    expect(agg(lines, { notInTheList: 1 }).optionsTotal).toBe(0)
  })

  it('totalQty sums every line\'s qty', () => {
    expect(agg(lines).totalQty).toBe(9)
  })

  it('sellTotal = hardware + integration + software + options (once)', () => {
    // 1,625,000 + 129,000 + 43,200 + 5,000 = 1,802,200
    expect(agg(lines, { warranty: 2, training: 1 }).sellTotal).toBe(1_802_200)
  })

  it('bands ONLY Software and Professional services — Hardware and Options are set prices (2026-12-10)', () => {
    const t = agg(lines, { warranty: 2, training: 1 })
    // Software 43,200: ×0.90 = 38,880 → 40,000; ×1.25 = 54,000 → 55,000.
    expect(t.softwareRange).toEqual({ low: 40_000, high: 55_000 })
    // Services 129,000: ×0.90 = 116,100 → 115,000; ×1.25 = 161,250 → 160,000.
    expect(t.integrationRange).toEqual({ low: 115_000, high: 160_000 })
    // 1,625,000 hardware + 5,000 options, unbanded.
    expect(t.band.lowTotal).toBe(1_630_000 + 40_000 + 115_000)
    expect(t.band.highTotal).toBe(1_630_000 + 55_000 + 160_000)
  })

  it('a hardware-only fleet has no range at all', () => {
    const t = agg([line('a', 1_000_000, 0, 0, 4)])
    expect(t.band.lowTotal).toBe(1_000_000)
    expect(t.band.highTotal).toBe(1_000_000)
  })

  it('handles a single-line fleet, matching that line\'s own subtotal', () => {
    const t = agg([line('a', 1_125_000, 90_000, 24_000, 6)])
    expect(t.sellTotal).toBe(1_239_000)
    expect(t.totalQty).toBe(6)
  })

  it('returns zeros for an empty fleet without throwing', () => {
    const t = agg([], { warranty: 2 })
    expect(t.sellTotal).toBe(1_000)
    expect(t.totalQty).toBe(0)
    expect(t.band).toEqual({ lowTotal: 0, highTotal: 0, lowPerUnit: 0, highPerUnit: 0 })
    expect(t.integrationByPlatform).toEqual([])
  })
})

describe('aggregateFleetSellPrice — unanswered pricing inputs widen the band (2026-09-11)', () => {
  // 1,000,000 of professional services keeps the arithmetic readable; rounding is 5,000.
  const oneLine = [line('a', 0, 1_000_000, 0, 4)]

  it('leaves the band at its base width when nothing is unknown', () => {
    const t = agg(oneLine, none, 0)
    expect(t.unknownInputCount).toBe(0)
    expect(t.bandHighPct).toBeCloseTo(0.25, 6)
    expect(t.band.highTotal).toBe(1_250_000)
    expect(t.band.lowTotal).toBe(900_000)
  })

  it('widens ONLY the high side, once per unknown — the floor never moves', () => {
    const t = agg(oneLine, none, 4)
    // 0.25 + 4 × 0.05 = 0.45 → 1,450,000. Low side stays at −10%.
    expect(t.bandHighPct).toBeCloseTo(0.45, 6)
    expect(t.band.highTotal).toBe(1_450_000)
    expect(t.band.lowTotal).toBe(900_000)
  })

  it('caps the widening at maxHighPct so a blank project cannot quote an absurd ceiling', () => {
    const t = agg(oneLine, none, 99)
    // 0.25 + 99 × 0.05 would be 5.20; the cap holds it at 0.60.
    expect(t.bandHighPct).toBeCloseTo(0.60, 6)
    expect(t.band.highTotal).toBe(1_600_000)
  })

  it('defaults to no widening when the caller supplies no project context', () => {
    const t = agg(oneLine)
    expect(t.unknownInputCount).toBe(0)
    expect(t.bandHighPct).toBeCloseTo(0.25, 6)
  })
})

describe('aggregateFleetSellPrice — shared fleet-manager-platform integration (2026-09-10)', () => {
  it('charges Integration ONCE for a fleet all on the same platform, not summed per vehicle type', () => {
    // Three vehicle types, all "BlueBotics ANT" — mirrors every vehicle in
    // the library today. Cheaper-integration types ride along free; only the
    // highest-DOLLAR-amount line's own integration cost is charged.
    const lines = [
      line('cb18', 750_000, 90_000, 24_000, 4, 'BlueBotics ANT', 2),
      line('m10', 600_000, 70_200, 19_200, 6, 'BlueBotics ANT', 2),
      line('8hbc40a', 1_050_000, 99_900, 25_600, 5, 'BlueBotics ANT', 2),
    ]
    const t = agg(lines)
    // Highest dollar amount wins — 8hbc40a's 99,900 — not the sum of all three.
    expect(t.integrationTotal).toBe(99_900)
    expect(t.hardwareTotal).toBe(2_400_000) // Hardware still sums normally
    expect(t.softwareTotal).toBe(68_800)    // Software still sums normally
  })

  it('picks the highest-DOLLAR-amount line within a platform group even if it scored a LOWER tier (goal: total project cost, not a complexity proxy)', () => {
    const lines = [
      line('expensive-but-lower-tier', 900_000, 80_000, 5_000, 1, 'BlueBotics ANT', 1),
      line('cheap-but-higher-tier', 100_000, 50_000, 5_000, 1, 'BlueBotics ANT', 3),
    ]
    const t = agg(lines)
    expect(t.integrationTotal).toBe(80_000)
    expect(t.integrationByPlatform).toEqual([
      { platform: 'BlueBotics ANT', vehicleIds: ['expensive-but-lower-tier', 'cheap-but-higher-tier'], billedVehicleId: 'expensive-but-lower-tier', amount: 80_000 },
    ])
  })

  it('breaks a dollar-amount TIE by the higher tier', () => {
    const lines = [
      line('same-amount-lower-tier', 500_000, 60_000, 5_000, 1, 'BlueBotics ANT', 1),
      line('same-amount-higher-tier', 500_000, 60_000, 5_000, 1, 'BlueBotics ANT', 2),
    ]
    const t = agg(lines)
    expect(t.integrationTotal).toBe(60_000)
    expect(t.integrationByPlatform[0].billedVehicleId).toBe('same-amount-higher-tier')
  })

  it('charges Integration once PER platform group — mixed platforms never share', () => {
    const lines = [
      line('cb18', 750_000, 90_000, 24_000, 4, 'BlueBotics ANT', 2),
      line('m10', 600_000, 70_200, 19_200, 6, 'BlueBotics ANT', 2),
      line('forklift', 300_000, 40_000, 10_000, 2, 'Toyota Fleet Manager', 1),
    ]
    const t = agg(lines)
    // BlueBotics group charges once (90,000, the higher of the tied tier-2
    // pair) + the Toyota group's own single line (40,000) = 130,000.
    expect(t.integrationTotal).toBe(130_000)
    expect(t.integrationByPlatform).toHaveLength(2)
  })

  it('integrationByPlatform reports which vehicle is billed and which ride free', () => {
    const lines = [
      line('cb18', 750_000, 90_000, 24_000, 4, 'BlueBotics ANT', 3),
      line('m10', 600_000, 70_200, 19_200, 6, 'BlueBotics ANT', 2),
    ]
    const t = agg(lines)
    expect(t.integrationByPlatform).toEqual([
      { platform: 'BlueBotics ANT', vehicleIds: ['cb18', 'm10'], billedVehicleId: 'cb18', amount: 90_000 },
    ])
  })
})
