import { describe, it, expect } from 'vitest'
import sample from '../../content/samples/company-a-project.json'
import { partialProjectSchema } from '../validations/schemas'
import { roadStatus } from '../roadStatus'
import type { StoredProject } from '../storage'
import type { Vehicle } from '../vehicleLibrary'
import { pricingGate } from '../romComplexityFromProject'
import { reviewQuestions } from '../complexityMatrix'
import { qualifyVehicle } from '../../calc/trafficLight'
import { appRequirementsFromProject } from '../appRequirements'
import fs from 'fs'


describe('company-a sample project', () => {
  it('parses cleanly — every field survives the schema (no silent drops)', () => {
    const r = partialProjectSchema.safeParse(sample.project)
    expect(r.success).toBe(true)
    if (r.success) {
      // No key was stripped: everything we authored is meaningful.
      for (const key of Object.keys(sample.project)) expect(r.data).toHaveProperty(key)
    }
  })

  it('has exactly 6 flows', () => {
    expect(sample.project.flows).toHaveLength(6)
  })

  it('has exactly 3 flowGroups', () => {
    expect(sample.project.flowGroups).toHaveLength(3)
    expect(sample.project.flowGroups).toEqual([
      'Receiving & Putaway',
      'Replenishment',
      'Outbound',
    ])
  })

  it('every flow uses a vehicle that fits the sample site (the demo opens clean, no fit note)', () => {
    const vehicles = fs.readdirSync('src/content/vehicles').map(f => JSON.parse(fs.readFileSync(`src/content/vehicles/${f}`, 'utf8')) as Vehicle)
    const project = sample.project as unknown as StoredProject
    expect(roadStatus(project, vehicles)).toEqual({ answered: true, misfits: [] })
  })

  it('is finished: a total price, and nothing left to confirm on a slide', () => {
    const project = sample.project as unknown as StoredProject
    expect(pricingGate(project).missingAll).toEqual([])
    const open = (['software', 'integration'] as const).flatMap(a => reviewQuestions(a, project, 8)).filter(r => r.outcome === 'confirm')
    expect(open.map(r => r.id)).toEqual([])
    expect(project.bastianRep).toBeTruthy()
    const cb18 = JSON.parse(fs.readFileSync('src/content/vehicles/cb18.json', 'utf8')) as Vehicle
    expect(qualifyVehicle(cb18, appRequirementsFromProject(project)).status).toBe('GREEN')
  })

  it('flows 1-2 lift 12 ft (within the CB18 14.7 ft max reach)', () => {
    const flows = sample.project.flows as Array<{ vehicleId?: string; liftHeightFt?: number }>
    expect(flows[0].liftHeightFt).toBe(12)
    expect(flows[1].liftHeightFt).toBe(12)
  })

  it('uses GMA 48×40 pallet at 1800 lbs', () => {
    expect(sample.project.loadLengthIn).toBe(48)
    expect(sample.project.loadWidthIn).toBe(40)
    expect(sample.project.maxLoadWeightLbs).toBe(1800)
    const loads = sample.project.loads as Array<{ palletSubtype?: string }>
    expect(loads[0].palletSubtype).toBe('GMA (48×40)')
  })
})
