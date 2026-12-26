'use client'

import type { ReactNode } from 'react'
import SheetField from './SheetField'

export interface SheetOption {
  id: string
  label: string
  dot?: string          // optional color dot (vehicle chips)
  sub?: string          // optional secondary line
}

interface Props {
  label: string
  value: string | undefined
  options: SheetOption[]
  placeholder?: string
  sheetTitle?: string
  onChange: (id: string) => void
  /** Optional custom trigger content (defaults to the selected option's label). */
  renderValue?: (opt: SheetOption | undefined) => ReactNode
}

/**
 * A labeled field whose value opens a BottomSheet list of options — the
 * phone-native replacement for a desktop dropdown. Generic; used for the
 * vehicle and group pickers in the flow sheet.
 */
export default function SheetSelect({ label, value, options, placeholder = 'Select', sheetTitle, onChange, renderValue }: Props) {
  const selected = options.find(o => o.id === value)
  return (
    <SheetField label={label} title={sheetTitle}
      value={renderValue ? renderValue(selected)
        : selected ? (<>{selected.dot && <span className="m-dot" style={{ background: selected.dot }} />}{selected.label}</>)
        : <span className="m-pick-ph">{placeholder}</span>}>
      {close => options.map(o => (
          <button
            key={o.id}
            type="button"
            className={`m-sheet-opt${o.id === value ? ' is-sel' : ''}`}
            onClick={() => { onChange(o.id); close() }}
          >
            {o.dot && <span className="m-dot" style={{ background: o.dot }} />}
            <span className="m-sheet-opt-main">
              {o.label}
              {o.sub && <span className="m-sheet-opt-sub">{o.sub}</span>}
            </span>
            {o.id === value && <span className="m-sheet-opt-check" aria-hidden>✓</span>}
          </button>
        ))}
    </SheetField>
  )
}
