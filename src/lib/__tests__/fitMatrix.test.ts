// The owner's reviewed fit matrix (2026-12-22): each vehicle starts on the job it is built for, then ONE
// customer answer changes. This is the agreed result for every gate; change a row only on the owner's word.
// Columns: CB18 · 8HBC40A · E7 · ML2 · 8TB50A · M10.  F fits · R review · N no · - not answered.
import { beforeAll, describe, expect, it } from 'vitest'
import { loadVehicleLibrary, type Vehicle } from '../vehicleLibrary'
import { appRequirementsFromProject } from '../appRequirements'
import { qualifyVehicle } from '../../calc/trafficLight'
import type { StoredProject } from '../storage'

type Answers = Record<string, unknown> & { loads: Array<Record<string, unknown>> }
type Change = (p: Answers) => Answers

const pallet = { id: 'l', unitType: 'Standard Pallet', lengthIn: 45, widthIn: 40, heightIn: 50, weightLbs: 400 }
const tote = { id: 'l', unitType: 'Tote', lengthIn: 24, widthIn: 16, heightIn: 12, weightLbs: 50 }
const cart = { id: 'l', unitType: 'Cart', lengthIn: 50, widthIn: 40, heightIn: 50, weightLbs: 400 }
const site = { outdoorRequired: false, temperatureEnvironment: 'ambient', rampRequired: false, palletStacking: 'no', maxRampGrade: 0, networkReady: true }
const JOBS: Array<[id: string, job: Answers]> = [
  ['cb18', { ...site, loads: [pallet], transferType: 'forklift', pickHeightFt: 0, dropHeightFt: 10 }],
  ['8hbc40a', { ...site, loads: [pallet], transferType: 'pallet_truck' }],
  ['ebase7', { ...site, loads: [pallet], transferType: 'lift_table' }],
  ['ml2', { ...site, loads: [tote], transferType: 'conveyor' }],
  ['8tb50a', { ...site, loads: [cart], transferType: 'tow_cart' }],
  ['m10', { ...site, loads: [cart], transferType: 'tow_cart' }],
]

const same: Change = p => p
const set = (o: object): Change => p => ({ ...p, ...o })
const load = (o: object): Change => p => ({ ...p, loads: p.loads.map(l => ({ ...l, ...o })) })
const size = (lengthIn: number | null, widthIn: number | null, heightIn: number | null) => load({ lengthIn, widthIn, heightIn })
/** A 48 in wide cart: a *Cart* load gives its own width (the form then hides the cart size boxes). */
const cartAisle = (driveAisleWidthFt: number): Change => p => ({ ...p, driveAisleWidthFt, cartWidthIn: 48,
  loads: p.loads?.map(l => (l.unitType === 'Cart' ? { ...l, widthIn: 48 } : l)) })
const aisle = (driveAisleWidthFt: number, lengthIn: number, widthIn: number): Change => p => ({ ...size(lengthIn, widthIn, 48)(p), driveAisleWidthFt })
const move = (transferType?: string, pickHeightFt: number | null = null, dropHeightFt: number | null = null) => set({ transferType, pickHeightFt, dropHeightFt })

const MATRIX: Record<string, Array<[answer: string, change: Change, results: string]>> = {
  'Starting point': [
    ['The job each vehicle is built for', same, 'FFFFFF'],
  ],
  'Load type': [
    ['Standard pallet', load({ unitType: 'Standard Pallet' }), 'FFFNFF'],
    ['Tote', load({ unitType: 'Tote' }), 'NNFFFF'],
    ['Cart', load({ unitType: 'Cart' }), 'NNNFFF'],
    ['Rack', load({ unitType: 'Rack' }), 'FFFNNN'],
    ['Roll', load({ unitType: 'Roll' }), 'NNNNNN'],
    ['Other', load({ unitType: 'Other' }), 'RRRRRR'],
    ['Not answered', load({ unitType: '' }), '------'],
  ],
  'Load weight': [
    ['440 lb', load({ weightLbs: 440 }), 'FFFFFF'],
    ['1,000 lb', load({ weightLbs: 1000 }), 'FFFNFF'],
    ['2,200 lb', load({ weightLbs: 2200 }), 'FFFNFF'],
    ['2,645 lb', load({ weightLbs: 2645 }), 'FFFNFN'],
    ['4,000 lb', load({ weightLbs: 4000 }), 'FFNNFN'],
    ['5,000 lb', load({ weightLbs: 5000 }), 'NFNNFN'],
    ['7,054 lb', load({ weightLbs: 7054 }), 'NFNNFN'],
    ['10,000 lb', load({ weightLbs: 10000 }), 'NNNNFN'],
    ['10,100 lb', load({ weightLbs: 10100 }), 'NNNNNN'],
    ['Not answered', load({ weightLbs: null }), '------'],
  ],
  'Load size (L × W × H)': [
    ['24 × 16 × 14 in', size(24, 16, 14), 'FFFFFF'],
    ['40 × 48 × 50 in (GMA pallet)', size(48, 40, 50), 'FFRRFF'],
    ['47.2 × 31.5 × 50 in (Euro pallet)', size(47.2, 31.5, 50), 'FFRRFF'],
    ['48 × 48 × 72 in', size(48, 48, 72), 'FFRNFF'],
    ['60 × 48 × 50 in', size(60, 48, 50), 'FRRNFF'],
    ['60 × 48 × 84 in', size(60, 48, 84), 'RRRNRR'],
    ['120 × 60 × 50 in', size(120, 60, 50), 'RRRNRR'],
    ['Not answered', size(null, null, null), 'RRRRRR'],
    ['Height missing', size(24, 16, null), 'RRRRRR'],
  ],
  'Pallet entry': [
    ['Stringer (2-way)', set({ palletEntryType: 'stringer' }), 'FRFFFF'],
    ['Block (4-way)', set({ palletEntryType: 'block' }), 'FRFFFF'],
    ['Not sure', set({ palletEntryType: 'not_sure' }), 'FRFFFF'],
  ],
  'Stacking': [
    ['No', set({ palletStacking: 'no' }), 'FFFFFF'],
    ['Yes, flat bottom', set({ palletStacking: 'yes', palletStackingType: 'flat' }), 'RNNNNN'],
    ['Yes, other', set({ palletStacking: 'yes', palletStackingType: 'other' }), 'RNNNNN'],
    ['Yes, pin and post or cup and cap', set({ palletStacking: 'yes', palletStackingType: 'pin_post' }), 'NNNNNN'],
    ['Yes, type not given', set({ palletStacking: 'yes' }), 'RNNNNN'],
    ['Not sure', set({ palletStacking: 'not_sure' }), 'RRRRRR'],
  ],
  'How the load is moved': [
    ['Forklift, floor to 6 ft', move('forklift', 0, 6), 'FNNNNN'],
    ['Forklift, floor to 14 ft', move('forklift', 0, 14), 'FNNNNN'],
    ['Forklift, floor to 18 ft', move('forklift', 0, 18), 'NNNNNN'],
    ['Forklift, heights not given', move('forklift'), 'FNNNNN'],
    ['Lift table, both at 3 ft', move('lift_table', 3, 3), 'FNFFNN'],
    ['Lift table, both at 18 ft', move('lift_table', 18, 18), 'NNNNNN'],
    ['Lift table, 1 ft to 4 ft', move('lift_table', 1, 4), 'FNFFNN'],
    ['Lift table, floor to floor', move('lift_table', 0, 0), 'FNNNNN'],
    ['Pallet truck, floor to floor', move('pallet_truck', 0, 0), 'FFNNNN'],
    ['Pallet truck, floor to 6 ft', move('pallet_truck', 0, 6), 'FNNNNN'],
    ['Conveyor, heights not given', move('conveyor'), 'FNFFNN'],
    ['Conveyor, both at 3 ft', move('conveyor', 3, 3), 'FNFFNN'],
    ['Conveyor, 2 ft to 3 ft', move('conveyor', 2, 3), 'FNNNNN'],
    ['Tow cart', move('tow_cart'), 'NNNNFF'],
    ['Tow cart, picking at 6 ft', move('tow_cart', 6, 0), 'NNNNFF'],
    ['Custom', move('custom'), 'RRRRRR'],
    ['Not answered', move(undefined), '------'],
  ],
  'Indoor or outdoor': [
    ['Indoor', set({ outdoorRequired: false }), 'FFFFFF'],
    ['Outdoor', set({ outdoorRequired: true }), 'NNNNNN'],
    ['Not answered', set({ outdoorRequired: undefined }), '------'],
  ],
  'Temperature': [
    ['Ambient', set({ temperatureEnvironment: 'ambient' }), 'FFFFFF'],
    ['Refrigerated', set({ temperatureEnvironment: 'refrigerated' }), 'RRRRRR'],
    ['Freezer', set({ temperatureEnvironment: 'freezer' }), 'NNNNNN'],
    ['Not answered', set({ temperatureEnvironment: undefined }), '------'],
    ['Ambient, up to 100°F', set({ tempMaxF: 100 }), 'FFNFFF'],
    ['Ambient, up to 115°F', set({ tempMaxF: 115 }), 'NNNNNN'],
    ['Ambient, down to 35°F', set({ tempMinF: 35 }), 'FFNFFN'],
    ['Refrigerated, 35°F given', set({ temperatureEnvironment: 'refrigerated', tempMinF: 35 }), 'RRNRRN'],
  ],
  'Ramps': [
    ['None', set({ rampRequired: false }), 'FFFFFF'],
    ['Yes, slope not given', set({ rampRequired: true }), 'RRRRRR'],
    ['3% or less', set({ rampRequired: true, maxRampGrade: 3 }), 'FFFFFF'],
    ['Over 3%', set({ rampRequired: true, maxRampGrade: 3.5 }), 'NNNNNN'],
    ['Not sure', set({ rampRequired: undefined, unsureAnswers: ['rampRequired'] }), 'RRRRRR'],
  ],
  'Certifications': [
    ['ISO 3691-4', set({ certifications: ['ISO 3691-4'] }), 'FRFRRR'],
    ['ANSI B56.1', set({ certifications: ['ANSI B56.1'] }), 'FRRRRR'],
    ['ANSI B56.5', set({ certifications: ['ANSI B56.5'] }), 'FFFFFF'],
    ['RIA R15.08', set({ certifications: ['RIA R15.08'] }), 'NNNNNN'],
    ['Cleanroom', set({ certifications: ['Cleanroom'] }), 'NNNNNN'],
    ['Food Grade', set({ certifications: ['Food Grade'] }), 'NNNNNN'],
    ['ATEX', set({ certifications: ['ATEX'] }), 'NNNNNN'],
    ['IECEx', set({ certifications: ['IECEx'] }), 'NNNNNN'],
    ['VDA 5050', set({ certifications: ['VDA 5050'] }), 'NNNNNN'],
  ],
  'Site answers': [
    ['Drive aisle 5.2 ft', set({ driveAisleWidthFt: 5.2 }), 'FFFFFF'],
    ['Drive aisle 5 ft', set({ driveAisleWidthFt: 5 }), 'NFFFFF'],
    ['Drive aisle 3.5 ft', set({ driveAisleWidthFt: 3.5 }), 'NNNFNN'],
    ['Drive aisle 4.5 ft, 48 in wide cart', cartAisle(4.5), 'NRRFNN'],
    ['Drive aisle 5.2 ft, 48 in wide cart', cartAisle(5.2), 'FFFFFF'],
    ['Drive aisle 4.6 ft, 48 × 40 in load', aisle(4.6, 48, 40), 'NRRRFF'],
    ['Drive aisle 4.2 ft, 48 × 40 in load', aisle(4.2, 48, 40), 'NNNNNN'],
    ['Racking aisle 8 ft, no racking stop', set({ rackingAisleWidthFt: 8 }), 'FFFFFF'],
    ['Racking aisle 14 ft, placing into a rack', set({ rackingAisleWidthFt: 14, dropContext: 'Selective racking' }), 'FFFFFF'],
    ['Racking aisle 13 ft, placing into a rack', set({ rackingAisleWidthFt: 13, dropContext: 'Selective racking' }), 'FRFFFF'],
    ['Racking aisle 11.5 ft, placing into a rack', set({ rackingAisleWidthFt: 11.5, dropContext: 'Selective racking' }), 'RNFFFF'],
    ['Racking aisle 8 ft, placing into a rack', set({ rackingAisleWidthFt: 8, dropContext: 'Selective racking' }), 'NNFFFF'],
    ['Very narrow aisle (VNA)', set({ specialtyApplications: ['VNA'] }), 'NNNNNN'],
    ['High reach (no longer asked: the lift height decides)', set({ specialtyApplications: ['High reach'] }), 'FFFFFF'],
    ['Trailer loading or unloading', set({ trailerWork: true, pickContext: 'Trailer' }), 'RNNNNN'],
    ['Drive-in or pushback rack', set({ dropContext: 'Drive-in rack' }), 'RNNNNN'],
    ['Floor condition: rough', set({ floorCondition: 'Rough' }), 'RRRRRR'],
    ['Wash-down', set({ dustMoisture: ['Wash-down required'] }), 'NNNNNN'],
    ['Dusty', set({ dustMoisture: ['Dusty environment'] }), 'RRRRRR'],
    ['Forklift or pedestrian traffic', set({ sharedTrafficTypes: ['Manual forklifts', 'Pedestrians'] }), 'FFFFFF'],
    ['Wrap over the pallet pockets', set({ pricingAnswers: { loadChecks: ['wrap'] } }), 'RRFFFF'],
    ['Boards across the pallet bottom', set({ bottomBoardsBlock: 'yes' }), 'RRFFFF'],
    ['Boards across the bottom, not sure', set({ bottomBoardsBlock: 'not_sure' }), 'RRFFFF'],
    ['No Wi-Fi on the routes', set({ networkReady: false }), 'NNNNNN'],
    ['Wi-Fi not answered', set({ networkReady: undefined }), 'RRRRRR'],
  ],
  'Cart train': [
    ['3 carts, 2,000 lb in all', set({ cartsPerTrain: 3, trainWeightLbs: 2000 }), 'FFFFFF'],
    ['3 carts, 6,000 lb in all', set({ cartsPerTrain: 3, trainWeightLbs: 6000 }), 'FFFFFN'],
    ['3 carts, 12,000 lb in all', set({ cartsPerTrain: 3, trainWeightLbs: 12000 }), 'FFFFNN'],
    ['3 carts, total weight not given', set({ cartsPerTrain: 3 }), 'FFFFRR'],
    ['Under the cart: 10 in high, 24 in wide', set({ cartClearHeightIn: 10, cartClearWidthIn: 24 }), 'FFFFFF'],
    ['Under the cart: 6 in high', set({ cartClearHeightIn: 6 }), 'FFFFFN'],
    ['Under the cart: 14 in wide', set({ cartClearWidthIn: 14 }), 'FFFFFN'],
  ],
}

const CODE = { GREEN: 'F', YELLOW: 'R', RED: 'N', INCOMPLETE: '-' } as const
let fleet: Vehicle[]
beforeAll(async () => { fleet = await loadVehicleLibrary() })

describe.each(Object.entries(MATRIX))('fit matrix: %s', (_gate, rows) => {
  it.each(rows)('%s', (_answer, change, results) => {
    const got = JOBS.map(([id, job]) => {
      const vehicle = fleet.find(v => v.id === id)!
      return CODE[qualifyVehicle(vehicle, appRequirementsFromProject(change(job) as unknown as StoredProject)).status]
    }).join('')
    expect(got).toBe(results)
  })
})
