// Pre-launch audit (2026-12-23): answers that used to reach the wrong fit, fleet size or price.
import { beforeAll, describe, expect, it } from 'vitest'
import { loadVehicleLibrary, type Vehicle } from '../vehicleLibrary'
import { appRequirementsFromProject } from '../appRequirements'
import { activeRequirements, qualifyVehicle } from '../../calc/trafficLight'
import { wholeVehicles } from '../../calc/flowMetrics'
import { QUESTIONS, isAnswered, isOn } from '../complexityMatrix'
import { requirementsTitle } from '../pptx/takeaways'
import { capacityDisplay } from '../vehicleDisplay'
import { parseImperialInput } from '../utils/units'
import type { StoredProject } from '../storage'

let fleet: Vehicle[]
beforeAll(async () => { fleet = await loadVehicleLibrary() })
const load = (o: object = {}) => ({ id: 'a', unitType: 'Standard Pallet', weightLbs: 1000, lengthIn: 48, widthIn: 40, heightIn: 40, ...o })
const project = (o: object) => ({ flows: [], networkReady: true, outdoorRequired: false, temperatureEnvironment: 'ambient', ...o }) as unknown as StoredProject
const check = (id: string, o: object) => qualifyVehicle(fleet.find(v => v.id === id)!, appRequirementsFromProject(project(o)))
const gate = (r: ReturnType<typeof check>, id: string) => [...r.hardGates, ...r.softPreferences].find(g => g.gateId === id)!

describe('fit', () => {
  it("a second load's blank weight is unanswered, not the first load's", () => {
    const r = check('cb18', { maxLoadWeightLbs: 1000, loads: [load(), load({ id: 'b', weightLbs: undefined })] })
    expect(r.hardGates.filter(g => g.gateId === 'weight').map(g => g.skipped)).toEqual([false, true])
  })
  it('an old lift answer does not override the transfer chosen now', () => {
    const now = { loads: [load()], transferType: 'forklift', pickHeightFt: 0, dropHeightFt: 10 }
    expect(gate(check('cb18', { ...now, liftTypeNeeded: 'floor' }), 'lift_height')).toEqual(gate(check('cb18', now), 'lift_height'))
    expect(gate(check('ebase7', { ...now, liftTypeNeeded: 'floor' }), 'lift_height').passed).toBe(false)
  })
  it('a lift table cannot pick from the floor, with the drop still blank', () => {
    expect(gate(check('ebase7', { loads: [load()], transferType: 'lift_table', pickHeightFt: 0 }), 'lift_height').passed).toBe(false)
  })
  it('swapped or single temperatures are still held to both limits', () => {
    const cb18 = fleet.find(v => v.id === 'cb18')!
    const hot = { loads: [load()], tempMinF: cb18.specs.tempMaxF + 20 }
    expect(gate(check('cb18', hot), 'temperature_env').passed).toBe(false)
    expect(gate(check('cb18', { loads: [load()], tempMinF: 60, tempMaxF: cb18.specs.tempMinF - 20 }), 'temperature_env').passed).toBe(false)
  })
  it('a hidden pallet entry side does not count for totes', () => {
    expect(appRequirementsFromProject(project({ palletEntryType: 'four_way', loads: [load({ unitType: 'Tote' })] })).palletEntryType).toBeUndefined()
  })
  it('the requirement strip covers every load', () => {
    const app = appRequirementsFromProject(project({ loads: [load(), load({ id: 'b', weightLbs: 3000 })] }))
    expect(activeRequirements(app, fleet).find(r => r.id === 'weight')!.value).toBe('1,000 lbs · 3,000 lbs')
  })
  it('the printed metric capacity fits the vehicle when typed back in', () => {
    for (const v of fleet) {
      const kg = capacityDisplay(v, 'metric').replace(/[^\d.]/g, '')
      expect(parseImperialInput(kg, 'lbs', 'metric')).toBeLessThanOrEqual(v.calc.maxWeightLbs)
    }
  })
})

describe('fleet and price', () => {
  it('an exact demand is not rounded up to one more vehicle', () => {
    expect(wholeVehicles(0.1 + 0.2 - 0.3 + 7)).toBe(7)
    expect([0, 7.01].map(wholeVehicles)).toEqual([0, 8])
  })
  const all = [...QUESTIONS.software, ...QUESTIONS.integration]
  it('an Other load on the intake scores as a custom load', () => {
    const q = all.find(x => x.id === 'customLoad')!
    expect(isOn(q, project({ loads: [load({ unitType: 'Other' })] }))).toBe(true)
    expect(isOn(q, project({ unitLoadTypes: ['Other'], loads: [load()] }))).toBe(false)
  })
  it('"Not sure" on stacking stays unanswered', () => {
    expect(isAnswered(all.find(x => x.id === 'palletStacking')!, project({ palletStacking: 'not_sure' }))).toBe(false)
  })
  it("the deck title names the heaviest load, not the first", () => {
    expect(requirementsTitle(project({ maxLoadWeightLbs: 50, typicalUnitType: 'Tote', loads: [load({ unitType: 'Tote', weightLbs: 50 }), load({ id: 'b', weightLbs: 2500 })] })))
      .toBe('Moving 2,500-lb pallets')
  })
})
