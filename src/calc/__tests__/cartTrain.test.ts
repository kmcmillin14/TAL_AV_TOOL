import { describe, expect, it } from 'vitest'
import { centreOffset, cornerAisle, followTrain, trainLengthFt, unitsTouch, type CartSpec } from '../cartTrain'
import { driveRoute, poseAt } from '../driveRoute'

const CART: CartSpec = { count: 3, steer: 'fixed', lengthFt: 5, widthFt: 4, barFt: 2 }
/** The hitch driven round and round a circle of radius r about (0, −r). */
const circle = (r: number, laps = 3) => Array.from({ length: Math.ceil((laps * 2 * Math.PI * r) / 0.05) }, (_, n) => {
  const f = (n * 0.05) / r
  return { x: r * Math.sin(f), z: -r * (1 - Math.cos(f)), turn: f }
})
const radii = (c: CartSpec, r: number) => followTrain(circle(r), c).at(-1)!.map(p => Math.hypot(p.x, p.z + r))

describe('followTrain', () => {
  it('runs straight behind the hitch, one pitch apart', () => {
    const path = Array.from({ length: 200 }, (_, n) => ({ x: n * 0.1, z: 0, turn: 0 }))
    for (const steer of ['fixed', 'quad'] as const) {
      const end = followTrain(path, { ...CART, steer }).at(-1)!
      expect(end).toHaveLength(3)
      end.forEach((p, k) => { expect(p.z).toBeCloseTo(0); expect(p.turn).toBeCloseTo(0); expect(p.x).toBeCloseTo(19.9 - 2 - 2.5 - 7 * k) })
    }
    expect(trainLengthFt(CART)).toBe(21)
  })
  it('fixed rear wheels: settles on the trailer formula, each cart further in', () => {
    const r = 15, end = followTrain(circle(r), CART).at(-1)!
    // Axle radius² = eye radius² − reach² (6.5 ft); the next eye is 0.5 ft behind that axle.
    const a1 = Math.sqrt(r * r - 6.5 ** 2), e2 = Math.hypot(a1, 0.5), a2 = Math.sqrt(e2 * e2 - 6.5 ** 2)
    expect(Math.hypot(end[0].x, end[0].z + r)).toBeCloseTo(Math.hypot(a1, 2), 1)
    expect(Math.hypot(end[1].x, end[1].z + r)).toBeCloseTo(Math.hypot(a2, 2), 1)
  })
  it('swivel casters point the way the front rolls', () => {
    const p = followTrain(circle(15), CART).at(-1)![0], axle = Math.sqrt(225 - 6.5 ** 2)
    expect(p.steer).toBeCloseTo(Math.atan(4 / axle), 1)
  })
  it('quad steer cuts in far less than fixed wheels', () => {
    const fixed = radii(CART, 15), quad = radii({ ...CART, steer: 'quad' }, 15)
    expect(15 - quad[2]).toBeLessThan((15 - fixed[2]) / 2)
    expect(quad[2]).toBeGreaterThan(14)
  })
  it('quad steer: front and rear axles run on the same circle', () => {
    const r = 15, p = followTrain(circle(r), { ...CART, steer: 'quad' }).at(-1)![1]
    const at = (d: number) => Math.hypot(p.x + d * Math.cos(p.turn), p.z - d * Math.sin(p.turn) + r)
    expect(at(2)).toBeCloseTo(at(-2), 1)
  })
  it('sees carts run into each other: past 30° for a 4 ft wide cart on a 1 ft bar', () => {
    const lead = [[-5, -2], [0, -2], [0, 2], [-5, 2]]
    const towed = (deg: number) => [[-6, -2], [-1, -2], [-1, 2], [-6, 2]].map(([x, z]) => {
      const a = (deg * Math.PI) / 180
      return [-5 + x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]
    })
    expect(unitsTouch([lead, towed(0)])).toBe(false); expect(unitsTouch([lead, towed(28)])).toBe(false)
    expect(unitsTouch([lead, towed(33)])).toBe(true)
  })
  it('caps the train at five carts', () => {
    expect(followTrain(circle(15, 1), { ...CART, count: 9 })[0]).toHaveLength(5)
  })
})

describe('cornerAisle', () => {
  it('a small box cutting the corner diagonally needs what its worst point needs', () => {
    // Along z = 0 to (10, 0), then out along x = 10: width 2 fits exactly.
    expect(cornerAisle([[[0, -1], [11, -1], [11, 1], [0, 1]], [[9, -20], [11, -20], [11, 1], [9, 1]]])).toEqual({ widthFt: 2, x: 11, z: 1 })
  })
  it('finds the worst point in the middle of an edge', () => {
    // A long side from (0, 0) to (10, −10), outer walls at x = 10 and z = 0: its middle is 5 ft from both.
    expect(cornerAisle([[[0, 0], [10, -10], [10, 0]]]).widthFt).toBeCloseTo(5)
  })
})

describe('centreOffset', () => {
  it('is nothing in line behind, and the sideways distance otherwise', () => {
    const lead = [{ x: 0, z: 0, turn: 0 }, { x: 10, z: 0, turn: 0 }]
    expect(centreOffset([{ x: -20, z: 0 }, { x: 5, z: 0 }], lead)).toBeCloseTo(0)
    expect(centreOffset([{ x: 5, z: -3 }], lead)).toBeCloseTo(3)
  })
})

describe('driveRoute with a train', () => {
  const T = { turn: 'about' as const, radiusFt: 10, tipFt: 0.54, rearFt: 4.34, halfWidthFt: 1.66, train: { lengthFt: 21, halfWidthFt: 2 }, speedFps: 5.87, maxLiftFt: 0, pickFt: 0 }
  it('180°: loops round and drives back, clear of the way in', () => {
    const r = driveRoute(T), end = poseAt(r, r.sec)
    expect(r.legs.map(l => l.kind)).toEqual(['arrive', 'loop', 'leave'])
    expect(end.turn).toBeCloseTo(Math.PI); expect(end.z).toBeCloseTo(-20); expect(end.x).toBeCloseTo(-(r.runFt + 21))
  })
  it('pick / drop: stops alongside and drives on, never backing', () => {
    const r = driveRoute({ ...T, turn: 'pick' })
    expect(r.legs.map(l => l.kind)).toEqual(['arrive', 'stop', 'leave'])
    expect(r.spaceFt).toBeCloseTo(2 * (2 + 19.69 / 12))
  })
})
