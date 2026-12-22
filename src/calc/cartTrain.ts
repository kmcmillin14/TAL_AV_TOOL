// src/calc/cartTrain.ts — how towed carts follow a tugger. PURE.
// A wheel that cannot slide sideways trails the point pulling it, always heading straight at it (a
// tractrix). Both cart types are built from that one step:
//  - `fixed` (two fixed wheels at the back, two swivel casters in front, a tow bar rigid with the cart):
//    the fixed axle trails the tow eye, so each cart cuts inside the one ahead.
//  - `quad` (the bar steers the front wheels, the rear wheels steer equal and opposite): the front axle
//    trails the tow eye, and the cart's middle trails the front axle, so the back follows the front.
// Frame: the route's (see driveRoute): `turn` about y, forward = (cos turn, −sin turn) in (x, z). Feet.

export type CartSteer = 'fixed' | 'quad'
export interface CartSpec {
  /** 1–5. */
  count: number
  steer: CartSteer
  /** Deck length and width; tow bar from the deck's front edge to the hitch. */
  lengthFt: number; widthFt: number; barFt: number
}
export interface CartPose {
  /** The deck's centre. */
  x: number; z: number; turn: number
  /** Front wheels' angle to the cart (quad: the rear ones take the opposite), and the tow bar's own heading. */
  steer: number; barTurn: number
}
interface P { x: number; z: number }

export const MAX_CARTS = 5
/** Wheels sit this far in from the deck's ends, ft. An assumption until TAL's cart drawings. */
export const WHEEL_INSET_FT = 0.5

/** Hitch to the last cart's back edge, ft. */
export const trainLengthFt = (c: CartSpec) => c.count * (c.barFt + c.lengthFt)

const along = (p: P, turn: number, d: number): P => ({ x: p.x + d * Math.cos(turn), z: p.z - d * Math.sin(turn) })
/** `p` pulled along behind `lead`, `d` away. */
function trail(p: P, lead: P, d: number): P {
  const dx = p.x - lead.x, dz = p.z - lead.z, n = Math.hypot(dx, dz) || 1
  return { x: lead.x + (dx / n) * d, z: lead.z + (dz / n) * d }
}
const heading = (from: P, to: P) => Math.atan2(-(to.z - from.z), to.x - from.x)
const angleBetween = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

/**
 * Every cart's pose at each step of the hitch's path (`path[n]` → `result[n][cart]`), starting in a straight
 * line behind it. Steps should be small (a few hundredths of a second of driving).
 */
export function followTrain(path: (P & { turn: number })[], c: CartSpec): CartPose[][] {
  const count = Math.min(MAX_CARTS, Math.max(0, Math.round(c.count)))
  const inset = Math.min(WHEEL_INSET_FT, c.lengthFt / 4), half = c.lengthFt / 2
  const reach = c.barFt + c.lengthFt - inset           // fixed: tow eye to the fixed axle
  const front = c.barFt + inset, base = half - inset   // quad: tow eye to front axle, front axle to the middle
  // One tracked point per cart (fixed: the axle) or two (quad: front axle, middle), in line to start.
  const state: { a: P; b: P; turn: number }[] = []
  let eye0: P = path[0]
  for (let k = 0; k < count && path.length; k++) {
    const t = path[0].turn
    state.push(c.steer === 'fixed'
      ? { a: along(eye0, t, -reach), b: eye0, turn: t }
      : { a: along(eye0, t, -front), b: along(eye0, t, -front - base), turn: t })
    eye0 = along(eye0, t, -c.barFt - c.lengthFt)
  }
  return path.map(h => {
    let eye: P = h
    return state.map(s => {
      let pose: CartPose
      if (c.steer === 'fixed') {
        const was = s.a
        s.a = trail(s.a, eye, reach)
        const turn = heading(s.a, eye), mid = along(s.a, turn, half - inset)
        // The casters point the way the front of the cart is moving.
        const rolled = Math.hypot(s.a.x - was.x, s.a.z - was.z), swung = angleBetween(turn, s.turn)
        const caster = rolled > 1e-6 ? Math.atan2(swung * (c.lengthFt - 2 * inset), rolled) : 0
        pose = { ...mid, turn, steer: caster, barTurn: turn }
      } else {
        s.a = trail(s.a, eye, front); s.b = trail(s.b, s.a, base)
        const turn = heading(s.b, s.a), barTurn = heading(s.a, eye)
        pose = { ...s.b, turn, steer: angleBetween(barTurn, turn), barTurn }
      }
      s.turn = pose.turn
      eye = along(pose, pose.turn, -half)
      return pose
    })
  })
}

/** Whether any unit runs into the one it follows: their outlines (corners, in order from the vehicle) overlap. */
export function unitsTouch(outlines: number[][][]): boolean {
  /** Two rectangles are apart when some edge of either has the other wholly beyond it. */
  const apart = (p: number[][], q: number[][]) => p.some(([x0, z0], k) => {
    const [x1, z1] = p[(k + 1) % p.length], side = ([x, z]: number[]) => (x1 - x0) * (z - z0) - (z1 - z0) * (x - x0)
    const own = Math.sign(side(p[(k + 2) % p.length]))
    return q.every(c => side(c) * own < 0)
  })
  return outlines.some((o, n) => n > 0 && !apart(outlines[n - 1], o) && !apart(o, outlines[n - 1]))
}

/**
 * The band of floor swept round a turn: the nearest and furthest any outline comes to the turn's centre
 * (0, −radius), over the turn's sector (`sweep` radians from its start).
 */
export function sweptBand(outlines: number[][][], radius: number, sweep: number): { inner: number; outer: number } {
  let inner = Infinity, outer = 0
  for (const o of outlines) for (let k = 0; k < o.length; k++) {
    const [x0, z0] = o[k], [x1, z1] = o[(k + 1) % o.length], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25))
    for (let j = 0; j < n; j++) {
      const x = x0 + ((x1 - x0) * j) / n, z = z0 + ((z1 - z0) * j) / n + radius, a = Math.atan2(x, z)
      if (a < 0 || a > sweep) continue
      const d = Math.hypot(x, z)
      inner = Math.min(inner, d); outer = Math.max(outer, d)
    }
  }
  return { inner: Number.isFinite(inner) ? inner : 0, outer }
}
