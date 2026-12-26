'use client'

import { useState, useRef, useEffect, useCallback, type ReactNode } from 'react'
import type { Flow, FlowDerived, Traffic } from '@/src/calc/types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { UnitSystem } from '@/src/lib/utils/units'
import Icon from '@/src/design-system/components/Icon'
import PillToggle from '@/src/components/PillToggle'
import FlowRow from './FlowRow'
import { TRAFFIC_OPTIONS } from './FlowTiming'
import FlowListMobile from './FlowListMobile'
import { nextGroupName } from './FlowSheet'
import { GroupCell, NoGroupCell } from './GroupCell'
import { effectiveGroups as computeEffectiveGroups, NOT_SIZED } from '@/src/calc/flowMetrics'
import { useIsNarrow } from '@/src/lib/useIsNarrow'
import FlowImportPanel from './FlowImportPanel'
import ScrollSection from '@/src/components/ScrollSection'
import { emptyFlow, newFlowId } from '@/src/lib/ids'
import { MAX_FLOWS, MAX_GROUPS } from '@/src/lib/validations/schemas'

/** Patch the parent can apply atomically — flows and/or group list together. */
export interface FlowsPatch {
  flows?: Flow[]
  flowGroups?: string[]
  siteTraffic?: Traffic
}

interface Props {
  flows: Flow[]
  flowGroups: string[]
  vehicles: Vehicle[]
  derivedByFlowId: Map<string, FlowDerived>
  unitSystem: UnitSystem
  siteTraffic: Traffic
  onPatch: (patch: FlowsPatch) => void
}

/** The table's least width, and how many columns follow Group (colgroup below). */
const TABLE_MIN_PX = 1500
const COLS_AFTER_GROUP = 11

/** A project's saved group list: each name once, up to its limit (a name past it still shows from its flows). */
const listed = (names: string[]) => computeEffectiveGroups(names, []).slice(0, MAX_GROUPS)

export default function FlowsTable({
  flows,
  flowGroups,
  vehicles,
  derivedByFlowId,
  unitSystem,
  siteTraffic,
  onPatch,
}: Props) {
  // Under this the table would scale down past reading, so small tablets get the phone's list.
  const narrow = useIsNarrow(900)
  // Declared groups first, then any name only a flow carries (imported rows, older projects). Every change to the
  // groups starts from this list, so an imported group counts like any other.
  const effGroups = computeEffectiveGroups(flowGroups, flows)
  const hasGroups = effGroups.length > 0
  const [focusGroup, setFocusGroup] = useState<string | null>(null)
  // Trigger lives in the section header; the panel renders below it.
  const [importOpen, setImportOpen] = useState(false)

  // ---- Fit-to-width: where the wrapper is narrower than the table's least width, `zoom` scales the whole table
  // down (full vehicle names stay readable) instead of scrolling sideways. Never above 1.
  const fitRef = useRef<HTMLDivElement>(null)
  const [tableScale, setTableScale] = useState(1)
  const started = flows.length > 0 || flowGroups.length > 0
  useEffect(() => {
    const wrap = fitRef.current
    if (!wrap) return
    const ro = new ResizeObserver(() => setTableScale(Math.min(1, wrap.clientWidth / TABLE_MIN_PX)))
    ro.observe(wrap)
    return () => ro.disconnect()
  // The wrapper is only there on a wide screen with flows, so look again when either changes.
  }, [narrow, started])

  // ---- Drag-to-reorder state ----
  const [dragId, setDragId] = useState<string | null>(null)
  const [overFlowId, setOverFlowId] = useState<string | null>(null)
  const [overAfter, setOverAfter] = useState(false)
  const [overGroup, setOverGroup] = useState<string | null>(null)

  const endDrag = () => {
    setDragId(null)
    setOverFlowId(null)
    setOverGroup(null)
  }
  const overFlow = (id: string, after: boolean) => {
    if (!dragId || id === dragId) return
    // dragover fires continuously; skip state churn unless the target changed.
    if (id === overFlowId && after === overAfter && overGroup === null) return
    setOverFlowId(id)
    setOverAfter(after)
    setOverGroup(null)
  }
  const overGroupCell = (group: string) => {
    if (!dragId || group === overGroup) return
    setOverGroup(group)
    setOverFlowId(null)
  }
  // Drop onto a flow: move the dragged flow next to the target (before/after),
  // inheriting the target's group — so a drag across zones also re-groups.
  const dropOnFlow = (targetId: string, targetSection: string | undefined, after: boolean) => {
    if (!dragId || dragId === targetId) return endDrag()
    const dragged = flows.find(f => f.id === dragId)
    if (!dragged) return endDrag()
    const without = flows.filter(f => f.id !== dragId)
    let idx = without.findIndex(f => f.id === targetId)
    if (idx === -1) return endDrag()
    if (after) idx += 1
    const moved = { ...dragged, sectionName: targetSection }
    onPatch({ flows: [...without.slice(0, idx), moved, ...without.slice(idx)] })
    endDrag()
  }
  // Drop onto a group's cell: move the dragged flow into that group (first slot).
  const dropOnGroup = (group: string) => {
    if (!dragId) return endDrag()
    const dragged = flows.find(f => f.id === dragId)
    if (!dragged) return endDrag()
    const without = flows.filter(f => f.id !== dragId)
    const firstIdx = without.findIndex(f => f.sectionName === group)
    const insertAt = firstIdx === -1 ? without.length : firstIdx
    const moved = { ...dragged, sectionName: group }
    onPatch({ flows: [...without.slice(0, insertAt), moved, ...without.slice(insertAt)] })
    endDrag()
  }

  // ---- Undo-delete: stash the last deleted flow for 5 s (spec F3). New deletion replaces it. ----
  const [deleted, setDeleted] = useState<{ flow: Flow; index: number } | null>(null)
  const deleteTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (deleteTimer.current) clearTimeout(deleteTimer.current) }, [])

  // ---- Flow CRUD ----
  const update = (id: string, next: Flow) =>
    onPatch({ flows: flows.map(f => (f.id === id ? next : f)) })
  const remove = useCallback((id: string) => {
    const index = flows.findIndex(f => f.id === id)
    if (index === -1) return
    setDeleted({ flow: flows[index], index })
    if (deleteTimer.current) clearTimeout(deleteTimer.current)
    deleteTimer.current = setTimeout(() => setDeleted(null), 5000)
    onPatch({ flows: flows.filter(f => f.id !== id) })
  }, [flows, onPatch])
  const undoDelete = useCallback(() => {
    if (!deleted) return
    if (deleteTimer.current) clearTimeout(deleteTimer.current)
    const next = [...flows]
    next.splice(Math.min(deleted.index, next.length), 0, deleted.flow)
    onPatch({ flows: next })
    setDeleted(null)
  }, [deleted, flows, onPatch])

  // Keyboard reorder operates on the RENDERED order (groups in effGroups order,
  // then ungrouped) — the raw array can interleave groups, where an array-index
  // swap is a visual no-op. The swapped visual order covers every flow, so it
  // becomes the new flows array (normalizing storage order to match display).
  const move = (id: string, dir: -1 | 1) => {
    const visualOrder = [
      ...effGroups.flatMap(g => flows.filter(f => f.sectionName === g)),
      ...flows.filter(f => !f.sectionName || !effGroups.includes(f.sectionName)),
    ]
    const vIdx = visualOrder.findIndex(f => f.id === id)
    const vJ = vIdx + dir
    if (vIdx === -1 || vJ < 0 || vJ >= visualOrder.length) return
    const neighbor = visualOrder[vJ]
    const swapped = [...visualOrder]
    const [f] = swapped.splice(vIdx, 1)
    swapped.splice(vJ, 0, { ...f, sectionName: neighbor.sectionName })
    onPatch({ flows: swapped })
  }
  const addImported = (rows: import('@/src/lib/flowImport').ParsedFlowRow[]) =>
    onPatch({
      flowGroups: listed([...effGroups, ...rows.flatMap(r => r.group ?? [])]),
      flows: [
        ...flows,
        ...rows.map(r => ({
          ...emptyFlow(),
          origin: r.origin,
          destination: r.destination,
          distanceFt: r.distanceFt,
          thruPerHr: r.thruPerHr,
          liftHeightFt: r.liftHeightFt,
          sectionName: r.group,
        })),
      ],
    })
  // Returns the created flow so the mobile list can open its edit sheet.
  const add = (sectionName?: string): Flow => {
    const f = { ...emptyFlow(), sectionName }
    onPatch({ flows: [...flows, f] })
    return f
  }
  const duplicate = (id: string) => {
    const i = flows.findIndex(f => f.id === id)
    if (i === -1) return
    const copy = { ...flows[i], id: newFlowId() }
    const next = [...flows]
    next.splice(i + 1, 0, copy)
    onPatch({ flows: next })
  }

  // ---- Group ops (no prompts — naming is inline in the group's cell) ----
  /** A new group comes with its first row, ready to fill in, while the project has room for one. */
  const addGroup = () => {
    const name = nextGroupName(effGroups)
    setFocusGroup(name)
    onPatch({
      flowGroups: listed([...effGroups, name]),
      ...(flows.length < MAX_FLOWS && { flows: [...flows, { ...emptyFlow(), sectionName: name }] }),
    })
  }
  /** Put flows in a group, which may be a new one. */
  const assignGroup = (moved: Flow[], name: string) =>
    onPatch({ flowGroups: listed([...effGroups, name]), flows: flows.map(f => (moved.includes(f) ? { ...f, sectionName: name } : f)) })
  const renameGroup = (old: string, next: string) => {
    if (!next || next === old) return
    onPatch({
      flowGroups: listed(effGroups.map(g => (g === old ? next : g))),
      flows: flows.map(f => (f.sectionName === old ? { ...f, sectionName: next } : f)),
    })
  }
  const deleteGroup = (name: string) => {
    onPatch({
      flowGroups: listed(effGroups.filter(g => g !== name)),
      flows: flows.map(f => (f.sectionName === name ? { ...f, sectionName: undefined } : f)),
    })
  }

  const ungrouped = flows.filter(f => !f.sectionName || !effGroups.includes(f.sectionName))

  // Sequential row number across every rendered flow (groups first, then loose).
  let rowNum = 0
  const renderFlowRow = (f: Flow, groupCell?: ReactNode) => (
    <FlowRow
      key={f.id}
      index={rowNum++}
      groupCell={groupCell}
      flow={f}
      vehicles={vehicles}
      derived={derivedByFlowId.get(f.id) ?? NOT_SIZED}
      unitSystem={unitSystem}
      siteTraffic={siteTraffic}
      isDragging={dragId === f.id}
      isDragOver={overFlowId === f.id}
      dragOverAfter={overAfter}
      onChange={next => update(f.id, next)}
      onDelete={() => remove(f.id)}
      onDuplicate={() => duplicate(f.id)}
      onMove={dir => move(f.id, dir)}
      onDragStartFlow={() => setDragId(f.id)}
      onDragOverFlow={after => overFlow(f.id, after)}
      onDropFlow={after => dropOnFlow(f.id, f.sectionName, after)}
      onDragEndFlow={endDrag}
    />
  )

  return (
    <ScrollSection id="engine-flows" num="01" title="Material flows" sub="One row for each move" actions={(flows.length > 0 || hasGroups) && (<>
      {/* Older flows keep the pace they were saved with, so there is nothing for it to change until one has turns. */}
      {flows.some(f => f.turns) && (
        <span className="section-setting">Site traffic
          <PillToggle label="Site traffic" options={TRAFFIC_OPTIONS} value={siteTraffic} onChange={v => onPatch({ siteTraffic: v })} />
        </span>
      )}
      <button type="button" className="inv-link" onClick={() => setImportOpen(o => !o)} aria-expanded={importOpen}>
        <Icon name="download" size={12} /> Paste or import
      </button>
    </>)}>
      <FlowImportPanel onAdd={addImported} room={MAX_FLOWS - flows.length} open={importOpen} onClose={() => setImportOpen(false)} />

      {flows.length === 0 && !hasGroups ? (
        <div className="flows-empty">
          <h3>Start with your first flow</h3>
          <p>One flow is a load moving from one place to another: a vehicle, a distance and how often. The fleet sizes itself from there.</p>
          <button type="button" className="btn primary flows-start" data-tour="add-flow" onClick={() => add()}>
            <Icon name="plus" size={16} /> Add flow
          </button>
          <div className="flows-start-more">
            <span>or</span>
            <button type="button" className="inv-link" onClick={() => setImportOpen(true)}>import flows from a spreadsheet</button>
            <span>or</span>
            <button type="button" className="inv-link" onClick={addGroup}>set up a group first</button>
          </div>
        </div>
      ) : narrow ? (
        <FlowListMobile
          flows={flows}
          flowGroups={flowGroups}
          vehicles={vehicles}
          derivedByFlowId={derivedByFlowId}
          unitSystem={unitSystem}
          siteTraffic={siteTraffic}
          onUpdate={update}
          onDelete={remove}
          onAdd={add}
          focusGroup={focusGroup}
          onAddGroup={addGroup}
          onNameFocused={() => setFocusGroup(null)}
          onRenameGroup={renameGroup}
          onDeleteGroup={deleteGroup}
          onDuplicate={duplicate}
          onMove={move}
        />
      ) : (
        <div className="flows-scroll" ref={fitRef}>
          <table
            className="flows-table"
            style={{ zoom: tableScale, minWidth: TABLE_MIN_PX }}
          >
            {/* Group, #, Vehicle, Transfer, Avg. Speed, Origin, Destination (the two that grow), Distance, Throughput, Cycle, Demand, actions. */}
            <colgroup>
              <col style={{ width: '184px' }} />
              <col style={{ width: '52px' }} />
              <col style={{ width: '216px' }} />
              <col style={{ width: '176px' }} />
              <col style={{ width: '104px' }} />
              <col />
              <col />
              <col style={{ width: '132px' }} />
              <col style={{ width: '104px' }} />
              <col style={{ width: '76px' }} />
              <col style={{ width: '84px' }} />
              <col style={{ width: '108px' }} />
            </colgroup>
            <thead>
              <tr>
                <th className="fg-th">Group</th>
                <th aria-label="Row" />
                <th>Vehicle</th>
                <th title="Seconds each trip to pick up, drop off and lift. Click a value to change it.">Transfer</th>
                <th title="Worked out from the vehicle, the distance, the turns and the traffic. Click a value to change it.">Avg. Speed</th>
                <th>Origin</th>
                <th>Destination</th>
                <th className="num" data-tour="distance" title="From origin to destination. The trip back empty is added for you.">Distance, one way</th>
                <th className="num" title="Loads moved in an hour. One move is a full round trip.">Throughput /hr</th>
                <th className="num" title="Seconds for one full trip: travel out and back, pick up, drop off and lift. Click a value for the breakdown.">Cycle</th>
                <th className="num" title="Vehicles this flow needs before rounding up: moves × cycle ÷ 3600.">Demand</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            {effGroups.map((g, gi) => {
              const groupFlows = flows.filter(f => f.sectionName === g)
              // While a flow is dragged, the group's cell takes it into the group, and so does the whole row of an empty one.
              const over = dragId ? () => overGroupCell(g) : undefined
              const drop = dragId ? () => dropOnGroup(g) : undefined
              const cell = (
                <GroupCell
                  name={g}
                  flows={groupFlows}
                  derivedByFlowId={derivedByFlowId}
                  autoFocus={focusGroup === g}
                  isDragOver={overGroup === g}
                  onNameFocused={() => setFocusGroup(null)}
                  onRename={next => renameGroup(g, next)}
                  onAddFlow={() => add(g)}
                  onDelete={() => deleteGroup(g)}
                  onDragOverGroup={over}
                  onDropGroup={drop}
                />
              )
              return (
                // Keyed by place, not name: storing a new name must not rebuild the rows, or the click that left the name box is lost.
                <tbody key={gi} className="flow-group">
                  {groupFlows.map((f, i) => renderFlowRow(f, i === 0 ? cell : undefined))}
                  {groupFlows.length === 0 && (
                    <tr className="flow-row" onDragOver={over && (e => { e.preventDefault(); over() })} onDrop={drop && (e => { e.preventDefault(); drop() })}>
                      {cell}
                      <td colSpan={COLS_AFTER_GROUP}><button type="button" className="inv-link" onClick={() => add(g)}><Icon name="plus" size={12} /> Add flow</button></td>
                    </tr>
                  )}
                </tbody>
              )
            })}
            {ungrouped.length > 0 && (
              <tbody>
                {ungrouped.map((f, i) => renderFlowRow(f, <NoGroupCell groups={effGroups} rowsBelow={ungrouped.length - i - 1}
                  onAssign={(name, withBelow) => assignGroup(ungrouped.slice(i, withBelow ? undefined : i + 1), name)} />))}
              </tbody>
            )}
          </table>

          <div className="flows-add-bottom">
            <button type="button" className="inv-link" data-tour="add-flow" onClick={() => add()}><Icon name="plus" size={12} /> Add flow</button>
            <button type="button" className="inv-link" onClick={addGroup}><Icon name="plus" size={12} /> Add group</button>
          </div>
        </div>
      )}

      {/* The header's Undo can bring the flow back first: nothing is left to undo here then. */}
      {deleted && !flows.some(f => f.id === deleted.flow.id) && (
        <div className="undo-toast" role="status" aria-live="polite">
          Flow deleted
          <button type="button" className="undo-toast-btn" onClick={undoDelete}>Undo</button>
        </div>
      )}
    </ScrollSection>
  )
}
