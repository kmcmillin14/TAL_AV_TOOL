import { describe, expect, it } from 'vitest'
import { lastStepNumber, stepNumber, visibleSteps } from '../features'
import { projectFleetSettings } from '../fleetModel'

describe('Workflow steps', () => {
  it('six steps; Pricing and Export numbered after Sizing; a simulated fleet in a project is kept but not applied', () => {
    expect(visibleSteps()).toEqual([0, 1, 2, 3, 5, 6])
    expect([stepNumber(3), stepNumber(5), stepNumber(6), lastStepNumber()]).toEqual(['03', '04', '05', '05'])
    const withApplied = { simSettings: { appliedFleet: { cb18: { fleet: 9, key: 'k' } } } } as never
    expect(projectFleetSettings(withApplied)).not.toHaveProperty('appliedFleet')
  })
})
