'use client'

import { useState, type ReactNode } from 'react'
import BottomSheet from './BottomSheet'

/** A labeled phone field that opens its editor in a BottomSheet. The editor gets `close` for a choice that finishes it. */
export default function SheetField({ label, title = label, value, disabled, children }: {
  label: string; title?: string; value: ReactNode; disabled?: boolean; children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <div className="m-field">
      <span className="m-field-label">{label}</span>
      <button type="button" className="m-input m-pick" onClick={() => setOpen(true)} disabled={disabled} aria-label={label} aria-haspopup="dialog">
        <span className="m-pick-val">{value}</span>
        <span className="m-pick-chev" aria-hidden>⌄</span>
      </button>
      <BottomSheet open={open} onClose={close} title={title}>{children(close)}</BottomSheet>
    </div>
  )
}
