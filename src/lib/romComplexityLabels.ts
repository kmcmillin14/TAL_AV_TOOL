// src/lib/romComplexityLabels.ts — plain-English tier names. Question and option labels live in
// content/pricing/complexity-questions.json with the points.
/** Plain-English name for a complexity tier — what an engineer or a customer
 *  reads instead of "Tier 2". The numeral stays available alongside it
 *  ("Standard · 2 of 3") for anyone who thinks in tiers. */
const TIER_NAMES: Record<1 | 2 | 3, string> = {
  1: 'Straightforward',
  2: 'Standard',
  3: 'Complex',
}
export function tierName(tier: 1 | 2 | 3): string {
  return TIER_NAMES[tier]
}
