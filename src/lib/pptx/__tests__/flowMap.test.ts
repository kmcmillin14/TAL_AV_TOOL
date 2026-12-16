import { describe, it, expect } from 'vitest'
import { flowMapLayout, renderFlowMapPng, routeName, MAX_MAP_ROUTES } from '../flowMap'
import type { FleetModel } from '@/src/lib/fleetModel'

const flow = (id: string, origin: string, destination: string, thruPerHr: number) =>
  ({ id, origin, destination, thruPerHr, distanceFt: 1250, routeLayout: 'medium', liftHeightFt: 0 }) as unknown as FleetModel['flows'][number]

describe('flowMapLayout (route rows, pure)', () => {
  it('one row per route in flow order: from, to, loads an hour, distance, vehicles', () => {
    const l = flowMapLayout([flow('a', 'Dock', 'Rack', 20), flow('b', 'Rack', ' ', 15)], new Map([["a", { raw: 1, chg: null, total: 1.24 }]]))
    expect(l.rows.map(r => [r.from, r.to])).toEqual([['Dock', 'Rack'], ['Rack', '—']])
    expect(l.rows[0]).toMatchObject({ thru: 20, label: '20 loads/hr · 1,250 ft', vehicles: '1.2 vehicles' })
    expect(l.rows[1].vehicles).toBe('')
    expect(l.more).toBe(0)
    expect(routeName(flow('c', 'Dock', '', 1))).toBe('Dock → —')
  })

  it('only the busiest routes are drawn, still in flow order', () => {
    const many = Array.from({ length: MAX_MAP_ROUTES + 3 }, (_, i) => flow(`f${i}`, `S${i}`, 'Hub', i))
    const l = flowMapLayout(many, new Map())
    expect(l.rows.length).toBe(MAX_MAP_ROUTES)
    expect(l.more).toBe(3)
    expect(l.rows.map(r => r.thru)).toEqual([...l.rows.map(r => r.thru)].sort((a, b) => a - b))
    expect(l.rows.some(r => r.thru < 3)).toBe(false)              // the quietest are the ones left out
  })

  it('renders nothing without a DOM', () => {
    expect(renderFlowMapPng(flowMapLayout([flow('a', 'A', 'B', 3)], new Map()))).toBeNull()
  })
})
