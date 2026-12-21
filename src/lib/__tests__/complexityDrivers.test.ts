import { describe, expect, it } from 'vitest'
import sample from '../../content/samples/company-a-project.json'
import { complexityDrivers } from '../complexityDrivers'
import { resolveFleetComplexityBaseline } from '../romSellPriceLine'
import type { StoredProject } from '../storage'

const project = {
  ...sample.project,
  pickDropLocationCount: 24, hasAgvExperience: false, sharedTrafficTypes: ['Pedestrians'], wmsInterfaceType: 'rest_api',
} as unknown as StoredProject

describe('complexityDrivers', () => {
  const baseline = resolveFleetComplexityBaseline(project, 8)
  const rows = complexityDrivers(baseline)

  it('accounts for every point: each axis column sums to its score', () => {
    expect(rows.reduce((s, r) => s + r.software, 0)).toBe(baseline.software.score)
    expect(rows.reduce((s, r) => s + r.integration, 0)).toBe(baseline.integration.score)
  })

  it('names the question and what was picked, heaviest first', () => {
    expect(rows.find(r => r.label === 'WMS integration')).toMatchObject({ detail: 'REST API', software: 5 })
    expect(rows.find(r => r.label === 'Fleet size')).toMatchObject({ detail: '6–10 vehicles' })
    const totals = rows.map(r => r.software + r.integration)
    expect(totals).toEqual([...totals].sort((a, b) => b - a))
  })

  it('lists a question once, never a key', () => {
    expect(new Set(rows.map(r => r.label)).size).toBe(rows.length)
    expect(rows.every(r => !/^[a-z]+[A-Z.]/.test(r.label))).toBe(true)
  })
})
