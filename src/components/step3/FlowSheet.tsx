'use client'

import { createPortal } from 'react-dom'
import type { Flow, FlowDerived, Traffic } from '@/src/calc/types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { MAX_MOVES_PER_HR, MAX_ROUTE_FT } from '@/src/lib/validations/schemas'
import NumberBox from '@/src/components/NumberBox'
import { onVehicle, SpeedFields, SpeedSummary, TransferFields, TransferSummary } from './FlowTiming'
import { useDialog } from '@/src/lib/useDialog'
import { lengthFromDisplay, lengthToDisplay, units, type UnitSystem } from '@/src/lib/utils/units'
import Icon from '@/src/design-system/components/Icon'
import SheetSelect, { type SheetOption } from '@/src/components/mobile/SheetSelect'
import SheetField from '@/src/components/mobile/SheetField'
import DerivTrigger from './DerivTrigger'
import { vehicleColor } from './vehicleColor'
import { cycleDerivation } from '@/src/lib/derivation'

interface Props {
  flow: Flow
  index: number
  /** How many flows the project has. */
  count: number
  vehicles: Vehicle[]
  groups: string[]
  derived: FlowDerived
  unitSystem: UnitSystem
  siteTraffic: Traffic
  onChange: (next: Flow) => void
  onDelete: () => void
  onDuplicate: () => void
  onMove: (dir: -1 | 1) => void
  onClose: () => void
}

const NEW_GROUP = '__new_group__'
/** Next free "Group N" name given the current groups. */
export function nextGroupName(groups: string[]): string {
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
export default function FlowSheet({ flow, index, count, vehicles, groups, derived, unitSystem, siteTraffic, onChange, onDelete, onDuplicate, onMove, onClose }: Props) {
  const metric = unitSystem === 'metric'
  const v = flow.vehicleId ? vehicles.find(x => x.id === flow.vehicleId) : undefined
  const timing = v && { flow, vehicle: v, unitSystem, siteTraffic, onChange }
  const dialog = useDialog(onClose)

  // One-way distance (2026-07-22) — display stored value directly; calc doubles it.
  const toShown = (ft: number) => lengthToDisplay(ft, unitSystem)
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
            <NumberBox className="m-input mono" value={toShown(flow.distanceFt)} min={0} max={toShown(MAX_ROUTE_FT)} blank={0} readOnly={fromLayout} onValue={n => onChange({ ...flow, distanceFt: lengthFromDisplay(n, unitSystem) })} /></div>
          <div className="m-field"><label className="m-field-label">Moves / hr</label>
            <NumberBox className="m-input mono" value={flow.thruPerHr} min={0} max={MAX_MOVES_PER_HR} blank={0} decimals={2} onValue={n => onChange({ ...flow, thruPerHr: n })} /></div>
        </div>

        <div className="m-group">Vehicle &amp; transfer</div>
        <SheetSelect label="Vehicle" sheetTitle="Choose a vehicle" placeholder="Select a vehicle"
          value={flow.vehicleId} options={vehOptions}
          onChange={id => onChange(onVehicle(flow, id))}
          renderValue={o => o ? (<><span className="m-dot" style={{ background: o.dot }} />{o.label}</>) : undefined}
        />
        <SheetField label="Transfer" value={timing ? <TransferSummary {...timing} /> : '—'} disabled={!timing}>
          {() => timing && <div className="m-sheet-fields"><TransferFields {...timing} /></div>}
        </SheetField>
        <SheetField label="Avg. Speed" title="Average speed" value={timing ? <SpeedSummary {...timing} /> : '—'} disabled={!timing}>
          {() => timing && <div className="m-sheet-fields"><SpeedFields {...timing} /></div>}
        </SheetField>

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
        <div className="m-fs-acts">
          <button type="button" className="m-fs-cmp" disabled={index === 0} onClick={() => onMove(-1)}>Move up</button>
          <button type="button" className="m-fs-cmp" disabled={index === count - 1} onClick={() => onMove(1)}>Move down</button>
          <button type="button" className="m-fs-cmp" onClick={() => { onDuplicate(); onClose() }}>Duplicate</button>
        </div>
      </div>

      <div className="m-fs-foot">
        <button type="button" className="btn primary m-fs-done" onClick={onClose}>Done</button>
      </div>
    </div>,
    document.body,
  )
}
