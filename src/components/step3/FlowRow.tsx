'use client'

import { useRef, useState, type DragEvent } from 'react'
import { flowMissing, methodIndex } from '@/src/calc/flowMetrics'
import type { Flow, FlowDerived } from '@/src/calc/types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { MAX_MOVES_PER_HR, MAX_ROUTE_FT } from '@/src/lib/validations/schemas'
import NumberBox from '@/src/components/NumberBox'
import { units, type UnitSystem } from '@/src/lib/utils/units'
import Icon from '@/src/design-system/components/Icon'
import VehicleSelect, { VehicleDot } from './VehicleSelect'
import MethodSelect from './MethodSelect'
import SpeedsUsedSelect from './SpeedsUsedSelect'
import CyclePopover from './CyclePopover'
import DerivTrigger from './DerivTrigger'
import { cycleDerivation } from '@/src/lib/derivation'

interface Props {
  index: number
  flow: Flow
  vehicles: Vehicle[]
  derived: FlowDerived
  unitSystem: UnitSystem
  isDragging: boolean
  isDragOver: boolean
  dragOverAfter: boolean
  onChange: (next: Flow) => void
  onDelete: () => void
  onDuplicate: () => void
  onMove: (dir: -1 | 1) => void
  onDragStartFlow: () => void
  onDragOverFlow: (after: boolean) => void
  onDropFlow: (after: boolean) => void
  onDragEndFlow: () => void
}

function fmtCycle(sec: number | null): string {
  if (sec == null) return '—'
  return `${Math.round(sec)} s`
}

export default function FlowRow({
  index,
  flow,
  vehicles,
  derived,
  unitSystem,
  isDragging,
  isDragOver,
  dragOverAfter,
  onChange,
  onDelete,
  onDuplicate,
  onMove,
  onDragStartFlow,
  onDragOverFlow,
  onDropFlow,
  onDragEndFlow,
}: Props) {
  const metric = unitSystem === 'metric'

  const rowClass = [
    'flow-row',
    isDragging ? 'dragging' : '',
    isDragOver ? (dragOverAfter ? 'drag-over-after' : 'drag-over-before') : '',
  ].filter(Boolean).join(' ')

  const overFromEvent = (e: DragEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return e.clientY > rect.top + rect.height / 2
  }

  // One-way distance everywhere (2026-07-22): the engineer enters the A→B leg;
  // the calc doubles it for the loaded-out/empty-back cycle. Display = stored
  // one-way directly (no ×2), so Step 1, Step 3, and paste import all agree.
  const toShown = (ft: number) => (metric ? units.distance.toMetric(ft) : ft)
  const fromLayout = flow.distanceSource === 'layout'

  const selectedVehicle = flow.vehicleId
    ? vehicles.find(v => v.id === flow.vehicleId)
    : undefined

  const [cycleOpen, setCycleOpen] = useState(false)
  const cycleTriggerRef = useRef<HTMLButtonElement>(null)
  const cycleDisabled = derived.cycleSeconds == null || derived.breakdown == null

  const missing = flowMissing(flow)
  const needs = (k: (typeof missing)[number]) => (missing.includes(k) ? ' needs' : '')

  const methodIdx = methodIndex(selectedVehicle, flow.transferMethodIdx)

  return (
    <tr
      className={rowClass}
      onDragOver={e => { e.preventDefault(); onDragOverFlow(overFromEvent(e)) }}
      onDrop={e => { e.preventDefault(); onDropFlow(overFromEvent(e)) }}
    >
      <td className="flow-meta-cell">
        <button
          type="button"
          className="flow-drag-handle"
          draggable
          onDragStart={e => {
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData('text/plain', flow.id)
            onDragStartFlow()
          }}
          onDragEnd={onDragEndFlow}
          onKeyDown={e => {
            if (e.key === 'ArrowUp') { e.preventDefault(); onMove(-1) }
            if (e.key === 'ArrowDown') { e.preventDefault(); onMove(1) }
          }}
          aria-label="Reorder material flow — drag, or focus and use arrow keys"
          title="Drag to reorder"
        >
          <Icon name="grip" size={14} />
        </button>
        <span className="flow-row-index mono">{index + 1}</span>
      </td>

      <td className="flow-veh-cell">
        <div className={`flow-veh-inner${needs('vehicle')}`}>
          <VehicleDot vehicle={selectedVehicle} />
          <VehicleSelect
            vehicles={vehicles}
            value={flow.vehicleId}
            onChange={vid =>
              onChange({
                ...flow,
                vehicleId: vid,
                transferMethodIdx: vid ? 0 : undefined,
                transferSecOverride: undefined,   // typed for the vehicle before
              })
            }
          />
        </div>
      </td>

      <td className="flow-method-cell">
        <MethodSelect
          vehicle={selectedVehicle}
          methodIdx={methodIdx}
          liftHeightFt={flow.liftHeightFt}
          liftTimeSec={derived.breakdown?.liftTimeSec ?? 0}
          transferSecOverride={flow.transferSecOverride}
          unitSystem={unitSystem}
          onMethodChange={idx => onChange({ ...flow, transferMethodIdx: idx, transferSecOverride: undefined })}
          onLiftChange={ft => onChange({ ...flow, liftHeightFt: ft })}
          liftFromLayout={fromLayout}
          onOverrideChange={sec => onChange({ ...flow, transferSecOverride: sec })}
        />
      </td>

      <td className="flow-route-cell">
        <SpeedsUsedSelect
          value={flow.routeLayout}
          vehicle={selectedVehicle}
          unitSystem={unitSystem}
          onChange={layout => onChange({ ...flow, routeLayout: layout })}
        />
      </td>

      <td className="flow-cell-wrap">
        <input
          className="flow-cell"
          value={flow.origin}
          onChange={e => onChange({ ...flow, origin: e.target.value })}
          placeholder="e.g. Dock A" aria-label="Origin"
        />
      </td>
      <td className="flow-cell-wrap">
        <input
          className="flow-cell"
          value={flow.destination}
          onChange={e => onChange({ ...flow, destination: e.target.value })}
          placeholder="e.g. Storage 1" aria-label="Destination"
        />
      </td>

      <td className="flow-cell-wrap">
        {/* A flow drawn on the Simulate layout measures its distance there (read-only here). */}
        <span className={`flow-num${needs('distance')}`}>
        <NumberBox
          className={`flow-cell${fromLayout ? ' from-layout' : ''}`} aria-label={`Distance, one way (${metric ? 'm' : 'ft'})`}
          placeholder={needs('distance') ? 'Add distance' : ''}
          value={toShown(flow.distanceFt)}
          min={0} max={toShown(MAX_ROUTE_FT)} blank={0}
          readOnly={fromLayout}
          title={fromLayout ? 'From layout — measured along the drawn routes on Simulate' : undefined}
          onValue={n => onChange({ ...flow, distanceFt: metric ? units.distance.toImperial(n) : n })}
        />
        {flow.distanceFt > 0 && <span className="flow-unit">{metric ? 'm' : 'ft'}</span>}
        </span>
        {fromLayout && <span className="flow-from-layout">from layout</span>}
      </td>
      <td className="flow-cell-wrap">
        <NumberBox
          className={`flow-cell${needs('moves')}`} aria-label="Moves per hour"
          placeholder={needs('moves') ? 'Add' : ''}
          value={flow.thruPerHr}
          min={0} max={MAX_MOVES_PER_HR} blank={0} decimals={2}
          onValue={n => onChange({ ...flow, thruPerHr: n })}
        />
      </td>

      <td className="flow-calc-cell">
        <div className="flow-calc-wrap">
          <button
            ref={cycleTriggerRef}
            type="button"
            className="flow-calc-trigger mono"
            disabled={cycleDisabled}
            onClick={() => setCycleOpen(o => !o)}
            aria-haspopup="dialog"
            aria-expanded={cycleOpen}
            title={cycleDisabled ? undefined : 'Click for cycle breakdown'}
          >
            <span className="flow-calc-value">{fmtCycle(derived.cycleSeconds)}</span>
          </button>
          {cycleOpen && derived.breakdown && (
            <CyclePopover
              breakdown={derived.breakdown}
              triggerRef={cycleTriggerRef}
              onClose={() => setCycleOpen(false)}
            />
          )}
        </div>
      </td>
      <td className={`flow-calc${missing.length > 0 ? ' is-waiting' : ''}`}>
        {missing.length > 0 ? 'Waiting' : derived.rawVehicles == null ? '—' : derived.rawVehicles.toFixed(2)}
      </td>

      <td className="flow-row-act">
        <div className="flow-act-inner">
          {derived.breakdown && selectedVehicle ? (
            <DerivTrigger
              derivation={() => cycleDerivation(derived.breakdown!, {
                distanceFt: flow.distanceFt,
                thruPerHr: flow.thruPerHr,
                speedLoadedFps: selectedVehicle.calc.speedLoadedFps,
                speedUnloadedFps: selectedVehicle.calc.speedUnloadedFps ?? selectedVehicle.calc.speedLoadedFps,
                liftSpeedFps: selectedVehicle.calc.liftSpeedFps ?? null,
                rawVehicles: derived.rawVehicles,
              })}
              route={flow.origin || flow.destination ? `${flow.origin || '—'} → ${flow.destination || '—'}` : undefined}
              label="Show the fleet math for this material flow"
            />
          ) : (
            <button type="button" className="flow-act-btn flow-formula" disabled aria-label="Show fleet math">
              <Icon name="formula" size={14} />
            </button>
          )}
          <button
            type="button"
            className="flow-act-btn flow-duplicate"
            onClick={onDuplicate}
            aria-label="Duplicate material flow"
            title="Duplicate this material flow"
          >
            <Icon name="copy" size={14} />
          </button>
          <button
            type="button"
            className="flow-act-btn flow-delete"
            onClick={onDelete}
            aria-label="Delete material flow"
            title="Delete material flow"
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      </td>
    </tr>
  )
}
