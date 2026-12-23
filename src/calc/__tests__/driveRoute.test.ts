import { describe, expect, it } from 'vitest'
import { legAt, driveRoute, poseAt, type RouteInput } from '../driveRoute'

// CB18 with 48 in forks and a 48 × 40 in pallet; its pivot is 1.75 ft behind the fork face.
const CB18: RouteInput = {
  turn: 'pick', radiusFt: 4.82,
  tipFt: 5.25, rearFt: 4.34, halfWidthFt: 2.095, load: { tipFt: 5.85, halfWidthFt: 1.67 }, forkFaceFt: 1.75,
  speedFps: 9.84, reverseFps: 6.56, accelFps2: 2.3, decelFps2: 2.3, liftFps: 0.65, maxLiftFt: 14.67, pickFt: 0,
}

describe('driveRoute', () => {
  it('sizes the right-angle aisle from the turning radius, the load and 6 in each side', () => {
    const r = driveRoute(CB18)
    expect(r.across[1][1]).toBeCloseTo(4.82 + 0.5, 1)        // the cutsheet's turning radius
    expect(r.spaceFt).toBeCloseTo(4.82 + Math.hypot(5.85, 1.67) + 1, 1)
  })
  it('keeps the aisle wide enough to drive past at speed when the turn needs less', () => {
    const r = driveRoute({ ...CB18, load: null, forkFaceFt: null, stopFt: 3, tipFt: 0.54, rearFt: 4.34, halfWidthFt: 1.66, maxLiftFt: 0 })
    expect(r.faceFt).toBeCloseTo(1.66 + 19.69 / 12)
  })
  it('is continuous: no jump in position, turn or lift between legs', () => {
    for (const x of [{ pickFt: 0 }, { pickFt: 8 }, { turn: 'radius' }, { turn: 'about' }] as Partial<RouteInput>[]) {
      const r = driveRoute({ ...CB18, ...x })
      for (const l of r.legs.slice(1)) {
        const p = poseAt(r, l.start - 1e-6), q = poseAt(r, l.start)
        for (const k of ['x', 'z', 'turn', 'liftFt', 'speedFps'] as const) expect(q[k]).toBeCloseTo(p[k], 3)
      }
    }
  })
  it('starts and ends in the aisle at full speed, and leaves with the load', () => {
    const r = driveRoute(CB18), a = poseAt(r, 0), z = poseAt(r, r.sec)
    expect(a).toMatchObject({ speedFps: 9.84, loaded: false }); expect(a.x).toBeCloseTo(-r.runFt)
    expect(z.x).toBeCloseTo(r.runFt); expect(z.speedFps).toBeCloseTo(9.84); expect(z.loaded).toBe(true)
  })
  it('backs in until the load meets the fork face', () => {
    const r = driveRoute(CB18), i = r.legs.findIndex(l => l.kind === 'pick'), p = poseAt(r, r.legs[i].start)
    expect(-p.z + CB18.forkFaceFt! + 0.1).toBeCloseTo(r.faceFt)
    expect(p.turn).toBeCloseTo(-Math.PI / 2)
  })
  it('raises before backing in and lowers after, only for a pick above the floor', () => {
    expect(driveRoute(CB18).legs.map(l => l.kind)).toEqual(['arrive', 'turn', 'in', 'pick', 'out', 'turnBack', 'leave'])
    expect(driveRoute({ ...CB18, pickFt: 8 }).legs.map(l => l.kind)).toEqual(['arrive', 'turn', 'raise', 'in', 'pick', 'out', 'lower', 'turnBack', 'leave'])
  })
  it('never lifts past the maximum', () => {
    const r = driveRoute({ ...CB18, pickFt: 99 })
    let top = 0
    for (let t = 0; t <= r.sec; t += 0.1) top = Math.max(top, poseAt(r, t).liftFt)
    expect(top).toBeLessThanOrEqual(14.67 + 1e-9)
  })
  it('uses the 0.5 m clearance only at or above 1.2 m/s', () => {
    const r = driveRoute(CB18), mid = poseAt(r, r.legs[0].sec / 2)
    expect(mid.speedFps).toBeGreaterThan(3.94); expect(mid.clearanceFt).toBeCloseTo(19.69 / 12)
    expect(poseAt(r, 0).clearanceFt).toBeCloseTo(19.69 / 12)
    expect(poseAt(r, r.legs[1].start + 1).clearanceFt).toBeCloseTo(0.5)
  })
  it('every route starts at full speed and drives on until it is back at it', () => {
    const train = { lengthFt: 21, halfWidthFt: 2 }, station = { kind: 'beside' as const, gapFt: 0.125, sec: 3 }
    for (const x of [{}, { turn: 'radius' }, { turn: 'about' }, { train }, { train, turn: 'about', radiusFt: 10 }, { station }, { speedFps: 2.72 }, { accelFps2: 1, decelFps2: 3 }] as Partial<RouteInput>[]) {
      const i = { ...CB18, ...x }, r = driveRoute(i)
      expect(poseAt(r, 0).speedFps).toBeCloseTo(i.speedFps); expect(poseAt(r, r.sec).speedFps).toBeCloseTo(i.speedFps)
      const turn = r.legs[1]; if (i.turn !== 'radius' && turn.kind !== 'loop') expect(poseAt(r, turn.start).speedFps).toBeCloseTo(0)
    }
  })
  it('drives a vehicle without forks wholly onto the pick point', () => {
    const r = driveRoute({ ...CB18, load: null, forkFaceFt: null, tipFt: 1.69, rearFt: 1.69, halfWidthFt: 1, maxLiftFt: 0 })
    expect(r.inFt).toBeCloseTo(r.faceFt + 1.69)
    expect(legAt(r, r.sec + 5)).toBe(r.legs.length - 1)
  })
  it('radius turn: the pivot rolls round the arc pointing along it, and the band holds the whole vehicle', () => {
    const r = driveRoute({ ...CB18, turn: 'radius' }), R = 4.82
    expect(r.legs.map(l => l.kind)).toEqual(['arrive', 'corner', 'leave'])
    const c = r.legs[1], mid = poseAt(r, c.start + c.sec / 2)
    expect(Math.hypot(mid.x, mid.z + R)).toBeCloseTo(R); expect(mid.turn).toBeCloseTo(Math.PI / 4)
    expect(mid.clearanceFt).toBeCloseTo(0.5)
    const end = poseAt(r, r.sec); expect(end.x).toBeCloseTo(R); expect(end.z).toBeCloseTo(-R - r.runFt)
    expect(r.spaceFt).toBeCloseTo(Math.hypot(R + 1.67, 5.85) + 0.5 - (R - 2.095 - 0.5))
  })
  it('180° turn: ends facing back down the same aisle, in the right-angle aisle width', () => {
    const r = driveRoute({ ...CB18, turn: 'about' }), end = poseAt(r, r.sec)
    expect(end.x).toBeCloseTo(-r.runFt); expect(Math.abs(end.turn)).toBeCloseTo(Math.PI)
    expect(r.spaceFt).toBeCloseTo(driveRoute(CB18).spaceFt)
  })

  const ML2 = { turn: 'pick' as const, tipFt: 1.68, rearFt: 1.68, halfWidthFt: 1, speedFps: 5.9, maxLiftFt: 0, pickFt: 0 }
  it('stops beside a side-transfer conveyor without turning, and leaves loaded after the transfer', () => {
    const r = driveRoute({ ...ML2, load: { tipFt: 1, halfWidthFt: 0.7 }, station: { kind: 'beside', gapFt: 0.125, sec: 3 } })
    expect(r.legs.map(l => l.kind)).toEqual(['arrive', 'stop', 'leave'])
    expect(r.legs[1].sec).toBe(3)
    expect(poseAt(r, r.legs[1].start + 1)).toMatchObject({ x: 0, z: 0, turn: 0, loaded: false })
    expect(poseAt(r, r.legs[2].start + 0.1).loaded).toBe(true)
  })
  it('stops a gap short of an end-transfer conveyor at the aisle\'s edge', () => {
    const r = driveRoute({ ...ML2, station: { kind: 'dock', gapFt: 0.125, sec: 9 } })
    expect(r.inFt + ML2.tipFt + 0.125).toBeCloseTo(Math.max(r.faceFt, 0.5 + ML2.tipFt + 0.125))
  })
  it('drives under a cart that stands clear of the aisle, and widens the aisle to turn with it', () => {
    const cart = { tipFt: 1.1, halfWidthFt: 1.58, rearFt: 2.62 }, station = { kind: 'under' as const, gapFt: 0, sec: 2 }
    const r = driveRoute({ ...ML2, load: cart, station })
    expect(r.inFt - cart.rearFt).toBeGreaterThanOrEqual(r.faceFt - 1e-9)
    expect(r.spaceFt).toBeGreaterThanOrEqual(r.faceFt + Math.hypot(cart.rearFt, cart.halfWidthFt) + 0.5 - 1e-9)
  })
})
