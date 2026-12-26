'use client'

import { useEffect, useId, useRef, useState, type ComponentProps } from 'react'
import type { Flow, FlowDerived } from '@/src/calc/types'
import { rawDemand, sizedMovesPerHr } from '@/src/calc/flowMetrics'
import Icon from '@/src/design-system/components/Icon'
import FloatingPanel from './FloatingPanel'

/** What a group adds up to. Its vehicles are before rounding up: groups share vehicles, so rounding each would overcount the fleet. */
export function groupTotals(flows: Flow[], derivedByFlowId: Map<string, FlowDerived>) {
  const vehicles = rawDemand(flows, derivedByFlowId)
  const count = `${flows.length} ${flows.length === 1 ? 'flow' : 'flows'}`
  // Until a flow is filled in there is nothing to add up.
  if (vehicles === 0) return { work: count, vehicles: null }
  return { work: `${count}, ${Math.round(sizedMovesPerHr(flows)).toLocaleString('en-US')} moves/hr`, vehicles: vehicles.toFixed(2) }
}

/** A group's name, edited in place: stored on blur or Enter, put back on Escape or when emptied. */
export function GroupName({ name, autoFocus, onFocused, onRename }: {
  name: string
  autoFocus?: boolean
  /** The box has the cursor: it need not take it again when its row is rebuilt. */
  onFocused: () => void
  onRename: (next: string) => void
}) {
  const [draft, setDraft] = useState(name)
  const inputRef = useRef<HTMLInputElement>(null)

  // A rename from elsewhere replaces the draft (adjusted while rendering, not in an effect).
  const [draftOf, setDraftOf] = useState(name)
  if (draftOf !== name) { setDraftOf(name); setDraft(name) }
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus({ preventScroll: true })
      inputRef.current.select()
      inputRef.current.scrollIntoView({ block: 'center' })   // clear of the bottom bar
    }
  }, [autoFocus])

  const cancelled = useRef(false)
  const commit = () => {
    if (cancelled.current) { cancelled.current = false; setDraft(name); return }
    const v = draft.trim()
    if (v && v !== name) onRename(v)
    else setDraft(name)
  }

  return (
    <input
      ref={inputRef}
      className="fg-name"
      value={draft}
      title={name}
      onFocus={onFocused}
      onChange={e => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={e => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          cancelled.current = true   // the blur below still sees this draft
          e.currentTarget.blur()
        }
      }}
      aria-label="Group name"
    />
  )
}

/** Deletes a group and keeps its flows. */
export const DeleteGroupButton = ({ name, onDelete }: { name: string; onDelete: () => void }) => (
  <button type="button" className="flow-act-btn flow-delete" onClick={onDelete} aria-label={`Delete group ${name}`} title="Delete group (keeps its material flows, ungrouped)"><Icon name="x" size={14} /></button>
)

interface CellProps {
  name: string
  flows: Flow[]
  derivedByFlowId: Map<string, FlowDerived>
  autoFocus?: boolean
  isDragOver?: boolean
  onNameFocused: () => void
  onRename: (next: string) => void
  onAddFlow: () => void
  onDelete: () => void
  /** Takes a dropped flow into this group; present only while one is being dragged. Stops there: the cell sits in its first
   *  flow's row, which would take the drop as its own. */
  dropProps?: Pick<ComponentProps<'td'>, 'onDragOver' | 'onDrop'>
}

/** A group's cell, beside all its rows: its name, what its flows add up to, add a flow, and a delete that keeps the flows. */
export function GroupCell({ name, flows, derivedByFlowId, autoFocus, isDragOver, onNameFocused, onRename, onAddFlow, onDelete, dropProps }: CellProps) {
  const { work, vehicles } = groupTotals(flows, derivedByFlowId)
  return (
    <td
      className={`fg-cell${isDragOver ? ' drag-over' : ''}`}
      rowSpan={Math.max(1, flows.length)}
      {...dropProps}
    >
      <GroupName name={name} autoFocus={autoFocus} onFocused={onNameFocused} onRename={onRename} />
      <div className="fg-work">{work}</div>
      <div className="fg-foot">
        <span title="Vehicles this group’s flows need, before rounding up">{vehicles && <><b>{vehicles}</b> vehicles</>}</span>
        <span className="fg-acts">
          <button type="button" className="flow-act-btn" onClick={onAddFlow} aria-label={`Add flow to ${name}`} title="Add a flow to this group"><Icon name="plus" size={14} /></button>
          <DeleteGroupButton name={name} onDelete={onDelete} />
        </span>
      </div>
    </td>
  )
}

/** The same cell for a flow with no group: pick one of the project's groups or name a new one. */
export function NoGroupCell({ groups, rowsBelow, onAssign }: {
  groups: string[]
  /** How many more flows without a group follow this one. */
  rowsBelow: number
  onAssign: (group: string, withRowsBelow: boolean) => void
}) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <td className="fg-cell is-none">
      <button ref={triggerRef} type="button" className="fg-add" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Icon name="plus" size={12} /> Group
      </button>
      <FloatingPanel anchorRef={triggerRef} open={open} onClose={() => setOpen(false)} className="fg-panel" label="Put this flow in a group">
        <GroupPicker groups={groups} rowsBelow={rowsBelow} onAssign={onAssign} />
      </FloatingPanel>
    </td>
  )
}

function GroupPicker({ groups, rowsBelow, onAssign }: Parameters<typeof NoGroupCell>[0]) {
  const [name, setName] = useState('')
  const [below, setBelow] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const id = useId()
  useEffect(() => { inputRef.current?.focus() }, [])
  const typed = name.trim()
  return (
    <>
      <form className="fg-new" onSubmit={e => {
        e.preventDefault()
        if (typed) onAssign(groups.find(g => g.toLowerCase() === typed.toLowerCase()) ?? typed, below)
      }}>
        <input ref={inputRef} value={name} onChange={e => setName(e.target.value)} placeholder="New group name" aria-label="New group name" />
        <button type="submit" className="btn primary" disabled={!typed}>Add</button>
      </form>
      {groups.length > 0 && (
        <div className="fg-list" role="group" aria-labelledby={id}>
          <div className="fg-list-head" id={id}>Your groups</div>
          {groups.map(g => <button key={g} type="button" className="header-menu-item" onClick={() => onAssign(g, below)}>{g}</button>)}
        </div>
      )}
      {rowsBelow > 0 && (
        <label className="fg-below">
          <input type="checkbox" checked={below} onChange={e => setBelow(e.target.checked)} />
          {rowsBelow === 1 ? 'Also the row below' : `Also the ${rowsBelow} rows below`}
        </label>
      )}
    </>
  )
}
