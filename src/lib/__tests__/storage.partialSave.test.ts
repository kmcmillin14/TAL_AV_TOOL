import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import { createProject, findOrCreateEntryProject, getProject, importProjectFromJson, recentProjects, undoLastChange, updateProject, resetProjectsCache } from '../storage'
import { projectSchema } from '../validations/schemas'

// storage.ts gates its persistence behind `typeof window === 'undefined'`.
// Vitest runs under the `node` environment, so we attach a minimal
// localStorage shim to globalThis.window for round-trip coverage.
type WindowSlot = { window?: unknown }
const slot = globalThis as WindowSlot
const originalWindow = slot.window

beforeEach(() => {
  const store = new Map<string, string>()
  slot.window = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => { store.set(k, v) },
      removeItem: (k: string) => { store.delete(k) },
      clear: () => { store.clear() },
    },
  }
  resetProjectsCache()
})

afterAll(() => {
  slot.window = originalWindow
})

// The Step 1 form saves the WHOLE form state on every keystroke. One field
// sitting outside its Zod range (e.g. shiftsPerDay 4 when the schema caps at 3)
// must not poison the save of every OTHER field — valid keys still apply.
describe('updateProject partial-save resilience', () => {
  it('applies valid fields even when a sibling field fails validation', () => {
    const p = createProject({ projectName: 'Poison test' })

    const updated = updateProject(p.id, {
      maxLoadWeightLbs: 2000,        // valid — must stick
      shiftsPerDay: 4,               // invalid (max 3) — must be skipped
    } as Parameters<typeof updateProject>[1])

    expect(updated).not.toBeNull()
    const read = getProject(p.id)!
    expect(read.maxLoadWeightLbs).toBe(2000)
    // invalid value skipped — a new project has none
    expect(read.shiftsPerDay).toBeUndefined()
  })

  it('does not throw on an invalid patch (the form save path swallows errors)', () => {
    const p = createProject({ projectName: 'No-throw test' })
    expect(() =>
      updateProject(p.id, { hoursPerShift: 2 } as Parameters<typeof updateProject>[1]),
    ).not.toThrow()
  })

  it('still applies fully valid patches unchanged', () => {
    const p = createProject({ projectName: 'Happy path' })
    updateProject(p.id, { maxLoadWeightLbs: 1500, shiftsPerDay: 2 })
    const read = getProject(p.id)!
    expect(read.maxLoadWeightLbs).toBe(1500)
    expect(read.shiftsPerDay).toBe(2)
  })
})

describe('updateProject explicit clears (key present with undefined)', () => {
  it('clears a previously stored override', () => {
    const p = createProject({ projectName: 'Clear test' })
    updateProject(p.id, { numberOfOperators: 0 })
    expect(getProject(p.id)!.numberOfOperators).toBe(0)

    // Passing the key explicitly as undefined must REMOVE the stored value
    // (the ROI card clears the legacy total so per-shift × shifts derives).
    updateProject(p.id, { numberOfOperators: undefined, operatorsPerShift: 3 } as Parameters<typeof updateProject>[1])
    const read = getProject(p.id)!
    expect(read.numberOfOperators).toBeUndefined()
    expect(read.operatorsPerShift).toBe(3)
  })
})

describe('ROI card path — legacy project with pinned numberOfOperators: 0', () => {
  it('typing per-shift operators in the card yields a nonzero displaced total', () => {
    // Project created while the schema still pinned numberOfOperators: 0
    const p = createProject({ projectName: 'ML2 legacy', numberOfOperators: 0 })
    expect(getProject(p.id)!.numberOfOperators).toBe(0)

    // Exact patch the ROI card sends on typing "3"
    updateProject(p.id, { operatorsPerShift: 3, numberOfOperators: undefined } as Parameters<typeof updateProject>[1])
    const proj = getProject(p.id)!
    expect(proj.operatorsPerShift).toBe(3)

    // Exact derivation step4's costs memo runs (|| so pinned 0 falls through)
    const displaced = proj.numberOfOperators || ((proj.operatorsPerShift ?? 0) * (proj.shiftsPerDay ?? 1))
    expect(displaced).toBe(3)
  })

  it('even WITHOUT typing, a pinned 0 no longer masks Step 1 operators', () => {
    const p = createProject({ projectName: 'Pinned', numberOfOperators: 0, operatorsPerShift: 2, shiftsPerDay: 2 })
    const proj = getProject(p.id)!
    const displaced = proj.numberOfOperators || ((proj.operatorsPerShift ?? 0) * (proj.shiftsPerDay ?? 1))
    expect(displaced).toBe(4)
  })
})

describe('undo after quick changes', () => {
  const flow = (id: string) => ({ id, origin: id, destination: 'Z', distanceFt: 100, thruPerHr: 5 }) as never
  const ids = (id: string) => (getProject(id)!.flows ?? []).map(f => f.id)

  it('takes back only the last row added or removed', () => {
    const { id } = createProject({ customerName: 'A', flows: [flow('a')] } as never)
    updateProject(id, { flows: [flow('a'), flow('b')] })
    updateProject(id, { flows: [flow('a'), flow('b'), flow('c')] })
    updateProject(id, { flows: [flow('b'), flow('c')] })
    undoLastChange(id)
    expect(ids(id)).toEqual(['a', 'b', 'c'])
  })

  it('still takes back a burst of typing in one step', () => {
    const { id } = createProject({ customerName: 'A' } as never)
    for (const customerName of ['Ac', 'Acm', 'Acme']) updateProject(id, { customerName })
    undoLastChange(id)
    expect(getProject(id)!.customerName).toBe('A')
  })
})

it('says what to enter when shifts, hours or breaks are out of range', () => {
  const said = (v: object) => projectSchema.partial().safeParse(v).error?.issues.map(i => i.message)
  expect(said({ shiftsPerDay: 7 })).toEqual(['Enter 1, 2 or 3'])
  expect(said({ shiftsPerDay: 1.5 })).toEqual(['Enter 1, 2 or 3'])
  expect(said({ hoursPerShift: 24 })).toEqual(['Enter 4 to 12 hours'])
  expect(said({ breaksPerShift: -1 })).toEqual(['Enter a whole number, 0 or more'])
})

describe('a new project starts blank', () => {
  const FIELDS = ['shiftsPerDay', 'hoursPerShift', 'breaksPerShift', 'breakDurationMin', 'operatorsPerShift', 'rampDistanceFt', 'maxRampGrade'] as const

  it('fills in no answer, and a save does not either', () => {
    const p = createProject({})
    updateProject(p.id, { customerName: 'Acme' })
    for (const f of FIELDS) expect([f, getProject(p.id)![f]]).toEqual([f, undefined])
  })

  it('passes over an untouched project that still holds the old starting values', () => {
    const old = createProject({ shiftsPerDay: 1, hoursPerShift: 8, breaksPerShift: 0 })
    updateProject(old.id, {}, { createdAt: '2026-12-20T10:00:00.123Z' })
    const fresh = findOrCreateEntryProject()
    expect(fresh.id).not.toBe(old.id)
    expect(fresh.shiftsPerDay).toBeUndefined()
    expect(findOrCreateEntryProject().id).toBe(fresh.id)
    expect(recentProjects()).toEqual([])   // neither is something to go back to
  })

  it('keeps the same figures as answers once they are typed in a new project', () => {
    const p = createProject({ shiftsPerDay: 1, hoursPerShift: 8 })
    expect(recentProjects().map(r => r.id)).toEqual([p.id])
    expect(importProjectFromJson('{"shiftsPerDay":3}', { into: p.id }).id).not.toBe(p.id)
  })
})

it.each([['New York', '2026-11-03T05:00:00.000Z'], ['Berlin', '2026-11-02T23:00:00.000Z'], ['Tokyo', '2026-11-02T15:00:00.000Z']])(
  'keeps the day of an old proposal date picked in %s, wherever it is opened', (_, createdAt) => {
    const store = (slot.window as { localStorage: Storage }).localStorage
    store.setItem('tal:projects', JSON.stringify([{ id: 'a', createdAt, updatedAt: createdAt }]))
    expect(getProject('a')!.proposalDate).toBe('2026-11-03')
  })

it('moves an old proposal date to its own field once, so clearing it sticks', () => {
  const store = (slot.window as { localStorage: Storage }).localStorage
  store.setItem('tal:projects', JSON.stringify([{ id: 'a', createdAt: new Date(2026, 10, 3).toISOString(), updatedAt: '2026-11-04T09:12:33.456Z' }]))
  expect(getProject('a')!.proposalDate).toBe('2026-11-03')
  updateProject('a', { proposalDate: undefined })
  store.setItem('tal:projects', JSON.stringify([getProject('a')]))
  resetProjectsCache()
  expect(getProject('a')!.proposalDate).toBeUndefined()
})
