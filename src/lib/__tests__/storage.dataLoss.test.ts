import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearProject, createProject, findOrCreateEntryProject, getDrawingData, getProject, getStorageError, latestProject, recentProjects,
  resetProjectsCache, salvageAnswers, updateProject, type StoredProject,
} from '../storage'
import { seenOf, takeChanged } from '../formPatch'

const KEY = 'tal:projects'
const slot = globalThis as { window?: unknown }
const originalWindow = slot.window
let store: Map<string, string>

beforeEach(() => {
  store = new Map()
  slot.window = { localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v) },
    removeItem: (k: string) => { store.delete(k) },
  } }
  resetProjectsCache()
  vi.useFakeTimers()
})
afterEach(() => { vi.runAllTimers() })
afterAll(() => { slot.window = originalWindow; vi.useRealTimers() })

const onDisk = () => JSON.parse(store.get(KEY)!) as StoredProject[]
const flow = (id: string, more = {}) => ({ id, origin: 'A', destination: 'B', distanceFt: 100, thruPerHr: 10, routeLayout: 'medium' as const, liftHeightFt: 0, ...more })

describe('a form saves only what it changed', () => {
  it('sends changed and cleared fields, once', () => {
    const seen = seenOf({ customerName: 'Old', tempMinF: 30, loads: [{ id: 'l' }] })
    expect(takeChanged({ customerName: 'Old', tempMinF: undefined, loads: [{ id: 'l' }] }, seen)).toEqual({ tempMinF: undefined })
    expect(takeChanged({ customerName: 'Old', tempMinF: undefined, loads: [{ id: 'l' }] }, seen)).toEqual({})
  })
})

describe('one bad value never costs the others', () => {
  it('keeps the row’s stored number and the other rows’ edits', () => {
    const p = createProject({ flows: [flow('1'), flow('2')] })
    updateProject(p.id, { flows: [flow('1', { thruPerHr: -5 }), flow('2', { origin: 'Dock' })] })
    expect(getProject(p.id)!.flows!.map(f => [f.origin, f.thruPerHr])).toEqual([['A', 10], ['Dock', 10]])
  })
  it('keeps the added moves when one has a bad height', () => {
    const kept = salvageAnswers({ extraTransfers: [{ id: 'a', pickHeightFt: -5, pickContext: 'Rack' }, { id: 'b', pickHeightFt: 6 }] } as never)
    expect(kept.extraTransfers).toEqual([{ id: 'a', pickContext: 'Rack' }, { id: 'b', pickHeightFt: 6 }])
  })
  it('opens a questionnaire draft without its bad answers', () => {
    const kept = salvageAnswers({ customerName: 'Acme', dockDoors: 2.5, breaksPerShift: null } as never)
    expect(kept).toEqual({ customerName: 'Acme' })
  })
})

describe('starting again never hides or overwrites a project', () => {
  it('a project with answers but no name is not reused as blank', () => {
    const p = createProject({ loads: [{ id: 'l', unitType: 'Tote' }] })
    const fresh = findOrCreateEntryProject()
    expect(fresh.id).not.toBe(p.id)
    expect(findOrCreateEntryProject().id).toBe(fresh.id)
    expect(recentProjects().map(r => r.id)).toEqual([p.id])
  })
  it('a cleared project stays listed to restore, and survives new work in the same place', () => {
    const p = createProject({ projectName: 'Keep me' })
    clearProject(p.id)
    expect(recentProjects()).toMatchObject([{ id: p.id, cleared: true, project: { projectName: 'Keep me' } }])
    expect(latestProject()).toBeNull()
    expect(findOrCreateEntryProject().id).not.toBe(p.id)
    updateProject(p.id, { projectName: 'New work' })
    expect(recentProjects().map(r => [r.project.projectName, r.cleared]).sort()).toEqual([['Keep me', false], ['New work', false]])
  })
})

describe('only Clear counts as cleared', () => {
  it('erasing the one answer and typing again makes no second project', () => {
    const p = createProject({})
    updateProject(p.id, { customerName: 'Acme' }); vi.advanceTimersByTime(60_000)
    updateProject(p.id, { customerName: '' }); vi.advanceTimersByTime(60_000)
    expect(recentProjects()).toEqual([])
    updateProject(p.id, { customerName: 'Beta' })
    expect(recentProjects().map(r => r.project.customerName)).toEqual(['Beta'])
  })
  it('a project set aside keeps its drawing', () => {
    const p = createProject({ projectName: 'Drawn', simLayout: { points: [], segments: [], background: { kind: 'image', fileName: 'plan.png', fingerprint: 'f', data: 'data:image/png;base64,AA==' } } } as never)
    expect(getDrawingData(p.id)).toBeTruthy()
    clearProject(p.id)
    updateProject(p.id, { projectName: 'New work' })
    const aside = recentProjects().find(r => r.project.projectName === 'Drawn')!
    expect(getDrawingData(aside.id)).toBe('data:image/png;base64,AA==')
  })
})

describe('storage shared with another tab, or damaged', () => {
  it('a save keeps what another tab wrote meanwhile', () => {
    const mine = createProject({ projectName: 'Mine' })
    vi.runAllTimers()
    store.set(KEY, JSON.stringify([...onDisk(), { ...onDisk()[0], id: 'other', projectName: 'Other tab' }]))
    updateProject(mine.id, { projectName: 'Mine 2' })
    vi.runAllTimers()
    expect(onDisk().map(p => p.projectName).sort()).toEqual(['Mine 2', 'Other tab'])
  })
  it('opens the last good backup when the saved copy is damaged, and says so', () => {
    const p = createProject({ projectName: 'Safe' })
    vi.runAllTimers()
    resetProjectsCache(); getProject(p.id)               // a new session takes the backup
    store.set(KEY, store.get(KEY)!.slice(0, -5))
    resetProjectsCache()
    expect(getProject(p.id)?.projectName).toBe('Safe')
    expect(getStorageError()).toMatch(/backup/)
  })
  it('with no backup and no room for two copies, keeps the damaged one and says so', () => {
    const bad = '[' + 'x'.repeat(3000)
    store.set(KEY, bad)
    const ls = (slot.window as { localStorage: { setItem: (k: string, v: string) => void } }).localStorage
    ls.setItem = (k, v) => {
      const used = [...store].reduce((n, [key, val]) => n + (key === k ? 0 : key.length + val.length), 0)
      if (used + k.length + v.length > KEY.length + bad.length) throw new Error('QuotaExceededError')
      store.set(k, v)
    }
    expect(recentProjects()).toEqual([])
    expect(getStorageError()).toMatch(/damaged/)
    createProject({ projectName: 'New' }); vi.runAllTimers()
    expect([...store.values()]).toContain(bad)
    expect(getStorageError()).toMatch(/not saved/)
  })
  it('leaves out values of the wrong kind, and only those', () => {
    const p = createProject({ projectName: 'Site', certifications: ['CE'], flows: [flow('1'), flow('2')], pricingAnswers: { loadChecks: ['wrap'] } })
    vi.runAllTimers()
    store.set(KEY, JSON.stringify([{ ...onDisk()[0], certifications: 'CE', loads: { a: 1 }, flows: [flow('1'), 7, 'x'], pricingAnswers: { loadChecks: ['wrap'], bad: 5 } }, 3, { projectName: 'no id' }]))
    resetProjectsCache()
    const read = getProject(p.id)!
    expect(read.projectName).toBe('Site')
    expect([read.certifications, read.loads].map(v => v ?? [])).toEqual([[], []])
    expect(read.flows!.map(f => f.id)).toEqual(['1'])
    expect(read.pricingAnswers).toEqual({ loadChecks: ['wrap'] })
    expect(getStorageError()).toMatch(/left out/)
  })
  it('sizes a round-trip distance once', () => {
    const p = createProject({ flows: [flow('1')] })
    vi.runAllTimers()
    store.set(KEY, JSON.stringify([{ ...onDisk()[0], flows: [flow('1', { distanceFt: 600, distanceType: 'round_trip' })] }]))
    for (let i = 0; i < 2; i++) {
      resetProjectsCache()
      updateProject(p.id, { projectName: `Read ${i}` })
      vi.runAllTimers()
      expect(getProject(p.id)!.flows![0]).toMatchObject({ distanceFt: 300, distanceType: 'one_way' })
    }
  })
})
