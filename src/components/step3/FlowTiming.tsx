'use client'

import { useRef, useState, type ReactNode } from 'react'
import { attachmentName, attachments, averageSpeed, liftSeconds, methodIndex, stopTimes } from '@/src/calc/flowMetrics'
import { DRIVE_UP_SEC, PULL_AWAY_SEC, TURN_LABELS, type Flow, type Traffic, type Turns } from '@/src/calc/types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { FLOW_LIMITS, MAX_LIFT_FT, MAX_TRANSFER_SEC } from '@/src/lib/validations/schemas'
import NumberBox from '@/src/components/NumberBox'
import { units, type UnitSystem } from '@/src/lib/utils/units'
import FloatingPanel from './FloatingPanel'

export interface TimingProps {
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

const fromFt = (ft: number, system: UnitSystem) => (system === 'metric' ? units.distance.toMetric(ft) : ft)
const toFt = (n: number, system: UnitSystem) => (system === 'metric' ? units.distance.toImperial(n) : n)
const shown = (ft: number, system: UnitSystem) => +fromFt(ft, system).toFixed(1)
export const speedText = (fps: number, system: UnitSystem) => `${fromFt(fps, system).toFixed(1)} ${units.distance.label(system)}/s`

function transferOf({ flow, vehicle }: Pick<TimingProps, 'flow' | 'vehicle'>) {
  const idx = methodIndex(vehicle, flow.transferMethodIdx)
  const method = attachments(vehicle)[idx]
  const stops = stopTimes(flow, method), liftSec = liftSeconds(flow.liftHeightFt, method, vehicle.calc.liftSpeedFps)
  return { idx, method, stops, liftSec, totalSec: stops.pickSec + stops.dropSec + liftSec, needsHeight: !!method.lifts && !flow.liftHeightFt && !flow.floorLevel }
}

/** The Transfer cell in words: what it lifts to, else the attachment, and the seconds each trip. */
export function TransferSummary({ flow, vehicle, unitSystem }: Pick<TimingProps, 'flow' | 'vehicle' | 'unitSystem'>) {
  const { method, liftSec, totalSec, needsHeight } = transferOf({ flow, vehicle })
  if (needsHeight) return <>{attachmentName(method)}, <span className="tm-add">add height</span></>
  return <>{liftSec > 0 ? `Lift to ${shown(flow.liftHeightFt, unitSystem)} ${units.distance.label(unitSystem)}` : attachmentName(method)}, {Math.round(totalSec)} s</>
}

/** The Avg. Speed cell: the speed itself, once there is a distance to work from. */
export function SpeedSummary({ flow, vehicle, unitSystem, siteTraffic }: Omit<TimingProps, 'onChange'>) {
  const speed = averageSpeed(flow, vehicle.calc, siteTraffic)
  return <>{speed ? speedText(speed.loaded, unitSystem) : '—'}</>
}

function Choice<T extends string>({ label, note, options, value, onPick }: { label: string; note?: ReactNode; options: Array<[T, string]>; value?: T; onPick: (v: T) => void }) {
  return (
    <fieldset className="tm-choice">
      <legend>{label}{note}</legend>
      <div className="seg-toggle">
        {options.map(([v, text]) => (
          <button key={v} type="button" className={`seg-btn${v === value ? ' on' : ''}`} aria-pressed={v === value} onClick={() => onPick(v)}>{text}</button>
        ))}
      </div>
    </fieldset>
  )
}

/** Both stops of a trip, side by side, then the lift. Driving up and pulling away are the same for every vehicle, so
 *  they are only shown; the load's own time follows the vehicle and its attachment until typed over. */
export function TransferFields({ flow, vehicle, unitSystem, onChange }: TimingProps) {
  const { idx, method, stops, liftSec, totalSec, needsHeight } = transferOf({ flow, vehicle })
  const choices = attachments(vehicle)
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
      {choices.length > 1 && (
        <Choice label="Attachment" value={String(idx)} options={choices.map((m, i) => [String(i), attachmentName(m)])}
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
                  <NumberBox value={fromFt(flow.liftHeightFt, unitSystem)} min={0} max={fromFt(MAX_LIFT_FT, unitSystem)} blank={0} placeholder="" decimals={unitSystem === 'metric' ? 2 : 1}
                    readOnly={fromLayout} title={fromLayout ? 'From the layout on Simulate' : undefined} aria-label="Lift height"
                    onValue={n => onChange({ ...flow, liftHeightFt: toFt(n, unitSystem), floorLevel: undefined })} />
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

/** The route's turns and traffic, and the average speed they give; or a speed typed by hand. */
export function SpeedFields({ flow, vehicle, unitSystem, siteTraffic, onChange }: TimingProps) {
  const speed = averageSpeed(flow, vehicle.calc, siteTraffic)
  const byHand = !!flow.avgSpeedFps
  const unit = `${units.distance.label(unitSystem)}/s`
  const max = Math.min(FLOW_LIMITS.avgSpeedFps, vehicle.calc.speedLoadedFps ?? FLOW_LIMITS.avgSpeedFps)
  return (
    <div className="tm">
      <Choice label="How many turns and stops?" options={TURN_OPTIONS} value={byHand ? undefined : flow.turns}
        onPick={turns => onChange({ ...flow, turns, avgSpeedFps: undefined })} />
      {flow.turns && (
        <Choice label="Traffic" options={TRAFFIC_OPTIONS} value={byHand ? undefined : flow.traffic ?? siteTraffic}
          note={flow.traffic
            ? <button type="button" className="inv-link" onClick={() => onChange({ ...flow, traffic: undefined })}>Use the site’s</button>
            : <span className="tm-note">from the site</span>}
          onPick={traffic => onChange({ ...flow, traffic: traffic === siteTraffic ? undefined : traffic, avgSpeedFps: undefined })} />
      )}
      <div className="tm-speed">
        <span>Average speed</span>
        <span className="tm-box">
          <NumberBox value={speed ? fromFt(speed.loaded, unitSystem) : undefined} min={0} max={fromFt(max, unitSystem)} blank={0} placeholder="" aria-label={`Average speed (${unit})`}
            onValue={n => onChange({ ...flow, avgSpeedFps: n > 0 ? toFt(n, unitSystem) : undefined })} /> {unit}
        </span>
      </div>
      {byHand && <button type="button" className="inv-link" onClick={() => onChange({ ...flow, avgSpeedFps: undefined })}>{flow.turns ? 'Work it out from the route' : 'Use the earlier setting'}</button>}
      <p className="tm-note">
        {byHand ? 'Set by hand. ' : !flow.turns ? `Set earlier at ${speed?.basis}. Choose the turns to work it out from the route. ` : !speed ? 'Add the distance to see the speed. ' : ''}
        {vehicle.name}{flow.distanceFt > 0 ? ` over ${Math.round(fromFt(flow.distanceFt, unitSystem))} ${units.distance.label(unitSystem)}` : ''}, top speed {speedText(vehicle.calc.speedLoadedFps ?? 0, unitSystem)}.
      </p>
    </div>
  )
}

/** One table cell in words that opens its pop-up. */
export function TimingCell({ label, summary, children }: { label: string; summary?: ReactNode; children?: ReactNode }) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button ref={triggerRef} type="button" className="tm-cell" disabled={!children} aria-label={label} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span>{summary ?? '—'}</span>
      </button>
      <FloatingPanel anchorRef={triggerRef} open={open && !!children} onClose={() => setOpen(false)} className="tm-panel" label={label}>
        <div className="tm-head">{label}</div>
        {children}
      </FloatingPanel>
    </>
  )
}
