import { describe, it, expect } from 'vitest'
import { bandFor, buildTriggers, flagsOf, maxScore, pointTable, type ComplexityAnswers, type CxQuestion } from '../complexityInputs'

/** A small list exercising every scoring shape: replace, add, choose-any, bands, flags. */
const Q: CxQuestion[] = [
  {
    id: 'wms', label: 'WMS', kind: 'yesno', points: 5,
    followUps: [
      { id: 'connect', label: 'How', pick: 'one', scores: 'replace', answer: {}, options: [
        { value: 'file', label: 'File', points: 3 }, { value: 'mw', label: 'Middleware', points: 6 },
        { value: 'other', label: 'Other', flag: 'review' },
      ] },
      { id: 'test', label: 'Test copy', pick: 'one', scores: 'add', answer: {}, options: [
        { value: 'no', label: 'No', points: 2 },
      ] },
    ],
  },
  { id: 'styles', label: 'Styles', kind: 'any', answer: {}, options: [
    { value: 'conv', label: 'Conveyor', points: 2 }, { value: 'trailer', label: 'Trailer', flag: 'unavailable' },
  ] },
  { id: 'size', label: 'Size', kind: 'number', bands: [
    { min: 100, key: 'size100', label: '100+', points: 1 }, { min: 500, key: 'size500', label: '500+', points: 4 },
  ] },
  { id: 'fleet', label: 'Fleet', kind: 'fleet', bands: [{ min: 6, key: 'fleet6', label: '6+', points: 1 }] },
  { id: 'load', label: 'Custom load', kind: 'load', points: 2, flag: 'review' },
]

const a = (x: Partial<Record<string, Partial<ComplexityAnswers[string]>>>): ComplexityAnswers =>
  Object.fromEntries(Object.entries(x).map(([k, v]) => [k, { on: false, picks: {}, value: null, ...v }]))

describe('complexity question scoring', () => {
  it('a Yes scores its own points until a follow-up replaces them', () => {
    expect(buildTriggers(Q, a({ wms: { on: true } }), 0)).toEqual({ wms: true })
    expect(buildTriggers(Q, a({ wms: { on: true, picks: { connect: ['mw'] } } }), 0)).toEqual({ 'wms.connect.mw': true })
  })

  it('a flag-only option keeps the Yes points, and is flagged', () => {
    const ans = a({ wms: { on: true, picks: { connect: ['other'] } } })
    expect(buildTriggers(Q, ans, 0)).toEqual({ wms: true })
    expect(flagsOf(Q, ans)).toEqual([{ flag: 'review', label: 'WMS: Other' }])
  })

  it('an add follow-up scores on top of the Yes points', () => {
    expect(buildTriggers(Q, a({ wms: { on: true, picks: { test: ['no'] } } }), 0)).toEqual({ wms: true, 'wms.test.no': true })
  })

  it('follow-ups of a No never score', () => {
    expect(buildTriggers(Q, a({ wms: { on: false, picks: { connect: ['mw'] } } }), 0)).toEqual({})
  })

  it('choose-any options score each, and an unavailable one is flagged, not priced', () => {
    const ans = a({ styles: { picks: { '': ['conv', 'trailer'] } } })
    expect(buildTriggers(Q, ans, 0)).toEqual({ 'styles.conv': true })
    expect(flagsOf(Q, ans)).toEqual([{ flag: 'unavailable', label: 'Styles: Trailer' }])
  })

  it('a number scores the highest band it meets; the fleet bands read the total fleet', () => {
    expect(buildTriggers(Q, a({ size: { value: 99 } }), 0)).toEqual({})
    expect(buildTriggers(Q, a({ size: { value: 100 } }), 0)).toEqual({ size100: true })
    expect(buildTriggers(Q, a({ size: { value: 500 } }), 6)).toEqual({ size500: true, fleet6: true })
    expect(bandFor(Q[2].bands, null)).toBeUndefined()
  })

  it('the point table holds every scoring key, and the max is every question at its heaviest', () => {
    expect(pointTable(Q)).toEqual({
      wms: 5, 'wms.connect.file': 3, 'wms.connect.mw': 6, 'wms.test.no': 2,
      'styles.conv': 2, size100: 1, size500: 4, fleet6: 1, load: 2,
    })
    expect(maxScore(Q)).toBe(6 + 2 + 2 + 4 + 1 + 2)
  })

  it('the load question flags for engineering review and keeps its points', () => {
    const ans = a({ load: { on: true } })
    expect(buildTriggers(Q, ans, 0)).toEqual({ load: true })
    expect(flagsOf(Q, ans)).toEqual([{ flag: 'review', label: 'Custom load' }])
  })
})
