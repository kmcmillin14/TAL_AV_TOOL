'use client'

import { useState } from 'react'
import Icon from '@/src/design-system/components/Icon'
import type { FleetComplexityBaseline, RomSellPriceLine, RomSellPriceOverride } from '@/src/lib/romSellPriceLine'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { tierName } from '@/src/lib/romComplexityLabels'

/** The override fields and the resolved result for each axis — one table, so the two axes can't drift. */
const AXIS_FIELDS = {
  integration: { tier: 'integrationTierOverride', reason: 'integrationOverrideReason', result: 'integrationResult', name: 'professional services' },
  software: { tier: 'softwareTierOverride', reason: 'softwareOverrideReason', result: 'softwareResult', name: 'software' },
} as const

const AXES: GateAxis[] = ['integration', 'software']

/** A vehicle priced at a different tier from the fleet score — by its own floor or an engineer's override. */
function divergence(l: RomSellPriceLine, baseline: FleetComplexityBaseline, axis: GateAxis): string | null {
  const r = l[AXIS_FIELDS[axis].result]
  if (r.tier === baseline[axis].tier) return null
  return `${AXIS_FIELDS[axis].name} priced ${tierName(r.tier)}${r.flooredBy ? ' (this vehicle’s minimum)' : ' (overridden)'}`
}

/** Names any vehicle priced at a different tier from the fleet score. It sits above the investment
 *  summary because it explains the price; nothing renders when every vehicle follows the fleet. */
export default function TierDivergedNote({ baseline, lines }: { baseline: FleetComplexityBaseline; lines: RomSellPriceLine[] }) {
  const notes = lines.flatMap(l => {
    const parts = AXES.map(a => divergence(l, baseline, a)).filter((p): p is string => p !== null)
    return parts.length ? [`${l.vehicleName} — ${parts.join(', and ')}.`] : []
  })
  if (notes.length === 0) return null
  return <p className="inv-diverged">{notes.join(' ')}</p>
}

/** Per-vehicle tier overrides for one axis — the authority to say the score is wrong for a particular
 *  chassis. Folded behind *Manually adjust tier* inside that bucket's question pop-up (2026-12-10). */
export function TierAdjust({ axis, baseline, lines, overrides, onOverride }: {
  axis: GateAxis
  baseline: FleetComplexityBaseline
  lines: RomSellPriceLine[]
  overrides: Record<string, RomSellPriceOverride | undefined>
  onOverride: (vehicleId: string, patch: Partial<RomSellPriceOverride>) => void
}) {
  const f = AXIS_FIELDS[axis]
  const overridden = lines.some(l => overrides[l.vehicleId]?.[f.tier] !== undefined)
  const [open, setOpen] = useState(overridden)

  return (
    <div className="cx-adjust">
      <button type="button" className="inv-link" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Icon name={open ? 'chevronD' : 'chevron'} size={14} />
        Manually adjust tier
      </button>
      {open && (
        <div className="rom-cx-adjust">
          {lines.map(l => {
            const ov = overrides[l.vehicleId]
            const value = ov?.[f.tier]
            return (
              <div key={l.vehicleId} className="rom-cx-adjust-row">
                <span className="rom-cx-adjust-veh">{l.vehicleName}</span>
                <div className="rom-cx-adjust-axis">
                  <select
                    aria-label={`${l.vehicleName} tier`}
                    value={value ?? ''}
                    onChange={e => onOverride(l.vehicleId, {
                      [f.tier]: e.target.value === '' ? undefined : (Number(e.target.value) as 1 | 2 | 3),
                    })}
                  >
                    <option value="">Use fleet score ({tierName(baseline[axis].tier)})</option>
                    {([1, 2, 3] as const).map(t => <option key={t} value={t}>{tierName(t)}</option>)}
                  </select>
                  {value !== undefined && (
                    <input
                      type="text"
                      className="rom-cx-adjust-reason"
                      placeholder="Why this tier?"
                      aria-label={`Why ${l.vehicleName} is ${tierName(value)}`}
                      defaultValue={ov?.[f.reason] ?? ''}
                      onBlur={e => onOverride(l.vehicleId, { [f.reason]: e.target.value })}
                    />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
