import { describe, expect, it } from 'vitest'
import { costPerMove, type RomSummary } from '../rom'
import type { Flow } from '../types'

const rom = { pricing: { totalMid: 900_000 }, opex: { annualOpex: 10_000 } } as RomSummary
const costs = { numberOfOperators: 0, fullyBurdenedRateUsdPerYear: 0, annualMaintenancePctOfCapex: 0, operatingDaysPerYear: 250 }
const route = (thruPerHr: number, vehicleId?: string, distanceFt = 100) => ({ id: String(thruPerHr), thruPerHr, vehicleId, distanceFt }) as Flow

describe('costPerMove', () => {
  it('is the ten-year cost over the moves of the routes the fleet is sized for', () => {
    const r = costPerMove(rom, [route(20, 'cb18'), route(30), route(40, 'cb18', 0)], 8, costs, 10)
    expect(r.lifetimeMoves).toBe(20 * 8 * 250 * 10)
    expect(r.costPerMove).toBe(2.5)
  })
  it('has no figure without a sized route', () => {
    expect(costPerMove(rom, [route(30)], 8, costs, 10).costPerMove).toBeNull()
  })
})
