// Guard (owner, 2026-12-15): every field that feeds qualification or the complexity score has a
// question on BOTH the customer questionnaire and the intake — one project schema, one field per fact.
// The field lists are derived (src/lib/intakeFields.ts), never hand-kept; a form "asks" a field when
// its source binds the field's key.
import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadVehicleLibrary, type Vehicle } from '../vehicleLibrary'
import { qualificationFields, fieldJob, SIZING_FIELDS } from '../intakeFields'
import { ALL_COMPLEXITY_FIELDS, COMPLEXITY_FIELDS } from '../answerSources'
import { QUESTIONS, bindingFields, questionFields } from '../complexityMatrix'
import { mirrorFirstLoad } from '../mirrorFirstLoad'
import { FORM_SECTIONS } from '../constants/sections'

const read = (rel: string) => readFileSync(resolve(__dirname, rel), 'utf8')
// The questionnaire's form, plus its follow-up table (complexityOptions.ts).
// Both forms render the shared transfer / pick-off / drop-off block and the shared load table, so each counts for both.
const SHARED = { '<PickDropHeights': read('../../components/PickDropHeights.tsx'), '<LoadTable': read('../../components/LoadTable.tsx') }
const withShared = (src: string) => src + Object.entries(SHARED).filter(([tag]) => src.includes(tag)).map(([, s]) => s).join('')
const QUESTIONNAIRE = withShared(read('../../components/questionnaire/QuestionnaireForm.tsx') + read('../questionnaire/complexityOptions.ts'))
const INTAKE = withShared(read('../../components/step1/ApplicationForm.tsx'))
const SCHEMA = read('../validations/schemas.ts')

/** Schema fields marked @deprecated — legacy mirrors the gates still read for old projects; no form asks them. */
const DEPRECATED = new Set([...SCHEMA.matchAll(/@deprecated[^\n]*\*\/\s*\n\s*([a-zA-Z0-9_]+):/g)].map(m => m[1]))

/** The singular load fields a load's unit type, weight and size fill (loads[0] mirrors into them). */
const MIRRORED = Object.entries(mirrorFirstLoad({
  loads: [{ id: 'l', unitType: 'x', weightLbs: 1, lengthIn: 1, widthIn: 1, heightIn: 1 }],
})).filter(([k, v]) => k !== 'loads' && v !== undefined).map(([k]) => k)

/** A form binds a field: register('x'), setValue('x', …), name="x" / name: 'x' (Controller / YesNo / Chips / UnitInput), a stored
 *  answer's name="pricingAnswers.x" or k="x", a follow-up table's key: 'x', or a load row's
 *  `loads.${i}.x`. A key merely listed (e.g. a section's progress fields) doesn't count. */
function asks(src: string, field: string): boolean {
  const key = field.replace(/^pricingAnswers\./, '')
  const bound = `(?:register\\(\\s*|setValue\\(\\s*|name[=:]\\s*\\{?|k=|key:\\s*)['"\`](?:pricingAnswers\\.)?${key}['"\`]`
  return new RegExp(bound).test(src) || src.includes(`.${key}\``)
}

let qualification: Set<string>
let fleet: Vehicle[]
beforeAll(async () => {
  fleet = await loadVehicleLibrary()
  qualification = new Set([...qualificationFields(fleet)].filter(f => !DEPRECATED.has(f)))
})

describe('field jobs are derived', () => {
  it('qualification is what the gates read — the gate inputs, not the size of the site', () => {
    for (const f of ['maxLoadWeightLbs', 'transferType', 'pickHeightFt', 'outdoorRequired', 'temperatureEnvironment',
      'rampRequired', 'palletEntryType', 'palletStacking', 'palletStackingType', 'certifications', 'loads', 'tempMinF', 'tempMaxF', 'driveAisleWidthFt', 'rackingAisleWidthFt', 'bottomBoardsBlock', 'cartsPerTrain', 'trainWeightLbs',
      'networkReady', 'floorCondition', 'dustMoisture', 'specialtyApplications', 'trailerWork', 'unsureAnswers', 'pickContext']) {
      expect(qualification, f).toContain(f)
    }
    for (const f of ['facilitySizeSqFt']) expect(qualification, f).not.toContain(f)
  })

  it('complexity fields come from the question list, pricingAnswers included', () => {
    expect(COMPLEXITY_FIELDS.software).toContain('wmsRequired')
    expect(COMPLEXITY_FIELDS.software).toContain('pricingAnswers.wmsTestCopy')
    expect(COMPLEXITY_FIELDS.installation).toContain('hasAgvExperience')
    expect(COMPLEXITY_FIELDS.installation).toContain('pricingAnswers.installWindow')
  })

  it('every field gets one job; qualification wins over complexity', () => {
    expect(fieldJob('rampRequired', qualification)).toBe('qualification')
    expect(fieldJob('wmsRequired', qualification)).toBe('software')
    expect(fieldJob('networkReady', qualification)).toBe('qualification')
    expect(fieldJob('cadAvailable', qualification)).toBe('installation')
    expect(fieldJob('shiftsPerDay', qualification)).toBe('sizing')
    expect(fieldJob('customerName', qualification)).toBe('proposal')
    expect(SIZING_FIELDS).toContain('flows')
  })
})

describe('the customer questionnaire asks every qualification and complexity field', () => {
  it('qualification', () => {
    // One size-and-weight row per load type (2026-12-15): the singular fields mirror from loads[0].
    const covered = (f: string) => asks(QUESTIONNAIRE, f) || (MIRRORED.includes(f) && asks(QUESTIONNAIRE, 'loads'))
    expect([...qualification].filter(f => !covered(f))).toEqual([])
  })
  it('complexity', () => {
    // The load types are the load rows' types (2026-12-15: each + button adds a typed row).
    const covered = (f: string) => asks(QUESTIONNAIRE, f) || (f === 'unitLoadTypes' && /append\(\{[^}]*unitType/.test(QUESTIONNAIRE))
      // Load checks: the questionnaire asks the stretch-wrap one; pocket / overhang checks are set on Pricing.
      || (f === 'pricingAnswers.loadChecks' && asks(QUESTIONNAIRE, 'stretchWrapOverPockets'))
    expect(ALL_COMPLEXITY_FIELDS.filter(f => !covered(f))).toEqual([])
  })
})

describe('the intake asks every qualification and complexity field', () => {
  it('qualification — Part A', () => {
    const covered = (f: string) => asks(INTAKE, f) || (MIRRORED.includes(f) && asks(INTAKE, 'loads'))
    expect([...qualification].filter(f => !covered(f))).toEqual([])
  })

  it('complexity — Part B renders the shared question list for both axes', () => {
    expect(INTAKE).toMatch(/<QuestionList\b/)
    expect(FORM_SECTIONS.filter(s => s.axis).map(s => s.axis)).toEqual(['software', 'integration'])
  })

  it('completeness counts such a question where Part A asks it', () => {
    const counted = new Set<string>(FORM_SECTIONS.flatMap(s => s.requiredFields))
    const left = [...QUESTIONS.software, ...QUESTIONS.integration].filter(q => q.kind === 'yesno' || q.kind === 'number')
      .flatMap(q => bindingFields(q.answer)).filter(f => qualification.has(f) && !counted.has(f))
    expect(left).toEqual([])
  })

  it('a question Part B leaves out (its answer is a gate input) is asked in Part A — every field of it', () => {
    for (const q of [...QUESTIONS.software, ...QUESTIONS.integration]) {
      if (!bindingFields(q.answer).every(f => qualification.has(f))) continue
      expect(questionFields(q).filter(f => !asks(INTAKE, f)), q.id).toEqual([])
    }
  })
})
