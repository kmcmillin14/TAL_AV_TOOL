import { describe, it, expect } from 'vitest'
import { flowMapLayout, renderFlowMapPng, MAX_MAP_ROUTES } from '../flowMap'
import type { FleetModel } from '@/src/lib/fleetModel'

const flow = (id: string, origin: string, destination: string, thruPerHr: number) =>
  ({ id, origin, destination, thruPerHr, distanceFt: 250, routeLayout: 'medium', liftHeightFt: 0 }) as unknown as FleetModel['flows'][number]

describe('flowMapLayout (route diagram, pure)', () => {
  it('stops are shared by name and laid out left to right by flow order', () => {
    const l = flowMapLayout([flow('a', 'Dock', 'Rack', 20), flow('b', 'Rack', 'Pack', 15), flow('c', 'Dock', 'Pack', 5)], new Map([['a', 1.24]]))
    expect(l.nodes.map(n => n.name)).toEqual(['Dock', 'Rack', 'Pack'])
    expect(l.nodes.map(n => n.col)).toEqual([0, 1, 2])
    expect(l.cols).toBe(3)
    expect(l.edges[0].label).toBe('20 /hr · 250 ft · 1.2 veh')
    expect(l.edges[1].label).toBe('15 /hr · 250 ft')
    expect(l.more).toBe(0)
  })

  it('a loop does not run away, and only the busiest routes are drawn', () => {
    const loop = flowMapLayout([flow('a', 'A', 'B', 1), flow('b', 'B', 'A', 1)], new Map())
    expect(Math.max(...loop.nodes.map(n => n.col))).toBeLessThan(loop.nodes.length)
    const many = Array.from({ length: MAX_MAP_ROUTES + 3 }, (_, i) => flow(`f${i}`, `S${i}`, 'Hub', i))
    const l = flowMapLayout(many, new Map())
    expect(l.edges.length).toBe(MAX_MAP_ROUTES)
    expect(l.more).toBe(3)
    expect(l.edges.some(e => e.thru === 0)).toBe(false)              // the quietest are the ones left out
  })

  it('renders nothing without a DOM', () => {
    expect(renderFlowMapPng(flowMapLayout([flow('a', 'A', 'B', 3)], new Map()))).toBeNull()
  })
})
