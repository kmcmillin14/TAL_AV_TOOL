import { describe, it, expect } from 'vitest'
import { parseFlowImport } from '../flowImport'

describe('parseFlowImport', () => {
  it('parses TSV with a header row (synonyms, any order)', () => {
    const text = 'From\tTo\tDist (ft)\tMoves/hr\tLift height\nDock A\tStorage 1\t300\t55\t18\nDock B\tStorage 2\t450\t20\t0'
    const r = parseFlowImport(text)
    expect(r.headerDetected).toBe(true)
    expect(r.rows).toEqual([
      { origin: 'Dock A', destination: 'Storage 1', distanceFt: 300, thruPerHr: 55, liftHeightFt: 18 },
      { origin: 'Dock B', destination: 'Storage 2', distanceFt: 450, thruPerHr: 20, liftHeightFt: 0 },
    ])
    expect(r.skipped).toEqual([])
  })

  it('reads a Group, Area or Zone column, and leaves a blank one out', () => {
    for (const heading of ['Group', 'Area', 'Zone name']) {
      const r = parseFlowImport(`${heading}\tFrom\tTo\tDistance\tMoves/hr\nInbound\tDock A\tStorage 1\t300\t55\n\tDock B\tStorage 2\t450\t20`)
      expect(r.rows.map(x => x.group)).toEqual(['Inbound', undefined])
      expect(r.rows[0].origin).toBe('Dock A')
    }
  })

  it('headerless CSV assumes origin, destination, distance, thru[, lift] order', () => {
    const r = parseFlowImport('Dock A,Rack 1,300,55\nDock B,Rack 2,120,10,4')
    expect(r.headerDetected).toBe(false)
    expect(r.rows[0]).toEqual({ origin: 'Dock A', destination: 'Rack 1', distanceFt: 300, thruPerHr: 55, liftHeightFt: 0 })
    expect(r.rows[1].liftHeightFt).toBe(4)
  })

  it('converts meters to feet when the distance header says (m)', () => {
    const r = parseFlowImport('origin\tdest\tdistance (m)\trate\nA\tB\t100\t10')
    expect(r.rows[0].distanceFt).toBeCloseTo(328.1, 1)
  })

  it('skips bad rows with a line number and reason, keeps good ones', () => {
    const r = parseFlowImport('A,B,300,55\n,,100,5\nC,D,abc,5')
    expect(r.rows).toHaveLength(1)
    expect(r.skipped).toEqual([
      { line: 2, reason: 'no origin or destination' },
      { line: 3, reason: 'distance is not a number' },
    ])
  })

  it('handles thousands separators and quoted CSV cells', () => {
    const r = parseFlowImport('"Dock, North",Rack 1,"1,200",55')
    expect(r.rows[0]).toEqual({ origin: 'Dock, North', destination: 'Rack 1', distanceFt: 1200, thruPerHr: 55, liftHeightFt: 0 })
  })

  it('blank numeric cells default to 0; blank/whitespace input yields nothing', () => {
    expect(parseFlowImport('A,B,,').rows[0]).toEqual({ origin: 'A', destination: 'B', distanceFt: 0, thruPerHr: 0, liftHeightFt: 0 })
    expect(parseFlowImport('  \n \n').rows).toEqual([])
  })

  it('does NOT treat a data row with From/To location names as a header', () => {
    const r = parseFlowImport('From Dock A,To Rack 1,300,55\nReceiving,Storage Bay,120,20')
    expect(r.headerDetected).toBe(false)
    expect(r.rows).toHaveLength(2)
    expect(r.rows[0]).toEqual({ origin: 'From Dock A', destination: 'To Rack 1', distanceFt: 300, thruPerHr: 55, liftHeightFt: 0 })
  })
})

describe('units, rates and limits (pre-launch audit)', () => {
  const one = (head: string, row: string) => parseFlowImport(`${head}\n${row}`)
  it('converts the distance by the unit its heading names', () => {
    const ft = (unit: string, n: number) => one(`From,To,Distance ${unit}`, `A,B,${n}`).rows[0].distanceFt
    expect(ft('(km)', 0.5)).toBe(1640.4)
    expect(ft('(yd)', 100)).toBe(300)
    expect(ft('(cm)', 1000)).toBe(32.8)
    expect(ft('(mm)', 10000)).toBe(32.8)
    expect(ft('(in)', 120)).toBe(10)
    expect(ft('inches', 120)).toBe(10)
    expect(ft('(miles)', 1)).toBe(5280)
    expect(ft('in feet', 100)).toBe(100)
    expect(ft('in ft', 100)).toBe(100)
    expect(ft('in meters', 100)).toBe(328.1)
    expect(ft('', 100)).toBe(100)
  })
  it('a lift under a distance in km keeps feet; its own unit wins', () => {
    expect(one('From,To,Distance (km),Lift height', 'A,B,1,10').rows[0].liftHeightFt).toBe(10)
    expect(one('From,To,Distance (ft),Lift (in)', 'A,B,1,120').rows[0].liftHeightFt).toBe(10)
  })
  it('brings a rate to moves an hour, and reads "Min moves/hr" as a minimum', () => {
    const thru = (h: string) => one(`From,To,Distance,${h}`, 'A,B,1,2').rows[0].thruPerHr
    expect(thru('Moves per minute')).toBe(120)
    expect(thru('Moves/min')).toBe(120)
    expect(thru('Moves/sec')).toBe(7200)
    expect(thru('Min moves/hr')).toBe(2)
    expect(thru('Min moves')).toBe(2)
    expect(thru('Moves (min)')).toBe(2)
    expect(thru('Moves/hr')).toBe(2)
  })
  it('skips a row over the limits and says which', () => {
    const r = parseFlowImport('From,To,Distance (ft),Moves/hr,Lift height\nA,B,100000,10000,100\nC,D,100001,1,0\nE,F,1,10001,0\nG,H,1,1,101')
    expect(r.rows.map(x => x.origin)).toEqual(['A'])
    expect(r.skipped.map(s => s.reason)).toEqual(['distance is over 100,000 ft', 'moves are over 10,000 an hour', 'lift height is over 100 ft'])
  })

  it('skips a cycle time instead of reading it as moves', () => {
    for (const h of ['Cycle time (minutes)', 'Cycle time (sec)', 'Cycle (sec)', 'CycleTime', 'Trip time']) {
      const r = parseFlowImport(`From,To,Distance,${h}\nA,B,100,3`)
      expect(r.rows, h).toEqual([])
      expect(r.skipped[0].reason).toBe('moves must be per hour')
    }
    for (const h of ['Cycles per minute', 'Cycle/min', 'Cycle / min', 'Cycle (per min)'])
      expect(parseFlowImport(`From,To,Distance,${h}\nA,B,100,2`).rows[0]?.thruPerHr, h).toBe(120)
  })

  it('takes the moves column when a cycle time stands before it', () => {
    expect(parseFlowImport('From,To,Distance,Cycle time (min),Moves/hr\nA,B,100,3,20').rows[0].thruPerHr).toBe(20)
  })
})
