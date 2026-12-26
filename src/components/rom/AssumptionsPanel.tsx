'use client'

import type { StoredProject } from '@/src/lib/storage'
import { ASSUMED_SHIFTS } from '@/src/lib/fleetModel'
import { DRIVE_UP_SEC, PULL_AWAY_SEC, TRAFFIC_FACTORS } from '@/src/calc/types'
import { defaultOperatingDaysPerYear } from '@/src/calc/romAnalytics'

interface Props {
  project: StoredProject
  /** One group: Operations sits with the fleet (Sizing's Operations section), Economics with the ROI slides (06 Presentation). */
  only: 'Operations' | 'Economics'
  /** Saves an edited economic input. Maintenance and service life are edited here (2026-11-18): the
   *  scenario drivers that used to set them are gone. */
  onPatch?: (patch: Partial<StoredProject>) => void
}

/** An economic input edited in place: stored value = shown value × `scale`. */
interface Edit {
  key: 'annualMaintenancePctOfCapex' | 'serviceLifeYears' | 'operatorsPerShift' | 'fullyBurdenedRateUsdPerYear' | 'operatingDaysPerYear'
  shown: number; scale: number; min: number; max: number; suffix: string; step?: number
  /** Saved with the edit — e.g. clearing the legacy operator override so the edited answer drives the math. */
  also?: Partial<StoredProject>
}

interface Row { label: string; value: string; why: string; isDefault: boolean; edit?: Edit }

/** Auditable assumptions behind the numbers — grouped, with a why per row and a
 *  flag on the ones still using an app default (so it's clear what to verify). */
export default function AssumptionsPanel({ project: p, only, onPatch }: Props) {
  const days = p.operatingDaysPerYear
    ?? defaultOperatingDaysPerYear(p.operatingDaysPattern, p.operatingDaysCustom)

  const shifts = p.shiftsPerDay ?? ASSUMED_SHIFTS
  const operators = p.numberOfOperators || ((p.operatorsPerShift ?? 0) * shifts)

  const groups: Array<{ title: string; rows: Row[] }> = [
    {
      title: 'Operations',
      rows: [
        { label: 'Usable depth of discharge', value: '80%', why: 'Battery sized to 80% DoD for cycle life.', isDefault: true },
        { label: 'Traffic', value: (['clear', 'shared', 'busy'] as const).map(t => `${t[0].toUpperCase()}${t.slice(1)} ${Math.round(TRAFFIC_FACTORS[t] * 100)}%`).join(' · '), why: 'Share of the traffic-free average speed left in traffic. The average itself comes from the distance, the turns and the vehicle.', isDefault: true },
        { label: 'Every stop', value: `${DRIVE_UP_SEC} s drive up + ${PULL_AWAY_SEC} s pull away`, why: 'Added to the time to take or set the load, for every vehicle.', isDefault: true },
        { label: 'Availability', value: 'min(1, [z·R + (H−z·R)·d] / H)', why: 'Per platform, from physical spec: usable kWh = V × Ah × usable%; R = usable ÷ average draw; d = charge input ÷ (charge input + draw) — the duty ratio, which capacity CANCELS out of; z = how much of a full charge the off-shift refills. A vehicle works off its overnight charge, then settles into its duty ratio. At 24 h there is no off-shift and availability equals the duty ratio exactly.', isDefault: true },
        { label: 'Charging', value: 'Staggered across the fleet', why: 'Vehicles are sent to charge before they run flat, so the fleet never queues for chargers at once. Availability is therefore the average over the staffed window. Left to run in lockstep the figure would be the bare duty ratio — 11–16% more vehicles.', isDefault: true },
        { label: 'Chargers', value: 'One per vehicle', why: 'Dock contention is not modelled at this stage: every vehicle is assumed to have a charger when it needs one. This is what makes staggered charging achievable.', isDefault: true },
        { label: 'Operator breaks', value: 'Fleet keeps working', why: 'Breaks are recorded for the proposal but do not shorten the staffed window or credit charging time — the fleet runs through them.', isDefault: true },
        { label: 'Target utilization', value: `${Math.round((p.targetUtilization ?? 0.90) * 100)}%`, why: 'Share of AVAILABLE working time the fleet runs at — not of the clock. Charging downtime is counted separately and is not usable slack: a vehicle on a charger cannot answer a demand spike. Default 90% because the throughput entered is PEAK, so the fleet already carries a spike allowance.', isDefault: p.targetUtilization == null },
      ],
    },
    {
      title: 'Economics',
      rows: [
        // Edits Step 1's operators per shift — one fact, one field.
        { label: 'Operators displaced', value: String(operators), why: `Operators per shift × ${shifts} shift${shifts === 1 ? '' : 's'} = ${operators} replaced.`, isDefault: !p.numberOfOperators && !p.operatorsPerShift,
          edit: { key: 'operatorsPerShift', shown: p.operatorsPerShift ?? 0, scale: 1, min: 0, max: 200, suffix: 'per shift', also: { numberOfOperators: undefined } } },
        { label: 'Fully-burdened operator', value: `$${(p.fullyBurdenedRateUsdPerYear ?? 65000).toLocaleString()}/yr`, why: 'All-in annual cost (wage + benefits + overhead).', isDefault: p.fullyBurdenedRateUsdPerYear == null,
          edit: { key: 'fullyBurdenedRateUsdPerYear', shown: p.fullyBurdenedRateUsdPerYear ?? 65000, scale: 1, min: 0, max: 1000000, step: 1000, suffix: '$ / yr' } },
        { label: 'Operating days / year', value: p.operatingDaysPattern && p.operatingDaysPerYear == null ? `${days} (from ${p.operatingDaysPattern})` : String(days), why: 'Annualizes the labor offset.', isDefault: p.operatingDaysPerYear == null,
          edit: { key: 'operatingDaysPerYear', shown: days, scale: 1, min: 1, max: 366, suffix: 'days' } },
        { label: 'Maintenance', value: `${Math.round((p.annualMaintenancePctOfCapex ?? 0.08) * 100)}%/yr of CAPEX`, why: 'Annual upkeep as a share of CAPEX.', isDefault: p.annualMaintenancePctOfCapex == null,
          edit: { key: 'annualMaintenancePctOfCapex', shown: Math.round((p.annualMaintenancePctOfCapex ?? 0.08) * 100), scale: 0.01, min: 0, max: 50, suffix: '% / yr of CAPEX' } },
        { label: 'Service life', value: `${p.serviceLifeYears ?? 10} yr`, why: 'Equipment lifetime for TCO / payback.', isDefault: p.serviceLifeYears == null,
          edit: { key: 'serviceLifeYears', shown: p.serviceLifeYears ?? 10, scale: 1, min: 1, max: 20, suffix: 'yr' } },
      ],
    },
  ]

  return (
    <div className="rv-assume2">
      {groups.filter(g => g.title === only).map(g => (
        <div key={g.title} className="rv-assume2-group">
          <div className="rv-assume2-head">{g.title}</div>
          <dl className="rv-assume2-list">
            {g.rows.map(r => (
              <div key={r.label} className="rv-assume2-row" title={r.why}>
                <dt>
                  {r.label}
                  {r.isDefault && <span className="rv-assume2-tag">default</span>}
                </dt>
                {r.edit && onPatch ? (
                  <dd className="unit-input rv-assume2-edit">
                    <input
                      key={r.edit.shown} type="number" className="mono" aria-label={r.label}
                      defaultValue={r.edit.shown} min={r.edit.min} max={r.edit.max} step={r.edit.step ?? 1}
                      onBlur={e => {
                        // Whole numbers, clamped; an empty box returns to the default. The box then shows
                        // what was kept, so it never disagrees with the figures it drives.
                        const ed = r.edit!, raw = e.target.value.trim(), v = Math.round(Number(raw))
                        if (raw === '') { onPatch({ [ed.key]: undefined, ...ed.also }); return }
                        const next = Number.isFinite(v) ? Math.min(ed.max, Math.max(ed.min, v)) : ed.shown
                        e.target.value = String(next)
                        if (next !== ed.shown) onPatch({ [ed.key]: next * ed.scale, ...ed.also })
                      }}
                      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
                    />
                    <span>{r.edit.suffix}</span>
                  </dd>
                ) : <dd className="mono">{r.value}</dd>}
                <p className="rv-assume2-why">{r.why}</p>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  )
}
