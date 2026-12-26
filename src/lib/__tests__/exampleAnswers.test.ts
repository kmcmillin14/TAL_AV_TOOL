import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { partialProjectSchema } from '../validations/schemas'
import { EXAMPLE_ANSWERS } from '../questionnaire/exampleAnswers'
import { derivedAnswers } from '../questionnaire/derivedAnswers'
import { mirrorFirstLoad } from '../mirrorFirstLoad'
import { appRequirementsFromProject } from '../appRequirements'
import { qualifyVehicle } from '@/src/calc/trafficLight'
import { fitChecks } from '../fitChecks'
import { loadVehicleLibrary } from '../vehicleLibrary'
import type { StoredProject } from '../storage'

describe('the questionnaire example', () => {
  it('is a valid answer set', () => {
    const r = partialProjectSchema.safeParse(EXAMPLE_ANSWERS)
    expect(r.success ? [] : r.error.issues).toEqual([])
  })
  it('already agrees with the derived answers (nothing jumps after it loads)', () => {
    expect(derivedAnswers(partialProjectSchema.parse(EXAMPLE_ANSWERS))).toEqual({})
  })
  it('fills in every question the form lists, except those its own answers keep off the page', () => {
    // Read from the form's section list, so a question added later fails here until the example answers it.
    const src = readFileSync(resolve(__dirname, '../../components/questionnaire/QuestionnaireForm.tsx'), 'utf8')
    const list = src.slice(src.indexOf('const SECTIONS:'), src.indexOf('const SECTION_NUM'))
    const fields = [...list.matchAll(/fields: \[([^\]]*)\]/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]))
    expect(fields.length).toBeGreaterThan(90)
    const NOT_ASKED = new Set([
      'dealershipName', 'dealerRep', 'partnerCompanyName', 'partnerRepContact', 'opportunityType', 'opportunityNumber', // other kinds of submitter
      'otherUnitTypeDescription', // no Other load
      'cartsPerTrain', 'trainWeightLbs', 'cartLengthIn', 'cartWidthIn', 'cartClearHeightIn', 'cartClearWidthIn', // no cart move
      'palletStackingType', 'palletStackCount', // stacking: No
      'tempMinF', 'tempMaxF', // ambient
      'guidanceType', // no very narrow aisles
      'operatingDaysCustom', // Mon–Fri
      'hazardZoneClassification', // no ATEX / IECEx
    ])
    const filled = { ...EXAMPLE_ANSWERS, ...mirrorFirstLoad(EXAMPLE_ANSWERS) } as Record<string, unknown>
    const get = (path: string) => path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], filled)
    const blank = fields.filter(f => { const v = get(f); return v == null || v === '' })
    expect(blank.filter(f => !NOT_ASKED.has(f))).toEqual([])
  })
  it('describes its volume the same way twice', () => {
    const flows = EXAMPLE_ANSWERS.flows!, moves = flows.reduce((n, f) => n + f.thruPerHr!, 0)
    expect(moves).toBe(EXAMPLE_ANSWERS.requiredThroughputPerHour)
    expect(flows.reduce((n, f) => n + f.thruPerHr! * f.distanceFt!, 0) / moves).toBe(EXAMPLE_ANSWERS.avgDistanceFt)
  })
  it('is a CB18 application: the CB18 is Compatible with nothing to review', async () => {
    const cb18 = (await loadVehicleLibrary()).find(v => v.id === 'cb18')!
    const r = qualifyVehicle(cb18, appRequirementsFromProject({ ...EXAMPLE_ANSWERS, ...mirrorFirstLoad(EXAMPLE_ANSWERS) } as StoredProject))
    expect(fitChecks(r).filter(c => c.state !== 'pass').map(c => `${c.name}: ${c.reason}`)).toEqual([])
    expect(r.status).toBe('GREEN')
  })
})
