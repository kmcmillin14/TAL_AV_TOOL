import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import {
  createProject, updateProject, getProject, resetProjectsCache,
  mergeProjects, getStorageError, importProjectFromJson, type StoredProject,
} from '../storage'
import { partialProjectSchema } from '../validations/schemas'

type WindowSlot = { window?: unknown }
const slot = globalThis as WindowSlot
const originalWindow = slot.window

function shim(setItem?: (k: string, v: string) => void) {
  const store = new Map<string, string>()
  slot.window = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: setItem ?? ((k: string, v: string) => { store.set(k, v) }),
      removeItem: (k: string) => { store.delete(k) },
      clear: () => { store.clear() },
    },
  }
  return store
}

beforeEach(() => { shim(); resetProjectsCache() })
afterAll(() => { slot.window = originalWindow })

const proj = (id: string, updatedAt: string, name: string): StoredProject =>
  ({ id, updatedAt, projectName: name } as StoredProject)

describe('mergeProjects — per-project reconciliation (cross-tab)', () => {
  it('keeps both tabs’ edits to DIFFERENT projects (no whole-array clobber)', () => {
    const local = [proj('a', '2026-01-02', 'A-local')]            // this tab edited A
    const disk = [proj('a', '2026-01-01', 'A-old'), proj('b', '2026-01-03', 'B-other')] // other tab added B
    const merged = mergeProjects(local, disk)
    expect(merged.find(p => p.id === 'a')?.projectName).toBe('A-local') // ours is newer
    expect(merged.find(p => p.id === 'b')?.projectName).toBe('B-other') // other tab's survives
    expect(merged).toHaveLength(2)
  })

  it('disk wins when its copy is newer', () => {
    const merged = mergeProjects([proj('a', '2026-01-01', 'old')], [proj('a', '2026-02-01', 'new')])
    expect(merged.find(p => p.id === 'a')?.projectName).toBe('new')
  })
})

describe('flush — failed disk write is surfaced, not silent', () => {
  it('warns until it works again and keeps the in-memory copy on quota error', () => {
    vi.useFakeTimers()
    let fail = false
    shim((k, v) => { if (fail) { const e = new Error('exceeded quota'); e.name = 'QuotaExceededError'; throw e } void k; void v })
    resetProjectsCache()
    const p = createProject({ projectName: 'A' })
    fail = true
    updateProject(p.id, { projectName: 'B' })
    vi.runOnlyPendingTimers()           // debounced flush fires → setItem throws
    expect(getStorageError()).toMatch(/not saved/i)
    expect(getProject(p.id)?.projectName).toBe('B')  // still live in memory
    fail = false
    updateProject(p.id, { projectName: 'C' })
    vi.runOnlyPendingTimers()
    expect(getStorageError()).toBeNull()
    vi.useRealTimers()
  })
})

describe('importProjectFromJson — bounds & version guards', () => {
  it('rejects an oversized payload before parsing', () => {
    const huge = '{"x":"' + 'a'.repeat(8_000_001) + '"}'
    expect(() => importProjectFromJson(huge)).toThrow(/too large/i)
  })

  it('rejects a non-integer / out-of-range schemaVersion', () => {
    expect(() => importProjectFromJson(JSON.stringify({ schemaVersion: 1.5, project: {} }))).toThrow(/not a valid/i)
    expect(() => importProjectFromJson(JSON.stringify({ schemaVersion: 0, project: {} }))).toThrow(/not a valid/i)
  })

  it('still imports a valid wrapped envelope', () => {
    const imported = importProjectFromJson(JSON.stringify({ schemaVersion: 1, project: { projectName: 'OK' } }))
    expect(imported.projectName).toBe('OK')
    expect(imported.id).toBeTruthy()
  })
})

describe('schema array bounds (DoS guard)', () => {
  it('rejects an over-cap flows array', () => {
    const flows = Array.from({ length: 501 }, (_, i) => ({ id: `f${i}` }))
    expect(partialProjectSchema.safeParse({ flows }).success).toBe(false)
    expect(partialProjectSchema.safeParse({ flows: flows.slice(0, 10) }).success).toBe(true)
  })

  it('rejects an over-cap certifications array', () => {
    expect(partialProjectSchema.safeParse({ certifications: Array(51).fill('X') }).success).toBe(false)
  })
})

describe('routes that would break the sizing (pre-launch audit)', () => {
  const file = (o: object) => JSON.stringify({ schemaVersion: 1, project: { projectName: 'P', ...o } })
  const route = (id: string, o: object = {}) => ({ id, origin: 'A', destination: 'B', distanceFt: 100, thruPerHr: 10, routeLayout: 'medium', liftHeightFt: 0, ...o })
  it('gives repeated row ids their own on import, never one already used', () => {
    const p = importProjectFromJson(file({ flows: [route('f'), route('f_2'), route('f'), route('f')], loads: [{ id: 'l', unitType: 'Tote' }, { id: 'l', unitType: 'Tote' }], extraTransfers: [{ id: 't' }, { id: 't' }] }))
    expect(p.flows!.map(f => f.id)).toEqual(['f', 'f_2', 'f_3', 'f_4'])
    expect(p.loads!.map(l => l.id)).toEqual(['l', 'l_2'])
    expect(p.extraTransfers!.map(t => t.id)).toEqual(['t', 't_2'])
  })
  it('leaves an endless lift or transfer time out of an import', () => {
    const p = importProjectFromJson(file({ flows: [route('f', { liftHeightFt: 1e9, transferSecOverride: 1e300 })] }))
    expect(p.flows![0]).toMatchObject({ distanceFt: 100, liftHeightFt: 0 })
    expect(p.flows![0].transferSecOverride).toBeUndefined()
  })
  it('turns an older typed transfer time into the time left for the load, so the trip takes as long', () => {
    const p = importProjectFromJson(file({ flows: [route('f', { transferSecOverride: 50 }), route('g', { transferSecOverride: 12 }), route('h', {})] }))
    expect(p.flows!.map(f => [f.loadSec, f.unloadSec])).toEqual([[15, 15], [0, 0], [undefined, undefined]])
    expect(p.flows![0]).not.toHaveProperty('transferSecOverride')
  })
  it('holds a stored route to the limits, separates repeated ids, and says so', () => {
    const store = shim()
    store.set('tal:projects', JSON.stringify([{ ...proj('a', '2026-01-01', 'A'), flows: [route('f', { distanceFt: 1e300 }), route('f', { liftHeightFt: 1e9 })] }]))
    resetProjectsCache()
    const flows = getProject('a')!.flows!
    expect(flows.map(f => [f.id, f.distanceFt, f.liftHeightFt])).toEqual([['f', 100_000, 0], ['f_2', 100, 100]])
    expect(getStorageError()).toMatch(/past the limit/)
  })
})
