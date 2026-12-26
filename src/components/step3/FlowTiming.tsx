'use client'

import { useId, useRef, useState, type ReactNode } from 'react'
import { attachmentName, averageSpeed, liftSeconds, methodIndex, needsLiftHeight, stopTimes } from '@/src/calc/flowMetrics'
import { DRIVE_UP_SEC, PULL_AWAY_SEC, TURN_LABELS, TYPICAL_ROUTE_FT, type Flow, type Traffic, type Turns } from '@/src/calc/types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { FLOW_LIMITS, MAX_LIFT_FT, MAX_TRANSFER_SEC } from '@/src/lib/validations/schemas'
import NumberBox from '@/src/components/NumberBox'
import Seg from '@/src/components/Seg'
import { fmtSpeed, lengthFromDisplay, lengthToDisplay, units, type UnitSystem } from '@/src/lib/utils/units'
import { useDialog } from '@/src/lib/useDialog'
import FloatingPanel from './FloatingPanel'

interface TimingProps {
  flow: Flow
  vehicle: Vehicle
  unitSystem: UnitSystem
  siteTraffic: Traffic
  onChange: (next: Flow) => void
}

export const TRAFFIC_OPTIONS: Array<[Traffic, string]> = [['clear', 'Clear'], ['shared', 'Shared'], ['busy', 'Busy']]
const TURN_OPTIONS = Object.entries(TURN_LABELS) as Array<[Turns, string]>

/** A flow moved to another vehicle or attachment: times and a speed typed for the one before go. */
export const onVehicle = (flow: Flow, vehicleId?: string): Flow =>
  ({ ...flow, vehicleId, transferMethodIdx: vehicleId ? 0 : undefined, loadSec: undefined, unloadSec: undefined, avgSpeedFps: undefined })
const onAttachment = (flow: Flow, idx: number): Flow => ({ ...flow, transferMethodIdx: idx, loadSec: undefined, unloadSec: undefined })

function transferOf({ flow, vehicle }: Pick<TimingProps, 'flow' | 'vehicle'>) {
  const idx = methodIndex(vehicle, flow.transferMethodIdx)
  const method = vehicle.transferMethods[idx]
  const stops = stopTimes(flow, method), liftSec = liftSeconds(flow.liftHeightFt, method, vehicle.calc.liftSpeedFps)
  return { idx, method, stops, liftSec, totalSec: stops.pickSec + stops.dropSec + liftSec, needsHeight: needsLiftHeight(flow, method) }
}

/** The Transfer cell in words: what it lifts to, else the attachment, and the seconds each trip. */
export function TransferSummary({ flow, vehicle, unitSystem }: Pick<TimingProps, 'flow' | 'vehicle' | 'unitSystem'>) {
  const { method, liftSec, totalSec, needsHeight } = transferOf({ flow, vehicle })
  if (needsHeight) return <>{attachmentName(method)}, <span className="tm-add">add height</span></>
  return <>{liftSec > 0 ? `Lift to ${+lengthToDisplay(flow.liftHeightFt, unitSystem).toFixed(1)} ${units.distance.label(unitSystem)}` : attachmentName(method)}, {Math.round(totalSec)} s</>
}

/** The speed to show: the flow's own, or an estimate over a typical route while its distance is missing. */
function shownSpeed({ flow, vehicle, siteTraffic }: Pick<TimingProps, 'flow' | 'vehicle' | 'siteTraffic'>) {
  const own = averageSpeed(flow, vehicle.calc, siteTraffic)
  return { speed: own ?? averageSpeed({ ...flow, distanceFt: TYPICAL_ROUTE_FT }, vehicle.calc, siteTraffic), estimated: !own }
}

/** The Avg. Speed cell: the speed itself, *about* while the flow has no distance. */
export function SpeedSummary({ unitSystem, ...rest }: Omit<TimingProps, 'onChange'>) {
  const { speed, estimated } = shownSpeed(rest)
  return <>{estimated && speed && <span className="tm-about">about </span>}{fmtSpeed(speed?.loaded, unitSystem, 1)}</>
}

function Choice<T extends string>({ label, note, options, value, onPick }: { label: string; note?: ReactNode; options: Array<[T, string]>; value?: T; onPick: (v: T) => void }) {
  return (
    <fieldset className="tm-choice">
      <legend>{label}{note}</legend>
      <Seg opts={options} value={value} onPick={onPick} />
    </fieldset>
  )
}

/** Both stops of a trip, side by side, then the lift. Driving up and pulling away are the same for every vehicle, so
 *  they are only shown; the load's own time follows the vehicle and its attachment until typed over. */
export function TransferFields({ flow, vehicle, unitSystem, onChange }: TimingProps) {
  const { idx, method, stops, liftSec, totalSec, needsHeight } = transferOf({ flow, vehicle })
  const fromLayout = flow.distanceSource === 'layout'
  const seconds = (key: 'loadSec' | 'unloadSec' | 'pickWaitSec' | 'dropWaitSec', label: string, blank?: number) => (
    <span className="tm-box">
      <NumberBox value={stops[key]} min={0} max={MAX_TRANSFER_SEC} blank={blank} aria-label={label}
        onValue={n => onChange({ ...flow, [key]: n })} /> s
    </span>
  )
  const typed = flow.loadSec !== undefined || flow.unloadSec !== undefined
  return (
    <div className="tm">
      {vehicle.transferMethods.length > 1 && (
        <Choice label="Attachment" value={String(idx)} options={vehicle.transferMethods.map((m, i) => [String(i), attachmentName(m)])}
          onPick={i => { if (Number(i) !== idx) onChange(onAttachment(flow, Number(i))) }} />
      )}
      <table className="tm-stops">
        <thead><tr><th /><th>Pick up</th><th>Drop off</th></tr></thead>
        <tbody>
          <tr><th>Drive up</th><td>{DRIVE_UP_SEC} s</td><td>{DRIVE_UP_SEC} s</td></tr>
          <tr><th>Take or set the load</th><td>{seconds('loadSec', 'Seconds to take the load')}</td><td>{seconds('unloadSec', 'Seconds to set the load')}</td></tr>
          <tr><th>Pull away</th><td>{PULL_AWAY_SEC} s</td><td>{PULL_AWAY_SEC} s</td></tr>
          <tr><th>Additional waiting time</th><td>{seconds('pickWaitSec', 'Additional waiting at pick up, seconds')}</td><td>{seconds('dropWaitSec', 'Additional waiting at drop off, seconds')}</td></tr>
          {method.lifts && (
            <tr className="tm-lift">
              <th>
                <span className={`tm-box${needsHeight ? ' needs' : ''}`}>
                  Lift to
                  <NumberBox value={lengthToDisplay(flow.liftHeightFt, unitSystem)} min={0} max={lengthToDisplay(MAX_LIFT_FT, unitSystem)} blank={0} placeholder="" decimals={unitSystem === 'metric' ? 2 : 1}
                    readOnly={fromLayout} title={fromLayout ? 'From the layout on Simulate' : undefined} aria-label="Lift height"
                    onValue={n => onChange({ ...flow, liftHeightFt: lengthFromDisplay(n, unitSystem), floorLevel: undefined })} />
                  {units.distance.label(unitSystem)}
                </span>
              </th>
              <td>{!fromLayout && (
                <button type="button" className={`seg-btn tm-floor${flow.floorLevel ? ' on' : ''}`} aria-pressed={!!flow.floorLevel}
                  onClick={() => onChange({ ...flow, liftHeightFt: 0, floorLevel: flow.floorLevel ? undefined : true })}>Floor level</button>
              )}</td>
              <td>{Math.round(liftSec)} s</td>
            </tr>
          )}
        </tbody>
        <tfoot><tr><th colSpan={2}>Total each trip</th><td>{Math.round(totalSec)} s</td></tr></tfoot>
      </table>
      {typed && <button type="button" className="inv-link" onClick={() => onChange({ ...flow, loadSec: undefined, unloadSec: undefined })}>Use the {attachmentName(method).toLowerCase()} times</button>}
    </div>
  )
}

/** The average speed first, to read or type over; then what it is worked out from. */
export function SpeedFields({ flow, vehicle, unitSystem, siteTraffic, onChange }: TimingProps) {
  const { speed, estimated } = shownSpeed({ flow, vehicle, siteTraffic })
  const byHand = !!flow.avgSpeedFps
  const length = (ft: number) => `${Math.round(lengthToDisplay(ft, unitSystem))} ${units.distance.label(unitSystem)}`
  const unit = `${units.distance.label(unitSystem)}/s`
  const max = Math.min(FLOW_LIMITS.avgSpeedFps, vehicle.calc.speedLoadedFps ?? FLOW_LIMITS.avgSpeedFps)
  return (
    <div className="tm">
      <div className="tm-speed">
        <div>
          <span className="tm-box">
            <NumberBox value={speed ? lengthToDisplay(speed.loaded, unitSystem) : undefined} min={0} max={lengthToDisplay(max, unitSystem)} blank={0} placeholder="" aria-label={`Average speed (${unit})`}
              onValue={n => onChange({ ...flow, avgSpeedFps: n > 0 ? lengthFromDisplay(n, unitSystem) : undefined })} /> {unit}
          </span>
          {byHand && <button type="button" className="inv-link" onClick={() => onChange({ ...flow, avgSpeedFps: undefined })}>{flow.turns ? 'Work it out from the route' : 'Use the earlier setting'}</button>}
        </div>
        <p className="tm-note">
          {byHand ? 'Set by hand' : !flow.turns ? `Set earlier at ${speed?.basis}` : estimated ? `Estimate over a typical ${length(TYPICAL_ROUTE_FT)} route until you add the distance` : `Over ${length(flow.distanceFt)}`}
          . Top speed {fmtSpeed(vehicle.calc.speedLoadedFps, unitSystem, 1)}.
        </p>
      </div>
      <Choice label="How many turns and stops?" options={TURN_OPTIONS} value={byHand ? undefined : flow.turns}
        onPick={turns => onChange({ ...flow, turns, avgSpeedFps: undefined })} />
      {flow.turns && (
        <Choice label="Traffic" options={TRAFFIC_OPTIONS} value={byHand ? undefined : flow.traffic ?? siteTraffic}
          note={flow.traffic
            ? <button type="button" className="inv-link" onClick={() => onChange({ ...flow, traffic: undefined })}>Use the site’s</button>
            : <span className="tm-note">from the site</span>}
          onPick={traffic => onChange({ ...flow, traffic: traffic === siteTraffic ? undefined : traffic, avgSpeedFps: undefined })} />
      )}
    </div>
  )
}

/** The pop-up's contents: the keyboard moves in, stays in, and goes back to the cell on closing (FloatingPanel closes it). */
function TimingPopup({ label, children }: { label: string; children: ReactNode }) {
  const ref = useDialog(() => {})
  return <div ref={ref} className="tm-pop"><div className="tm-head">{label}</div>{children}</div>
}

/** One table cell in words that opens its pop-up. */
export function TimingCell({ label, summary, children }: { label: string; summary?: ReactNode; children?: ReactNode }) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <>
      <button ref={triggerRef} type="button" className="tm-cell" disabled={!children} id={id} aria-label={label} aria-labelledby={`${id} ${id}v`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span id={`${id}v`}>{summary ?? '—'}</span>
      </button>
      <FloatingPanel anchorRef={triggerRef} open={open && !!children} onClose={() => setOpen(false)} className="tm-panel" label={label}>
        <TimingPopup label={label}>{children}</TimingPopup>
      </FloatingPanel>
    </>
  )
}
