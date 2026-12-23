// Site scenarios against the real vehicle library (owner, 2026-12-22): the cases an integration engineer
// would try first. Each one passed a vehicle that could not do the job before these rules.
import { describe, expect, it } from 'vitest'
import { qualifyVehicle } from '../trafficLight'
import type { ApplicationRequirements } from '../types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import cb18 from '../../content/vehicles/cb18.json'
import ml2 from '../../content/vehicles/ml2.json'
import e7 from '../../content/vehicles/ebase7.json'
import m10 from '../../content/vehicles/m10.json'
import tb50a from '../../content/vehicles/8tb50a.json'
import hbc40a from '../../content/vehicles/8hbc40a.json'

const FLEET = { cb18, ml2, e7, m10, tb50a, hbc40a } as unknown as Record<string, Vehicle>
const SITE = { transferMethod: '', deliveryPattern: '', maxLoadWeightLbs: 2000, typicalUnitType: 'Standard Pallet', outdoorRequired: false, temperatureEnvironment: 'ambient', rampRequired: false, palletStacking: 'no', networkReady: true, loadLengthIn: 24, loadWidthIn: 16, loadHeightIn: 12 } as const
const SIZE = { lengthIn: 24, widthIn: 16, heightIn: 12 }
const run = (id: string, o: Partial<ApplicationRequirements>) => qualifyVehicle(FLEET[id], { ...SITE, ...o })
const status = (o: Partial<ApplicationRequirements>, ...ids: string[]) => ids.map(id => run(id, o).status)

describe('site scenarios', () => {
  it('8HBC40A is limited to its automated rating', () => {
    expect(status({ transferType: 'pallet_truck', maxLoadWeightLbs: 7000 }, 'hbc40a')).toEqual(['GREEN'])
    expect(status({ transferType: 'pallet_truck', maxLoadWeightLbs: 7500 }, 'hbc40a')).toEqual(['RED'])
  })
  it('floor pallets need a vehicle that picks from the floor', () => {
    expect(status({ transferType: 'pallet_truck' }, 'cb18', 'hbc40a', 'e7')).toEqual(['GREEN', 'GREEN', 'RED'])
    expect(status({ transferType: 'lift_table', pickHeightFt: 0, dropHeightFt: 0 }, 'e7')).toEqual(['RED'])
  })
  it('a pallet-truck move still has to reach a height it is given', () => {
    expect(status({ transferType: 'pallet_truck', pickHeightFt: 0, dropHeightFt: 6 }, 'cb18', 'hbc40a')).toEqual(['GREEN', 'RED'])
  })
  it('a lift table moves within its deck range; a conveyor needs both heights the same', () => {
    expect(status({ transferType: 'lift_table', pickHeightFt: 20, dropHeightFt: 20 }, 'cb18')).toEqual(['RED'])
    expect(status({ transferType: 'lift_table', pickHeightFt: 1, dropHeightFt: 4 }, 'cb18', 'e7')).toEqual(['GREEN', 'GREEN'])
    // Each height counts, not just the higher one.
    expect(status({ transferType: 'lift_table', pickHeightFt: 0, dropHeightFt: 3 }, 'e7')).toEqual(['RED'])
    expect(status({ transferType: 'conveyor', pickHeightFt: 2, dropHeightFt: 3 }, 'cb18', 'e7')).toEqual(['GREEN', 'RED'])
  })
  it('a lift table is a review until its deck height is on file, then passes or fails on it', () => {
    const app = { transferType: 'conveyor', typicalUnitType: 'Tote', maxLoadWeightLbs: 50, pickHeightFt: 8, dropHeightFt: 8 } as const
    const noDeck = { ...FLEET.ml2, calc: { ...FLEET.ml2.calc, deckHeightFt: undefined } }
    expect(qualifyVehicle(noDeck, { ...SITE, ...app }).status).toBe('YELLOW')
    const withDeck = { ...FLEET.ml2, calc: { ...FLEET.ml2.calc, deckHeightFt: { min: 2, max: 4 } } }
    expect(qualifyVehicle(withDeck, { ...SITE, ...app }).status).toBe('RED')
    expect(qualifyVehicle(withDeck, { ...SITE, ...app, pickHeightFt: 3, dropHeightFt: 3 }).status).toBe('GREEN')
  })
  it('only the CB18 stacks', () => {
    const flat = { palletStacking: 'yes', palletStackingType: 'flat' } as const
    expect(status({ ...flat, transferType: 'pallet_truck' }, 'cb18', 'hbc40a', 'e7')).toEqual(['YELLOW', 'RED', 'RED'])
    expect(status({ ...flat, transferType: 'tow_cart' }, 'm10', 'tb50a')).toEqual(['RED', 'RED'])
    expect(status({ palletStacking: 'not_sure', transferType: 'pallet_truck' }, 'hbc40a')).toEqual(['YELLOW'])
    // Beside pallets, the totes are not stacked: the ML2 keeps its load.
    const loads = [{ loadId: 'tote', unitType: 'Tote', weightLbs: 50, ...SIZE }, { loadId: 'pal', unitType: 'Standard Pallet', weightLbs: 2000, ...SIZE }]
    expect(status({ ...flat, loads, transferType: 'conveyor' }, 'ml2')).toEqual(['GREEN'])
    expect(status({ ...flat, loads: loads.slice(0, 1), transferType: 'conveyor' }, 'ml2')).toEqual(['RED'])
  })
  it('refrigerated is a review, and says when the site is colder than the vehicle', () => {
    const cold = { transferType: 'tow_cart', temperatureEnvironment: 'refrigerated' } as const
    expect(status(cold, 'm10', 'tb50a')).toEqual(['YELLOW', 'YELLOW'])
    const why = (o: object) => run('m10', { ...cold, ...o }).softPreferences.find(g => g.gateId === 'temperature_env')!.reason
    expect(why({})).toBe('Rated only down to 50°F — confirm')
    expect(why({ tempMinF: 52 })).toBe('Confirm condensation with vendor')
  })
  it('trailer work on one move does not rule out a tugger on another', () => {
    const transfers = [
      { transferId: 'a', label: 'Dock', transferType: 'forklift' as const, pickContext: 'Trailer', dropContext: 'Floor' },
      { transferId: 'b', label: 'Line feed', transferType: 'tow_cart' as const, pickContext: 'Floor', dropContext: 'Machine' },
    ]
    const app = { transferType: 'forklift', pickContext: 'Trailer', dropContext: 'Floor', trailerWork: true } as const
    expect(status({ ...app, transfers }, 'cb18', 'tb50a', 'hbc40a')).toEqual(['YELLOW', 'GREEN', 'RED'])
    expect(status(app, 'cb18', 'hbc40a')).toEqual(['YELLOW', 'RED'])
  })
  it('a move tied to a load needs a vehicle that takes both', () => {
    const loads = [{ loadId: 'tote', unitType: 'Tote', weightLbs: 50, ...SIZE }, { loadId: 'pal', unitType: 'Standard Pallet', weightLbs: 2000, ...SIZE }]
    const moves = (tied: boolean) => [
      { transferId: 'a', label: 'Conveyor line', transferType: 'conveyor' as const, loadId: tied ? 'tote' : null },
      { transferId: 'b', label: 'Racking', transferType: 'forklift' as const, dropHeightFt: 10, loadId: tied ? 'pal' : null },
    ]
    const at = (tied: boolean) => status({ loads, transfers: moves(tied), transferType: 'conveyor' }, 'cb18', 'ml2', 'e7')
    expect(at(true)).toEqual(['GREEN', 'GREEN', 'GREEN'])   // the E7 takes the totes too; the CB18 only the pallets
    // The 8HBC40A takes the pallets but does neither move; an ML2 with only the racking move left can't do it.
    expect(status({ loads, transfers: moves(true), transferType: 'conveyor' }, 'hbc40a')).toEqual(['RED'])
    const swapped = moves(true).map((m, i) => ({ ...m, loadId: i ? 'tote' : 'pal' }))
    expect(status({ loads, transfers: swapped, transferType: 'conveyor' }, 'ml2')).toEqual(['RED'])
    expect(run('ml2', { loads, transfers: swapped, transferType: 'conveyor' }).perTransfer![0]).toMatchObject({ passed: false, reason: 'Does not take Standard Pallet' })
  })
  it('a train is weighed with the load its move is tied to', () => {
    const train = { cartsPerTrain: 4, transferType: 'tow_cart' as const,
      loads: [{ loadId: 'a', unitType: 'Tote', weightLbs: 100, ...SIZE }, { loadId: 'b', unitType: 'Standard Pallet', weightLbs: 3500, ...SIZE }],
      transfers: [{ transferId: '1', label: 'Tow', transferType: 'tow_cart' as const, loadId: 'a' }, { transferId: '2', label: 'Lift', transferType: 'forklift' as const, loadId: 'b' }] }
    expect(run('m10', train).perTransfer![0].passed).toBe(true)
  })
  it('a metric width reads to 0.01 ft, never wider than it is', () => {
    expect(run('cb18', { driveAisleWidthFt: 3.7 / 0.3048 }).hardGates.find(g => g.gateId === 'drive_aisle')!.requiredValue).toBe('12.13 ft aisle')
  })
  it('aisles compare unrounded: half an inch short is short, and exactly enough is enough', () => {
    const drive = (ft: number) => run('tb50a', { driveAisleWidthFt: ft }).hardGates.find(g => g.gateId === 'drive_aisle')!
    expect(drive(4.3)).toMatchObject({ passed: false, vehicleValue: '4.33 ft to drive' })   // passed when the need was rounded to 4.3
    expect(run('tb50a', { driveAisleWidthFt: 4.33 }).hardGates.some(g => g.gateId === 'drive_aisle' && !g.passed)).toBe(false)
  })
})
