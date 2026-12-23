// Pre-launch audit (2026-12-23): files in and out — decks, PDFs, pasted routes, project files, the vehicle request.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PizZip from 'pizzip'
import { parseFlowImport } from '../flowImport'
import { exportQuestionnairePdf } from '../questionnaire/pdfQuestionnaire'
import { winAnsiSafe } from '../utils/winAnsi'
import { appendShapesToSlide, textBox } from '../pptx/ooxml'
import { createProject, exportProjectJson, importProjectFromJson, resetProjectsCache, updateProject } from '../storage'

describe('pasted routes', () => {
  const one = (text: string) => parseFlowImport(text).rows[0]
  it.each(['Distance (metres)', 'Distance m', 'Distance [m]', 'Distance (m)', 'Distance meters'])('reads %s as meters', h => {
    expect(one(`From,To,${h},Moves/hr\nA,B,100,5`).distanceFt).toBeCloseTo(328.1, 1)
  })
  it('converts each column by its own heading', () => {
    expect(one('From,To,Distance (ft),Moves,Lift height (m)\nA,B,100,5,3')).toMatchObject({ distanceFt: 100, liftHeightFt: 9.8 })
    expect(one('From,To,Distance (m),Moves,Lift height (ft)\nA,B,100,5,3')).toMatchObject({ distanceFt: 328.1, liftHeightFt: 3 })
  })
  it('never reads 12,5 as 125, and reads semicolons', () => {
    expect(parseFlowImport('A\tB\t12,5\t5').skipped[0].reason).toBe('distance is not a number')
    expect(one('A;B;100;5')).toMatchObject({ origin: 'A', destination: 'B', distanceFt: 100, thruPerHr: 5 })
  })
  it('a first row of stops is data, not headings', () => {
    // Headings as other programs export them, in any order.
    expect(one('moves_per_hr,distance_meters,origin,destination\n20,100,A,B')).toMatchObject({ origin: 'A', distanceFt: 328.1, thruPerHr: 20 })
    expect(one('From,To,DistanceFt,MovesPerHr\nA,B,100,20')).toMatchObject({ distanceFt: 100, thruPerHr: 20 })
    expect(one('From,To,Distances,Moves/hr\nA,B,100,20').distanceFt).toBe(100)
    expect(parseFlowImport('Lift 1,Crate storage,200,10\nA,B,100,5').rows).toHaveLength(2)
  })
  it('does not take moves per day as moves per hour', () => {
    const r = parseFlowImport('From,To,Distance,Total moves per day\nA,B,100,480')
    expect(r.rows).toEqual([])
    expect(r.skipped[0].reason).toMatch(/per hour/)
  })
})

describe('awkward text in exports', () => {
  it('a deck keeps "$&" as typed and drops characters XML cannot hold', () => {
    const zip = new PizZip()
    zip.file('ppt/slides/slide1.xml', '<p:sld><p:spTree></p:spTree></p:sld>')
    appendShapesToSlide(zip, 1, textBox({ id: 9, x: 0, y: 0, cx: 1, cy: 1, paras: [[{ t: 'Dock $& "Save $"\u000b \ud800x' }]] }))
    const xml = zip.file('ppt/slides/slide1.xml')!.asText()
    expect(xml.match(/<\/p:spTree>/g)).toHaveLength(1)
    expect(xml).toContain('Dock $&amp; &quot;Save $&quot; x')
  })
  it('a questionnaire PDF is made whatever was pasted, with a long name', async () => {
    expect(winAnsiSafe('a\u0002b\u007fc')).toBe('abc')
    const pdf = await exportQuestionnairePdf({ customerName: 'Very Long Company Name '.repeat(8) + '\u0002', projectName: 'P\u001e' } as never)
    expect(pdf.size).toBeGreaterThan(1000)
  })
})

describe('project files', () => {
  const slot = globalThis as { window?: unknown }, before = slot.window
  afterEach(() => { slot.window = before })
  it('leave out what the user deleted, carry their version, and keep a typed number with its type', () => {
    const store = new Map<string, string>()
    slot.window = { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) }, removeItem: () => {} } }
    resetProjectsCache()
    const p = createProject({ projectName: 'A', specialNotes: 'confidential' } as never)
    updateProject(p.id, { projectName: 'B', specialNotes: '' } as never)
    const file = exportProjectJson(p.id)!
    expect(file).not.toContain('confidential')
    expect(JSON.parse(file).schemaVersion).toBe(1)
    expect(importProjectFromJson(file).projectName).toBe('B')
    const start = createProject({ opportunityType: 'opp', opportunityNumber: '123' } as never)
    const into = importProjectFromJson(JSON.stringify({ opportunityType: 'lead', opportunityNumber: '9', customerName: 'C' }), { into: start.id })
    expect([into.opportunityType, into.opportunityNumber, into.customerName]).toEqual(['opp', '123', 'C'])
    resetProjectsCache()
  })
})

describe('the vehicle request', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })
  it('a server error is not kept as an empty library', async () => {
    const { fetchVehiclesCached } = await import('../vehicleCache')
    vi.stubGlobal('fetch', async () => new Response('{"error":"x"}', { status: 500 }))
    await expect(fetchVehiclesCached()).rejects.toThrow()
    vi.stubGlobal('fetch', async () => new Response('[{"id":"cb18"}]'))
    expect(await fetchVehiclesCached()).toHaveLength(1)
  })
})

describe('the customer questionnaire', () => {
  it('never loads the price files', () => {
    const root = process.cwd(), seen = new Set<string>()
    const resolve = (from: string, spec: string) => {
      const base = spec.startsWith('@/') ? path.join(root, spec.slice(2)) : spec.startsWith('.') ? path.join(path.dirname(from), spec) : null
      return base && ['', '.ts', '.tsx', '/index.ts'].map(e => base + e).find(f => { try { return statSync(f).isFile() } catch { return false } })
    }
    const walk = (file: string) => {
      if (seen.has(file)) return
      seen.add(file)
      if (!/\.tsx?$/.test(file)) return
      for (const m of readFileSync(file, 'utf8').matchAll(/^import (?!type )[^;]*?from '([^']+)'|import\('([^']+)'\)/gm)) {
        const next = resolve(file, m[1] ?? m[2])
        if (next) walk(next)
      }
    }
    for (const f of readdirSync(path.join(root, 'src/components/questionnaire'))) walk(path.join(root, 'src/components/questionnaire', f))
    expect([...seen].filter(f => /global-assumptions|rom-options|pricingContent/.test(f)).map(f => path.relative(root, f))).toEqual([])
    expect(seen.size).toBeGreaterThan(15)
  })
})
