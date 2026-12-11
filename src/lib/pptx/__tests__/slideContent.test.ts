import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { requirementsSlide, investmentSlide, slideTitle } from '../slideContent'
import type { FleetModel } from '@/src/lib/fleetModel'
import type { StoredProject } from '@/src/lib/storage'

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')

describe('one source for the deck and the 06 ROM Presentation preview', () => {
  it('the PowerPoint fillers and the preview both draw from slideContent', () => {
    const tables = read('src/lib/pptx/tables.ts')
    const content = read('src/lib/pptx/content.ts')
    const preview = read('src/components/rom/PresentationReview.tsx')
    for (const fn of ['requirementsSlide', 'vehiclesSlide', 'fleetSizingSlide', 'materialFlowSlide', 'investmentSlide', 'roiSlide']) {
      expect(tables).toContain(fn)
      expect(preview).toContain(fn)
    }
    expect(content).toContain('financialsSlide')
    expect(preview).toContain('financialsSlide')
  })

  it('requirements: an empty intake is flagged, and the title falls back', () => {
    const c = requirementsSlide({} as StoredProject)
    expect(c.empty).toBe(true)
    expect(slideTitle(c)).toBe(c.fallback)
    const filled = requirementsSlide({ maxLoadWeightLbs: 2500, shiftsPerDay: 2, hoursPerShift: 8 } as StoredProject)
    expect(filled.empty).toBe(false)
    expect(filled.table?.rows.map(r => r[0].t)).toEqual(['Requirement', 'Max load', 'Schedule'])
  })

  it('requirements: the stacking answer reaches the deck, with count and interlock (2026-12-11)', () => {
    const row = (p: Partial<StoredProject>) => requirementsSlide(p as StoredProject).table?.rows.find(r => r[0].t === 'Stacking')?.[1].t
    expect(row({ palletStacking: 'yes', palletStackCount: 3, palletStackingType: 'flat' })).toBe('Yes — 3 high, Flat bottom')
    expect(row({ palletStacking: 'yes' })).toBe('Yes')
    expect(row({ palletStacking: 'no' })).toBe('No')
    expect(row({})).toBeUndefined()
  })

  it('S27 is the Pricing summary: hardware lines, an unconfigured bucket says Not priced, total is the band', () => {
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
    const cells = (m: FleetModel) => investmentSlide(m).table!.rows.map(r => r.map(c => c.t))
    const rows = cells(model)
    expect(rows.map(r => r[0].trim())).toEqual(['Item', 'Hardware', 'Model X', 'Software', 'Professional services', 'TOTAL INVESTMENT'])
    expect(rows[2]).toEqual(['  Model X', '2', '$150K', '$300K'])
    expect(rows.at(-1)![3]).toBe('$400K – $500K')
    const pending = cells({ ...model, gate: { ...model.gate, softwareReady: false } } as FleetModel)
    expect(pending.find(r => r[0] === 'Software')![3]).toBe('Not priced')
  })
})
