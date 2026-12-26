import { describe, it, expect } from 'vitest'
import { computeFleetModel, siteTraffic } from '../fleetModel'
import type { StoredProject } from '../storage'
import type { Vehicle } from '../vehicleLibrary'
import cb18 from '../../content/vehicles/cb18.json'

// Spec verification table fixture: CB18 load+unload = 10 s (representative, not the live JSON's).
const vehicles = [{ ...(cb18 as unknown as Vehicle), transferMethods: [{ method: 'Lift', loadTimeSec: 5, unloadTimeSec: 5, lifts: true }] } as Vehicle]

const project = {
  id: 'p1', createdAt: '', updatedAt: '', versionNumber: 'v1',
  step1Complete: true, step2Complete: true, step3Complete: false, step4Complete: false,
  shiftsPerDay: 2, hoursPerShift: 8,
  operatorsPerShift: 3,
  operatingDaysPattern: 'Mon–Fri',
  targetUtilization: 0.9091,
  flows: [
    { id: 'f1', origin: 'A', destination: 'B', distanceFt: 590, thruPerHr: 45, routeLayout: 'medium', liftHeightFt: 0, vehicleId: 'cb18' },
  ],
} as unknown as StoredProject

describe('computeFleetModel (exporters share useFleetData’s derivation)', () => {
  it('derives flows → fleet → ROM in one pure call', () => {
    const m = computeFleetModel(project, vehicles)
    expect(m.derivedByFlowId.get('f1')?.cycleSeconds).toBeCloseTo(269.84, 1) // spec verification row 1
    expect(m.fleet.totalBaseFleet).toBeGreaterThan(0)
    expect(m.fleet.totalFleetSold).toBeGreaterThanOrEqual(m.fleet.totalBaseFleet)
    // derived defaults port: Mon–Fri → 260 days; operators 3 × 2 shifts = 6
    expect(m.costs.operatingDaysPerYear).toBe(260)
    expect(m.costs.numberOfOperators).toBe(6)
    // simple ROI: payback = capex mid / labor offset
    expect(m.rom.payback.paybackYears).toBeCloseTo(
      m.rom.pricing.totalMid / m.rom.payback.annualLaborOffset, 6)
  })

  it('empty project → zero fleet, null payback, no throw', () => {
    const empty = { ...project, flows: [], operatorsPerShift: 0 } as StoredProject
    const m = computeFleetModel(empty, vehicles)
    expect(m.fleet.totalFleetSold).toBe(0)
    expect(m.rom.payback.paybackYears).toBeNull()
  })
})

describe('siteTraffic', () => {
  it('is what Sizing chose, else what the customer said shares the route, else shared', () => {
    expect(siteTraffic({})).toBe('shared')
    expect(siteTraffic({ sharedTrafficTypes: ['None'] })).toBe('clear')
    expect(siteTraffic({ sharedTrafficTypes: ['Pedestrians'] })).toBe('shared')
    expect(siteTraffic({ sharedTrafficTypes: ['Pedestrians'], pricingAnswers: { pedestrianLevel: 'constant' } })).toBe('busy')
    expect(siteTraffic({ sharedTrafficTypes: ['None'], siteTraffic: 'busy' })).toBe('busy')
  })
})
