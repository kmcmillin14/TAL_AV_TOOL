// src/calc/driveRoute.ts — the short routes shown in the 3D viewer. PURE.
// Three turns, each between two straight runs: `pick` (turn square on the pivot, back in, pick up, drive
// out, turn back), `radius` (roll round a corner on an arc) and `about` (turn 180° on the pivot and drive
// back). The pivot is the point the vehicle turns about: the fixed-axle centre of a steered truck, the
// centre of one that spins in place. It follows the path and the vehicle points along it, so the pivot
// and the footprint give the whole swept path.
//
// Route frame (ft): the turn starts at the origin, the first run arrives along +x, the pick point and the
// corner's exit lie toward −z. `turn` is the rotation about y: 0 driving up, −90° with the load end facing
// the pick point, +90° out of a corner.
import { B56_5_RULE, aisleClearance } from './aisleClearance'

export type TurnKind = 'pick' | 'radius' | 'about'
/** Time for a 90° turn, s. An assumption: no vehicle file has a turn speed. Moves time, not the path. */
export const TURN_SEC = 4
/** Speed round a radius turn, ft/s (1 m/s). An assumption, as above; below 1.2 m/s, so 6 in clearance. */
export const CORNER_FPS = 3.28
/** Lift speed when the vehicle file has none, ft/s. */
const DEFAULT_LIFT_FPS = 0.5
/** How far the load is raised clear of the pick point, ft. */
export const PICK_RISE_FT = 0.33

export interface RouteInput {
  turn: TurnKind
  /** Radius turn: the pivot's path radius, ft. */
  radiusFt?: number
  /** Pivot to the end that carries the load (fork tips, hitch), ft. */
  tipFt: number
  /** Pivot to the other end, ft. */
  rearFt: number
  halfWidthFt: number
  /** The carried load: from the pivot to its far edge, and half its width, ft. */
  load?: { tipFt: number; halfWidthFt: number } | null
  /** Forks: pivot to the fork face (negative when the pivot is under the forks). Without it the vehicle
   *  drives wholly onto the pick point, or (`stopFt`) stops that far in. */
  forkFaceFt?: number | null
  stopFt?: number | null
  speedFps: number
  reverseFps?: number | null
  accelFps2?: number | null
  decelFps2?: number | null
  liftFps?: number | null
  /** Highest the forks or deck go, and the height of the pick, ft. */
  maxLiftFt: number
  pickFt: number
}

export type LegKind = 'arrive' | 'turn' | 'raise' | 'in' | 'pick' | 'out' | 'lower' | 'turnBack' | 'leave' | 'corner' | 'about'
export interface RoutePose {
  x: number; z: number; turn: number; speedFps: number; liftFt: number; loaded: boolean
  /** B56.5 clearance at this speed, ft: on both sides when driving straight, all round while turning. */
  clearanceFt: number; turning: boolean
}
interface Leg { kind: LegKind; start: number; sec: number; at: (t: number) => Partial<RoutePose> }
export interface DriveRoute {
  legs: Leg[]; sec: number
  runFt: number
  /** Pick only: from the turn to the pick point's face, how far it backs in, and the pick height, ft. */
  faceFt: number; inFt: number; pickFt: number
  /** The space the turn needs, with clearance both sides, ft: the aisle (`pick`, `about`) or the lane's width
   *  through the corner (`radius`). */
  spaceFt: number
  /** Lines on the floor, as [x, z] points: the pivot's path, the aisle edges, and where `spaceFt` is measured. */
  path: Pt[][]; edges: Pt[][]; across: [Pt, Pt]
}
type Pt = [number, number]

/** Distance and speed along a straight leg from speed `v0` to `v1`: speed up, hold, slow down. */
function straight(d: number, v: number, a: number, b: number, v0 = 0, v1 = 0) {
  const top = Math.min(v, Math.sqrt((2 * d * a * b + b * v0 * v0 + a * v1 * v1) / (a + b)))
  const ta = (top - v0) / a, tb = (top - v1) / b
  const da = ((v0 + top) * ta) / 2, tc = Math.max(0, (d - da - ((v1 + top) * tb) / 2) / top), sec = ta + tc + tb
  return {
    sec, top,
    at(t: number) {
      if (t < ta) return { s: v0 * t + (a * t * t) / 2, v: v0 + a * t }
      if (t < ta + tc) return { s: da + top * (t - ta), v: top }
      const r = Math.max(0, sec - t)
      return { s: d - v1 * r - (b * r * r) / 2, v: v1 + b * r }
    },
  }
}

export function driveRoute(i: RouteInput): DriveRoute {
  const a = i.accelFps2 || 2, b = i.decelFps2 || a, rev = i.reverseFps || i.speedFps, up = i.liftFps || DEFAULT_LIFT_FPS
  const slow = B56_5_RULE.lowSpeedIn / 12, Q = Math.PI / 2
  const runFt = i.tipFt + i.rearFt + 8
  const wide = Math.max(i.halfWidthFt, i.load?.halfWidthFt ?? 0)
  const rise = Math.min(PICK_RISE_FT, i.maxLiftFt)
  const legs: Leg[] = []
  let start = 0
  const add = (kind: LegKind, sec: number, at: Leg['at']) => { legs.push({ kind, start, sec, at }); start += sec }
  const none = { faceFt: 0, inFt: 0, pickFt: 0 }

  if (i.turn === 'radius') {
    const r = Math.max(0.1, i.radiusFt ?? 0), v = Math.min(CORNER_FPS, i.speedFps)
    const up1 = straight(runFt, i.speedFps, a, b, 0, v), away = straight(runFt, i.speedFps, a, b, v, 0)
    const held = { loaded: !!i.load, liftFt: i.load ? rise : 0 }
    add('arrive', up1.sec, t => { const p = up1.at(t); return { ...held, x: p.s - runFt, speedFps: p.v } })
    add('corner', (Q * r) / v, t => {
      const f = (v * t) / r
      return { ...held, x: r * Math.sin(f), z: -r * (1 - Math.cos(f)), turn: f, speedFps: v, turning: true }
    })
    add('leave', away.sec, t => { const p = away.at(t); return { ...held, x: r, z: -r - p.s, turn: Q, speedFps: p.v } })
    // Swept band round the corner's centre (0, −r): out to the furthest outside corner, in to the inside flank.
    const out = Math.max(Math.hypot(r + i.halfWidthFt, i.rearFt), Math.hypot(r + i.halfWidthFt, i.tipFt),
      i.load ? Math.hypot(r + i.load.halfWidthFt, i.load.tipFt) : 0) + slow
    const inn = Math.max(0, r - wide - slow)
    const arc: Pt[] = Array.from({ length: 25 }, (_, n) => [r * Math.sin((Q * n) / 24), -r * (1 - Math.cos((Q * n) / 24))])
    const at45 = (q: number): Pt => [q * Math.SQRT1_2, -r + q * Math.SQRT1_2]
    return {
      legs, sec: start, runFt, ...none, spaceFt: out - inn,
      path: [[[-runFt, 0], ...arc, [r, -r - runFt]]], edges: [], across: [at45(inn), at45(out)],
    }
  }

  // Turning on the pivot. Each side has to clear the turn (slowly) and the drive past at the speed it reaches.
  const run = straight(runFt, i.speedFps, a, b), x1 = runFt + i.rearFt + 2
  const pass = wide + aisleClearance(0, run.top, 'one').clearanceIn / 12
  const front = Math.max(Math.hypot(i.tipFt, i.halfWidthFt), i.load ? Math.hypot(i.load.tipFt, i.load.halfWidthFt) : 0)
  const faceFt = Math.max(front + slow, pass), backFt = Math.max(Math.hypot(i.rearFt, i.halfWidthFt) + slow, pass)
  const ease = (f: number) => f * f * (3 - 2 * f)

  if (i.turn === 'about') {
    const held = { loaded: !!i.load, liftFt: i.load ? rise : 0 }, sec = 2 * TURN_SEC
    add('arrive', run.sec, t => { const p = run.at(t); return { ...held, x: p.s - runFt, speedFps: p.v } })
    add('about', sec, t => ({ ...held, turn: -2 * Q * ease(t / sec), turning: true }))
    add('leave', run.sec, t => { const p = run.at(t); return { ...held, x: -p.s, turn: -2 * Q, speedFps: p.v } })
    const end = Math.max(faceFt, backFt), lx = end + 1.5
    return {
      legs, sec: start, runFt, ...none, spaceFt: faceFt + backFt,
      path: [[[-runFt, 0], [0, 0]]],
      edges: [[[-x1, -faceFt], [lx, -faceFt]], [[-x1, backFt], [lx, backFt]]], across: [[lx, -faceFt], [lx, backFt]],
    }
  }

  const inFt = Math.max(0.5, i.forkFaceFt != null ? faceFt - i.forkFaceFt - 0.1 : i.stopFt ?? faceFt + i.rearFt)
  const pickFt = Math.min(Math.max(0, i.pickFt), i.maxLiftFt - rise)
  const slot = straight(inFt, rev, a, b)
  add('arrive', run.sec, t => { const p = run.at(t); return { x: p.s - runFt, speedFps: p.v } })
  add('turn', TURN_SEC, t => ({ turn: -Q * ease(t / TURN_SEC), turning: true }))
  if (pickFt > 0) add('raise', pickFt / up, t => ({ turn: -Q, liftFt: up * t }))
  add('in', slot.sec, t => { const p = slot.at(t); return { turn: -Q, z: -p.s, speedFps: p.v, liftFt: pickFt } })
  const pickSec = Math.max(1.5, rise / up)
  add('pick', pickSec, t => ({ turn: -Q, z: -inFt, liftFt: pickFt + (rise * t) / pickSec, loaded: t >= pickSec / 2 }))
  add('out', slot.sec, t => { const p = slot.at(t); return { turn: -Q, z: p.s - inFt, speedFps: p.v, liftFt: pickFt + rise, loaded: true } })
  if (pickFt > 0) add('lower', pickFt / up, t => ({ turn: -Q, liftFt: pickFt + rise - up * t, loaded: true }))
  add('turnBack', TURN_SEC, t => ({ turn: -Q * (1 - ease(t / TURN_SEC)), turning: true, liftFt: rise, loaded: true }))
  add('leave', run.sec, t => { const p = run.at(t); return { x: p.s, speedFps: p.v, liftFt: rise, loaded: true } })
  // The aisle is open at the pick point.
  const m = wide + 0.25, lx = Math.max(faceFt, backFt) + 1.5
  return {
    legs, sec: start, runFt, faceFt, inFt, pickFt, spaceFt: faceFt + backFt,
    path: [[[-runFt, 0], [runFt, 0]], [[0, 0], [0, -inFt]]],
    edges: [[[-x1, backFt], [x1, backFt]], [[-x1, -faceFt], [-m, -faceFt]], [[m, -faceFt], [x1, -faceFt]]],
    across: [[lx, -faceFt], [lx, backFt]],
  }
}

/** The leg running at `t` seconds (clamped to the route). */
export function legAt(r: Pick<DriveRoute, 'sec'> & { legs: { kind: LegKind; start: number; sec: number }[] }, t: number): number {
  let n = 0
  while (n < r.legs.length - 1 && t >= r.legs[n + 1].start) n++
  return n
}

/** Where the vehicle is at `t` seconds. */
export function poseAt(r: DriveRoute, t: number): RoutePose {
  const leg = r.legs[legAt(r, t)]
  const p: RoutePose = {
    x: 0, z: 0, turn: 0, speedFps: 0, liftFt: 0, loaded: false, turning: false, clearanceFt: 0,
    ...leg.at(Math.min(leg.sec, Math.max(0, t - leg.start))),
  }
  p.clearanceFt = aisleClearance(0, p.speedFps, 'one').clearanceIn / 12
  return p
}
