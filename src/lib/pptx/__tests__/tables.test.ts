import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import PizZip from 'pizzip'
import { loadVehicleLibrary, type Vehicle } from '../../vehicleLibrary'
import { computeFleetModel } from '../../fleetModel'
import { renderSlide } from '../tables'
import {
  requirementsSlide, vehiclesSlide, compatSlide, fleetSizingSlide, flowMapSlide, materialFlowSlide,
  complexitySlide, investSlide, buildTierDerivations, derivationSlide, methodologySlide, flowMathSlide,
  verdictsSlide, appendixTitle,
} from '../slideContent'
import { cloneSlide } from '../ooxml'
import type { StoredProject } from '../../storage'

const TEMPLATE = resolve(process.cwd(), 'public/templates/tal-rom-template.pptx')
const load = () => new PizZip(readFileSync(TEMPLATE))
const reopen = (zip: PizZip) => new PizZip(zip.generate({ type: 'uint8array' }))
const PNG = new Uint8Array(Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'))

const PROJECT = {
  projectName: 'Smoke', maxLoadWeightLbs: 2500, typicalUnitType: 'Pallet',
  // Gating intake (PRICING_GATE_INPUTS) — without these every price is withheld.
  pickDropLocationCount: 12, facilitySizeSqFt: 120000, hasAgvExperience: true,
  sharedTrafficTypes: ['None'], wmsRequired: false, storageTrackingRequired: false,
  interlocks: ['None'],
  transferMethod: 'Lift', deliveryPattern: 'Floor-Floor', driveAisleWidthFt: 10,
  temperatureEnvironment: 'refrigerated', rampRequired: true, maxRampGrade: 5,
  outdoorRequired: false, shiftsPerDay: 2, hoursPerShift: 8, certifications: ['UL'],
  operatorsPerShift: 3, fullyBurdenedRateUsdPerYear: 65000,
  loads: [{ id: 'l1', unitType: 'Pallet', lengthIn: 48, widthIn: 40, heightIn: 50, weightLbs: 2500 }],
  flows: [
    { id: 'f1', origin: 'Dock', destination: 'Rack A', distanceFt: 300, thruPerHr: 20, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18', transferMethodIdx: 0 },
    { id: 'f2', origin: 'Rack A', destination: 'Pack', distanceFt: 150, thruPerHr: 15, routeLayout: 'high', liftHeightFt: 0, vehicleId: 'ml2', transferMethodIdx: 0 },
  ],
} as unknown as StoredProject

describe('slide renderer (end-to-end on the real template)', () => {
  let vehicles: Vehicle[]
  let names: Record<string, string>
  beforeAll(async () => {
    vehicles = await loadVehicleLibrary()
    names = Object.fromEntries(vehicles.map(v => [v.id, v.name]))
  })
  const draw = (slide: number, c: Parameters<typeof renderSlide>[2], media = {}, title?: string) => {
    const zip = load()
    renderSlide(zip, slide, c, media, title)
    return reopen(zip).file(`ppt/slides/slide${slide}.xml`)!.asText()
  }

  it('Your application = claim title + three labelled columns, no table, no eyebrow', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const xml = draw(18, requirementsSlide(PROJECT, model))
    expect(xml).toMatch(/Moving 2,500-lb pallets/)
    expect(xml).toContain('What you move')
    expect(xml).toContain('Where it runs')
    expect(xml).toContain('Steepest ramp')
    expect(xml).not.toContain('<a:tbl>')
    expect(xml).not.toContain('01 — APPLICATION')
    expect(xml).not.toMatch(/<p:ph\b[^>]*\bidx="1"/)
  })

  it('The vehicle that fits = one column per assigned chassis, bars and check pills', () => {
    const xml = draw(19, vehiclesSlide(PROJECT, vehicles), { photos: { cb18: PNG } })
    const cb18 = vehicles.find(v => v.id === 'cb18')!, m10 = vehicles.find(v => v.id === 'm10')!
    expect(xml).toContain('The vehicles to review for your application')   // checks rule both out: no claim that they fit
    expect(xml).toContain(cb18.name)
    expect(xml).not.toContain(m10.name)
    expect(xml).toContain('your heaviest load 2,500 lbs')
    expect(xml).toContain('ROM Pill')
    expect(xml).toContain('Weight Capacity')
    expect(xml).toContain('<p:pic>')                               // the supplied photo
  })

  it('a table too tall for the slide is set smaller so it still fits', () => {
    const rows = (n: number) => [[{ t: 'Check' }, { t: 'Your site' }], ...Array.from({ length: n }, (_, i) => [{ t: `Check ${i}` }, { t: 'Yes' }])]
    const xml = (n: number) => draw(18, { claim: null, fallback: 'x', table: { colW: [5410200, 5410200], rows: rows(n), rowH: 330000 }, caption: 'c' })
    expect(xml(5)).toContain('<a:tr h="330000">')
    expect(xml(20)).toContain('<a:tr h="200000">')
    const [, y, cy] = xml(20).match(/<p:xfrm><a:off x="\d+" y="(\d+)"\/><a:ext cx="\d+" cy="(\d+)"/)!.map(Number)
    expect(y + cy).toBeLessThan(6858000 - 330000)
  })

  it('Every vehicle checked = the gate grid with the site column and verdicts', () => {
    const xml = draw(18, compatSlide(PROJECT, vehicles))
    expect(xml).toContain('<a:t>Your site</a:t>')
    expect(xml).toContain('<a:t>Verdict</a:t>')
    expect(xml).toContain('✓')
  })

  it('Your fleet = a picture per chassis + bars of what the vehicles do; the template STEP label is gone', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const xml = draw(21, fleetSizingSlide(model, names, vehicles), { photos: { cb18: PNG, ml2: PNG } })
    expect(xml).toMatch(/Your operation needs a fleet of \d+/)
    expect((xml.match(/<p:pic>/g) ?? []).length).toBe(model.fleet.groups.filter(g => g.fleetSold > 0).length)
    expect(xml).toContain('Recommended fleet')
    expect(xml).toContain(`What the ${model.fleet.totalFleetSold} vehicles are doing`)
    expect(xml).not.toContain('+0')
    expect(xml).not.toMatch(/STEP \d+/)
  })

  it('How loads move = the route diagram picture when one is drawn', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    expect(draw(18, flowMapSlide(model), { map: PNG })).toContain('<p:pic>')
    expect(draw(18, flowMapSlide(model), { map: null })).not.toContain('<p:pic>')
  })

  it('The routes in detail = inputs → vehicles per route with a TOTAL row', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const xml = draw(18, materialFlowSlide(model, names))
    for (const l of ['Route', 'Distance', 'Moves/hr', 'Avg speed', 'Lift', 'Vehicle', 'Work (vehicles)', 'Vehicles']) {
      expect(xml).toContain(`<a:t>${l}</a:t>`)
    }
    expect(xml).toContain('300 ft')
    expect(xml).toContain('<a:t>TOTAL</a:t>')
    expect(xml).toContain('<a:t>35</a:t>')
    expect(xml).not.toMatch(/STEP \d+/)
  })

  it('What shapes the project = two tier scales and the questions by outcome', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const xml = draw(18, complexitySlide(PROJECT, model))
    expect(xml).toMatch(/Tier \d site work, Tier \d software/)
    expect(xml).toContain('Tier 1 complexity')
    expect(xml).toContain('Site and integration')
    expect(xml).toMatch(/\d+ points?/)                                  // the score on the scale
    expect(xml).toMatch(/Tier 2 · \d+–\d+/)
  })

  it('Investment and payback = the total range, its parts and the payback chart', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const xml = draw(27, investSlide(model), { chart: PNG })
    expect(xml).toMatch(/Pays back in about \d+\.\d years|\$.+ for \d+ vehicles/)
    expect(xml).toContain('Total investment range')
    expect(xml).toContain('Vehicles')
    expect(xml).toContain('<p:pic>')
    expect(xml).toContain('not a quote')
  })

  it('appendix slides take a numbered title and draw their table', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const zip = load()
    const slides = [cloneSlide(zip, 18)!, cloneSlide(zip, 18)!, cloneSlide(zip, 18)!, cloneSlide(zip, 18)!]
    const contents = [
      verdictsSlide(PROJECT, vehicles),
      derivationSlide(buildTierDerivations(model, vehicles, names)[0]),
      methodologySlide(),
      flowMathSlide(model, vehicles, names, model.flows),
    ]
    contents.forEach((c, i) => renderSlide(zip, slides[i], c, {}, appendixTitle(i + 1, c)))
    const out = reopen(zip)
    const xml = (n: number) => out.file(`ppt/slides/slide${n}.xml`)!.asText()
    expect(xml(slides[0])).toContain('A1 Vehicle screening — verdicts')
    for (const v of vehicles) expect(xml(slides[0])).toContain(v.name)
    expect(xml(slides[1])).toContain('What it means')
    expect(xml(slides[2])).toContain('(Q × cycle) ÷ 3600')
    expect(xml(slides[3])).toContain('Dock → Rack A')
    expect((xml(slides[3]).match(/<a:tr\b/g) ?? []).length).toBe(1 + model.flows.filter(f => f.vehicleId).length)
  })

  it('no-ops on a removed slide', () => {
    const zip = load()
    zip.remove('ppt/slides/slide27.xml')
    const model = computeFleetModel(PROJECT, vehicles)
    expect(() => renderSlide(zip, 27, investSlide(model))).not.toThrow()
    expect(() => reopen(zip)).not.toThrow()
  })
})
