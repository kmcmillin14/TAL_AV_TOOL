'use client'

import { Fragment, useState } from 'react'
import NumberBox from '@/src/components/NumberBox'
import type { FleetGroup, FleetSummary } from '@/src/calc/types'
import { staticUtilization } from '@/src/calc/fleet'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { VehicleDot } from '@/src/components/step3/VehicleSelect'
import DerivTrigger from '@/src/components/step3/DerivTrigger'
import { bufferDerivation, chargingDerivation } from '@/src/lib/derivation'
import { ASSUMED_HOURS, ASSUMED_SHIFTS } from '@/src/lib/fleetModel'
import { SCHEDULE_LIMITS, TARGET_UTILIZATION_LIMITS } from '@/src/lib/validations/schemas'
import { STAGES } from './FleetTotal'
import type { EnginePatch } from './types'

/** Days/week ↔ standard operating pattern (the days dropdown maps to a pattern). */
const PATTERN_BY_DAYS: Record<number, string> = { 5: 'Mon–Fri', 6: 'Mon–Sat', 7: 'Mon–Sun' }
const DAYS = Object.keys(PATTERN_BY_DAYS).map(Number)
const steps = ({ min, max, step }: { min: number; max: number; step: number }) => Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step)
const SHIFTS = steps(SCHEDULE_LIMITS.shiftsPerDay)
const SHIFT_HOURS = steps(SCHEDULE_LIMITS.hoursPerShift)
const shiftText = (n: number) => `${n} ${n === 1 ? 'shift' : 'shifts'}`

/** Target utilization: the share of its available time a vehicle works. 90% is the standard (owner, 2026-10-09): the moves entered are
 *  already the peak, so 80% bought the same insurance twice. A stored value matching none shows as Custom. */
const UTIL_PRESETS = [[0.8, '80%'], [0.9, '90% standard'], [0.95, '95%']] as const

interface Props {
  fleet: FleetSummary
  vehicleById: Map<string, Vehicle>
  dailyOpHr: number
  /** Undefined until filled in; the fleet is then sized at the assumed figure, which the note under the boxes states. */
  shiftsPerDay: number | undefined
  hoursPerShift: number | undefined
  daysPerWeek: number
  daysChosen: boolean
  onPatch: (patch: EnginePatch) => void
}

const hours = (h: number | null) => (h == null ? '—' : `${h.toFixed(1)} h`)
const pct = (a: number) => `${Math.round(a * 100)}%`

/** One schedule figure as a dropdown, its name shown until chosen. A saved figure not on the list (7.75 h) stays, in its place. */
function Pick({ label, blank, text, options, value, onPick }: { label: string; blank: string; text: (n: number) => string; options: number[]; value: number | undefined; onPick: (n: number) => void }) {
  const all = value === undefined || options.includes(value) ? options : [...options, value].sort((a, b) => a - b)
  return (
    <select value={value ?? ''} className={value === undefined ? 'is-blank' : undefined} aria-label={label} onChange={e => onPick(Number(e.target.value))}>
      {value === undefined && <option value="">{blank}</option>}
      {all.map(n => <option key={n} value={n}>{text(n)}</option>)}
    </select>
  )
}

/**
 * Sizing's second section: the schedule and how busy vehicles should be, then, per vehicle type, what charging and
 * that target add to the vehicles the loads need. The battery figures and the sums are behind *Show the math*.
 */
export default function ShiftCoverage({ fleet, vehicleById, dailyOpHr, shiftsPerDay, hoursPerShift, daysPerWeek, daysChosen, onPatch }: Props) {
  const target = fleet.targetUtilization
  const preset = UTIL_PRESETS.find(([u]) => Math.abs(u - target) < 0.001)?.[0]
  // *Custom* turns into its box, which stays even while it holds a preset's figure.
  const [customOpen, setCustomOpen] = useState(false)
  const custom = customOpen || preset === undefined
  const [openId, setOpenId] = useState<string | null>(null)
  const filledIn = shiftsPerDay !== undefined && hoursPerShift !== undefined && daysChosen

  return (
    <>
      <div className="sc-form">
        <fieldset className="sc-field">
          <legend>Schedule</legend>
          <div className="sc-boxes">
            <Pick label="Shifts per day" blank="Shifts" text={shiftText} options={SHIFTS} value={shiftsPerDay} onPick={n => onPatch({ shiftsPerDay: n })} />
            <Pick label="Hours per shift" blank="Hours each" text={n => `${n} h each`} options={SHIFT_HOURS} value={hoursPerShift} onPick={n => onPatch({ hoursPerShift: n })} />
            <Pick label="Operating days per week" blank="Days a week" text={n => `${n} days a week`} options={DAYS} value={daysChosen ? daysPerWeek : undefined} onPick={n => onPatch({ operatingDaysPattern: PATTERN_BY_DAYS[n] })} />
          </div>
          <p className="sc-note">
            {filledIn ? `${+dailyOpHr.toFixed(2)} h of work a day, ${+(dailyOpHr * daysPerWeek).toFixed(1)} h a week.`
              : `Sized at ${shiftText(shiftsPerDay ?? ASSUMED_SHIFTS)} × ${hoursPerShift ?? ASSUMED_HOURS} h × ${daysPerWeek} days a week until filled in.`}
          </p>
        </fieldset>
        <fieldset className="sc-field">
          <legend>Target utilization</legend>
          <div className="sc-boxes is-four">
            {UTIL_PRESETS.map(([u, label]) => {
              const on = !custom && u === preset
              return (
                <button key={u} type="button" className={`seg-btn${on ? ' on' : ''}`} aria-pressed={on}
                  onClick={() => { setCustomOpen(false); onPatch({ targetUtilization: u }) }}>{label}</button>
              )
            })}
            {custom ? (
              <span className="input-with-unit sc-custom">
                <NumberBox min={TARGET_UTILIZATION_LIMITS.min * 100} max={TARGET_UTILIZATION_LIMITS.max * 100} step={1} decimals={0} value={Math.round(target * 100)} autoFocus={customOpen}
                  onValue={n => onPatch({ targetUtilization: Math.round(n) / 100 })} aria-label="Custom target utilization percentage" />
                <span className="unit">%</span>
              </span>
            ) : <button type="button" className="seg-btn" onClick={() => setCustomOpen(true)}>Custom</button>}
          </div>
          <p className="sc-note">The share of their available time vehicles spend working. The rest is room to spare.</p>
        </fieldset>
      </div>

      {fleet.groups.length > 0 && (
        <table className="sc-table">
          <thead>
            <tr>
              <th>Vehicle</th>
              <th className="num">{STAGES.base.label}</th>
              <th className="num" title="Share of the working day a vehicle isn’t charging.">Time available</th>
              <th className="num">{STAGES.charging.label}</th>
              <th className="num">{STAGES.spare.label}</th>
              <th className="num">Vehicles</th>
              <th aria-label="Math" />
            </tr>
          </thead>
          <tbody>
            {fleet.groups.map(g => {
              const veh = vehicleById.get(g.vehicleId)
              const open = openId === g.vehicleId
              const a = g.charging.availability
              return (
                <Fragment key={g.vehicleId}>
                  <tr className={open ? 'is-open' : undefined}>
                    <td>
                      <span className="sc-veh">
                        <VehicleDot vehicle={veh} />{veh?.name ?? g.vehicleId}
                        {g.charging.provisional && <span className="ct-provisional" title="The battery sheet had no power draw or charge rate, so both are worked back from the estimated runtime and charge time.">Estimated battery data</span>}
                      </span>
                    </td>
                    <td className="num" data-label={STAGES.base.label}>{g.baseFleet}</td>
                    <td className="num" data-label="Time available" title={g.charging.reason}>{a == null ? '—' : `${pct(a)} of ${+dailyOpHr.toFixed(2)} h`}</td>
                    <td className="num" data-label={STAGES.charging.label}>+{g.chargingDelta}</td>
                    <td className="num" data-label={STAGES.spare.label}>+{g.utilizationDelta}</td>
                    <td className="num sc-sold" data-label="Vehicles">{g.fleetSold}</td>
                    <td className="num">
                      <button type="button" className="inv-link" aria-expanded={open} onClick={() => setOpenId(open ? null : g.vehicleId)}>
                        {open ? 'Hide the math' : 'Show the math'}
                      </button>
                    </td>
                  </tr>
                  {open && <tr className="sc-math-row"><td colSpan={7}><MathStrip g={g} veh={veh} target={target} dailyOpHr={dailyOpHr} /></td></tr>}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      )}
    </>
  )
}

/** The battery's two times and the two sums, each sum with its full worked panel. */
function MathStrip({ g, veh, target, dailyOpHr }: { g: FleetGroup; veh: Vehicle | undefined; target: number; dailyOpHr: number }) {
  const c = g.charging
  const a = c.availability ?? 1
  return (
    <dl className="sc-math">
      <div><dt>Runs on a charge</dt><dd>{hours(c.runHr)}</dd></div>
      <div><dt>Full recharge</dt><dd>{hours(c.chargeHr)}</dd></div>
      <div>
        <dt>{STAGES.charging.label}</dt>
        <dd>{g.groupRaw.toFixed(2)} ÷ {pct(a)} = {(g.groupRaw / a).toFixed(2)}, so {g.fleetWithCharging}
          {veh && <DerivTrigger derivation={() => chargingDerivation(g, veh, { dailyOpHr })} route={veh.name} disabled={!c.sustainable} label="Every step for charging" />}</dd>
      </div>
      <div>
        <dt>{STAGES.spare.label}</dt>
        <dd>{(g.groupRaw / a).toFixed(2)} ÷ {pct(target)} = {g.demand.toFixed(2)}, so {g.fleetSold}
          <DerivTrigger derivation={() => bufferDerivation(g, target)} route={veh?.name} label="Every step for the fleet" /></dd>
      </div>
      <div><dt>Busy with this fleet</dt><dd>{pct(staticUtilization(g))} of available time</dd></div>
    </dl>
  )
}
