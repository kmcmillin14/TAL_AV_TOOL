import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import { romOptionMenu, type RomSellPriceLine } from '../romSellPriceLine'
import { hardwareItems, softwareItems, serviceItems } from '../quoteItems'
import { getProject, importProjectFromJson, resetProjectsCache } from '../storage'
import type { StoredProject } from '../storage'

/** A priced line with just what the option list and the quote items read. */
function line(vehicleId: string, name: string, qty: number, hardware: number, extra: Record<string, unknown> = {}): RomSellPriceLine {
  return {
    vehicleId, vehicleName: name, qty,
    vehicle: { display: { fleetSoftware: 'BlueBotics ANT', tOne: true, ...extra }, calc: {} },
    pricing: { hardwareSellTotal: hardware },
  } as unknown as RomSellPriceLine
}

describe('romOptionMenu — what the Add option pop-up offers (2026-12-21)', () => {
  const lines = [line('cb18', 'CB18 AGF', 3, 630_000), line('m10', 'M10 Tunnel Type', 11, 1_980_000)]

  it('lists each vehicle type at its unit hardware price, for the Additional rows', () => {
    const { vehicles } = romOptionMenu(lines)
    expect(vehicles.map(v => [v.vehicleId, v.unitPrice, v.msrp])).toEqual([['cb18', 210_000, null], ['m10', 180_000, null]])
  })

  it('shows the T-One rows only when a vehicle ships with T-One', () => {
    expect(romOptionMenu(lines).tOne).toBe(true)
    expect(romOptionMenu([line('a', 'A', 1, 1, { tOne: false })]).tOne).toBe(false)
  })
})

describe('quote items', () => {
  it('hardware: one line per vehicle type with its Includes and set price', () => {
    const items = hardwareItems([line('cb18', 'CB18 AGF', 3, 630_000, { includes: ['forks', 'battery', 'charger'] })])
    expect(items).toEqual([{ label: 'CB18 AGF', detail: 'Includes forks, battery, charger', qty: 3, amount: 630_000 }])
  })

  it('software: platform once and the WMS connection when WMS is Yes — all Qty 1 (T-One is a license now)', () => {
    const lines = [line('a', 'A', 1, 1), line('b', 'B', 1, 1)]
    const project = { wmsRequired: true, wmsInterfaceType: 'middleware' } as StoredProject
    const items = softwareItems(lines, project)
    expect(items.map(i => [i.label, i.qty])).toEqual([['BlueBotics ANT fleet manager', 1], ['WMS connection', 1]])
    expect(items[1].detail).toBe('By middleware')
    expect(softwareItems(lines, {} as StoredProject).map(i => i.label)).not.toContain('WMS connection')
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
