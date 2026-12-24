'use client'

import NumberBox from '@/src/components/NumberBox'
import type { FleetGroup, Flow } from '@/src/calc/types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { VehicleDot } from '@/src/components/step3/VehicleSelect'
import DerivTrigger from '@/src/components/step3/DerivTrigger'
import { chargingDerivation } from '@/src/lib/derivation'
import { ASSUMED_HOURS, ASSUMED_SHIFTS } from '@/src/lib/fleetModel'
import type { EnginePatch } from './types'

/** Days/week ↔ standard operating pattern (the inline days box maps to a pattern). */
const PATTERN_BY_DAYS: Record<number, string> = { 5: 'Mon–Fri', 6: 'Mon–Sat', 7: 'Mon–Sun' }

interface Props {
  flows: Flow[]
  vehicleById: Map<string, Vehicle>
  groupByVehicle: Map<string, FleetGroup>
  dailyOpHr: number
  /** Undefined until filled in; the fleet is then sized at the assumed figure, which the note under the row states. */
  shiftsPerDay: number | undefined
  hoursPerShift: number | undefined
  daysPerWeek: number
  daysChosen: boolean
  onPatch: (patch: EnginePatch) => void
}

const fmtH = (h: number | null | undefined) => (h == null ? '—' : `${h.toFixed(1)} h`)
const fmtPct = (a: number | null | undefined) => (a == null ? '—' : `${Math.round(a * 100)}%`)

/**
 * Charging stage of the pipeline — ONE row per vehicle POOL (not per flow):
 * charging is a pool property (battery profile + extra vehicles to cover
 * recharge downtime), computed once per vehicle type, so it must render once
 * per type — not repeated on every flow. Schedule (shifts/hours) and the
 * operating-days pattern are editable here; everything else is read-only.
 */
export default function ChargingPipeline({
  flows, vehicleById, groupByVehicle,
  dailyOpHr, shiftsPerDay, hoursPerShift, daysPerWeek, daysChosen, onPatch,
}: Props) {
  // Distinct vehicle pools in first-assignment order (one charging row each).
  const poolIds = [...new Set(flows.filter(f => f.vehicleId).map(f => f.vehicleId!))]
  const flowCountFor = (vid: string) => flows.filter(f => f.vehicleId === vid).length

  const plural = (n: number | undefined) => n === 1 ? 'shift' : 'shifts'
  const shifts = shiftsPerDay ?? ASSUMED_SHIFTS
  const filledIn = shiftsPerDay !== undefined && hoursPerShift !== undefined

  return (
    <div className="engine-panel pipeline-wrap">
      <div className="engine-row">
        <div className="engine-context mono">
          Schedule:{' '}
          <NumberBox
            className="engine-inline-num mono"
            min={1} max={3} decimals={0}
            value={shiftsPerDay}
            onValue={n => onPatch({ shiftsPerDay: Math.round(n) })}
            aria-label="Shifts per day"
          />
          {' '}{plural(shiftsPerDay)} ×{' '}
          <NumberBox
            className="engine-inline-num mono"
            min={4} max={12} step={0.5} decimals={2}
            value={hoursPerShift}
            onValue={n => onPatch({ hoursPerShift: n })}
            aria-label="Hours per shift"
          />
          {' '}h = <strong>{filledIn ? `${dailyOpHr} h` : '—'}</strong> ×{' '}
          <select
            className="engine-inline-num mono"
            value={daysChosen ? String(daysPerWeek) : ''}
            onChange={e => {
              const pat = PATTERN_BY_DAYS[Number(e.target.value)]
              if (pat) onPatch({ operatingDaysPattern: pat })
            }}
            aria-label="Operating days per week"
          >
            {!daysChosen && <option value="">—</option>}
            {!PATTERN_BY_DAYS[daysPerWeek] && <option value={String(daysPerWeek)}>{daysPerWeek}</option>}
            <option value="5">5</option>
            <option value="6">6</option>
            <option value="7">7</option>
          </select>
          {' '}days / week
        </div>
      </div>
      {!(filledIn && daysChosen) && (
        <div className="fs-empty">
          Until this is filled in, the fleet is sized at {shifts} {plural(shifts)} × {hoursPerShift ?? ASSUMED_HOURS} h × {daysPerWeek} days a week.
        </div>
      )}

      {poolIds.length === 0 ? (
        <div className="fs-empty">Assign vehicles to material flows to model charging.</div>
      ) : (
        <table className="charge-table">
          <thead>
            <tr>
              <th>Vehicle pool</th>
              <th className="num">Demand</th>
              <th className="num">Runtime</th>
              <th className="num">Recharge</th>
              <th className="num">Duty ratio</th>
              <th className="num">Availability</th>
              <th className="num">Charging</th>
              <th className="pl-math-col" aria-label="Fleet math"></th>
            </tr>
          </thead>
          <tbody>
            {poolIds.map(vid => {
              const g = groupByVehicle.get(vid)
              const c = g?.charging
              const veh = vehicleById.get(vid)
              const delta = g?.chargingDelta ?? 0
              const n = flowCountFor(vid)
              return (
                <tr key={vid}>
                  <td>
                    <span className="ct-veh">
                      <VehicleDot vehicle={veh} size="sm" />
                      {veh?.name ?? vid}
                      <span className="pl-route mono">{n} flow{n === 1 ? '' : 's'}</span>
                      {c?.provisional && (
                        <span className="ct-provisional" title="Average draw and charge input were blank on the battery sheet — these are back-derived from this platform's estimated runtime and charge time, not measured.">PROVISIONAL</span>
                      )}
                    </span>
                  </td>
                  <td className="num mono" data-label="Demand">{g == null ? '—' : g.groupRaw.toFixed(2)}</td>
                  <td className="num mono" data-label="Runtime">{fmtH(c?.runHr)}</td>
                  <td className="num mono" data-label="Recharge">{fmtH(c?.chargeHr)}</td>
                  <td className="num mono" data-label="Duty ratio" title="charge input ÷ (charge input + draw) — the platform's own signature, and what availability becomes at 24/7. Battery capacity cancels out of it.">{fmtPct(c?.dutyRatio)}</td>
                  <td className="num mono" data-label="Availability" title="Share of THIS project's staffed window a vehicle can work — the duty ratio plus the overnight charge credit.">{fmtPct(c?.availability)}</td>
                  <td className="num" data-label="Charging">
                    <span className={`ct-delta ct-delta-${delta > 0 ? 'warn' : 'good'}`} title={c?.reason}>
                      {delta > 0 ? `+${delta}` : '+0'}
                    </span>
                  </td>
                  <td className="pl-math-cell" data-label="Fleet math">
                    {g && veh && (
                      <DerivTrigger
                        derivation={() => chargingDerivation(g, veh, { dailyOpHr })}
                        route={veh.name}
                        disabled={!c?.sustainable}
                      />
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
