'use client'

import { useState } from 'react'
import type { FleetComplexityBaseline, RomSellPriceLine, RomSellPriceOverride } from '@/src/lib/romSellPriceLine'
import { tierName } from '@/src/lib/romComplexityLabels'

interface Props {
  baseline: FleetComplexityBaseline
  lines: RomSellPriceLine[]
  overrides: Record<string, RomSellPriceOverride | undefined>
  onOverride: (vehicleId: string, patch: Partial<RomSellPriceOverride>) => void
}

/** Per-vehicle tier overrides — the authority to say the score is wrong for a
 *  particular chassis. One link above the investment summary (was the
 *  *Adjustments* section until 2026-12-10); the complexity scoring itself sits
 *  with the bucket it multiplies.
 *
 *  A vehicle only diverges from the fleet baseline when its own floor raises it
 *  or an engineer overrides it; those cases are called out by name. */
export default function RomPriceDrivers({ baseline, lines, overrides, onOverride }: Props) {
  const [openAdjust, setOpenAdjust] = useState(false)

  const diverged = lines.filter(
    l => l.integrationResult.tier !== baseline.integration.tier
      || l.softwareResult.tier !== baseline.software.tier
  )

  return (
    <div className="inv-adjust">
      <button
        type="button"
        className="inv-link"
        onClick={() => setOpenAdjust(o => !o)}
        aria-expanded={openAdjust}
      >
        {openAdjust ? 'Done adjusting tiers' : 'Adjust a vehicle\u2019s tier'}
      </button>

      {diverged.length > 0 && (
        <p className="inv-diverged">
          {diverged.map(l => {
            const parts: string[] = []
            if (l.integrationResult.tier !== baseline.integration.tier) {
              parts.push(`professional services priced ${tierName(l.integrationResult.tier)}${l.integrationResult.flooredBy ? ' (this vehicle’s minimum)' : ' (overridden)'}`)
            }
            if (l.softwareResult.tier !== baseline.software.tier) {
              parts.push(`software priced ${tierName(l.softwareResult.tier)}${l.softwareResult.flooredBy ? ' (this vehicle’s minimum)' : ' (overridden)'}`)
            }
            return `${l.vehicleName} — ${parts.join(', and ')}.`
          }).join(' ')}
        </p>
      )}

      {openAdjust && (
        <div className="rom-cx-adjust">
          {lines.map(l => {
            const ov = overrides[l.vehicleId]
            return (
              <div key={l.vehicleId} className="rom-cx-adjust-row">
                <span className="rom-cx-adjust-veh">{l.vehicleName}</span>
                <div className="rom-cx-adjust-axis">
                  <label>
                    Professional services
                    <select
                      value={ov?.integrationTierOverride ?? ''}
                      onChange={e => onOverride(l.vehicleId, {
                        integrationTierOverride: e.target.value === '' ? undefined : (Number(e.target.value) as 1 | 2 | 3),
                      })}
                    >
                      <option value="">Use fleet score ({tierName(baseline.integration.tier)})</option>
                      <option value={1}>{tierName(1)}</option>
                      <option value={2}>{tierName(2)}</option>
                      <option value={3}>{tierName(3)}</option>
                    </select>
                  </label>
                  {ov?.integrationTierOverride !== undefined && (
                    <input
                      type="text"
                      className="rom-cx-adjust-reason"
                      placeholder="Why this tier?"
                      defaultValue={ov?.integrationOverrideReason ?? ''}
                      onBlur={e => onOverride(l.vehicleId, { integrationOverrideReason: e.target.value })}
                    />
                  )}
                </div>
                <div className="rom-cx-adjust-axis">
                  <label>
                    Software
                    <select
                      value={ov?.softwareTierOverride ?? ''}
                      onChange={e => onOverride(l.vehicleId, {
                        softwareTierOverride: e.target.value === '' ? undefined : (Number(e.target.value) as 1 | 2 | 3),
                      })}
                    >
                      <option value="">Use fleet score ({tierName(baseline.software.tier)})</option>
                      <option value={1}>{tierName(1)}</option>
                      <option value={2}>{tierName(2)}</option>
                      <option value={3}>{tierName(3)}</option>
                    </select>
                  </label>
                  {ov?.softwareTierOverride !== undefined && (
                    <input
                      type="text"
                      className="rom-cx-adjust-reason"
                      placeholder="Why this tier?"
                      defaultValue={ov?.softwareOverrideReason ?? ''}
                      onBlur={e => onOverride(l.vehicleId, { softwareOverrideReason: e.target.value })}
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
