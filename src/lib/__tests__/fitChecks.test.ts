import { beforeAll, describe, expect, it } from 'vitest'
import { CHECK_GROUPS, GATES } from '@/src/calc/gates'
import { qualifyVehicle } from '@/src/calc/trafficLight'
import { appRequirementsFromProject } from '../appRequirements'
import { checkCount, checksInPlay, fitChecks } from '../fitChecks'
import { mirrorFirstLoad } from '../mirrorFirstLoad'
import { EXAMPLE_ANSWERS } from '../questionnaire/exampleAnswers'
import type { StoredProject } from '../storage'
import { loadVehicleLibrary, type Vehicle } from '../vehicleLibrary'

const full = { ...EXAMPLE_ANSWERS, ...mirrorFirstLoad(EXAMPLE_ANSWERS) } as StoredProject
const tote = { loadId: 'tote', unitType: 'Tote', label: 'Tote 1', lengthIn: 24, widthIn: 16, heightIn: 12, weightLbs: 40 }
const base = appRequirementsFromProject(full)
/** Both moves carry `loadId`, with a tote and a pallet on site. */
const allMoves = (loadId: string) => ({ ...base, loads: [tote, base.loads![0]], transfers: base.transfers!.map(t => ({ ...t, loadId })) })
const SITES = {
  'two pallets, two moves': base,
  'one load': { ...base, loads: base.loads!.slice(0, 1) },
  'a tote and a pallet': { ...base, transfers: [], transferType: null, transferMethod: '', loads: [tote, base.loads![0]] },
  'every move is the pallet': allMoves(base.loads![0].loadId),
  'every move is the tote': allMoves('tote'),
  'nothing but a weight': appRequirementsFromProject({ maxLoadWeightLbs: 100 } as unknown as StoredProject),
}

describe('the fit checks', () => {
  let fleet: Vehicle[]
  beforeAll(async () => { fleet = await loadVehicleLibrary() })

  it('order every check once', () => {
    const ids = CHECK_GROUPS.flatMap(g => g.ids)
    expect(new Set(ids).size).toBe(ids.length)
    expect(GATES.every(Boolean)).toBe(true)
    expect(GATES.map(g => g.id)).toEqual(ids)
    expect(ids.slice(0, 3)).toEqual(['weight', 'load_size', 'payload_type'])
  })

  it.each(Object.entries(SITES))('%s: every vehicle has the same rows, and they agree with its verdict', (_, app) => {
    const results = fleet.map(v => qualifyVehicle(v, app)), inPlay = checksInPlay(results)
    const lists = results.map(r => fitChecks(r, inPlay))
    expect(lists[0].length).toBeGreaterThan(0)
    lists.forEach((rows, i) => {
      const asked = (list: typeof rows) => list.map(c => [c.key, c.name, c.site])
      expect(asked(rows)).toEqual(asked(lists[0]))
      expect(rows.every(c => c.site)).toBe(true)
      const has = (s: string) => rows.some(c => c.state === s), { status } = results[i], who = fleet[i].id
      expect(has('fail'), who).toBe(status === 'RED')
      if (status === 'GREEN') expect(rows.every(c => ['pass', 'off', 'nodata'].includes(c.state)), who).toBe(true)
      if (status === 'YELLOW') expect(has('soft'), who).toBe(true)
      if (status === 'INCOMPLETE') expect(has('skip'), who).toBe(true)
    })
  })

  it('names how many checks the count leaves out, and lists them', () => {
    const results = fleet.map(v => qualifyVehicle(v, base)), inPlay = checksInPlay(results)
    const rows = (id: string) => fitChecks(results[fleet.findIndex(v => v.id === id)], inPlay)
    expect(checkCount(rows('ml2'))).toEqual({ passed: 10, of: 15, rest: ' · 2 N/A · 1 no data' })
    expect(rows('ml2').filter(c => ['N/A', 'No data'].includes(c.badge)).map(c => c.name)).toEqual(['Rack Aisle', 'Pallet Entry', 'Bottom Boards'])
    expect(checkCount(rows('cb18'))).toEqual({ passed: 18, of: 18, rest: '' })
  })

  it('names the load a check fails on, without counting it when the vehicle takes another', () => {
    const ml2 = fleet.find(v => v.id === 'ml2')!
    const weight = fitChecks(qualifyVehicle(ml2, SITES['a tote and a pallet'])).find(c => c.key === 'weight')!
    expect(weight).toMatchObject({ name: 'Weight Capacity', state: 'off', badge: 'Some loads' })
    expect(weight.reason).toContain(base.loads![0].label)
  })
})
