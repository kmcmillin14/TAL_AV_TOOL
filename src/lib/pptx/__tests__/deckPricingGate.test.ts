import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import PizZip from 'pizzip'
import { computeFleetModel } from '../../fleetModel'
import { renderSlide } from '../tables'
import { investSlide, investmentDetailSlide, costDetailSlide } from '../slideContent'
import { ROM_SLIDE } from '../sections'
import type { StoredProject } from '../../storage'
import type { Vehicle } from '../../vehicleLibrary'

/** The customer deck is the one artifact that leaves the building, and before
 *  2026-10-02 it was the one surface with no pricing gate: a project whose
 *  Step 4 read "Not priced" still exported a full CAPEX range, payback, TCO and
 *  a priced TOTAL. The gate now rides on FleetModel so every deck surface
 *  inherits it. These tests pin that — they fail if any pricing slide starts
 *  printing a number again. */

const BASE = {
  projectName: 'Gate', maxLoadWeightLbs: 2500, typicalUnitType: 'Pallet',
  transferMethod: 'Lift', shiftsPerDay: 2, hoursPerShift: 8, targetUtilization: 0.9091,
  operatorsPerShift: 3, numberOfOperators: 4, fullyBurdenedRateUsdPerYear: 65000,
  loads: [{ id: 'l1', unitType: 'Pallet', lengthIn: 48, widthIn: 40, heightIn: 50, weightLbs: 2500 }],
  flows: [
    { id: 'f1', origin: 'Dock', destination: 'Rack A', distanceFt: 300, thruPerHr: 20, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18', transferMethodIdx: 0 },
  ],
}

/** Answers every PRICING_GATE_INPUTS entry, so the deck prices normally. */
const QUOTABLE = {
  ...BASE,
  pickDropLocationCount: 12, facilitySizeSqFt: 120000, hasAgvExperience: true,
  sharedTrafficTypes: ['None'], wmsRequired: false, storageTrackingRequired: false,
  interlocks: ['None'],
} as unknown as StoredProject

/** Nothing answered — every gating input blank. */
const BLOCKED = BASE as unknown as StoredProject

let vehicles: Vehicle[]
let template: Buffer

beforeAll(() => {
  const dir = join(process.cwd(), 'src/content/vehicles')
  vehicles = ['cb18', 'ml2', 'm10', 'ebase7', '8tb50a', '8hbc40a']
    .map(id => JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')) as Vehicle)
  template = readFileSync(join(process.cwd(), 'public/templates/tal-rom-template.pptx'))
})

const xmlFor = (fill: (zip: PizZip) => void, slide: number): string => {
  const zip = new PizZip(template)
  fill(zip)
  return zip.file(`ppt/slides/slide${slide}.xml`)!.asText()
}

const PNG = new Uint8Array(Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'))
const RANGE = /\$[\d.,]+[MK]?\s*(–|-)\s*\$[\d.,]+/

describe('the deck inherits the pricing gate', () => {
  it('prices normally when the intake supports a quote: range, parts, payback chart', () => {
    const model = computeFleetModel(QUOTABLE, vehicles)
    expect(model.gate.blocked).toBe(false)
    const xml = xmlFor(z => renderSlide(z, ROM_SLIDE.investment, investSlide(model), { chart: PNG }), ROM_SLIDE.investment)
    expect(xml).not.toContain('Not priced')
    expect(xml).toMatch(RANGE)
    expect(xml).toContain('Labor offset a year')
    expect(xml).toContain('<p:pic>')
  })

  it('Investment and payback withholds the range and the payback curve when blocked', () => {
    const model = computeFleetModel(BLOCKED, vehicles)
    expect(model.gate.blocked).toBe(true)
    const xml = xmlFor(z => renderSlide(z, ROM_SLIDE.investment, investSlide(model), { chart: PNG }), ROM_SLIDE.investment)
    expect(xml).toContain('Pricing follows the site survey')
    expect(xml).toContain('Sets your investment range')
    expect(xml).not.toMatch(RANGE)
    // The curve is drawn from CAPEX — it must not ship when CAPEX is withheld.
    expect(xml).not.toContain('<p:pic>')
  })

  it('labor offset survives the gate — it is not derived from CAPEX', () => {
    const model = computeFleetModel(BLOCKED, vehicles)
    const xml = xmlFor(z => renderSlide(z, ROM_SLIDE.investment, investSlide(model)), ROM_SLIDE.investment)
    expect(xml).toContain('Labor offset a year')
    expect(xml).toMatch(/\$[\d.,]+/)
  })

  it('the line-by-line appendix withholds unit price, line total and the TOTAL when blocked', () => {
    const model = computeFleetModel(BLOCKED, vehicles)
    const xml = xmlFor(z => renderSlide(z, 18, investmentDetailSlide(model)), 18)
    expect(xml).toContain('Not priced')
    expect(xml).not.toMatch(RANGE)
  })

  it('the cost-detail appendix withholds every CAPEX-derived row when blocked', () => {
    const model = computeFleetModel(BLOCKED, vehicles)
    const xml = xmlFor(z => renderSlide(z, 18, costDetailSlide(model, 10)), 18)
    expect(xml).toContain('Not priced')
    expect(xml).not.toMatch(/kWh/)
    expect(xml).not.toMatch(/\$[\d,]+/)
  })
})
