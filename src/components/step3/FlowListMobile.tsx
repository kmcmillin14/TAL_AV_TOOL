'use client'

import { useState } from 'react'
import type { Flow, FlowDerived, Traffic } from '@/src/calc/types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { UnitSystem } from '@/src/lib/utils/units'
import Icon from '@/src/design-system/components/Icon'
import { effectiveGroups as computeEffectiveGroups, flowMissing, NOT_SIZED, rawDemand, wholeVehicles } from '@/src/calc/flowMetrics'
import FlowSheet from './FlowSheet'
import { GroupName, groupTotals } from './GroupCell'
import { VehicleDot } from './VehicleSelect'

interface Props {
  flows: Flow[]
  flowGroups: string[]
  vehicles: Vehicle[]
  derivedByFlowId: Map<string, FlowDerived>
  unitSystem: UnitSystem
  siteTraffic: Traffic
  onUpdate: (id: string, next: Flow) => void
  onDelete: (id: string) => void
  onAdd: (sectionName?: string) => Flow      // returns the created flow so we can open its sheet
  /** The group just added, whose name is being typed. */
  focusGroup: string | null
  onNameFocused: () => void
  onAddGroup: () => void
  onRenameGroup: (old: string, next: string) => void
  onDeleteGroup: (name: string) => void
  onDuplicate: (id: string) => void
  onMove: (id: string, dir: -1 | 1) => void
}


/** Phone-native flows: a scannable summary list; tapping a row opens FlowSheet. */
export default function FlowListMobile({ flows, flowGroups, vehicles, derivedByFlowId, unitSystem, siteTraffic, onUpdate, onDelete, onAdd, focusGroup, onNameFocused, onAddGroup, onRenameGroup, onDeleteGroup, onDuplicate, onMove }: Props) {
  const [editId, setEditId] = useState<string | null>(null)
  const effGroups = computeEffectiveGroups(flowGroups, flows)
  const ungrouped = flows.filter(f => !f.sectionName || !effGroups.includes(f.sectionName))
  const vehById = (id?: string) => (id ? vehicles.find(v => v.id === id) : undefined)
  const vName = (id?: string) => (id ? vehById(id)?.name ?? id : 'No vehicle')
  const totalDemand = rawDemand(flows, derivedByFlowId)

  // Sequential index across every rendered flow (groups first, then ungrouped).
  const order: string[] = [...effGroups.flatMap(g => flows.filter(f => f.sectionName === g).map(f => f.id)), ...ungrouped.map(f => f.id)]
  const indexOf = (id: string) => order.indexOf(id)

  const editing = editId ? flows.find(f => f.id === editId) : undefined

  const row = (f: Flow) => {
    const d = derivedByFlowId.get(f.id) ?? NOT_SIZED
    const missing = flowMissing(f)
    return (
      <button key={f.id} type="button" className="m-row" data-tour="distance" onClick={() => setEditId(f.id)}>
        <span className="m-row-idx mono">{String(indexOf(f.id) + 1).padStart(2, '0')}</span>
        <span className="m-row-main">
          <span className="m-row-route">{f.origin || '—'} → {f.destination || '—'}</span>
          <span className="m-row-sub">
            <VehicleDot vehicle={vehById(f.vehicleId)} />
            {vName(f.vehicleId)} · {f.thruPerHr}/hr
          </span>
        </span>
        {missing.length > 0
          ? <span className="m-row-needs">Add {missing[0]}</span>
          : <span className="m-row-dem"><b>{d.rawVehicles == null ? '—' : d.rawVehicles.toFixed(2)}</b><span>veh</span></span>}
        <span className="m-row-chev" aria-hidden>›</span>
      </button>
    )
  }

  return (
    <div className="m-flowlist">
      {effGroups.map((g, gi) => {
        const gf = flows.filter(f => f.sectionName === g)
        const { work, vehicles: need } = groupTotals(gf, derivedByFlowId)
        return (
          <div key={gi} className="m-listgroup">
            <div className="m-listgroup-head">
              <div className="m-listgroup-main">
                <GroupName name={g} autoFocus={focusGroup === g} onFocused={onNameFocused} onRename={next => onRenameGroup(g, next)} />
                <span className="m-listgroup-meta">{work}{need && <>, <b>{need}</b> vehicles</>}</span>
              </div>
              <button type="button" className="inv-link m-listgroup-add" onClick={() => setEditId(onAdd(g).id)}>
                <Icon name="plus" size={12} /> Add flow
              </button>
              <button type="button" className="flow-act-btn flow-delete" onClick={() => onDeleteGroup(g)} aria-label={`Delete group ${g}`} title="Delete group (keeps its material flows, ungrouped)"><Icon name="x" size={14} /></button>
            </div>
            {gf.map(row)}
          </div>
        )
      })}
      {ungrouped.map(row)}

      <div className="flows-add-bottom">
        <button type="button" className="inv-link" data-tour="add-flow" onClick={() => setEditId(onAdd().id)}><Icon name="plus" size={12} /> Add flow</button>
        <button type="button" className="inv-link" onClick={onAddGroup}><Icon name="plus" size={12} /> Add group</button>
      </div>

      <div className="m-listfoot">
        <span>Raw demand</span>
        <b>{wholeVehicles(totalDemand)} vehicle{wholeVehicles(totalDemand) === 1 ? '' : 's'}</b>
      </div>

      {editing && (
        <FlowSheet
          flow={editing}
          index={indexOf(editing.id)}
          count={flows.length}
          vehicles={vehicles}
          groups={effGroups}
          derived={derivedByFlowId.get(editing.id) ?? NOT_SIZED}
          unitSystem={unitSystem} siteTraffic={siteTraffic}
          onChange={next => onUpdate(editing.id, next)}
          onDelete={() => onDelete(editing.id)}
          onDuplicate={() => onDuplicate(editing.id)}
          onMove={dir => onMove(editing.id, dir)}
          onClose={() => setEditId(null)}
        />
      )}
    </div>
  )
}
