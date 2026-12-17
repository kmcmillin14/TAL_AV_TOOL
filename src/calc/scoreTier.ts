// src/calc/scoreTier.ts — generic tier scorer shared by Integration and Software
// complexity scoring. One mechanism (sum points → threshold → tier), two instances
// (integrationScoring / softwareScoring point tables). The tier is a property of the
// site and its integration, never of the vehicle type (2026-12-10: vehicle floors removed).
// PURE. No React, no fetch, no localStorage, no fs.

export interface TierPointTable {
  points: Record<string, number>
  /** `review`: at or above it the score is flagged for engineering review (not priced differently). */
  thresholds: { tier2: number; tier3: number; review?: number }
}

export interface TierResult {
  score: number
  tier: 1 | 2 | 3
  reasons: Array<{ label: string; points: number }>
  notTriggered: string[]
  /** The score reached the review line — TAL engineering reviews before a price is given. */
  needsReview: boolean
}

/**
 * Sums points for every triggered key against `table.points` and derives a tier from
 * `table.thresholds`. Callers pre-resolve banded/counted inputs into single boolean keys
 * (see src/calc/complexityInputs.ts) — a key present and `true` counts once; `false`/absent doesn't.
 */
export function scoreTier(
  triggered: Record<string, boolean>,
  table: TierPointTable
): TierResult {
  const reasons: Array<{ label: string; points: number }> = []
  const notTriggered: string[] = []
  let score = 0

  for (const key of Object.keys(table.points)) {
    if (triggered[key]) {
      const points = table.points[key]
      score += points
      reasons.push({ label: key, points })
    } else {
      notTriggered.push(key)
    }
  }

  const tier: 1 | 2 | 3 =
    score >= table.thresholds.tier3 ? 3 : score >= table.thresholds.tier2 ? 2 : 1

  const needsReview = table.thresholds.review != null && score >= table.thresholds.review

  return { score, tier, reasons, notTriggered, needsReview }
}
