import { describe, it, expect } from 'vitest'
import {
  PPTX_SECTIONS, APPENDIX_SLIDES, ROM_SLIDE, RETIRED_SLIDES, cloneBefore, slidesToRemove, appendixOn, type PptxSelection,
} from '../sections'

const allOn = (): PptxSelection => ({
  sections: Object.fromEntries(PPTX_SECTIONS.map(s => [s.key, true])),
  vehicles: { cb18: true, ml2: true, m10: true, ebase7: true, '8tb50a': true, '8hbc40a': true },
})

describe('sections (customer-deck body)', () => {
  it('retired body slides are removed even with everything selected', () => {
    const removed = slidesToRemove(allOn())
    expect(RETIRED_SLIDES).toEqual([20, 22, 23, 24, 25, 26, 28])
    for (const n of RETIRED_SLIDES) expect(removed).toContain(n)
    expect(removed).toContain(17)                       // Cleanfix still always dropped
    for (const n of [18, 19, 21, 27, 35]) expect(removed).not.toContain(n)
  })

  it('the summary opens the deck, the story is eight body sections, then assumptions and timeline; clones go before a surviving slide', () => {
    const body = ['summary', 'appReq', 'matrix', 'compat', 'fleetEngine', 'flowMap', 'complexity', 'investment', 'investDetail', 'assumptions', 'timeline']
    const keys = PPTX_SECTIONS.map(s => s.key)
    expect(keys.filter(k => body.includes(k))).toEqual(body)
    const clones = PPTX_SECTIONS.filter(s => s.clone).map(s => s.key)
    expect(clones).toEqual(['summary', 'compat', 'flowMap', 'complexity', 'investDetail', 'assumptions', 'timeline'])
    for (const k of clones) expect(cloneBefore(k).at(-1)).toBe(35)
    // Ahead of the vehicle overviews too, so it still leads when Company is left out.
    expect(cloneBefore('summary').slice(0, 11)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(cloneBefore('compat')).toEqual([21, 27, 29, 30, 31, 32, 33, 34, 35])
    expect(cloneBefore('investDetail')).toEqual([29, 30, 31, 32, 33, 34, 35])
    const owned = PPTX_SECTIONS.flatMap(s => s.slides)
    for (const n of RETIRED_SLIDES) expect(owned).not.toContain(n)
    expect(ROM_SLIDE).toEqual({ requirements: 18, vehicles: 19, fleetSizing: 21, investment: 27, divider: 35 })
  })

  it('every section can be left out; only the appendix slides a ROM needs are in until ticked', () => {
    const removed = slidesToRemove({ ...allOn(), sections: { ...allOn().sections, cover: false, contact: false } })
    expect(removed).toContain(1)
    expect(removed).toContain(34)
    const sel = allOn()
    expect(APPENDIX_SLIDES.filter(a => appendixOn(sel, a.key)).map(a => a.key)).toEqual(['routes', 'FLEET BUILD-UP', 'cost'])
    expect(appendixOn({ ...sel, appendix: { cost: false } }, 'cost')).toBe(false)
    expect(PPTX_SECTIONS.filter(s => s.off).map(s => s.key)).toEqual(['servicesMore'])
    expect(appendixOn(sel, 'sell')).toBe(false)                         // TAL-internal: off by default
    expect(appendixOn({ ...sel, appendix: { sell: true } }, 'sell')).toBe(true)
  })
})
