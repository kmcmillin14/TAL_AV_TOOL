import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import { romOptionMenu, type RomSellPriceLine } from '../romSellPriceLine'
import { hardwareItems, softwareItems, serviceItems } from '../quoteItems'
import { getProject, importProjectFromJson, resetProjectsCache } from '../storage'
import type { StoredProject } from '../storage'

/** A priced line with just what the option list and the quote items read. */
function line(vehicleId: string, name: string, qty: number, hardware: number, extra: Record<string, unknown> = {}): RomSellPriceLine {
  return {
    vehicleId, vehicleName: name, qty,
    vehicle: { display: { fleetSoftware: 'BlueBotics ANT', tOne: true, ...extra }, calc: { msrp: qty > 0 ? hardware / qty : 0 } },
    pricing: { hardwareSellTotal: hardware },
  } as unknown as RomSellPriceLine
}

describe('romOptionMenu — what the Add option pop-up offers (2026-12-21)', () => {
  const lines = [line('cb18', 'CB18 AGF', 3, 630_000), line('m10', 'M10 Tunnel Type', 11, 1_980_000)]

  it('lists each vehicle type at its MSRP, for the Additional rows', () => {
    const { vehicles } = romOptionMenu(lines)
    expect(vehicles.map(v => [v.vehicleId, v.msrp])).toEqual([['cb18', 210_000], ['m10', 180_000]])
  })

  it('shows the T-One rows only when a vehicle ships with T-One', () => {
    expect(romOptionMenu(lines).tOne).toBe(true)
    expect(romOptionMenu([line('a', 'A', 1, 1, { tOne: false })]).tOne).toBe(false)
  })
})

describe('quote items', () => {
  it('hardware: one line per vehicle type at its set price, its parts listed under it', () => {
    const items = hardwareItems([line('cb18', 'CB18 AGF', 3, 630_000)])
    expect(items).toEqual([{ label: 'CB18 AGF', qty: 3, amount: 630_000, parts: ['Chassis'] }])
  })

  it('software: the licenses the fleet carries, then Configuration, by name with no price of their own', () => {
    const licenses = [{ id: 'antServer', label: 'Fleet management license', qty: 1, total: 15_000 }, { id: 'tOne', label: 'T-Hive license', qty: 8, total: 40_800 }]
    expect(softwareItems(licenses)).toEqual([
      { label: 'Fleet management license', qty: 1 }, { label: 'T-Hive license', qty: 1 }, { label: 'Configuration', qty: 1 },
    ])
    expect(softwareItems([]).map(i => i.label)).toEqual(['Configuration'])
  })

  it('services: standard scope, each Qty 1', () => {
    expect(serviceItems(14).every(i => i.qty === 1)).toBe(true)
    expect(serviceItems(14)[0].detail).toBe('All 14 vehicles')
  })
})

describe('saved option selections migrate to romOptions', () => {
  type WindowSlot = { window?: unknown }
  const slot = globalThis as WindowSlot
  const originalWindow = slot.window
  let store: Map<string, string>
  beforeEach(() => {
    store = new Map()
    slot.window = { localStorage: {
      getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) },
      removeItem: (k: string) => { store.delete(k) }, clear: () => store.clear(),
    } }
    resetProjectsCache()
  })
  afterAll(() => { slot.window = originalWindow })

  const legacy = {
    romSellPriceSelectedAdderIds: ['warranty3yr', 'shift247Support', 'extendedTraining'],
    romSellPriceSelectedAccessoryIds: ['ml2-conveyor'],
  }

  it('an imported file carries its options forward; 24x7 support has no equivalent and drops', () => {
    const p = importProjectFromJson(JSON.stringify({ projectName: 'Old', ...legacy }))
    expect(p.romOptions).toEqual({ extendedWarranty: 3, additionalTraining: 1, 'ml2-conveyor': 1 })
    expect(p).not.toHaveProperty('romSellPriceSelectedAdderIds')
  })

  it('a project already in browser storage reads with its options migrated', () => {
    store.set('tal:projects', JSON.stringify([{ id: 'p1', projectName: 'Stored', ...legacy }]))
    resetProjectsCache()
    expect(getProject('p1')?.romOptions).toEqual({ extendedWarranty: 3, additionalTraining: 1, 'ml2-conveyor': 1 })
  })
})
