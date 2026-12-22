// An answer whose question is no longer on the form must not decide a fit, and the deck must not soften a fail.
import { beforeAll, describe, expect, it } from 'vitest'
import { appRequirementsFromProject } from '../appRequirements'
import { compatSlide } from '../pptx/slideContent'
import type { StoredProject } from '../storage'
import { loadVehicleLibrary, type Vehicle } from '../vehicleLibrary'

const load = (unitType: string) => ({ id: unitType, unitType, weightLbs: 500, lengthIn: 48, widthIn: 40, heightIn: 40 })
const project = (o: object) => ({ flows: [], networkReady: true, ...o }) as unknown as StoredProject

describe('hidden answers', () => {
  it('a cart size stops counting beside a Cart load', () => {
    expect(appRequirementsFromProject(project({ cartWidthIn: 60, loads: [load('Cart')] })).cartWidthIn).toBeNull()
    expect(appRequirementsFromProject(project({ cartWidthIn: 60, loads: [load('Tote')] })).cartWidthIn).toBe(60)
  })
  it('bottom boards count only with a pallet load', () => {
    expect(appRequirementsFromProject(project({ bottomBoardsBlock: 'yes', loads: [load('Rack')] })).bottomBoardsBlock).toBeUndefined()
    expect(appRequirementsFromProject(project({ bottomBoardsBlock: 'yes', loads: [load('Standard Pallet')] })).bottomBoardsBlock).toBe('yes')
  })
})

describe('deck check table', () => {
  let fleet: Vehicle[]
  beforeAll(async () => { fleet = await loadVehicleLibrary() })
  it('a fail on one move is not shown as a review', () => {
    const p = project({ transferType: 'forklift', dropContext: 'Selective racking', rackingAisleWidthFt: 9, loads: [load('Standard Pallet')],
      extraTransfers: [{ id: 'x', transferType: 'forklift', dropContext: 'Floor' }] })
    const cb18 = fleet.filter(v => v.id === 'cb18')
    const row = compatSlide(p, cb18).table!.rows.find(r => r[0].t === 'Rack Aisle')!
    expect(row[2].t).toBe('✗')
  })
})
