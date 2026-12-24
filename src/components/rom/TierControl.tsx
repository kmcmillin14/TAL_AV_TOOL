'use client'

import type { FleetComplexityBaseline, RomTierOverride } from '@/src/lib/romSellPriceLine'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { tierName } from '@/src/lib/romComplexityLabels'

/** The tier a pricing axis is priced at, for the WHOLE fleet — the tier is a property of the site's
 *  integration, never of the vehicle type (2026-12-10; was a per-vehicle panel). One small drop-down
 *  in the top corner of that axis's question pop-up: *Score* follows the answers; Tier 1/2/3 sets it
 *  by hand. */
export default function TierControl({ axis, baseline, override, pending, onChange }: {
  axis: GateAxis
  baseline: FleetComplexityBaseline
  override: RomTierOverride | undefined
  /** Nothing answered yet: the score names no tier. */
  pending: boolean
  onChange: (next: RomTierOverride | undefined) => void
}) {
  return (
    <label className="cx-tierctl">
      <span>Priced at</span>
      <select
        value={override?.tier ?? ''}
        onChange={e => onChange(e.target.value === '' ? undefined : { tier: Number(e.target.value) as 1 | 2 | 3 })}
      >
        <option value="">Score{!pending && ` (${tierName(baseline[axis].tier)})`}</option>
        {([1, 2, 3] as const).map(t => <option key={t} value={t}>{tierName(t)}, manual</option>)}
      </select>
    </label>
  )
}
