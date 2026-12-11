import { describe, it, expect } from 'vitest'
import { roadStatus, fitSummary } from '../roadStatus'
import { GATES } from '../../calc/gates'
import ml2 from '../../content/vehicles/ml2.json'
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

describe('fitSummary (Intake fit panel)', () => {
  const two = [cb18 as unknown as Vehicle, ml2 as unknown as Vehicle]

  it('counts against the gate registry, nothing answered → 0 and no verdicts', () => {
    expect(fitSummary(base, two)).toEqual({ answered: 0, total: GATES.length, compatible: 0, incompatible: 0 })
  })

  it('counts answered fit checks and the vehicles each verdict lands on', () => {
    // A 3,000 lb pallet: the ML2 is over capacity (RED); weight + payload answered.
    const s = fitSummary({ ...base, maxLoadWeightLbs: 3000, typicalUnitType: 'Standard Pallet' } as StoredProject, two)
    expect(s.answered).toBeGreaterThanOrEqual(2)
    expect(s.incompatible).toBeGreaterThanOrEqual(1)
    expect(s.compatible + s.incompatible).toBeLessThanOrEqual(2)
  })
})
