import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { execSync } from 'child_process'
import { TOUR_STOPS } from '../../content/tour'
import { visibleSteps } from '../features'
import { clearProject, createProject, findOrCreateEntryProject, getProject, latestProject, listProjects, mergeProjects, resetProjectsCache } from '../storage'
import { currentTour, leaveExample, startFullTour, startStepTour } from '../tour'

let store = new Map<string, string>()
const storageShim = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v) },
  removeItem: (k: string) => { store.delete(k) },
}
vi.stubGlobal('sessionStorage', storageShim)
vi.stubGlobal('window', { localStorage: storageShim })
afterAll(() => vi.unstubAllGlobals())

const stored = () => JSON.parse(store.get('tal.tour') ?? 'null')

describe('walkthrough stops', () => {
  it('runs three per step, in the workflow order, each pointing at a control that exists', () => {
    expect(TOUR_STOPS.map(s => s.step)).toEqual(visibleSteps().flatMap(s => [s, s, s]))
    const marked = execSync(`grep -rhoE 'data-tour="[^"]+"' src/components app`).toString()
    for (const s of TOUR_STOPS) expect(marked).toContain(`data-tour="${s.at}"`)
  })
})

describe('full walkthrough', () => {
  beforeEach(() => { startStepTour('none', 0); store = new Map(); resetProjectsCache() })

  it('runs in its own copy of the example, removed once another page opens', () => {
    const mine = createProject({ projectName: 'Mine' })
    const to = startFullTour(mine.id, `/projects/${mine.id}/step3`)
    const copy = stored().projectId
    expect(to).toBe(`/projects/${copy}/step0`)
    expect(listProjects()).toHaveLength(2)
    leaveExample(copy)                        // its own pages keep it
    expect(getProject(copy)).not.toBeNull()
    leaveExample(mine.id)
    expect(stored()).toBeNull()
    expect(listProjects().map(p => p.id)).toEqual([mine.id])
    expect(getProject(mine.id)?.projectName).toBe('Mine')
  })

  it('starting again leaves one copy; one step\'s walkthrough is never stored', () => {
    const mine = createProject({ projectName: 'Mine' })
    startFullTour(mine.id, '/a')
    startFullTour(mine.id, '/a')
    expect(listProjects()).toHaveLength(2)
    startStepTour(mine.id, 3)
    expect(stored()).toBeNull()
    expect(listProjects()).toHaveLength(1)
  })

  it('Home ends a one-step walkthrough too', () => {
    const mine = createProject({ projectName: 'Mine' })
    startStepTour(mine.id, 3)
    leaveExample(null)
    expect(currentTour()).toBeNull()
  })

  it('the example is never offered as the last or the blank project, even once cleared', () => {
    const mine = createProject({ projectName: 'Mine' })
    startFullTour(mine.id, '/a')
    const copy = stored().projectId
    clearProject(copy)
    expect(getProject(copy)?.exampleCopy).toBe(true)
    expect(latestProject()?.id).toBe(mine.id)
    expect(findOrCreateEntryProject().id).not.toBe(copy)
  })

  it('a copy another tab deleted stays deleted, unless this tab has it open', () => {
    const mine = createProject({ projectName: 'Mine' })
    startFullTour(mine.id, '/a')
    const local = listProjects(), copy = stored().projectId
    expect(mergeProjects(local, [mine]).map(p => p.id)).toEqual([mine.id])
    expect(mergeProjects(local, [mine], copy)).toHaveLength(2)
    expect(mergeProjects(local, [])).toHaveLength(1)          // a real project is kept, as before
  })

  it('with browser locks, a copy open in another tab is kept until that tab lets go', async () => {
    const busy = new Set<string>()
    const request = async (name: string, o: { mode?: string; ifAvailable?: boolean }, cb: (l: unknown) => unknown) =>
      o.mode === 'shared' ? cb({}) : cb(busy.has(name) ? null : {})
    vi.stubGlobal('navigator', { locks: { request } })
    const mine = createProject({ projectName: 'Mine' })
    startFullTour(mine.id, '/a')
    const copy = stored().projectId
    busy.add(`tal.example.${copy}`)
    leaveExample(null)
    await new Promise(r => setTimeout(r, 5))
    expect(getProject(copy)).not.toBeNull()
    busy.clear()
    leaveExample(null)
    await new Promise(r => setTimeout(r, 5))
    expect(getProject(copy)).toBeNull()
    vi.stubGlobal('navigator', undefined)
  })
})
