import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { execSync } from 'child_process'
import { TOUR_STOPS } from '../../content/tour'
import { visibleSteps } from '../features'
import { createProject, getProject, listProjects, resetProjectsCache } from '../storage'
import { leaveExample, startFullTour, startStepTour } from '../tour'

let store = new Map<string, string>()
const localStorageShim = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v) },
  removeItem: (k: string) => { store.delete(k) },
}
vi.stubGlobal('localStorage', localStorageShim)
vi.stubGlobal('window', { localStorage: localStorageShim })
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

  it('runs in its own copy of the example, removed once another page opens', async () => {
    const mine = createProject({ projectName: 'Mine' })
    const to = await startFullTour(mine.id, `/projects/${mine.id}/step3`)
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

  it('starting again leaves one copy; one step\'s walkthrough is never stored', async () => {
    const mine = createProject({ projectName: 'Mine' })
    await startFullTour(mine.id, '/a')
    await startFullTour(mine.id, '/a')
    expect(listProjects()).toHaveLength(2)
    startStepTour(mine.id, 3)
    expect(stored()).toBeNull()
    expect(listProjects()).toHaveLength(1)
  })
})
