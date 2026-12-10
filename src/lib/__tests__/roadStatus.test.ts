import { describe, it, expect } from 'vitest'
import { roadStatus } from '../roadStatus'
import type { StoredProject } from '../storage'
import type { Vehicle } from '../vehicleLibrary'
import cb18 from '../../content/vehicles/cb18.json'

const vehicles = [cb18 as unknown as Vehicle]
const base = {
  id: 'p1', createdAt: '', updatedAt: '', versionNumber: 'v1', shiftsPerDay: 2, hoursPerShift: 8,
  flows: [{ id: 'f1', origin: 'Dock', destination: 'Rack', distanceFt: 300, thruPerHr: 20, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' }],
} as unknown as StoredProject

describe('roadStatus (Sizing fit note)', () => {
  it('no site answers → not answered, nothing flagged', () => {
    expect(roadStatus(base, vehicles)).toEqual({ answered: false, misfits: [] })
  })

  it('a vehicle that fails a hard gate is flagged on the flow that uses it', () => {
    const s = roadStatus({ ...base, maxLoadWeightLbs: 99999 } as StoredProject, vehicles)
    expect(s.answered).toBe(true)
    expect(s.misfits).toEqual([{ flowId: 'f1', route: 'Dock → Rack', vehicleName: cb18.name, gate: expect.any(String) }])
  })

  it('a vehicle not failing anything answered is not flagged', () => {
    expect(roadStatus({ ...base, maxLoadWeightLbs: 500 } as StoredProject, vehicles)).toEqual({ answered: true, misfits: [] })
  })
})
