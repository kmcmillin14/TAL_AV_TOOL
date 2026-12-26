'use client'

import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { Flow, FlowDerived, Traffic } from '@/src/calc/types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { MAX_MOVES_PER_HR, MAX_ROUTE_FT } from '@/src/lib/validations/schemas'
import NumberBox from '@/src/components/NumberBox'
import { onVehicle, SpeedFields, SpeedSummary, TransferFields, TransferSummary } from './FlowTiming'
import { useDialog } from '@/src/lib/useDialog'
import { units, type UnitSystem } from '@/src/lib/utils/units'
import Icon from '@/src/design-system/components/Icon'
import SheetSelect, { type SheetOption } from '@/src/components/mobile/SheetSelect'
import BottomSheet from '@/src/components/mobile/BottomSheet'
import DerivTrigger from './DerivTrigger'
import { vehicleColor } from './vehicleColor'
import { cycleDerivation } from '@/src/lib/derivation'

interface Props {
  flow: Flow
  index: number
  vehicles: Vehicle[]
  groups: string[]
  derived: FlowDerived
  unitSystem: UnitSystem
  siteTraffic: Traffic
  onChange: (next: Flow) => void
  onDelete: () => void
  onClose: () => void
}

const NEW_GROUP = '__new_group__'
/** Next free "Group N" name given the current groups. */
function nextGroupName(groups: string[]): string {
  let n = groups.length + 1
  let name = `Group ${n}`
  while (groups.includes(name)) name = `Group ${++n}`
  return name
}

/**
 * Full-screen phone editor for one flow. Live Cycle/Demand pinned at the top;
 * fields grouped Route / Vehicle; transfer and average speed open the table's own
 * fields in a BottomSheet. Reads/writes the same Flow via onChange (autosave live).
 */
export default function FlowSheet({ flow, index, vehicles, groups, derived, unitSystem, siteTraffic, onChange, onDelete, onClose }: Props) {
  const metric = unitSystem === 'metric'
  const v = flow.vehicleId ? vehicles.find(x => x.id === flow.vehicleId) : undefined
  const timing = v && { flow, vehicle: v, unitSystem, siteTraffic, onChange }
  const [sheet, setSheet] = useState<'transfer' | 'speed' | null>(null)
  const dialog = useDialog(onClose)

  // One-way distance (2026-07-22) — display stored value directly; calc doubles it.
  const toShown = (ft: number) => (metric ? units.distance.toMetric(ft) : ft)
  const fromLayout = flow.distanceSource === 'layout'   // measured on the Simulate layout, read-only here

  const vehOptions: SheetOption[] = vehicles.map(vv => ({ id: vv.id, label: vv.name, dot: vehicleColor(vv.id), sub: vv.display.category }))

  const cycleTxt = derived.cycleSeconds == null ? '—' : `${Math.round(derived.cycleSeconds)}s`
  const demandTxt = derived.rawVehicles == null ? '—' : derived.rawVehicles.toFixed(2)

  if (typeof document === 'undefined') return null
  return createPortal(
    <div ref={dialog} className="m-fullsheet" role="dialog" aria-modal="true" aria-label={`Flow ${index + 1}`}>
      <div className="m-fs-head">
        <button type="button" className="m-fs-x" onClick={onClose} aria-label="Close"><Icon name="x" size={18} /></button>
        <span className="m-fs-title">Flow {String(index + 1).padStart(2, '0')}</span>
        <button type="button" className="m-fs-del" onClick={() => { onDelete(); onClose() }}>Delete</button>
      </div>

      <div className="m-outbar">
        <div className="m-outcell"><b>{cycleTxt}</b><span>Cycle</span></div>
        <div className="m-outcell m-out-accent">
          <b>{demandTxt}</b>
          <span>Demand (veh)</span>
          {derived.breakdown && v && (
            <DerivTrigger
              className="m-outcell-math"
              derivation={() => cycleDerivation(derived.breakdown!, {
                distanceFt: flow.distanceFt, thruPerHr: flow.thruPerHr,
                liftSpeedFps: v.calc.liftSpeedFps ?? null,
                rawVehicles: derived.rawVehicles,
              })}
              route={flow.origin || flow.destination ? `${flow.origin || '—'} → ${flow.destination || '—'}` : undefined}
              label="Show the fleet math for this material flow"
            />
          )}
        </div>
      </div>

      <div className="m-fs-body">
        <div className="m-group">Route</div>
        <div className="m-two">
          <div className="m-field"><label className="m-field-label">Origin</label>
            <input className="m-input" value={flow.origin} placeholder="e.g. Dock A" onChange={e => onChange({ ...flow, origin: e.target.value })} /></div>
          <div className="m-field"><label className="m-field-label">Destination</label>
            <input className="m-input" value={flow.destination} placeholder="e.g. Storage 1" onChange={e => onChange({ ...flow, destination: e.target.value })} /></div>
        </div>
        <div className="m-two">
          <div className="m-field"><label className="m-field-label">{metric ? 'Distance (m, one-way)' : 'Distance (ft, one-way)'}{fromLayout ? ' · from layout' : ''}</label>
            <NumberBox className="m-input mono" value={toShown(flow.distanceFt)} min={0} max={toShown(MAX_ROUTE_FT)} blank={0} readOnly={fromLayout} onValue={n => onChange({ ...flow, distanceFt: metric ? units.distance.toImperial(n) : n })} /></div>
          <div className="m-field"><label className="m-field-label">Moves / hr</label>
            <NumberBox className="m-input mono" value={flow.thruPerHr} min={0} max={MAX_MOVES_PER_HR} blank={0} decimals={2} onValue={n => onChange({ ...flow, thruPerHr: n })} /></div>
        </div>

        <div className="m-group">Vehicle &amp; transfer</div>
        <SheetSelect label="Vehicle" sheetTitle="Choose a vehicle" placeholder="Select a vehicle"
          value={flow.vehicleId} options={vehOptions}
          onChange={id => onChange(onVehicle(flow, id))}
          renderValue={o => o ? (<><span className="m-dot" style={{ background: o.dot }} />{o.label}</>) : undefined}
        />
        {([['transfer', 'Transfer', timing && <TransferSummary {...timing} />], ['speed', 'Avg. Speed', timing && <SpeedSummary {...timing} />]] as const).map(([key, label, summary]) => (
          <div key={key} className="m-field">
            <span className="m-field-label">{label}</span>
            <button type="button" className="m-input m-pick" onClick={() => setSheet(key)} disabled={!timing} aria-label={label}>
              <span className="m-pick-val">{summary ?? '—'}</span>
              <span className="m-pick-chev" aria-hidden>⌄</span>
            </button>
          </div>
        ))}

        <div className="m-group">Grouping</div>
        <SheetSelect label="Group" sheetTitle="Assign to a group" placeholder="No group"
          value={flow.sectionName ?? ''}
          options={[
            { id: '', label: 'No group' },
            ...groups.map(g => ({ id: g, label: g })),
            { id: NEW_GROUP, label: '+ New group' },
          ]}
          onChange={id => onChange({
            ...flow,
            sectionName: id === '' ? undefined : id === NEW_GROUP ? nextGroupName(groups) : id,
          })}
        />
      </div>

      <div className="m-fs-foot">
        <button type="button" className="btn primary m-fs-done" onClick={onClose}>Done</button>
      </div>

      <BottomSheet open={sheet !== null} onClose={() => setSheet(null)} title={sheet === 'speed' ? 'Average speed' : 'Transfer'}>
        {timing && <div className="m-sheet-fields">{sheet === 'speed' ? <SpeedFields {...timing} /> : <TransferFields {...timing} />}</div>}
      </BottomSheet>
    </div>,
    document.body,
  )
}
