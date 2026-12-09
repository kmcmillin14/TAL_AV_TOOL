import { afterEach, describe, expect, it, vi } from 'vitest'
import { lastStepNumber, simulationEnabled, stepNumber, visibleSteps } from '../features'
import { projectFleetSettings } from '../fleetModel'

const withApplied = { simSettings: { appliedFleet: { cb18: { fleet: 9, key: 'k' } } } } as never

describe('Simulation switch', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('on: seven steps, numbered by id, a simulated fleet reaches pricing', () => {
    vi.stubEnv('NEXT_PUBLIC_SIMULATION', '1')
    expect(simulationEnabled()).toBe(true)
    expect(visibleSteps()).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect([stepNumber(5), lastStepNumber()]).toEqual(['05', '06'])
    expect(projectFleetSettings(withApplied).appliedFleet).toEqual({ cb18: 9 })
  })

  it('off (the beta): Simulation hidden, later steps renumbered, a saved simulated fleet kept but not applied', () => {
    vi.stubEnv('NEXT_PUBLIC_SIMULATION', '')
    expect(simulationEnabled()).toBe(false)
    expect(visibleSteps()).toEqual([0, 1, 2, 3, 5, 6])
    expect([stepNumber(3), stepNumber(5), stepNumber(6), lastStepNumber()]).toEqual(['03', '04', '05', '05'])
    expect(projectFleetSettings(withApplied).appliedFleet).toBeUndefined()
  })
})
