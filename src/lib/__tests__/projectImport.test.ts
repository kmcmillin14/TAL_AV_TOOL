import { describe, expect, it } from 'vitest'
import { chosenSlides, clearProject, createProject, getProject, importProjectFromJson, listProjects, undoLastChange, updateProject, type SaveDrop } from '../storage'
import { importProjectFile, skippedLabel } from '../projectImport'

describe('importProjectFile with a file that is not a project', () => {
  const xlsx = new File(['PK..'], 'fleet.xlsx')
  it('says to choose a saved revision on Home', () =>
    expect(importProjectFile(xlsx, { jsonOnly: true })).rejects.toThrow('Choose a saved revision (.json).'))
  it('names both file types on Start', () =>
    expect(importProjectFile(xlsx)).rejects.toThrow('Choose a questionnaire (.pdf) or a saved revision (.json).'))
  it('says a broken .json is damaged', () =>
    expect(importProjectFile(new File(['{ not a project'], 'A v2.json'), { jsonOnly: true })).rejects.toThrow('This file is damaged or isn’t a saved revision.'))
})

describe('importProjectFile started and then closed', () => {
  it('saves nothing', async () => {
    const start = createProject({ customerName: 'Acme' }), before = listProjects().length
    const file = new File(['{"customerName":"Globex","shiftsPerDay":2}'], 'globex.json')
    await expect(importProjectFile(file, { into: start.id, ready: async () => { throw new Error('Closed.') } })).rejects.toThrow('Closed.')
    expect(getProject(start.id)?.shiftsPerDay).not.toBe(2)
    expect(listProjects()).toHaveLength(before)
  })
  it('names the job in the file, not the one typed on Start', async () => {
    const start = createProject({ customerName: 'Acme' })
    let said: string | undefined
    const file = new File(['{"customerName":"Globex","shiftsPerDay":2}'], 'globex.json')
    const p = await importProjectFile(file, { into: start.id, onRead: f => { said = f.job.customerName } })
    expect([said, p.customerName]).toEqual(['Globex', 'Acme'])
  })
})

describe('importProjectFromJson with odd files', () => {
  const file = (project: unknown) => JSON.stringify({ schemaVersion: 1, project })

  it('imports everything but the values it cannot use, and names them', () => {
    let skipped: SaveDrop[] = []
    const p = importProjectFromJson(file({
      projectName: 'P', shiftsPerDay: -4, loads: 'oops',
      flows: [{ id: 'a', origin: 'Dock', distanceFt: -5, thruPerHr: 12 }, null],
    }), { onRead: f => { skipped = f.drops } })
    expect(p.projectName).toBe('P')
    expect(p.flows).toHaveLength(1)
    expect(p.flows![0]).toMatchObject({ origin: 'Dock', thruPerHr: 12, distanceFt: 0 })
    expect(skipped.map(skippedLabel).sort()).toEqual(['Loads', 'Route 1 distance', 'Route 2', 'Shifts per day'])
  })

  it('gives the date the file was saved, or the project changed in one without', () => {
    const at = (json: string) => { let d: Date | undefined; importProjectFromJson(json, { onRead: f => { d = f.savedAt } }); return d?.toISOString() }
    const project = { projectName: 'P', updatedAt: '2026-05-01T00:00:00.000Z' }
    expect(at(JSON.stringify({ schemaVersion: 1, exportedAt: '2026-06-02T00:00:00.000Z', project }))).toBe('2026-06-02T00:00:00.000Z')
    expect(at(JSON.stringify(project))).toBe(project.updatedAt)
    expect(at(JSON.stringify({ projectName: 'P' }))).toBeUndefined()
    expect(at(JSON.stringify({ projectName: 'P', updatedAt: 'soon' }))).toBeUndefined()
  })

  it.each(['null', '[]', '5', '{"hello":1}', file({ hello: 1 }), file([])])('refuses %s, adding no project', json => {
    const before = listProjects().length
    expect(() => importProjectFromJson(json)).toThrow('not a project file')
    expect(listProjects()).toHaveLength(before)
  })

  it('fills the project it was started from, keeping the details typed there', () => {
    const start = createProject({ projectName: 'Mine', bastianRep: 'Lee' })
    const before = listProjects().length
    const p = importProjectFromJson(file({ projectName: 'Theirs', customerName: 'Acme', shiftsPerDay: 2 }), { into: start.id })
    expect(p).toMatchObject({ id: start.id, projectName: 'Mine', bastianRep: 'Lee', customerName: 'Acme', shiftsPerDay: 2 })
    expect(listProjects()).toHaveLength(before)
  })

  it('never imports over a project that has answers', () => {
    const start = createProject({ projectName: 'Mine', shiftsPerDay: 3 })
    const p = importProjectFromJson(file({ projectName: 'Theirs', shiftsPerDay: 1 }), { into: start.id })
    expect(p.id).not.toBe(start.id)
    expect(getProject(start.id)).toMatchObject({ projectName: 'Mine', shiftsPerDay: 3 })
  })
})

describe('slides ticked on Presentation', () => {
  const ticks = {} as never
  it('come back when Clear is undone, and are forgotten when the project is started again', () => {
    const { id } = createProject({ projectName: 'A' })
    chosenSlides.set(id, ticks); clearProject(id); undoLastChange(id)
    expect(chosenSlides.has(id)).toBe(true)
    clearProject(id); updateProject(id, { projectName: 'B' })
    expect(chosenSlides.has(id)).toBe(false)
  })
  it('are forgotten when a file fills the project', () => {
    const { id } = createProject({ projectName: 'A' })
    chosenSlides.set(id, ticks)
    expect(importProjectFromJson('{"projectName":"B","shiftsPerDay":2}', { into: id }).id).toBe(id)
    expect(chosenSlides.has(id)).toBe(false)
  })
})
