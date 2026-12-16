import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadVehicleLibrary, type Vehicle } from '../../vehicleLibrary'
import { computeFleetModel, type FleetModel } from '../../fleetModel'
import {
  requirementsSlide, investmentDetailSlide, compatSlide, complexitySlide, materialFlowSlide,
  fleetSizingSlide, vehiclesSlide, appendixSlides, appendixTitle, slideTitle,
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

describe('one source for the deck and the 06 ROM Presentation preview', () => {
  it('the exporter and the preview both draw every slide from slideContent', () => {
    const exporter = read('src/lib/pptxTemplateExport.ts')
    const preview = read('src/components/rom/PresentationReview.tsx')
    for (const fn of ['requirementsSlide', 'vehiclesSlide', 'compatSlide', 'fleetSizingSlide', 'flowMapSlide',
      'materialFlowSlide', 'complexitySlide', 'investSlide', 'appendixSlides', 'appendixTitle']) {
      expect(exporter).toContain(fn)
      expect(preview).toContain(fn)
    }
  })

  it('application: large facts, an empty intake is flagged, the title falls back', () => {
    const c = requirementsSlide({} as StoredProject)
    expect(c.empty).toBe(true)
    expect(slideTitle(c)).toBe(c.fallback)
    const model = computeFleetModel(PROJECT, vehicles)
    const facts = requirementsSlide(PROJECT, model).facts!
    expect(facts.length).toBeLessThanOrEqual(6)
    expect(facts.map(f => f.value)).toEqual(['2,500 lbs', '35', '16 hr', 'Indoor', 'Lift'])
    expect(facts[1].label).toBe('Loads an hour across 2 routes')
  })

  it('application: the stacking answer backfills a fact (2026-12-11)', () => {
    const fact = (p: Partial<StoredProject>) => requirementsSlide(p as StoredProject).facts?.find(f => f.label === 'Stacking')?.value
    expect(fact({ palletStacking: 'yes', palletStackCount: 3, palletStackingType: 'flat' })).toBe('Yes — 3 high, Flat bottom')
    expect(fact({})).toBeUndefined()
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

  it('fleet: the fleet as pictures, and no zero adders', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const c = fleetSizingSlide(model, names, vehicles)
    expect(c.units!.reduce((s, u) => s + u.count, 0)).toBe(model.fleet.totalFleetSold)
    expect(c.tiles!.some(t => t.value === '+0')).toBe(false)
    expect(c.tiles!.at(-1)).toMatchObject({ value: String(model.fleet.totalFleetSold), accent: true })
  })

  it('complexity: every question with an outcome, no points', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const c = complexitySlide(PROJECT, model)
    expect(c.cx!.map(p => p.title)).toEqual(['Software', 'Site and integration'])
    const rows = c.cx!.flatMap(p => p.rows)
    expect(rows.every(r => ['adds', 'none', 'confirm'].includes(r.outcome))).toBe(true)
    expect(rows.find(r => r.id === 'wmsIntegration')!.outcome).toBe('confirm')     // not answered
    expect(JSON.stringify(c)).not.toMatch(/points/i)
    const answered = complexitySlide({ ...PROJECT, wmsRequired: false } as StoredProject, model)
    expect(answered.cx![0].rows.find(r => r.id === 'wmsIntegration')).toMatchObject({ outcome: 'none', answer: 'No' })
  })

  it('appendix: one ordered list, numbered A1…, with the investment line by line', () => {
    const model = computeFleetModel(PROJECT, vehicles)
    const list = appendixSlides(PROJECT, model, vehicles, names)
    const keys = list.map(a => a.key)
    expect(keys[0]).toBe('verdicts')
    expect(keys.filter(k => k === 'method').length).toBe(2)                         // 7 stages, 4 a page
    expect(keys).not.toContain('grid')
    expect(appendixTitle(3, list[2].c)).toMatch(/^A3 /)
  })

  it('investment line by line: hardware lines, an unconfigured bucket says Not priced, total is the band', () => {
    const model = {
      fleet: { totalFleetSold: 2 },
      rom: { pricing: { lines: [{}], totalMin: 400000, totalMax: 500000, totalMid: 450000 } },
      gate: { blocked: false, softwareReady: true, integrationReady: true },
      quote: {
        lines: [{ vehicleName: 'Model X', qty: 2, pricing: { hardwareSellTotal: 300000 } }],
        total: {
          hardwareTotal: 300000, optionsTotal: 0, selectedOptions: [], totalQty: 2,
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
})
