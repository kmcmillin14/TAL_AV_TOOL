import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { requirementsSlide, slideTitle } from '../slideContent'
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
})
