import { describe, it, expect } from 'vitest'
import { resolveFleetTiers, resolveRomSellPriceLine, type FleetComplexityBaseline } from '../romSellPriceLine'
import { migrateLegacyFields } from '../storage'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { FleetGroup } from '@/src/calc/types'
import type { TierResult } from '@/src/calc/scoreTier'

function veh(id: string): Vehicle {
  return {
    id,
    name: `Vehicle ${id}`,
    calc: { msrp: 150_000 },
  } as unknown as Vehicle
}

function group(vehicleId: string, fleetSold = 2): FleetGroup {
  return {
    vehicleId, groupRaw: fleetSold, baseFleet: fleetSold,
    charging: { method: 'plugged', runHr: null, chargeHr: null, availability: null, dutyRatio: null, offShiftCharge: null, usableKwh: null, provisional: false, sustainable: true, reason: '' },
    fleetWithCharging: fleetSold, chargingDelta: 0, utilizationDelta: 0, demand: fleetSold,
    fleetSold, binding: 'utilization',
  }
}

const scored = (tier: 1 | 2 | 3): TierResult => ({ score: 0, tier, reasons: [], notTriggered: [], needsReview: false })
const baseline: FleetComplexityBaseline = { integration: scored(2), software: scored(1) }

describe('resolveFleetTiers — one tier per axis for the whole fleet', () => {
  it('every line of a mixed fleet prices at the same tier', () => {
    const tiers = resolveFleetTiers(baseline, undefined)
    const lines = [veh('a'), veh('b')].map(v => resolveRomSellPriceLine(v, group(v.id), tiers))
    expect(lines.map(l => l?.integrationResult.tier)).toEqual([2, 2])
    expect(lines.map(l => l?.softwareResult.tier)).toEqual([1, 1])
  })

  it('the engineer’s tier replaces the score for the whole fleet, in either direction', () => {
    const tiers = resolveFleetTiers(baseline, { software: { tier: 3 }, integration: { tier: 1 } })
    expect(tiers.software.tier).toBe(3)
    expect(tiers.integration.tier).toBe(1)
    expect(tiers.integration.score).toBe(baseline.integration.score)
  })
})

describe('legacy per-vehicle overrides migrate to one fleet-wide tier', () => {
  it('takes the highest tier per axis', () => {
    const out = migrateLegacyFields(({
      romSellPriceOverrides: {
        a: { integrationTierOverride: 2, integrationOverrideReason: 'ramps' },
        b: { integrationTierOverride: 3, integrationOverrideReason: 'survey', softwareTierOverride: 1 },
      },
    }) as never) as Record<string, unknown>
    expect(out.romSellPriceOverrides).toBeUndefined()
    expect(out.romTierOverrides).toEqual({ integration: { tier: 3 }, software: { tier: 1 } })
  })
})

describe('retired minAisleWidthFt', () => {
  const run = (o: object) => migrateLegacyFields(o as never)
  it('a width typed on the intake becomes the drive aisle; a questionnaire mirror is dropped', () => {
    expect(run({ minAisleWidthFt: 9 })).toEqual({ driveAisleWidthFt: 9 })
    expect(run({ minAisleWidthFt: 6, driveAisleWidthFt: 10, rackingAisleWidthFt: 6 })).toEqual({ driveAisleWidthFt: 10, rackingAisleWidthFt: 6 })
    expect(run({ minAisleWidthFt: 6, rackingAisleWidthFt: 6 })).toEqual({ rackingAisleWidthFt: 6 })
    expect(run({ minAisleWidthFt: 0 })).toEqual({})
  })
})
