// src/lib/romComplexityLabels.ts — plain-English tier names. Question and option labels live in
// content/pricing/complexity-questions.json with the points.
/** Display name for a complexity tier — "Tier 1", "Tier 2", "Tier 3" (owner decision 2026-12-10;
 *  was Straightforward / Standard / Complex). */
const TIER_NAMES: Record<1 | 2 | 3, string> = {
  1: 'Tier 1',
  2: 'Tier 2',
  3: 'Tier 3',
}
export function tierName(tier: 1 | 2 | 3): string {
  return TIER_NAMES[tier]
}
