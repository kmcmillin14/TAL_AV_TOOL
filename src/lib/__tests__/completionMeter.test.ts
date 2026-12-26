import { describe, it, expect } from 'vitest'
import { mirrorFirstLoad } from '../mirrorFirstLoad'
import { FORM_SECTIONS } from '../constants/sections'
import { sectionStatus } from '../completeness'
import type { ProjectFormData } from '../validations/schemas'

/** The section-01 badge reads the LEGACY singular load fields, which the form
 *  stopped registering when loads became an array. mirrorFirstLoad was applied
 *  only on the way to storage, so section 01 could not reach 'complete' however
 *  much of the load table was filled (audit 2026-10-03). These pin the mirror
 *  onto the read path. (The readiness meter this also covered was replaced by
 *  the fit panel 2026-12-11 — see roadStatus.test.ts.) */

const loadRow = {
  id: 'l1', unitType: 'Standard Pallet',
  lengthIn: 48, widthIn: 40, heightIn: 50, weightLbs: 2500,
}

/** What watch() returns: loads array only, no singular fields. */
const RAW = { loads: [loadRow] } as unknown as Partial<ProjectFormData>

const sec01 = FORM_SECTIONS.find(s => s.id === 'section-01')!

describe('section 01 sees the load table', () => {
  it('REGRESSION: section 01 reaches complete from raw values', () => {
    const answered = { palletEntryType: 'stringer', palletStacking: 'no' }
    expect(sectionStatus(sec01, { ...RAW, ...answered } as Partial<ProjectFormData>)).toBe('complete')
    expect(sectionStatus(sec01, mirrorFirstLoad({ ...RAW, ...answered } as Partial<ProjectFormData>))).toBe('complete')
  })

  it('mirroring an empty load row leaves the section untouched, not complete', () => {
    const blank = { loads: [{ id: 'l1', unitType: '' }] } as unknown as Partial<ProjectFormData>
    expect(sectionStatus(sec01, mirrorFirstLoad(blank))).toBe('untouched')
  })

  it('passes a project with no loads through unchanged', () => {
    const legacy = { maxLoadWeightLbs: 2500, typicalUnitType: 'Standard Pallet' } as Partial<ProjectFormData>
    expect(mirrorFirstLoad(legacy)).toBe(legacy)
  })
})
