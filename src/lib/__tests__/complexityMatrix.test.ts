import { describe, expect, it } from 'vitest'
import {
  answerOf, answerRestAsShown, complexityAnswersFromProject, setAnswer, hasUnanswered, notStarted, isAnswered, isOn, picksOf, QUESTIONS, setOn, setPicks,
} from '../complexityMatrix'
import { SCORING } from '../pricingContent'
import { pricingGate } from '../romComplexityFromProject'
import { buildTriggers, flagsOf } from '@/src/calc/complexityInputs'
import { scoreTier } from '@/src/calc/scoreTier'
import type { StoredProject } from '../storage'

const q = (id: string) => [...QUESTIONS.integration, ...QUESTIONS.software].find(x => x.id === id)!
const blank = { id: 'p' } as StoredProject
const score = (axis: 'integration' | 'software', p: Partial<StoredProject>, fleet = 0) =>
  scoreTier(buildTriggers(QUESTIONS[axis], complexityAnswersFromProject(p), fleet), SCORING[axis]).score

describe('Complexity questions', () => {
  it('holds the recalibrated Yes points and size bands (2026-12-17; fleet bands 2026-12-21)', () => {
    expect(SCORING.software.points).toMatchObject({ wmsIntegration: 5, storageTracking: 3, barcodeScanning: 2, otherAgvTraffic: 6, automationInterface: 3 })
    expect(SCORING.integration.points).toMatchObject({
      trafficPedestrian: 1, trafficForklift: 2, ramps: 3, brownfield: 4, palletStacking: 8, customLoad: 2, noAgvExperience: 2,
      fleetBand4to5: 2, fleetBand6to10: 8, fleetBand11to20: 22, fleetBand21to40: 40,
      sqftBand100kTo250k: 1, sqftBand250kTo500k: 2, sqftBand1mPlus: 4,
      pickDropBand10to25: 1, pickDropBand25to50: 2, pickDropBand50to100: 4, pickDropBand100plus: 5,
    })
  })

  it('a Yes is the trigger the price scores (same field as Step 1)', () => {
    for (const axis of ['integration', 'software'] as const) {
      for (const x of QUESTIONS[axis]) {
        if (x.kind !== 'yesno') continue
        const p = { ...blank, ...setOn(x, blank, true) }
        expect([x.id, isOn(x, p) && isAnswered(x, p)]).toEqual([x.id, true])
        expect([x.id, buildTriggers(QUESTIONS[axis], complexityAnswersFromProject(p), 0)[x.id]]).toEqual([x.id, true])
      }
    }
  })

  it('a follow-up replaces the Yes points, writing the Step 1 field', () => {
    const wms = q('wmsIntegration'), connect = wms.followUps![0]
    const p = { ...blank, wmsRequired: true, ...setPicks(connect.answer, blank, connect.options, 'one', ['middleware']) }
    expect(p.wmsInterfaceType).toBe('middleware')
    expect(score('software', p)).toBe(6)
  })

  it('equipment the PLC waits on adds per type, and keeps PLC on the interlocks list', () => {
    const plc = q('automationInterface'), eq = plc.followUps![0]
    const on = { ...blank, ...setOn(plc, blank, true) }
    const p = { ...on, ...setPicks(eq.answer, on, eq.options, 'any', ['Elevators', 'Conveyors']) }
    expect(p.interlocks).toEqual(['PLC Systems', 'Elevators', 'Conveyors'])
    expect(score('software', p)).toBe(3 + 3 + 1) // elevators 3, conveyors 1
  })

  it('pick/drop style shows the Step 1 pick and set-down as fixed picks, and stores the rest', () => {
    const s = q('pickDropStyle')
    const p = { ...blank, pickContext: 'Conveyor', dropContext: 'Trailer' }
    expect(picksOf(s.answer!, p, s.options!)).toEqual(['Conveyor', 'Trailer'])
    const next = { ...p, ...setPicks(s.answer!, p, s.options!, 'any', ['Conveyor', 'Trailer', 'Lift table']) }
    expect(next.pricingAnswers).toEqual({ pickDropStyles: ['Lift table'] })
    expect(flagsOf(QUESTIONS.integration, complexityAnswersFromProject(next))).toContainEqual({ flag: 'unavailable', label: 'Pick/drop style: Trailer' })
  })

  it('an interlocked stack is flagged as not currently available', () => {
    const p = { ...blank, palletStacking: 'yes', palletStackingType: 'pin_post' } as StoredProject
    expect(flagsOf(QUESTIONS.integration, complexityAnswersFromProject(p))).toContainEqual({ flag: 'unavailable', label: 'Stacking or destacking pallets: Pin/post' })
  })

  it('the steepest ramp reads Step 1 grade; 5% or more scores 2 and is flagged for review', () => {
    const p = { ...blank, rampRequired: true, maxRampGrade: 6 }
    const answers = complexityAnswersFromProject(p)
    expect(answers.ramps.picks.grade).toEqual(['5'])
    expect(buildTriggers(QUESTIONS.integration, answers, 0)['ramps.grade.5']).toBe(true)
    expect(flagsOf(QUESTIONS.integration, answers)).toContainEqual({ flag: 'review', label: 'Ramps on the route: 5% or more' })
  })

  it('sizes are picked as bands: every band is selectable, and the top bands score most', () => {
    for (const id of ['facilitySize', 'pickDropLocations', 'fleetSize']) {
      const bands = q(id).bands!
      expect(bands.length).toBeGreaterThanOrEqual(5)
      expect(bands[0].min).toBe(0)
      expect(bands.map(b => b.points)).toEqual([...bands.map(b => b.points)].sort((x, y) => x - y))
    }
    expect(score('integration', { ...blank, facilitySizeSqFt: 1_200_000 })).toBe(4)
  })

  it('install windows are their own question, apart from brownfield', () => {
    const p = { ...blank, hasAgvExperience: true, pricingAnswers: { installWindow: ['weekends'] } }
    expect(score('integration', p)).toBe(4)
    expect(score('integration', { ...p, pricingAnswers: { ...p.pricingAnswers, brownfield: true, productionDuringInstall: 'running' } })).toBe(4 + 4 + 3)
  })

  it('install window is pick one: the windows overlap, so only the heaviest scores', () => {
    const p = { ...blank, hasAgvExperience: true, pricingAnswers: { installWindow: ['weekends', 'holidays'] } }
    expect(score('integration', p)).toBe(5)
    const w = q('installWindow')
    expect(setPicks(w.answer!, blank, w.options!, 'one', ['holidays'])).toEqual({ pricingAnswers: { installWindow: 'holidays' } })
  })

  it('stacking flat replaces the Yes points (8 in all, not 8 + 8)', () => {
    const p = { ...blank, hasAgvExperience: true, palletStacking: 'yes' as const, palletStackingType: 'flat' as const }
    expect(score('integration', p)).toBe(8)
  })

  it('questions are asked in the positive: No Wi-Fi, no CAD layout, no AGV experience score', () => {
    const p = { ...blank, ...setAnswer(q('wifi'), blank, false), ...setAnswer(q('cadLayout'), blank, true), ...setAnswer(q('noAgvExperience'), blank, true) }
    expect(p).toMatchObject({ networkReady: false, cadAvailable: true, hasAgvExperience: true })
    expect(answerOf(q('wifi'), p)).toBe(false)
    expect(score('integration', p)).toBe(2)
  })

  it('unticking a list question answers it with None, and keeps the other values', () => {
    expect(setOn(q('trafficPedestrian'), blank, false)).toEqual({ sharedTrafficTypes: ['None'] })
    const both = { ...blank, sharedTrafficTypes: ['Pedestrians', 'Other AGVs'] }
    expect(setOn(q('trafficPedestrian'), both, false)).toEqual({ sharedTrafficTypes: ['Other AGVs'] })
  })

  it('an unanswered question shows what the price scores now', () => {
    expect(isOn(q('noAgvExperience'), blank)).toBe(false)   // no unanswered question adds points
    expect(isAnswered(q('noAgvExperience'), blank)).toBe(false)
    expect(isOn(q('wmsIntegration'), blank)).toBe(false)
  })

  it('names no tier until something is answered, or a tier is set by hand', () => {
    expect(notStarted('software', blank, 0)).toBe(true)
    expect(notStarted('software', { ...blank, wmsRequired: false }, 0)).toBe(false)
    expect(notStarted('software', { ...blank, romTierOverrides: { software: { tier: 2 } } }, 0)).toBe(false)
    expect(notStarted('integration', blank, 8)).toBe(false)   // the sized fleet alone scores
  })

  it('Unticked = No answers the rest as shown, and lifts the gate rows it covers', () => {
    const p = { ...blank, wmsRequired: true }
    const patch = answerRestAsShown('software', p)
    expect(patch).toEqual({ storageTrackingRequired: false, barcodeScanningRequired: false, sharedTrafficTypes: ['None'], interlocks: ['None'] })
    const done = { ...p, ...patch }
    expect(hasUnanswered('software', done)).toBe(false)
    expect(pricingGate(done).softwareReady).toBe(true)
    expect(score('software', done)).toBe(score('software', p))
  })

  it('confirming the rest never moves the professional-services score', () => {
    const p = { ...blank, ...setOn(q('otherAgvTraffic'), blank, true) }
    const done = { ...p, ...answerRestAsShown('integration', p) }
    expect(done.sharedTrafficTypes).toEqual(['Other AGVs'])
    expect(done.hasAgvExperience).toBe(true)
    expect(score('integration', done)).toBe(score('integration', p))
  })
})
