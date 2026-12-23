import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { GATES } from '../gates'
import { activeRequirements } from '../trafficLight'
import type { ApplicationRequirements } from '../types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'

/** Step 2's "Active Requirements" strip named four hand-picked fields. Audited
 *  2026-10-09 against the nine gates, that list was wrong three ways:
 *   - it missed every hard gate but Weight, and every soft gate;
 *   - it advertised Aisle, which is explicitly NOT a gate;
 *   - its Transfer tag read the legacy `transferMethod`, which the Step 1 form
 *     stopped writing, so the tag never rendered while the gate was live.
 *  Deriving from GATES means the strip cannot drift from the gates again. */
let veh: Vehicle[]
beforeAll(() => {
  const dir = join(process.cwd(), 'src/content/vehicles')
  veh = readdirSync(dir).filter(x => x.endsWith('.json'))
    .map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')) as Vehicle)
})

const EMPTY = {
  maxLoadWeightLbs: 0, typicalUnitType: '', transferMethod: '', deliveryPattern: '',
} as ApplicationRequirements

describe('activeRequirements', () => {
  it('an empty project gates on nothing', () => {
    expect(activeRequirements(EMPTY, veh)).toEqual([])
  })

  it('a set requirement becomes an active one, with its gate name and severity', () => {
    const a = activeRequirements({ ...EMPTY, maxLoadWeightLbs: 2100 }, veh)
    expect(a).toHaveLength(1)
    expect(a[0]).toMatchObject({ id: 'weight', name: 'Weight Capacity', severity: 'hard' })
    expect(a[0].value).toContain('2,100')
  })

  it('REGRESSION: transferType drives the transfer gate — the legacy field does not', () => {
    // The strip read `transferMethod`, which the form stopped writing. A modern
    // project sets `transferType` and the gate runs, so the strip must see it.
    const modern = activeRequirements({ ...EMPTY, transferType: 'forklift' } as ApplicationRequirements, veh)
    expect(modern.some(r => r.id === 'transfer_method')).toBe(true)
  })

  it('REGRESSION: a drive aisle is a requirement once answered, and only then', () => {
    expect(activeRequirements(EMPTY, veh)).toEqual([])
    expect(activeRequirements({ ...EMPTY, driveAisleWidthFt: 12 }, veh).map(r => r.id)).toEqual(['drive_aisle'])
  })

  it('surfaces soft gates too, not just hard ones', () => {
    const soft = activeRequirements(
      { ...EMPTY, certifications: ['ISO 3691-4'], rampRequired: true } as ApplicationRequirements, veh)
    const ids = soft.map(r => r.id)
    expect(ids).toContain('certifications')
    expect(ids).toContain('ramp')
    expect(soft.every(r => r.severity === 'soft')).toBe(true)
  })

  it('can surface every gate in the registry — none is unreachable', () => {
    const full = {
      ...EMPTY,
      maxLoadWeightLbs: 2100, typicalUnitType: 'Standard Pallet',
      transferType: 'forklift', pickHeightFt: 0, dropHeightFt: 8,
      outdoorRequired: true, temperatureEnvironment: 'freezer',
      rampRequired: true, palletEntryType: 'stringer',
      palletStacking: 'yes', palletStackingType: 'pin_post',
      networkReady: false, specialtyApplications: ['VNA'], pickContext: 'Floor', wrapOverPockets: true, bottomBoardsBlock: 'yes', dropContext: 'Selective racking', rackingAisleWidthFt: 8, driveAisleWidthFt: 8, floorCondition: 'Rough',
      certifications: ['FM Approved'], loadLengthIn: 48, loadWidthIn: 40, loadHeightIn: 48,
    } as ApplicationRequirements
    const ids = new Set(activeRequirements(full, veh).map(r => r.id))
    // The cart train is checked on a tow-cart move only.
    for (const r of activeRequirements({ ...full, transferType: 'tow_cart', cartsPerTrain: 3 }, veh)) ids.add(r.id)
    for (const g of GATES) expect(ids.has(g.id), g.id).toBe(true)
  })
})

describe('load_size gate (soft, 2026-12-11)', () => {
  const run = (app: Partial<ApplicationRequirements>, calc: Record<string, unknown>) =>
    GATES.find(g => g.id === 'load_size')!.run({ calc } as never, { ...EMPTY, ...app } as ApplicationRequirements)
  const lim = { maxLoadLengthIn: 48, maxLoadWidthIn: 40, maxLoadHeightIn: 60 }
  it('passes a load within the limits, turned or not', () => {
    expect(run({ loadLengthIn: 40, loadWidthIn: 48, loadHeightIn: 50 }, lim)).toMatchObject({ passed: true, skipped: false, severity: 'soft' })
  })
  it('fails (soft) a load over any limit — every declared load is checked', () => {
    const r = run({ loads: [{ loadId: 'a', unitType: 'Pallet', lengthIn: 48, widthIn: 40, heightIn: 48 }, { loadId: 'b', unitType: 'Crate', lengthIn: 60, widthIn: 40, heightIn: 20 }] }, lim)
    expect(r).toMatchObject({ passed: false, skipped: false, severity: 'soft' })
    expect(r.reason).toContain('Bigger than')
  })
  it('a blank or part-given size is a review; a vehicle with no limits on file skips', () => {
    expect(run({}, lim)).toMatchObject({ passed: false, skipped: false, severity: 'soft', unanswered: true })
    expect(run({ loadLengthIn: 40 }, lim)).toMatchObject({ passed: false, unanswered: true })
    expect(run({ loadLengthIn: 70 }, lim).unanswered).toBeFalsy()   // already too long: a real miss
    expect(run({ loadLengthIn: 48 }, {}).skipped).toBe(true)
  })
})
