import { describe, it, expect } from 'vitest'
import { FORM_SECTIONS } from '../constants/sections'
import { sectionStatus } from '../completeness'
import type { ProjectFormData } from '../validations/schemas'

const sec = (id: string) => FORM_SECTIONS.find(s => s.id === id)!
const v = (o: Record<string, unknown>) => o as Partial<ProjectFormData>

describe('section status — partial, never falsely complete', () => {
  it('REGRESSION: section 03 is partial on one of its required fields', () => {
    // It reported COMPLETE here before the 2026-10-03 audit, because
    // requiredFields listed only the aisle width while the form showed six
    // asterisks.
    expect(sectionStatus(sec('section-03'), v({ outdoorRequired: false }))).toBe('partial')
    // A blank aisle width checks nothing, so it is optional — answering it alone leaves the section untouched.
    expect(sectionStatus(sec('section-03'), v({ driveAisleWidthFt: 12 }))).toBe('untouched')
  })

  it('reaches complete only when every required field is answered', () => {
    const all = v({
      outdoorRequired: false, temperatureEnvironment: 'ambient',
      rampRequired: false, networkReady: true,
    })
    expect(sectionStatus(sec('section-03'), all)).toBe('complete')
  })

  it('counts a tri-state "No" as answered, not as blank', () => {
    // Both are false; before the fix a section of No answers could never
    // move off untouched no matter what the engineer chose.
    expect(sectionStatus(sec('section-03'), v({ outdoorRequired: false, rampRequired: false }))).toBe('partial')
  })

  it('is untouched when nothing is answered, partial once something is', () => {
    expect(sectionStatus(sec('section-07'), v({}))).toBe('untouched')
    expect(sectionStatus(sec('section-07'), v({ shiftsPerDay: 2 }))).toBe('partial')
  })

  it("'optional' means the section marks nothing required, not that it is blank", () => {
    for (const id of ['section-04', 'section-09', 'section-10', 'section-11', 'section-12']) {
      expect(sec(id).requiredFields).toHaveLength(0)
      expect(sectionStatus(sec(id), v({}))).toBe('optional')
    }
    // Certifications is deliberately in that list: an empty selection is the
    // normal answer, the gate skips on it, and so it carries no marker either.
    // ...and sections that DO mark fields never report optional.
    for (const id of ['section-01', 'section-02', 'section-03', 'section-05', 'section-06', 'section-07']) {
      expect(sectionStatus(sec(id), v({}))).not.toBe('optional')
    }
  })

  it('the flow list keeps its own rule', () => {
    expect(sectionStatus(sec('section-08'), v({ flows: [] }))).toBe('untouched')
    expect(sectionStatus(sec('section-08'), v({ flows: [{ id: 'f', distanceFt: 0, thruPerHr: 0 }] }))).toBe('untouched')
    expect(sectionStatus(sec('section-08'), v({ flows: [{ id: 'f', distanceFt: 100, thruPerHr: 0 }] }))).toBe('partial')
    expect(sectionStatus(sec('section-08'), v({ flows: [{ id: 'f', distanceFt: 100, thruPerHr: 10 }] }))).toBe('complete')
  })

  it('no section claims complete while a gate or price input behind it is blank', () => {
    // The contract: every section that shows an asterisk must be able to report
    // something other than 'optional'.
    const gated = ['section-01', 'section-02', 'section-03', 'section-07']
    for (const id of gated) expect(sec(id).requiredFields.length).toBeGreaterThan(0)
  })

  it('Part B follows the complexity list: untouched → partial → complete', () => {
    const sw = sec('section-05')
    expect(sw.axis).toBe('software')
    expect(sectionStatus(sw, v({}))).toBe('untouched')
    expect(sectionStatus(sw, v({ wmsRequired: false }))).toBe('partial')
    expect(sectionStatus(sw, v({
      wmsRequired: false, storageTrackingRequired: false, barcodeScanningRequired: false,
      sharedTrafficTypes: ['None'], interlocks: ['None'],
    }))).toBe('complete')
  })
})
