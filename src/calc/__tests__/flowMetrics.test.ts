import { describe, it, expect } from 'vitest'
import { needsLiftHeight, averageSpeed, cycleBreakdown, routeSpeedFps, sizedFlows, waitingFlows, sizedMovesPerHr, liftSeconds } from '../flowMetrics'
import type { Traffic } from '../types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'

const cb18: Pick<Vehicle, 'calc' | 'transferMethods'> = {
  calc: {
    speedLoadedFps: 9.84,
    speedUnloadedFps: 11.5,
    liftSpeedFps: 0.65,
  } as Vehicle['calc'],
  transferMethods: [
    { method: 'Fork', loadTimeSec: 5, unloadTimeSec: 5 },
    { method: 'Lift Platform', loadTimeSec: 8, unloadTimeSec: 8, lifts: true },
  ],
}

type Route = Parameters<typeof cycleBreakdown>[0]
/** 100 ft on an older project's 50% pace, unless the test says otherwise. */
const trip = (over: Partial<Route> = {}, vehicle: Partial<typeof cb18> = {}, site: Traffic = 'shared') =>
  cycleBreakdown({ distanceFt: 100, routeLayout: 'medium', liftHeightFt: 0, ...over }, { ...cb18, ...vehicle } as Vehicle, site)
const calc = (over: object) => ({ calc: { ...cb18.calc, ...over } as Vehicle['calc'] })

describe('averageSpeed', () => {
  const route = { distanceFt: 400, routeLayout: 'medium', turns: 'some' } as const
  const top = 9.84

  it('works a new flow out from its distance, turns and traffic', () => {
    // 4 turns, five 80 ft straights, 2.3 ft/s², turns at half speed: 8.14 ft/s, then shared traffic ×0.6.
    const v = averageSpeed(route, cb18.calc, 'shared')!
    expect(v.loaded).toBeCloseTo(4.89, 1)
    expect(v.basis).toBe('3–6 turns, shared traffic')
  })
  it('never beats the top speed, and nears it on a long straight', () => {
    expect(routeSpeedFps(20_000, top, undefined, 0, 'clear')).toBeCloseTo(top * 0.8, 0)
    expect(routeSpeedFps(5, top, undefined, 8, 'clear')).toBeGreaterThan(0)
  })
  it('is slower with more turns, more traffic or a shorter route', () => {
    const at = (o: object, site: Traffic = 'shared') => averageSpeed({ ...route, ...o }, cb18.calc, site)!.loaded
    expect(at({ turns: 'few' })).toBeGreaterThan(at({}))
    expect(at({ turns: 'many' })).toBeLessThan(at({}))
    expect(at({ distanceFt: 60 })).toBeLessThan(at({}))
    expect(at({}, 'busy')).toBeLessThan(at({}, 'clear'))
    expect(at({ traffic: 'clear' }, 'busy')).toBe(at({}, 'clear'))
  })
  it('keeps an older flow on the pace it was saved with, whatever the site’s traffic', () => {
    for (const [routeLayout, share] of [['low', 0.3], ['medium', 0.5], ['high', 0.7]] as const)
      expect(averageSpeed({ distanceFt: 400, routeLayout }, cb18.calc, 'busy')!.loaded).toBeCloseTo(top * share, 5)
  })
  it('takes a speed typed by hand, up to the top speed', () => {
    expect(averageSpeed({ ...route, avgSpeedFps: 6 }, cb18.calc, 'shared')).toEqual({ loaded: 6, empty: 6, basis: 'set by hand' })
    expect(averageSpeed({ ...route, avgSpeedFps: 25 }, cb18.calc, 'shared')!.loaded).toBe(top)
  })
  it('waits for the distance', () => {
    expect(averageSpeed({ ...route, distanceFt: 0 }, cb18.calc, 'shared')).toBeNull()
  })
})

describe('cycleBreakdown', () => {
  it('adds up travel, both stops and the lift', () => {
    const b = trip()!
    expect(b.travelLoadedSec).toBeCloseTo(100 / 4.92, 3)
    expect(b.travelEmptySec).toBeCloseTo(100 / 5.75, 3)
    expect([b.pickSec, b.dropSec]).toEqual([15, 15])   // drive up 5 + load 5 + pull away 5
    expect(b.totalSec).toBeCloseTo(b.travelLoadedSec + b.travelEmptySec + 30, 5)
    expect(b).toMatchObject({ attachment: 'Fork', liftTimeSec: 0, speedBasis: '50% of top speed' })
  })
  it('takes this station’s own load times and waiting, a typed 0 included', () => {
    const b = trip({ loadSec: 0, unloadSec: 12, pickWaitSec: 30 })!
    expect([b.pickSec, b.dropSec]).toEqual([40, 22])
  })
  it('lifts at the vehicle’s speed, for an attachment that lifts', () => {
    expect(trip({ liftHeightFt: 13, transferMethodIdx: 1 })!.liftTimeSec).toBeCloseTo(20, 5)
    expect(trip({ liftHeightFt: 13 })!.liftTimeSec).toBe(0)
    expect(trip({ liftHeightFt: 13, transferMethodIdx: 1 }, calc({ liftSpeedFps: undefined }))!.liftTimeSec).toBe(0)
  })
  it('uses the last method left when the saved one is no longer on the vehicle', () => {
    expect(trip({ transferMethodIdx: 99 })).toEqual(trip({ transferMethodIdx: 1 }))
  })
  it('names the attachment the vehicle’s file gives', () => {
    expect(trip({}, { transferMethods: [{ method: 'Lift', attachment: 'Forks', loadTimeSec: 6, unloadTimeSec: 6 }] })!.attachment).toBe('Forks')
  })
  it('is null for a negative figure, no transfer method or no speed', () => {
    expect(trip({ distanceFt: -1 })).toBeNull()
    expect(trip({ liftHeightFt: -1 })).toBeNull()
    expect(trip({}, { transferMethods: [] })).toBeNull()
    expect(trip({}, calc({ speedLoadedFps: 0 }))).toBeNull()
    expect(trip({}, calc({ speedUnloadedFps: 0 }))).toBeNull()
  })
})

// ---- rawVehicles ----

import { rawVehicles } from '../flowMetrics'

describe('rawVehicles', () => {
  it('matches verification row 1: 45/hr × 138s → 1.725', () => {
    expect(rawVehicles(45, 138)).toBeCloseTo(1.725, 3)
  })

  it('matches verification row 7: 28/hr × 85s → 0.661', () => {
    expect(rawVehicles(28, 85)).toBeCloseTo(0.661, 3)
  })

  it('returns 0 when throughput is 0', () => {
    expect(rawVehicles(0, 100)).toBe(0)
  })

  it('returns 0 when throughput is negative', () => {
    expect(rawVehicles(-1, 100)).toBe(0)
  })

  it('returns null when cycle is null', () => {
    expect(rawVehicles(10, null)).toBeNull()
  })
})

// ---- flowDerived orchestrator ----

import { flowDerived, flowMissing } from '../flowMetrics'
import type { Flow } from '../types'

describe('flowDerived (orchestrator)', () => {
  const cb18Veh = cb18 as Vehicle

  it('returns nulls when vehicle is undefined', () => {
    const flow: Flow = {
      id: 'f1', origin: 'A', destination: 'B',
      distanceFt: 100, thruPerHr: 10, routeLayout: 'medium', liftHeightFt: 0,
    }
    expect(flowDerived(flow, undefined, 'shared')).toEqual({
      cycleSeconds: null,
      rawVehicles: null,
      breakdown: null,
    })
  })

  it('ties cycle → raw together (Fork, medium routeLayout)', () => {
    const flow: Flow = {
      id: 'f1', origin: 'A', destination: 'B',
      distanceFt: 100, thruPerHr: 30, routeLayout: 'medium', liftHeightFt: 0,
      vehicleId: 'cb18', transferMethodIdx: 0,
    }
    const d = flowDerived(flow, cb18Veh, 'shared')
    // medium ×0.5: 20.33 + 17.39 + two 15 s stops = 67.72 s
    expect(d.cycleSeconds).toBeCloseTo(67.72, 1)
    // raw = 30 × 67.72 / 3600 ≈ 0.564
    expect(d.rawVehicles).toBeCloseTo(0.564, 3)
  })

  it('passes the site’s traffic on to a flow with none of its own', () => {
    const flow: Flow = { id: 'f1', origin: 'A', destination: 'B', distanceFt: 400, thruPerHr: 30, routeLayout: 'medium', turns: 'some', liftHeightFt: 0, vehicleId: 'cb18' }
    expect(flowDerived(flow, cb18Veh, 'busy').breakdown?.speedBasis).toBe('3–6 turns, busy traffic')
    expect(flowDerived({ ...flow, traffic: 'clear' }, cb18Veh, 'busy').breakdown?.speedBasis).toBe('3–6 turns, clear traffic')
  })

  it('threads liftHeightFt through to cycleSeconds (Lift Platform)', () => {
    const flow: Flow = {
      id: 'f1', origin: 'A', destination: 'B',
      distanceFt: 1e-6, thruPerHr: 60, routeLayout: 'medium', liftHeightFt: 13,
      vehicleId: 'cb18', transferMethodIdx: 1,
    }
    const d = flowDerived(flow, cb18Veh, 'shared')
    // travel 0; two 18 s stops; lift 13 / 0.65 = 20 → cycle 56 s
    expect(d.cycleSeconds).toBeCloseTo(56, 1)
    // raw = 60 × 56 / 3600 = 0.933
    expect(d.rawVehicles).toBeCloseTo(0.933, 3)
  })
})

describe('a flow with an answer missing', () => {
  const flow: Flow = { id: 'f', origin: 'A', destination: 'B', distanceFt: 0, thruPerHr: 30, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' }

  it('waits for its distance instead of counting as a 0 ft trip', () => {
    expect(flowDerived(flow, cb18 as Vehicle, 'shared')).toEqual({ cycleSeconds: null, rawVehicles: null, breakdown: null })
    expect(flowMissing(flow)).toEqual(['distance'])
  })

  it('names every answer it needs, and nothing for an untouched or finished row', () => {
    expect(flowMissing({ ...flow, vehicleId: undefined, thruPerHr: 0 })).toEqual(['vehicle', 'distance', 'moves'])
    expect(flowMissing({ ...flow, distanceFt: 100 })).toEqual([])
    expect(flowMissing({ ...flow, origin: '', destination: '', thruPerHr: 0, vehicleId: undefined })).toEqual([])
  })

  it('stays out of the vehicle’s average cycle', () => {
    const done = { ...flow, id: 'g', distanceFt: 200 }
    const derived = new Map([flow, done].map(f => [f.id, flowDerived(f, cb18 as Vehicle, 'shared')]))
    expect(groupSummary('cb18', [flow, done], derived).avgCycleSec).toBeCloseTo(derived.get('g')!.cycleSeconds!, 5)
  })
})

// ---- groupSummary ----

import { groupSummary } from '../flowMetrics'

describe('groupSummary', () => {
  const cb18Flows: Flow[] = [
    { id: '1', origin: 'Dock A',    destination: 'Storage 1', distanceFt: 590, thruPerHr: 45, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
    { id: '2', origin: 'Storage 1', destination: 'Pack Line', distanceFt: 394, thruPerHr: 30, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
    { id: '4', origin: 'Dock A',    destination: 'Storage 2', distanceFt: 722, thruPerHr: 38, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
    { id: '5', origin: 'Storage 2', destination: 'Pack Line', distanceFt: 476, thruPerHr: 25, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
    { id: '6', origin: 'Inbound',   destination: 'Storage 1', distanceFt: 312, thruPerHr: 22, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
  ]
  const derivedCb18 = new Map([
    ['1', { cycleSeconds: 138, rawVehicles: 1.725, breakdown: null }],
    ['2', { cycleSeconds:  98, rawVehicles: 0.817, breakdown: null }],
    ['4', { cycleSeconds: 165, rawVehicles: 1.742, breakdown: null }],
    ['5', { cycleSeconds: 115, rawVehicles: 0.799, breakdown: null }],
    ['6', { cycleSeconds:  81, rawVehicles: 0.495, breakdown: null }],
  ])

  it('aggregates the CB18 group per the verification table', () => {
    const g = groupSummary('cb18', cb18Flows, derivedCb18)
    expect(g.flowsCount).toBe(5)
    expect(g.baseThru).toBe(160)
    expect(g.groupRaw).toBeCloseTo(5.578, 2)
    expect(g.baseFleet).toBe(6)                       // ceil(5.578)
    expect(g.avgCycleSec).toBeCloseTo(125.5, 0)
    expect(g.headroom).toBeCloseTo(0.070, 2)          // (6 − 5.578) / 6
  })

  const ml2Flows: Flow[] = [
    { id: '3', origin: 'Pack Line', destination: 'Dock B',    distanceFt: 295, thruPerHr: 15, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'ml2' },
    { id: '7', origin: 'Pick Wall', destination: 'Pack Line', distanceFt: 197, thruPerHr: 28, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'ml2' },
    { id: '8', origin: 'Storage 1', destination: 'Pick Wall', distanceFt: 246, thruPerHr: 18, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'ml2' },
  ]
  const derivedMl2 = new Map([
    ['3', { cycleSeconds: 118, rawVehicles: 0.492, breakdown: null }],
    ['7', { cycleSeconds:  85, rawVehicles: 0.661, breakdown: null }],
    ['8', { cycleSeconds: 101, rawVehicles: 0.505, breakdown: null }],
  ])

  it('aggregates the ML2 group per the verification table', () => {
    const g = groupSummary('ml2', ml2Flows, derivedMl2)
    expect(g.flowsCount).toBe(3)
    expect(g.baseThru).toBe(61)
    expect(g.groupRaw).toBeCloseTo(1.658, 2)
    expect(g.baseFleet).toBe(2)                        // ceil(1.658)
    expect(g.avgCycleSec).toBeCloseTo(97.8, 0)
    expect(g.headroom).toBeCloseTo(0.171, 2)           // (2 − 1.658) / 2
  })

  it('returns null avgCycle and headroom for an empty group', () => {
    const g = groupSummary('cb18', [], new Map())
    expect(g.flowsCount).toBe(0)
    expect(g.baseThru).toBe(0)
    expect(g.groupRaw).toBe(0)
    expect(g.baseFleet).toBe(0)
    expect(g.avgCycleSec).toBeNull()
    expect(g.headroom).toBeNull()
  })

  it('skips flows assigned to other vehicles', () => {
    const mixed: Flow[] = [
      ...cb18Flows,
      { id: 'X', origin: '', destination: '', distanceFt: 100, thruPerHr: 99, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'ml2' },
    ]
    const derived = new Map(derivedCb18)
    derived.set('X', { cycleSeconds: 50, rawVehicles: 1.0, breakdown: null })
    const g = groupSummary('cb18', mixed, derived)
    expect(g.flowsCount).toBe(5)            // ML2 flow not counted
    expect(g.baseThru).toBe(160)
  })
})

// ---- projectFlowSummary ----

import { projectFlowSummary } from '../flowMetrics'

describe('projectFlowSummary', () => {
  it('matches verification totals: 8 flows · 221 thru · 8 base fleet', () => {
    const allFlows: Flow[] = [
      { id: '1', origin: '', destination: '', distanceFt: 1, thruPerHr: 45, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
      { id: '2', origin: '', destination: '', distanceFt: 1, thruPerHr: 30, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
      { id: '3', origin: '', destination: '', distanceFt: 1, thruPerHr: 15, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'ml2' },
      { id: '4', origin: '', destination: '', distanceFt: 1, thruPerHr: 38, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
      { id: '5', origin: '', destination: '', distanceFt: 1, thruPerHr: 25, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
      { id: '6', origin: '', destination: '', distanceFt: 1, thruPerHr: 22, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
      { id: '7', origin: '', destination: '', distanceFt: 1, thruPerHr: 28, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'ml2' },
      { id: '8', origin: '', destination: '', distanceFt: 1, thruPerHr: 18, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'ml2' },
    ]
    const derived = new Map([
      ['1', { cycleSeconds: 138, rawVehicles: 1.725, breakdown: null }],
      ['2', { cycleSeconds:  98, rawVehicles: 0.817, breakdown: null }],
      ['3', { cycleSeconds: 118, rawVehicles: 0.492, breakdown: null }],
      ['4', { cycleSeconds: 165, rawVehicles: 1.742, breakdown: null }],
      ['5', { cycleSeconds: 115, rawVehicles: 0.799, breakdown: null }],
      ['6', { cycleSeconds:  81, rawVehicles: 0.495, breakdown: null }],
      ['7', { cycleSeconds:  85, rawVehicles: 0.661, breakdown: null }],
      ['8', { cycleSeconds: 101, rawVehicles: 0.505, breakdown: null }],
    ])
    const s = projectFlowSummary(allFlows, derived)
    expect(s.totalFlows).toBe(8)
    expect(s.totalThru).toBe(221)
    expect(s.totalRawFleet).toBeCloseTo(7.236, 2)
    expect(s.totalBaseFleet).toBe(8)                  // 6 + 2
  })

  it('returns zeroed totals when there are no flows', () => {
    const s = projectFlowSummary([], new Map())
    expect(s.totalFlows).toBe(0)
    expect(s.totalThru).toBe(0)
    expect(s.totalRawFleet).toBe(0)
    expect(s.totalBaseFleet).toBe(0)
  })
})

// ---- effectiveGroups (shared ordered group list) ----

import { effectiveGroups } from '../flowMetrics'

describe('effectiveGroups', () => {
  const flows: Flow[] = [
    { id: '1', origin: '', destination: '', distanceFt: 1, thruPerHr: 10, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18', sectionName: 'Dock' },
    { id: '3', origin: '', destination: '', distanceFt: 1, thruPerHr: 10, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18', sectionName: 'ASRS' },
    { id: '5', origin: '', destination: '', distanceFt: 1, thruPerHr: 10, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'ml2' }, // ungrouped
  ]

  it('declared groups first, then legacy sectionName, deduped', () => {
    expect(effectiveGroups(['ASRS', 'Dock'], flows)).toEqual(['ASRS', 'Dock'])
    // legacy section "ASRS" used by a flow but not declared → appended after declared
    expect(effectiveGroups(['Dock'], flows)).toEqual(['Dock', 'ASRS'])
  })

  it('falls back to flow sections when nothing is declared; ignores empty', () => {
    expect(effectiveGroups([], flows)).toEqual(['Dock', 'ASRS'])
  })
})

describe('sizedFlows', () => {
  const f = (o: Partial<Flow>) => ({ id: 'x', ...o }) as Flow
  it('keeps finished flows only, and an old row with missing keys adds no moves', () => {
    const flows = [f({ vehicleId: 'cb18', distanceFt: 100, thruPerHr: 30 }), f({ vehicleId: 'cb18', distanceFt: 0, thruPerHr: 20 }), f({})]
    expect(sizedFlows(flows)).toEqual([flows[0]])
    expect(waitingFlows(flows)).toBe(1)
    expect(sizedMovesPerHr(flows)).toBe(30)
  })
  it('reads a missing lift height as no lift', () => {
    expect(liftSeconds(undefined, { method: 'Lift', loadTimeSec: 8, unloadTimeSec: 8, lifts: true }, 0.65)).toBe(0)
  })
})

describe('needsLiftHeight', () => {
  it('asks a lifting attachment for its height until one is given, floor level is chosen or a layout measured it', () => {
    const forks = { method: 'Lift', loadTimeSec: 10, unloadTimeSec: 10, lifts: true }
    expect(needsLiftHeight({ liftHeightFt: 0 }, forks)).toBe(true)
    expect(needsLiftHeight({ liftHeightFt: 0 }, { ...forks, lifts: false })).toBe(false)
    expect(needsLiftHeight({ liftHeightFt: 4 }, forks)).toBe(false)
    expect(needsLiftHeight({ liftHeightFt: 0, floorLevel: true }, forks)).toBe(false)
    expect(needsLiftHeight({ liftHeightFt: 0, distanceSource: 'layout' }, forks)).toBe(false)
  })
})
