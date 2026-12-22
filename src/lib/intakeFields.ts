// Every intake field's job (spec: Step 1, *One project schema, one field per fact*) — DERIVED, never
// hand-listed:
//   qualification — what the gate engine reads, found by probing GATES over appRequirementsFromProject;
//   software / installation — the answer bindings of complexity-questions.json (pricingAnswers keys as
//     `pricingAnswers.<key>`);
//   sizing — the intake's sizing-tier sections;
//   proposal — everything else.
// Pure: no React, no storage. The guard test (intakeCoverage.test.ts) holds the questionnaire and the
// intake to these lists.
import { GATES } from '@/src/calc/gates'
import type { ApplicationRequirements } from '@/src/calc/types'
import { appRequirementsFromProject } from './appRequirements'
import { COMPLEXITY_FIELDS } from './answerSources'
import { FORM_SECTIONS } from './constants/sections'
import type { StoredProject } from './storage'
import type { Vehicle } from './vehicleLibrary'

export type FieldJob = 'qualification' | 'sizing' | 'software' | 'installation' | 'proposal'

/** Fields the sizing sections of the intake carry (schedule, flows, labor). */
export const SIZING_FIELDS: readonly string[] = [
  ...FORM_SECTIONS.filter(s => s.tier === 'sizing').flatMap(s => s.requiredFields as string[]),
  'flows',
]

// ── qualification probe ────────────────────────────────────────────────────
// Projects that walk every gate down its deepest branch (stacking yes → type; ramp yes → grade; a
// transfer type with heights; an outdoor freezer; certifications), plus an empty one for the skips.
const PROBES: Array<Partial<StoredProject>> = [
  {},
  {
    maxLoadWeightLbs: 2000, typicalUnitType: 'Standard Pallet', transferType: 'forklift',
    pickHeightFt: 0, dropHeightFt: 6, outdoorRequired: true, temperatureEnvironment: 'freezer', rampRequired: true,
    maxRampGrade: 5, palletEntryType: 'stringer', palletStacking: 'yes', palletStackingType: 'flat',
    certifications: ['CE'], loadLengthIn: 48, loadWidthIn: 40, loadHeightIn: 60,
    loads: [{ id: 'l', unitType: 'Standard Pallet', weightLbs: 2000, lengthIn: 48, widthIn: 40, heightIn: 60 }],
  },
  { typicalUnitType: 'Standard Pallet', transferType: 'forklift', dropContext: 'Selective racking', driveAisleWidthFt: 5, rackingAisleWidthFt: 8, bottomBoardsBlock: 'yes' },
  { transferType: 'tow_cart', cartsPerTrain: 2, trainWeightLbs: 1000, cartLengthIn: 48, cartWidthIn: 40, cartClearHeightIn: 12, cartClearWidthIn: 24 },
  { transferType: 'lift_table', pickHeightFt: 3, dropHeightFt: 3, temperatureEnvironment: 'refrigerated' },
]

/** The ApplicationRequirements keys some gate reads, over the given fleet and the probe projects. */
function gateReadKeys(fleet: readonly Vehicle[]): Set<string> {
  const read = new Set<string>()
  for (const probe of PROBES) {
    const app = appRequirementsFromProject(probe as StoredProject)
    const spy = new Proxy(app, { get(t, k) { if (typeof k === 'string') read.add(k); return Reflect.get(t, k) } })
    for (const gate of GATES) for (const v of fleet) gate.run(v, spy as ApplicationRequirements)
  }
  return read
}

/** The project fields appRequirementsFromProject reads. */
function projectReadKeys(): Set<string> {
  const read = new Set<string>()
  for (const probe of PROBES) {
    const spy = new Proxy(probe as StoredProject, { get(t, k) { if (typeof k === 'string') read.add(k); return Reflect.get(t, k) } })
    appRequirementsFromProject(spy)
  }
  return read
}

/** Trial values for the field → requirement mapping; the first that moves the output wins. */
const TRIALS: unknown[] = ['yes', 7, true, ['x'], [{ id: 'l', unitType: 'x' }], 'stringer']

/** Which requirement keys a project field feeds: set the field alone, on a pallet project (some questions are
 *  only read there), and see what moves. */
function requirementKeysFed(field: string): string[] {
  const start = { typicalUnitType: 'Standard Pallet' }
  const base = appRequirementsFromProject(start as StoredProject) as unknown as Record<string, unknown>
  for (const v of TRIALS) {
    let out: Record<string, unknown>
    try { out = appRequirementsFromProject({ ...start, [field]: v } as unknown as StoredProject) as unknown as Record<string, unknown> } catch { continue }
    const moved = Object.keys(out).filter(k => JSON.stringify(out[k]) !== JSON.stringify(base[k]))
    if (moved.length) return moved
  }
  return []
}

/** project field → the requirement keys it feeds. Static (no fleet), so worked out once. */
let fedBy: Map<string, string[]> | null = null
const fieldFeeds = () => fedBy ??= new Map([...projectReadKeys()].map(f => [f, requirementKeysFed(f)]))
const byFleet = new WeakMap<readonly Vehicle[], Set<string>>()

/** Project fields that feed a gate — the intake's Part A. Takes the fleet because a gate can skip on the
 *  vehicle before it reads the answer (e.g. pallet entry), so a field is qualification if ANY vehicle's
 *  gate reads it. Deprecated mirrors (`palletHasStringer`) count: they still feed the gate on old projects.
 *  Cached per fleet array (the vehicle library is one cached array); an empty fleet is empty. */
export function qualificationFields(fleet: readonly Vehicle[]): ReadonlySet<string> {
  if (!fleet.length) return new Set()
  const hit = byFleet.get(fleet)
  if (hit) return hit
  const gateKeys = gateReadKeys(fleet)
  const out = new Set([...fieldFeeds()].filter(([, keys]) => keys.some(k => gateKeys.has(k))).map(([f]) => f))
  byFleet.set(fleet, out)
  return out
}

/** A field's job. Qualification wins over complexity (a ramp is a gate first; Part A asks it). */
export function fieldJob(field: string, qualification: ReadonlySet<string>): FieldJob {
  if (qualification.has(field)) return 'qualification'
  if (COMPLEXITY_FIELDS.software.includes(field)) return 'software'
  if (COMPLEXITY_FIELDS.installation.includes(field)) return 'installation'
  if (SIZING_FIELDS.includes(field)) return 'sizing'
  return 'proposal'
}
