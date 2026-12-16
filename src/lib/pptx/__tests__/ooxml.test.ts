import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import PizZip from 'pizzip'
import { removeSlides, replaceInSlides, slideParts, appendShapesToSlide, textBox, nextShapeId, removeBodyPlaceholder, removeStepLabel, table, metricTile, addImage, containRect, pngSize, cloneSlide, setSlideTitle, rect, pill, moveSlideBefore } from '../ooxml'
import { slidesToRemove, type PptxSelection, PPTX_SECTIONS } from '../sections'

const TEMPLATE = resolve(process.cwd(), 'public/templates/tal-rom-template.pptx')
const load = () => new PizZip(readFileSync(TEMPLATE))
const reopen = (zip: PizZip) => new PizZip(zip.generate({ type: 'uint8array' }))

describe('slidesToRemove', () => {
  const allSections = Object.fromEntries(PPTX_SECTIONS.map(s => [s.key, true]))

  it('everything selected → removes Cleanfix (S17) + retired body slides (S20/22/23/25/26/28)', () => {
    const sel: PptxSelection = {
      sections: allSections,
      vehicles: { '8tb50a': true, '8hbc40a': true, m10: true, ml2: true, ebase7: true, cb18: true },
    }
    const removed = slidesToRemove(sel)
    // Cleanfix always removed
    expect(removed).toContain(17)
    // Retired body slides always removed by RETIRED_SLIDES
    for (const n of [20, 22, 23, 25, 26, 28]) expect(removed).toContain(n)
    // Nothing else removed when everything is selected
    for (const n of [18, 19, 21, 24, 27]) expect(removed).not.toContain(n)
  })

  it('nothing selected → removes every section and vehicle slide (cover and contact too), keeps the trailing slide', () => {
    const remove = slidesToRemove({ sections: {}, vehicles: {} })
    expect(remove).toContain(1)       // cover — selectable since 2026-12-10
    expect(remove).toContain(34)      // contact
    expect(remove).not.toContain(35)  // trailing (unowned)
    expect(remove).toContain(11)      // a vehicle slide
    expect(remove).toContain(27)      // investment summary
  })
})

describe('removeSlides (OOXML round-trip)', () => {
  it('drops the parts and prunes presentation/rels/content-types, deck re-opens', () => {
    const zip = load()
    expect(slideParts(zip)).toHaveLength(35)
    const beforeSldIds = (zip.file('ppt/presentation.xml')!.asText().match(/<p:sldId\b/g) ?? []).length
    expect(beforeSldIds).toBe(35)

    removeSlides(zip, [17, 2, 11])
    const out = reopen(zip)

    expect(slideParts(out)).toHaveLength(32)
    expect(out.file('ppt/slides/slide17.xml')).toBeNull()
    expect(out.file('ppt/slides/_rels/slide11.xml.rels')).toBeNull()

    const pres = out.file('ppt/presentation.xml')!.asText()
    expect((pres.match(/<p:sldId\b/g) ?? []).length).toBe(32)

    const rels = out.file('ppt/_rels/presentation.xml.rels')!.asText()
    expect(rels).not.toContain('Target="slides/slide17.xml"')
    expect(rels).not.toContain('Target="slides/slide11.xml"')
    // slide1 (not removed) survives, and slide1 ≠ slide11 (boundary check)
    expect(rels).toContain('Target="slides/slide1.xml"')

    const types = out.file('[Content_Types].xml')!.asText()
    expect(types).not.toContain('/ppt/slides/slide17.xml')
    expect(types).toContain('/ppt/slides/slide1.xml')
  })
})

describe('appendShapesToSlide + textBox', () => {
  it('injects an editable text box that re-parses and carries the content', () => {
    const zip = load()
    const id = nextShapeId(zip, 27)
    const ok = appendShapesToSlide(zip, 27, textBox({
      id, x: 685800, y: 1828800, cx: 10820400, cy: 4114800,
      paras: [
        [{ t: 'System CAPEX', sz: 1400, color: '8A8A8E' }],
        [{ t: '$1.2M – $1.6M', sz: 3200, bold: true, color: 'accent1' }],
      ],
    }))
    expect(ok).toBe(true)
    const out = reopen(zip)                       // must re-parse cleanly
    const s27 = out.file('ppt/slides/slide27.xml')!.asText()
    expect(s27).toContain('$1.2M – $1.6M')
    expect(s27).toContain('<a:schemeClr val="accent1"/>')
    // exactly one closing spTree, shape nested inside it
    expect((s27.match(/<\/p:spTree>/g) ?? []).length).toBe(1)
  })

  it('returns false for a removed/absent slide', () => {
    const zip = load()
    removeSlides(zip, [27])
    expect(appendShapesToSlide(zip, 27, '<p:sp/>')).toBe(false)
  })
})

describe('table', () => {
  it('builds an editable graphic-frame table that re-parses with header + cells', () => {
    const zip = load()
    const id = nextShapeId(zip, 18)
    const ok = appendShapesToSlide(zip, 18, table({
      id, x: 685800, y: 1828800, cx: 9000000, cy: 1000000,
      colW: [3000000, 6000000],
      rows: [
        [{ t: 'Requirement' }, { t: 'Value' }],
        [{ t: 'Max load weight', bold: true }, { t: '2,500 lbs' }],
        [{ t: 'Verdict' }, { t: 'GREEN', fill: '2E7D32', color: 'FFFFFF' }],
      ],
    }))
    expect(ok).toBe(true)
    const out = reopen(zip)                          // must re-parse cleanly
    const s18 = out.file('ppt/slides/slide18.xml')!.asText()
    expect(s18).toContain('<a:tbl>')
    expect(s18).toContain('graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"')
    expect(s18).toContain('2,500 lbs')
    expect(s18).toContain('<a:srgbClr val="2E7D32"/>')   // verdict fill
    expect((s18.match(/<a:gridCol\b/g) ?? []).length).toBe(2)
    expect((s18.match(/<a:tr\b/g) ?? []).length).toBe(3)
  })
})

describe('pngSize + containRect (image fit, no squashing)', () => {
  // 1×1 PNG (IHDR encodes 1×1); a real renderer PNG carries its true dims.
  const PNG_1x1 = new Uint8Array(Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'))

  it('reads PNG width/height from the IHDR chunk', () => {
    expect(pngSize(PNG_1x1)).toEqual({ w: 1, h: 1 })
  })

  it('contains a wide image at native aspect, centered, top-aligned (height-limited)', () => {
    // image 2600×720 into the wide body box → limited by height, narrower than the box.
    const box = { x: 685800, y: 1828800, cx: 10820400, cy: 2500000 }
    const r = containRect(2600, 720, box)
    expect(r.cy).toBe(2500000)                          // fills the available height
    expect(r.cx).toBeLessThan(box.cx)                   // not stretched to full width
    expect(Math.abs(r.cx / r.cy - 2600 / 720)).toBeLessThan(0.01)  // native aspect preserved
    expect(r.x).toBeGreaterThan(box.x)                  // centered horizontally
    expect(r.y).toBe(box.y)                             // top-aligned (table sits beneath)
  })
})

describe('metricTile', () => {
  it('emits an editable card + accent rule that re-parse, with figure/unit/label', () => {
    const zip = load()
    const id = nextShapeId(zip, 25)
    const ok = appendShapesToSlide(zip, 25, metricTile({
      id, x: 685800, y: 2000000, cx: 2500000, cy: 1600000,
      value: '24', unit: '/ hr', label: 'THROUGHPUT', accent: true,
    }))
    expect(ok).toBe(true)
    const s25 = reopen(zip).file('ppt/slides/slide25.xml')!.asText()
    expect(s25).toContain('24')
    expect(s25).toContain('/ hr')
    expect(s25).toContain('THROUGHPUT')
    expect(s25).toContain('roundRect')                     // card geometry
    expect(s25).toContain(`name="KPI Tile ${id}"`)
    expect(s25).toContain(`name="KPI Rule ${id + 1}"`)     // accent bar uses id+1
    expect(s25).toContain('<a:srgbClr val="EB0A1E"/>')     // TAL-red accent on an accent tile
    expect((s25.match(/<\/p:spTree>/g) ?? []).length).toBe(1)
  })
})

describe('cloneSlide + setSlideTitle', () => {
  it('appends a new slide cloned from a source, wiring all four control parts', () => {
    const zip = load()
    expect(slideParts(zip)).toHaveLength(35)
    const newNum = cloneSlide(zip, 18)
    expect(newNum).toBe(36)
    expect(setSlideTitle(zip, newNum!, 'Methodology — how the fleet is calculated')).toBe(true)

    const out = reopen(zip)
    expect(slideParts(out)).toHaveLength(36)
    expect(out.file('ppt/slides/slide36.xml')).not.toBeNull()
    expect(out.file('ppt/slides/_rels/slide36.xml.rels')).not.toBeNull()
    // presentation gained one sldId; rels + content-types reference the new part
    expect((out.file('ppt/presentation.xml')!.asText().match(/<p:sldId\b/g) ?? []).length).toBe(36)
    expect(out.file('ppt/_rels/presentation.xml.rels')!.asText()).toContain('Target="slides/slide36.xml"')
    expect(out.file('[Content_Types].xml')!.asText()).toContain('/ppt/slides/slide36.xml')
    // title set
    expect(out.file('ppt/slides/slide36.xml')!.asText()).toContain('Methodology — how the fleet is calculated')
  })

  it('returns null when the source slide is absent', () => {
    const zip = load()
    expect(cloneSlide(zip, 999)).toBeNull()
  })
})

describe('removeBodyPlaceholder', () => {
  it('drops the idx="1" content placeholder so a graphic has nothing behind it', () => {
    const zip = load()
    expect(zip.file('ppt/slides/slide18.xml')!.asText()).toMatch(/<p:ph\b[^>]*\bidx="1"/)
    expect(removeBodyPlaceholder(zip, 18)).toBe(true)
    const s18 = reopen(zip).file('ppt/slides/slide18.xml')!.asText()
    expect(s18).not.toMatch(/<p:ph\b[^>]*\bidx="1"/)
    // title placeholder untouched
    expect(s18).toMatch(/<p:ph\b[^>]*type="title"/)
  })

  it('returns false for a removed/absent slide', () => {
    const zip = load()
    removeSlides(zip, [18])
    expect(removeBodyPlaceholder(zip, 18)).toBe(false)
  })
})

describe('addImage', () => {
  const PNG = new Uint8Array(Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'))

  it('writes a media part, a fresh slide rel, and a <p:pic> that re-parses', () => {
    const zip = load()
    const rels0 = zip.file('ppt/slides/_rels/slide24.xml.rels')!.asText()
    const usedRId = new Set([...rels0.matchAll(/Id="(rId\d+)"/g)].map(m => m[1]))

    expect(addImage(zip, 24, PNG, { x: 685800, y: 1828800, cx: 9000000, cy: 2500000 })).toBe(true)
    const out = reopen(zip)

    const s24 = out.file('ppt/slides/slide24.xml')!.asText()
    expect(s24).toContain('<p:pic>')
    const embed = /r:embed="(rId\d+)"/.exec(s24)![1]
    expect(usedRId.has(embed)).toBe(false)             // a NEW rId, not reused

    const rels = out.file('ppt/slides/_rels/slide24.xml.rels')!.asText()
    expect(rels).toContain(`Id="${embed}"`)
    const target = new RegExp(`Id="${embed}"[^>]*Target="\\.\\./media/(image\\d+\\.png)"`).exec(rels)![1]
    expect(out.file(`ppt/media/${target}`)).not.toBeNull()
  })

  it('returns false for a removed/absent slide', () => {
    const zip = load()
    removeSlides(zip, [24])
    expect(addImage(zip, 24, PNG, { x: 0, y: 0, cx: 1, cy: 1 })).toBe(false)
  })
})

describe('replaceInSlides', () => {
  it('fills the cover placeholders and escapes XML', () => {
    const zip = load()
    const n = replaceInSlides(zip, [
      ['[TAL Representative]', 'Jane & Co <Rep>'],
      ['[Customer and Location]', 'Acme — Phoenix, AZ'],
    ])
    expect(n).toBeGreaterThan(0)
    const out = reopen(zip)
    const s1 = out.file('ppt/slides/slide1.xml')!.asText()
    expect(s1).not.toContain('[TAL Representative]')
    expect(s1).toContain('Jane &amp; Co &lt;Rep&gt;') // escaped
    expect(s1).toContain('Acme — Phoenix, AZ')
  })
})

describe('rect + metricTile desc', () => {
  it('rect emits a solid-fill shape at the given EMU box', () => {
    const xml = rect({ id: 7, x: 1, y: 2, cx: 600000, cy: 45720, color: 'EB0A1E' })
    expect(xml).toContain('<a:off x="1" y="2"/>')
    expect(xml).toContain('<a:ext cx="600000" cy="45720"/>')
    expect(xml).toContain('<a:srgbClr val="EB0A1E"/>')
    expect(xml).toContain('name="ROM Rule 7"')
  })
  it('metricTile renders an optional desc paragraph under the label', () => {
    const base = { id: 1, x: 0, y: 0, cx: 100, cy: 100, value: '12', label: 'FLEET' }
    expect(metricTile(base)).not.toContain('sz="900"')
    const xml = metricTile({ ...base, desc: 'recommended fleet size' })
    expect(xml).toContain('recommended fleet size')
    expect(xml).toContain('sz="900"')
    expect(xml.indexOf('FLEET')).toBeLessThan(xml.indexOf('recommended fleet size'))
  })
})

describe('moveSlideBefore (placing a cloned body slide)', () => {
  const order = (zip: PizZip): number[] => {
    const pres = zip.file('ppt/presentation.xml')!.asText()
    const rels = zip.file('ppt/_rels/presentation.xml.rels')!.asText()
    const target = new Map([...rels.matchAll(/Id="([^"]+)"[^>]*Target="slides\/slide(\d+)\.xml"/g)].map(m => [m[1], Number(m[2])]))
    return [...pres.matchAll(/<p:sldId\b[^>]*r:id="([^"]+)"/g)].map(m => target.get(m[1])!)
  }

  it('moves a clone from the end to before the first surviving candidate', () => {
    const zip = load()
    const n = cloneSlide(zip, 18)!
    removeSlides(zip, [21])
    expect(moveSlideBefore(zip, n, [21, 24, 35])).toBe(true)
    const o = reopen(zip)
    const seq = order(o)
    expect(seq.indexOf(n)).toBe(seq.indexOf(24) - 1)
    expect(seq.length).toBe(35)
  })

  it('returns false when the slide or every candidate is gone', () => {
    const zip = load()
    expect(moveSlideBefore(zip, 999, [24])).toBe(false)
    const n = cloneSlide(zip, 18)!
    removeSlides(zip, [24])
    expect(moveSlideBefore(zip, n, [24])).toBe(false)
  })
})

describe('removeStepLabel + pill', () => {
  it('removes a "STEP 03-01: …" label, not only a bare "STEP 01"', () => {
    const zip = load()
    expect(zip.file('ppt/slides/slide21.xml')!.asText()).toMatch(/STEP 03-01/)
    expect(removeStepLabel(zip, 21)).toBe(true)
    expect(zip.file('ppt/slides/slide21.xml')!.asText()).not.toMatch(/STEP \d+/)
  })

  it('pill is a rounded shape with centered, escaped text', () => {
    const xml = pill({ id: 7, x: 1, y: 2, cx: 3, cy: 4, text: 'A & B', fill: 'EAF4EB', line: '2E7D32', color: '2E7D32' })
    expect(xml).toContain('prst="roundRect"')
    expect(xml).toContain('A &amp; B')
    expect(xml).toContain('algn="ctr"')
  })
})
