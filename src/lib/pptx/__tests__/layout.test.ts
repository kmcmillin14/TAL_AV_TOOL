import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import PizZip from 'pizzip'
import { frame, setTitle, tableHeight, usd, usdRange, pct, GAP, ROW_H } from '../layout'

const TEMPLATE = resolve(process.cwd(), 'public/templates/tal-rom-template.pptx')
const load = () => new PizZip(readFileSync(TEMPLATE))
const reopen = (zip: PizZip) => new PizZip(zip.generate({ type: 'uint8array' }))

describe('frame (shared slide grammar)', () => {
  it('composes tiles → table → caption in call order, with no eyebrow or rule', () => {
    const zip = load()
    const f = frame(zip, 18)
    f.tiles([{ value: '1', label: 'A', desc: 'one of two' }, { value: '2', label: 'B' }])
    f.table([5000000, 5820400], [[{ t: 'K' }, { t: 'V' }], [{ t: 'a' }, { t: 'b' }]])
    f.caption('legend line')

    const xml = reopen(zip).file('ppt/slides/slide18.xml')!.asText()
    const order = ['KPI Tile', '<a:tbl>', 'legend line'].map(s => xml.indexOf(s))
    expect(order.every(i => i >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(xml).toContain('one of two')
    expect(xml).not.toContain('ROM Rule')
    expect(xml).not.toMatch(/<p:ph\b[^>]*\bidx="1"/)
  })

  it('a table advances the cursor by its wrapped height, so the caption lands below it', () => {
    const short = [[{ t: 'K' }, { t: 'V' }], [{ t: 'a' }, { t: 'b' }]]
    const long = [[{ t: 'K' }, { t: 'V' }], [{ t: 'a' }, { t: 'word '.repeat(80) }]]
    const colW = [2000000, 2000000]
    expect(tableHeight(colW, short)).toBe(2 * ROW_H)
    expect(tableHeight(colW, long)).toBeGreaterThan(3 * ROW_H)
    const zip = load()
    const f = frame(zip, 18)
    const y0 = f.y
    f.table(colW, long)
    expect(f.y).toBe(y0 + tableHeight(colW, long) + GAP)
  })

  it('skip() advances the cursor by h + GAP', () => {
    const f = frame(load(), 18)
    const y0 = f.y
    f.skip(500000)
    expect(f.y).toBe(y0 + 500000 + GAP)
  })

  it('setTitle uses the claim, else the fallback', () => {
    const a = load()
    setTitle(a, 18, null, 'Your fleet')
    expect(a.file('ppt/slides/slide18.xml')!.asText()).toContain('Your fleet')
    const b = load()
    setTitle(b, 18, 'Your operation needs a fleet of 12', 'Your fleet')
    const xml = b.file('ppt/slides/slide18.xml')!.asText()
    expect(xml).toContain('Your operation needs a fleet of 12')
    expect(xml).not.toContain('Your fleet')
  })

  it('no-ops cleanly on a removed slide', () => {
    const zip = load()
    zip.remove('ppt/slides/slide18.xml')
    expect(() => {
      const f = frame(zip, 18)
      f.tiles([{ value: '1', label: 'A' }]); f.caption('y')
    }).not.toThrow()
  })

  it('formats compact USD and percent', () => {
    expect(usd(1_020_000)).toBe('$1.02M')
    expect(usd(366_500)).toBe('$367K')
    expect(usd(42)).toBe('$42')
    expect(usd(-500_000)).toBe('-$500K')
    expect(usdRange(5, 5)).toBe('$5')
    expect(usdRange(900_000, 1_100_000)).toBe('$900K – $1.10M')
    expect(pct(0.766)).toBe('77%')
  })
})
