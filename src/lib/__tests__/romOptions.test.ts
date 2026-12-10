import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import { romOptionCatalog, type RomSellPriceLine } from '../romSellPriceLine'
import { hardwareItems, softwareItems, serviceItems } from '../quoteItems'
import { getProject, importProjectFromJson, resetProjectsCache } from '../storage'
import type { StoredProject } from '../storage'

/** A priced line with just what the option list and the quote items read. */
function line(vehicleId: string, name: string, qty: number, hardware: number, extra: Record<string, unknown> = {}): RomSellPriceLine {
  return {
    vehicleId, vehicleName: name, qty,
    vehicle: { display: { fleetSoftware: 'BlueBotics ANT', tOne: true, ...extra } },
    pricing: { hardwareSellTotal: hardware },
  } as unknown as RomSellPriceLine
}

describe('romOptionCatalog — the short ROM option list (2026-12-10)', () => {
  const lines = [line('cb18', 'CB18 AGF', 3, 630_000), line('m10', 'M10 Tunnel Type', 11, 1_980_000)]

  it('offers an Additional vehicle per vehicle type, priced at that vehicle\'s unit hardware price', () => {
    const cat = romOptionCatalog(lines)
    expect(cat.find(o => o.id === 'additionalVehicle:cb18')).toMatchObject({ label: 'Additional CB18 AGF', amount: 210_000, choices: [1, 2, 3, 4, 5] })
    expect(cat.find(o => o.id === 'additionalVehicle:m10')?.amount).toBe(180_000)
  })

  it('keeps menu order and offers years 2–5 for warranty and remote support', () => {
    const ids = romOptionCatalog(lines).map(o => o.id)
    expect(ids).toEqual(['extendedWarranty', 'remoteSupport', 'goLiveSupport24h', 'additionalVehicle:cb18', 'additionalVehicle:m10', 'additionalTraining'])
  })

  it('adds each accessory a fleet vehicle declares, once, as a yes/no option', () => {
    const ml2 = { ...line('ml2', 'ML2', 2, 200_000), vehicle: { display: {}, accessories: [{ id: 'ml2-conveyor', label: 'Conveyor interface equipment', amount: 25_000 }] } } as unknown as RomSellPriceLine
    const acc = romOptionCatalog([ml2, ml2]).filter(o => o.id === 'ml2-conveyor')
    expect(acc).toEqual([{ id: 'ml2-conveyor', label: 'Conveyor interface equipment', unit: 'each', amount: 25_000, choices: [1], note: undefined }])
  })
})

describe('quote items', () => {
  it('hardware: one line per vehicle type with its Includes and set price', () => {
    const items = hardwareItems([line('cb18', 'CB18 AGF', 3, 630_000, { includes: ['forks', 'battery', 'charger'] })])
    expect(items).toEqual([{ label: 'CB18 AGF', detail: 'Includes forks, battery, charger', qty: 3, amount: 630_000 }])
  })

  it('software: platform once, T-One, and the WMS connection when WMS is Yes — all Qty 1', () => {
    const lines = [line('a', 'A', 1, 1), line('b', 'B', 1, 1)]
    const project = { wmsRequired: true, wmsInterfaceType: 'middleware' } as StoredProject
    const items = softwareItems(lines, project)
    expect(items.map(i => [i.label, i.qty])).toEqual([['BlueBotics ANT fleet manager', 1], ['T-One', 1], ['WMS connection', 1]])
    expect(items[2].detail).toBe('By middleware')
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
