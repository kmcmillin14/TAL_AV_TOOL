// src/calc/aisleClearance.ts — ANSI/ITSDF B56.5 aisle clearance (owner rule D-2). PURE.
// Below 1.2 m/s (3.94 ft/s) at least 6 in per side; at or above, 0.5 m (19.69 in) per side —
// measured from the widest point of the vehicle or its payload. In a two-way aisle the two vehicles
// share the middle clearance: two envelopes and three clearances. Same values as the simulation's
// rule (feature/simulation-v2, src/calc/sim/clearance.ts).

export interface ClearanceRule {
  /** Speed at which the larger clearance applies, ft/s (1.2 m/s). */
  thresholdFps: number
  /** Clearance per side below the threshold, in. */
  lowSpeedIn: number
  /** Clearance per side at or above the threshold, in. */
  fullSpeedIn: number
}

export const B56_5_RULE: ClearanceRule = { thresholdFps: 3.94, lowSpeedIn: 6, fullSpeedIn: 19.69 }

export type AisleLanes = 'one' | 'two'

export interface AisleClearance {
  /** Clearance per side (and the shared middle one in a two-way aisle), in. */
  clearanceIn: number
  /** Whether that is the full-speed clearance (the vehicle may run at or above the threshold). */
  fullSpeed: boolean
  /** The vehicle or payload, whichever is wider, in. */
  envelopeIn: number
  /** Two-way: the passing vehicle's envelope, in (the same vehicle unless another passes it). */
  passEnvelopeIn: number
  /** Total aisle width, in: envelope + 2 × clearance, or both envelopes + 3 × clearance. */
  aisleIn: number
}

/**
 * The clearance an aisle needs for a vehicle at `speedFps`, and the aisle width it makes.
 * `envelopeIn` is the wider of the vehicle and its payload; `passEnvelopeIn` the passing vehicle's
 * (two-way). `speedFps` is the faster of the two.
 */
export function aisleClearance(
  envelopeIn: number, speedFps: number, lanes: AisleLanes, passEnvelopeIn = envelopeIn, rule: ClearanceRule = B56_5_RULE,
): AisleClearance {
  const fullSpeed = speedFps >= rule.thresholdFps
  const clearanceIn = fullSpeed ? rule.fullSpeedIn : rule.lowSpeedIn
  const aisleIn = lanes === 'two' ? envelopeIn + passEnvelopeIn + 3 * clearanceIn : envelopeIn + 2 * clearanceIn
  return { clearanceIn, fullSpeed, envelopeIn, passEnvelopeIn, aisleIn }
}
