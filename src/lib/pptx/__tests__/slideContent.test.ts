import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadVehicleLibrary, type Vehicle } from '../../vehicleLibrary'
import { computeFleetModel, type FleetModel } from '../../fleetModel'
import {
  requirementsSlide, investmentDetailSlide, compatSlide, complexitySlide, materialFlowSlide,
  fleetSizingSlide, vehiclesSlide, summarySlide, assumptionsSlide, timelineSlide, appendixSlides, appendixTitle, slideTitle,
} from '../slideContent'
import type { StoredProject } from '@/src/lib/storage'

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')

const PROJECT = {
  projectName: 'Smoke', maxLoadWeightLbs: 2500, typicalUnitType: 'Pallet', transferMethod: 'Lift',
  shiftsPerDay: 2, hoursPerShift: 8, outdoorRequired: false, temperatureEnvironment: 'ambient',
  numberOfOperators: 4, fullyBurdenedRateUsdPerYear: 65000,
  flows: [
    { id: 'f1', origin: 'Dock', destination: 'Rack A', distanceFt: 300, thruPerHr: 20, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18', transferMethodIdx: 0 },
    { id: 'f2', origin: 'Rack A', destination: 'Pack', distanceFt: 150, thruPerHr: 15, routeLayout: 'high', liftHeightFt: 0, vehicleId: 'cb18', transferMethodIdx: 0 },
  ],
} as unknown as StoredProject

let vehicles: Vehicle[]
let names: Record<string, string>
beforeAll(async () => {
  vehicles = await loadVehicleLibrary()
  names = Object.fromEntries(vehicles.map(v => [v.id, v.name]))
})

describe('one source for the deck and the 06 Presentation preview', () => {
  it('the exporter and the preview both draw every slide from slideContent', () => {
    const exporter = read('src/lib/pptxTemplateExport.ts')
    const preview = read('src/components/rom/PresentationReview.tsx')
    for (const fn of ['requirementsSlide', 'vehiclesSlide', 'compatSlide', 'fleetSizingSlide', 'flowMapSlide',
      'complexitySlide', 'investSlide', 'investmentDetailSlide',
      'summarySlide', 'assumptionsSlide', 'timelineSlide', 'appendixSlides', 'appendixTitle']) {
      expect(exporter).toContain(fn)
      expect(preview).toContain(fn)
    }
  })

  it('summary: the application and the fleet, pictured; never a price', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const c = summarySlide(PROJECT, model, names, vehicles)
    expect(c.hero!.units).toEqual([expect.objectContaining({ id: 'cb18', count: model.fleet.totalFleetSold, img: '/images/vehicles/cb18.png' })])
    expect(c.hero!.map.rows.length).toBe(2)
    expect(Object.fromEntries(c.facts!.map(f => [f.label, f.value]))).toMatchObject({ 'An hour, on 2 routes': '35 loads', 'A day, in 2 shifts': '16 hours' })
    expect(JSON.stringify(c)).not.toContain('$')
  })

  it('assumptions: one short slide with the terms link', () => {
    const c = assumptionsSlide()
    expect(c.lists!.flatMap(l => l.points).length).toBeLessThanOrEqual(8)
    expect(c.link!.url).toMatch(/^https:/)
  })

  it('timeline: an example schedule that says so, with no dates', () => {
    const c = timelineSlide()
    expect(slideTitle(c)).toBe('Example project schedule')
    expect(c.caption).toMatch(/not a committed schedule/)
    expect(JSON.stringify(c)).not.toMatch(/20[0-9][0-9]/)
  })

  it('application: three labelled columns, only answered rows; an empty intake is flagged', () => {
    const c = requirementsSlide({} as StoredProject)
    expect(c.empty).toBe(true)
    expect(c.groups).toEqual([])
    expect(slideTitle(c)).toBe(c.fallback)
    const model = computeFleetModel(PROJECT, vehicles)
    const g = requirementsSlide({
      ...PROJECT, loads: [{ id: 'l1', unitType: 'Standard Pallet', palletSubtype: 'GMA (48×40)', lengthIn: 48, widthIn: 40, heightIn: 48, weightLbs: 1800 }],
      facilityLocation: 'Anytown', driveAisleWidthFt: 12, certifications: ['ANSI B56.5'],
    } as StoredProject, model).groups!
    const rows = Object.fromEntries(g.map(x => [x.title, Object.fromEntries(x.rows)]))
    expect(g.map(x => x.title)).toEqual(['What you move', 'How much, how often', 'Where it runs'])
    expect(rows['What you move']['Standard Pallet (GMA (48×40))']).toBe('48 × 40 × 48 in, 1,800 lbs')
    expect(rows['What you move'].Transfer).toBe('Lift')
    expect(rows['How much, how often']).toMatchObject({ 'Loads an hour': '35', Routes: '2', 'Longest route': '300 ft', Schedule: '2 shifts × 8 hr' })
    const blankSchedule = requirementsSlide({ ...PROJECT, shiftsPerDay: undefined, hoursPerShift: undefined } as StoredProject, model).groups!.flatMap(x => x.rows)
    expect(blankSchedule).toContainEqual(['Schedule', '1 shift × 8 hr (assumed)'])
    expect(rows['Where it runs']).toMatchObject({ Site: 'Anytown', Environment: 'Indoor, Ambient', 'Narrowest aisle': '12 ft', Standards: 'ANSI B56.5' })
  })

  it('application: the stacking answer shows when given (2026-12-11)', () => {
    const val = (p: Partial<StoredProject>) => requirementsSlide(p as StoredProject).groups?.flatMap(g => g.rows).find(([k]) => k === 'Stacking')?.[1]
    expect(val({ palletStacking: 'yes', palletStackCount: 3, palletStackingType: 'flat' })).toBe('Yes — 3 high, Flat bottom')
    expect(val({})).toBeUndefined()
  })

  it('vehicle fit: a capacity bar against the heaviest load and a pill per check', () => {
    const card = vehiclesSlide(PROJECT, vehicles).cards![0]
    const cb18 = vehicles.find(v => v.id === 'cb18')!
    expect(card.bars[0]).toMatchObject({ label: 'Capacity', have: cb18.calc.maxWeightLbs, need: 2500 })
    expect(card.pills.length).toBeGreaterThan(0)
    expect(card.pills.map(p => p.t)).toContain('Weight Capacity')
    expect(card.served).toBe('Runs 2 of 2 routes')
  })

  it('every vehicle checked: the site column, the assigned chassis first, a verdict row', () => {
    const t = compatSlide(PROJECT, vehicles).table!
    const head = t.rows[0].map(c => c.t)
    expect(head.slice(0, 2)).toEqual(['Check', 'Your site'])
    expect(head[2]).toBe('CB18 AGF')
    expect(head.length).toBe(2 + vehicles.length)
    expect(t.rows.find(r => r[0].t === 'Weight Capacity')![1].t).toBe('2,500 lbs')
    expect(t.rows.at(-1)![0].t).toBe('Verdict')
  })

  it('route table: one chassis drops the Vehicle column; no charging drops + Charging', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const c = materialFlowSlide(model, names)
    const head = c.table!.rows[0].map(x => x.t)
    expect(head).not.toContain('Vehicle')
    expect(head).toContain('Work (vehicles)')
    expect(String(c.caption)).toContain('Every route runs on the')
    if (model.fleet.totalChargingDelta === 0) expect(head).not.toContain('+ Charging')
    expect(c.table!.colW.reduce((a, b) => a + b, 0)).toBeCloseTo(10820400, -2)
  })

  it('fleet: one picture per chassis with its count, and bars of what the vehicles do that add to the fleet', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const f = fleetSizingSlide(model, names, vehicles).fleet!
    expect(f.units).toEqual([expect.objectContaining({ id: 'cb18', count: model.fleet.totalFleetSold })])
    expect(f.total).toBe(model.fleet.totalFleetSold)
    expect(f.work.filter(r => r.kind === 'route').map(r => r.label)).toEqual(['Dock → Rack A', 'Rack A → Pack'])
    expect(f.work.reduce((s, r) => s + r.vehicles, 0)).toBeCloseTo(f.total, 6)
    expect(f.work.some(r => r.vehicles <= 0)).toBe(false)
  })

  it('fleet: past three chassis the rest fold into one entry, so the counts add up to the fleet', () => {
    const groups = [4, 3, 2, 3].map((n, i) => ({ vehicleId: `v${i}`, fleetSold: n, groupRaw: n }))
    const model = { ...computeFleetModel(PROJECT, vehicles) }
    model.fleet = { ...model.fleet, groups, totalFleetSold: 12 } as FleetModel['fleet']
    const units = fleetSizingSlide(model, names, vehicles).fleet!.units
    expect(units.length).toBe(3)
    expect(units.at(-1)).toMatchObject({ name: '2 other vehicle types', count: 5 })
    expect(units.reduce((s, u) => s + u.count, 0)).toBe(12)
  })

  it('fleet: many routes fold into one "other routes" bar', () => {
    const flows = Array.from({ length: 9 }, (_, i) => ({ ...PROJECT.flows![0], id: `f${i}`, origin: `S${i}` }))
    const model = computeFleetModel({ ...PROJECT, flows } as StoredProject, vehicles)
    const work = fleetSizingSlide(model, names, vehicles).fleet!.work
    expect(work.filter(r => r.kind === 'route').length).toBe(7)
    expect(work.find(r => r.label === '3 other routes')).toBeDefined()
  })

  it('complexity: every question with an outcome; what adds first, with its points and the score behind the tier', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const c = complexitySlide(PROJECT, model)
    expect(c.cx!.map(p => p.title)).toEqual(['Software', 'Site and integration'])
    const rows = c.cx!.flatMap(p => p.rows)
    expect(rows.every(r => ['adds', 'none', 'confirm'].includes(r.outcome))).toBe(true)
    expect(rows.find(r => r.id === 'wmsIntegration')!.outcome).toBe('confirm')     // not answered
    for (const p of c.cx!) {
      const order = p.rows.map(r => ({ adds: 0, confirm: 1, none: 2 })[r.outcome])
      expect(order).toEqual([...order].sort((a, b) => a - b))
      expect(p.rows.filter(r => r.outcome === 'adds').every(r => r.points > 0)).toBe(true)
      expect(p.rows.filter(r => r.outcome === 'none').every(r => r.points === 0)).toBe(true)
      expect(p.tier2).toBeLessThan(p.tier3)
      expect(p.max).toBeGreaterThanOrEqual(p.tier3)
      expect(p.scored).toBe(p.score >= p.tier3 ? 3 : p.score >= p.tier2 ? 2 : 1)
    }
    const answered = complexitySlide({ ...PROJECT, wmsRequired: false } as StoredProject, model)
    expect(answered.cx![0].rows.find(r => r.id === 'wmsIntegration')).toMatchObject({ outcome: 'none', answer: 'No' })
  })

  it('appendix: one ordered list, numbered A1…; the investment summary is a body slide', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const list = appendixSlides(PROJECT, model, vehicles, names)
    const keys = list.map(a => a.key)
    expect(keys.slice(0, 2)).toEqual(['routes', 'verdicts'])
    expect(keys.filter(k => k === 'method').length).toBe(2)                         // 7 stages, 4 a page
    expect(keys).not.toContain('grid')
    expect(appendixTitle(3, list[2].c)).toMatch(/^A3 /)
  })

  it('investment summary: hardware lines, an unconfigured bucket says Not priced, total is the band', () => {
    const model = {
      fleet: { totalFleetSold: 2 },
      rom: { pricing: { lines: [{}], totalMin: 400000, totalMax: 500000, totalMid: 450000 } },
      gate: { blocked: false, softwareReady: true, integrationReady: true },
      quote: {
        lines: [{ vehicleName: 'Model X', qty: 2, pricing: { hardwareSellTotal: 300000 } }],
        total: {
          hardwareTotal: 300000, optionsTotal: 0, options: [], licensesTotal: 0, licenses: [], totalQty: 2,
          softwareRange: { low: 40000, high: 60000 }, integrationRange: { low: 60000, high: 90000 },
          band: { lowTotal: 400000, highTotal: 500000 },
        },
      },
    } as unknown as FleetModel
    const cells = (m: FleetModel) => investmentDetailSlide(m).table!.rows.map(r => r.map(c => c.t))
    const rows = cells(model)
    expect(rows.map(r => r[0].trim())).toEqual(['Item', 'Hardware', 'Model X', 'Software', 'Professional services', 'TOTAL INVESTMENT'])
    expect(rows[2]).toEqual(['  Model X', '2', '$150K', '$300K'])
    expect(rows.at(-1)![3]).toBe('$400K – $500K')
    const pending = cells({ ...model, gate: { ...model.gate, softwareReady: false } } as FleetModel)
    expect(pending.find(r => r[0] === 'Software')![3]).toBe('Not priced')
  })

  it('a vehicle whose only route still waits for its distance is not in the deck, its fleet or its loads', () => {
    const [f1, f2] = PROJECT.flows!
    const project = { ...PROJECT, flows: [f1, { ...f2, vehicleId: 'ml2', distanceFt: 0 }] } as StoredProject
    const model = computeFleetModel(project, vehicles)
    expect(model.waiting).toBe(1)
    expect(model.flows.map(f => f.id)).toEqual([f1.id])
    expect(model.fleet.groups.map(g => g.vehicleId)).toEqual(['cb18'])
    const cards = vehiclesSlide(project, vehicles).cards!
    expect(cards.map(c => [c.id, c.served])).toEqual([['cb18', 'Runs 1 of 1 route']])
  })
})
