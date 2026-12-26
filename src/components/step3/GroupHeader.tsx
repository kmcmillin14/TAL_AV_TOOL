'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from '@/src/design-system/components/Icon'

interface Props {
  name: string
  /** Columns the band's name spans; its total sits in the next one. */
  colsBeforeTotal: number
  count: number
  /** Total vehicle demand for this group = Σ per-flow rawVehicles (fractional). */
  vehicleDemand: number
  autoFocus?: boolean
  isDragOver?: boolean
  onRename: (next: string) => void
  onAddFlow: () => void
  onDelete: () => void
  /** Present only while a flow is being dragged — makes the header a drop
   *  target that moves the dropped flow into this group. */
  onDragOverGroup?: () => void
  onDropGroup?: () => void
}

/**
 * A group's band, the look of ROM Pricing's: name (edited in place, stored on blur or Enter), flow count, a red
 * *Add flow*, its total under the Demand column and a delete that keeps the flows.
 */
export default function GroupHeader({
  name, colsBeforeTotal, count, vehicleDemand, autoFocus, isDragOver,
  onRename, onAddFlow, onDelete, onDragOverGroup, onDropGroup,
}: Props) {
  const [draft, setDraft] = useState(name)
  const inputRef = useRef<HTMLInputElement>(null)

  // A rename from elsewhere replaces the draft (adjusted while rendering, not in an effect).
  const [draftOf, setDraftOf] = useState(name)
  if (draftOf !== name) { setDraftOf(name); setDraft(name) }
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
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
    <tr
      className={`flow-group-header${isDragOver ? ' drag-over' : ''}`}
      onDragOver={onDragOverGroup ? e => { e.preventDefault(); onDragOverGroup() } : undefined}
      onDrop={onDropGroup ? e => { e.preventDefault(); onDropGroup() } : undefined}
    >
      <td colSpan={colsBeforeTotal}>
        <div className="fg-head">
          <input
            ref={inputRef}
            className="fg-name"
            value={draft}
            size={Math.max(6, draft.length)}
            onChange={e => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={e => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
              if (e.key === 'Escape') {
                cancelled.current = true   // the blur below still sees this draft
                ;(e.target as HTMLInputElement).blur()
              }
            }}
            aria-label="Group name"
          />
          <span className="fg-count">{count} {count === 1 ? 'flow' : 'flows'}</span>
          <button type="button" className="inv-link" data-tour="add-flow" onClick={onAddFlow}>
            <Icon name="plus" size={12} /> Add flow
          </button>
        </div>
      </td>
      <td className="fg-demand" title="Vehicles this group’s flows need, before rounding up">{vehicleDemand > 0 && vehicleDemand.toFixed(2)}</td>
      <td className="flow-row-act">
        <button type="button" className="flow-act-btn flow-delete" onClick={onDelete}
          aria-label={`Delete group ${name}`} title="Delete group (keeps its material flows, ungrouped)">
          <Icon name="x" size={14} />
        </button>
      </td>
    </tr>
  )
}
