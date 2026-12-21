// End to end (owner, 2026-12-15): whichever way the answers arrive — an imported customer
// questionnaire or a hand-filled intake — the same project fields carry them to the same Step 02 fit
// verdicts and the same Pricing complexity tiers. One project schema, one field per fact.
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createProject, getProject, importProjectFromJson, resetProjectsCache, updateProject, type StoredProject } from '../storage'
import { buildQuestionnaireEnvelope } from '../questionnaire/questionnaireExport'
import { ALL_COMPLEXITY_FIELDS, questionSource, valueAt as fieldValue, withSource } from '../answerSources'
import { QUESTIONS } from '../complexityMatrix'
import { appRequirementsFromProject } from '../appRequirements'
import { qualifyVehicle } from '../../calc/trafficLight'
import { resolveFleetComplexityBaseline } from '../romSellPriceLine'
import { pricingGate } from '../romComplexityFromProject'
import { loadVehicleLibrary, type Vehicle } from '../vehicleLibrary'
import { partialProjectSchema, type PartialProjectFormData } from '../validations/schemas'

type WindowSlot = { window?: unknown }
const slot = globalThis as WindowSlot
const originalWindow = slot.window
beforeEach(() => {
  const store = new Map<string, string>()
  slot.window = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => { store.set(k, v) },
      removeItem: (k: string) => { store.delete(k) },
    },
  }
  resetProjectsCache()
})
afterAll(() => { slot.window = originalWindow })

let fleet: Vehicle[]
beforeAll(async () => { fleet = await loadVehicleLibrary() })

const SAMPLE = readFileSync(resolve(__dirname, '../../content/samples/michelin-questionnaire.json'), 'utf8')

const verdicts = (p: StoredProject) => {
  const req = appRequirementsFromProject(p)
  return Object.fromEntries(fleet.map(v => [v.id, qualifyVehicle(v, req).status]))
}
const tiers = (p: StoredProject) => {
  const b = resolveFleetComplexityBaseline(p, 0)
  return { software: [b.software.score, b.software.tier], integration: [b.integration.score, b.integration.tier] }
}

/** One answer for every complexity field, as the questionnaire would send it. */
const EVERY_ANSWER: PartialProjectFormData = {
  submissionType: 'internal',
  // Qualification: a 1,500 lb stringer pallet, floor to floor, indoor ambient.
  typicalUnitType: 'Standard Pallet', maxLoadWeightLbs: 1500, loadLengthIn: 48, loadWidthIn: 40, loadHeightIn: 50,
  palletEntryType: 'stringer', transferType: 'pallet_truck', pickHeightFt: 0, dropHeightFt: 0,
  outdoorRequired: false, temperatureEnvironment: 'ambient',
  wmsRequired: true, wmsInterfaceType: 'middleware', storageTrackingRequired: true, barcodeScanningRequired: true,
  taggingScanMethod: 'rfid', sharedTrafficTypes: ['Pedestrians', 'Manual forklifts', 'Other AGVs'],
  interlocks: ['PLC Systems', 'Elevators'], pickContext: 'Floor', dropContext: 'Conveyor',
  palletStacking: 'yes', palletStackingType: 'flat', palletStackCount: 3, rampRequired: true, maxRampGrade: 4,
  networkReady: false, cadAvailable: true, hasAgvExperience: false, facilitySizeSqFt: 300000,
  pickDropLocationCount: 30, unitLoadTypes: ['Standard Pallet', 'Other'],
  pricingAnswers: {
    wmsTestCopy: 'no', storageLocations: '100-500', agvSharing: 'shared_aisles', pickDropStyles: ['Machine'],
    loadChecks: ['pocket', 'overhang'], pedestrianLevel: 'constant', forkliftMeet: 'crossings',
    brownfield: true, productionDuringInstall: 'running', installWindow: ['weekends'],
  },
}

describe('questionnaire → import: every complexity answer arrives', () => {
  it('the fixture answers every complexity field', () => {
    expect(ALL_COMPLEXITY_FIELDS.filter(f => fieldValue(EVERY_ANSWER, f) === undefined)).toEqual([])
  })

  it('round-trips through the envelope into the same fields, credited to the questionnaire', () => {
    const p = importProjectFromJson(JSON.stringify(buildQuestionnaireEnvelope(EVERY_ANSWER)))
    for (const f of ALL_COMPLEXITY_FIELDS) {
      expect(fieldValue(p, f), f).toEqual(fieldValue(EVERY_ANSWER, f))
      expect(p.answerSources?.[f], f).toBe('questionnaire')
    }
  })

  it('a stored answer cleared on the form (undefined) still validates, so export is never blocked', () => {
    expect(partialProjectSchema.safeParse({ pricingAnswers: { wmsTestCopy: undefined, loadChecks: ['wrap'] } }).success).toBe(true)
  })

  it('a plain project export carries no questionnaire credit', () => {
    const p = importProjectFromJson(JSON.stringify({ schemaVersion: 1, project: { wmsRequired: true } }))
    expect(p.answerSources).toBeUndefined()
  })
})

describe('every answer, both ways in → same verdicts and tiers', () => {
  it('questionnaire import and hand-filled intake agree', () => {
    const imported = importProjectFromJson(JSON.stringify(buildQuestionnaireEnvelope(EVERY_ANSWER)))
    const blank = createProject({ projectName: 'By hand' })
    updateProject(blank.id, withSource(blank, EVERY_ANSWER, 'intake'))
    const byHand = getProject(blank.id)!
    expect(verdicts(imported)).toEqual(EVERY_VERDICTS)
    expect(verdicts(byHand)).toEqual(EVERY_VERDICTS)
    expect(tiers(imported)).toEqual(EVERY_TIERS)
    expect(tiers(byHand)).toEqual(EVERY_TIERS)
  })
})

describe('imported sample questionnaire → fit verdicts → complexity tier', () => {
  it('Michelin: expected verdicts and tiers, every question sourced from the questionnaire', () => {
    const p = importProjectFromJson(SAMPLE)
    expect(verdicts(p)).toEqual(MICHELIN_VERDICTS)
    expect(tiers(p)).toEqual(MICHELIN_TIERS)
    expect(pricingGate(p).blocked).toBe(false)
    const asked = [...QUESTIONS.software, ...QUESTIONS.integration].filter(q => q.kind === 'yesno')
    for (const q of asked) {
      const s = questionSource(q, p)
      if (s) expect(s, q.id).toBe('questionnaire')
    }
  })

  it('hand-filled intake with the same answers → the same verdicts and tiers, sourced from the intake', () => {
    const answers = JSON.parse(SAMPLE).project as PartialProjectFormData
    const blank = createProject({ projectName: 'By hand' })
    // The intake's save path: whole-form data, tagged with withSource (ApplicationForm autoSave).
    updateProject(blank.id, withSource(blank, answers, 'intake'))
    const p = getProject(blank.id)!
    expect(verdicts(p)).toEqual(MICHELIN_VERDICTS)
    expect(tiers(p)).toEqual(MICHELIN_TIERS)
    expect(new Set(Object.values(p.answerSources ?? {}))).toEqual(new Set(['intake']))
  })

  it('answering on Pricing afterwards re-credits just that question', () => {
    const p = importProjectFromJson(SAMPLE)
    const wms = QUESTIONS.software.find(q => q.id === 'wmsIntegration')!
    const next = { ...p, ...withSource(p, { wmsRequired: false }, 'pricing') }
    expect(questionSource(wms, next)).toBe('pricing')
    const scanning = QUESTIONS.software.find(q => q.id === 'barcodeScanning')!
    expect(questionSource(scanning, next)).toBe('questionnaire')
  })

  it('answering one traffic question on Pricing leaves its siblings on the shared list alone', () => {
    const p = importProjectFromJson(SAMPLE)
    const q = (id: string) => [...QUESTIONS.software, ...QUESTIONS.integration].find(x => x.id === id)!
    const next = { ...p, ...withSource(p, { sharedTrafficTypes: [...(p.sharedTrafficTypes ?? []), 'Other AGVs'] }, 'pricing') }
    expect(questionSource(q('otherAgvTraffic'), next)).toBe('pricing')
    expect(questionSource(q('trafficPedestrian'), next)).toBe('questionnaire')
    expect(questionSource(q('trafficForklift'), next)).toBe('questionnaire')
  })
})

// Pinned from the sample (owner-reviewable): a GMA pallet, 2,200 lb, forklift to 18 ft, indoor ambient.
// No vehicle fits — the CB18 reaches 14.67 ft, the rest don't lift to height at all.
const MICHELIN_VERDICTS: Record<string, string> = {
  cb18: 'RED', ml2: 'RED', ebase7: 'RED', m10: 'RED', '8tb50a': 'RED', '8hbc40a': 'RED',
}
// Recalibrated 2026-12-17: professional services 19 lands in Tier 2 (Tier 3 now starts at 22).
const MICHELIN_TIERS = { software: [18, 3], integration: [19, 2] }

// Floor-to-floor pallet with ramps, a flat stack and every review answer: the pallet movers fit with a
// review (ramps, stacking → YELLOW); the tote, pin and cart carriers don't carry a pallet (RED).
const EVERY_VERDICTS: Record<string, string> = {
  cb18: 'YELLOW', ebase7: 'YELLOW', '8hbc40a': 'YELLOW', ml2: 'RED', m10: 'RED', '8tb50a': 'RED',
}
const EVERY_TIERS = { software: [30, 3], integration: [45, 3] } // 43 → 45: install window recalibrated (2026-12-21)
