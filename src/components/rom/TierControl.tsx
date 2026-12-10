'use client'

import type { FleetComplexityBaseline, RomTierOverride } from '@/src/lib/romSellPriceLine'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { tierName } from '@/src/lib/romComplexityLabels'

/** The tier a pricing axis is priced at, for the WHOLE fleet — the tier is a property of the site's
 *  integration, never of the vehicle type (2026-12-10; was a per-vehicle panel). Sits in the top
 *  corner of that axis's question pop-up: *Score* follows the answers; Tier 1/2/3 sets it by hand,
 *  with a reason. */
export default function TierControl({ axis, baseline, override, onChange }: {
  axis: GateAxis
  baseline: FleetComplexityBaseline
  override: RomTierOverride | undefined
  onChange: (next: RomTierOverride | undefined) => void
}) {
  return (
    <div className="cx-tierctl">
      <label>
        <span>Priced at</span>
        <select
          value={override?.tier ?? ''}
          onChange={e => onChange(e.target.value === ''
            ? undefined
            : { tier: Number(e.target.value) as 1 | 2 | 3, reason: override?.reason })}
        >
          <option value="">Score ({tierName(baseline[axis].tier)})</option>
          {([1, 2, 3] as const).map(t => <option key={t} value={t}>{tierName(t)}, set manually</option>)}
        </select>
      </label>
      {override && (
        <input
          type="text"
          className="cx-tierctl-reason"
          placeholder="Why this tier?"
          aria-label="Why this tier?"
          defaultValue={override.reason ?? ''}
          onBlur={e => onChange({ ...override, reason: e.target.value || undefined })}
        />
      )}
    </div>
  )
}
