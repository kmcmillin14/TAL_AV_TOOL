import { describe, it, expect } from 'vitest'
import { intakeProgress, percentOf, questionnaireProgress, sectionProgress } from '../completeness'
import { FORM_SECTIONS } from '../constants/sections'
import { EXAMPLE_ANSWERS } from '../questionnaire/exampleAnswers'
import type { ProjectFormData } from '../validations/schemas'

const v = (o: Record<string, unknown>) => o as Partial<ProjectFormData>
const sec = (id: string) => sectionProgress(FORM_SECTIONS.find(s => s.id === id)!, v({}))
const load = (unitType: string) => ({ id: 'l', unitType, lengthIn: 48, widthIn: 40, heightIn: 50, weightLbs: 2000 })
const site = ['rampRequired', 'networkReady', 'projectNotes']

describe('completeness', () => {
  it('starts at 0 and never asks a Part A question again in Installation', () => {
    expect(percentOf(intakeProgress(v({})))).toBe(0)
    expect(sec('section-06').total).toBe(6)
    expect(sec('section-03').total).toBe(4)
  })

  it('reaches 100 with every key question answered, never on rounding', () => {
    const all = v({
      loads: [load('Standard Pallet')], palletEntryType: 'block', palletStacking: 'no', transferType: 'Lift',
      outdoorRequired: false, temperatureEnvironment: 'ambient', rampRequired: false,
      wmsRequired: false, storageTrackingRequired: false, barcodeScanningRequired: false, sharedTrafficTypes: ['None'], interlocks: ['None'],
      pricingAnswers: { brownfield: false }, networkReady: true, cadAvailable: true, hasAgvExperience: false, facilitySizeSqFt: 50000, pickDropLocationCount: 4,
      shiftsPerDay: 2, hoursPerShift: 8, operatingDaysPattern: '5-day', flows: [{ id: 'f', distanceFt: 200, thruPerHr: 20 }],
    })
    expect(percentOf(intakeProgress(all))).toBe(100)
    expect(percentOf(intakeProgress(v({ ...all, cadAvailable: undefined })))).toBeLessThan(100)
    expect(percentOf({ done: 999, total: 1000 })).toBe(99)
  })

  it('drops the pallet questions once the loads rule them out', () => {
    const load01 = FORM_SECTIONS[0]
    expect(sectionProgress(load01, v({}))).toEqual({ done: 0, total: 7 })
    expect(sectionProgress(load01, v({ loads: [load('Tote')] }))).toEqual({ done: 5, total: 5 })
    expect(sectionProgress(load01, v({ loads: [load('Tote')], palletStacking: 'not_sure' }))).toEqual({ done: 5, total: 6 })
  })

  it('counts a load question only once every load has it', () => {
    const second = { ...load('Tote'), id: 'l2', weightLbs: undefined, heightIn: null }
    expect(sectionProgress(FORM_SECTIONS[0], v({ loads: [load('Tote'), second] }))).toEqual({ done: 3, total: 5 })
    expect(sectionProgress(FORM_SECTIONS[0], v({ loads: [load('Tote'), load('Tote')] }))).toEqual({ done: 5, total: 5 })
  })

  it('counts "Not sure" on the questionnaire, not in the app', () => {
    const q = v({ unsureAnswers: ['rampRequired', 'plcRequired'] })
    expect(questionnaireProgress(site, q)).toEqual({ done: 1, total: 2 })
    expect(questionnaireProgress(['plcRequired', 'interlocks'], q)).toEqual({ done: 1, total: 1 })
    expect(intakeProgress(q).done).toBe(0)
  })

  it('takes overall averages as a flow on the questionnaire', () => {
    const q = v({ avgDistanceFt: 200, requiredThroughputPerHour: 30 })
    expect(questionnaireProgress(['flows'], q)).toEqual({ done: 2, total: 2 })
  })

  it('the filled-in example is complete', () => {
    const p = questionnaireProgress(['loads', ...Object.keys(EXAMPLE_ANSWERS), 'pricingAnswers.brownfield'], EXAMPLE_ANSWERS as Partial<ProjectFormData>)
    expect(p.done).toBe(p.total)
  })
})
