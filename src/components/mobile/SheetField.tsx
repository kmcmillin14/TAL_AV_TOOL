'use client'

import { useId, useState, type ReactNode } from 'react'
import BottomSheet from './BottomSheet'

/** A labeled phone field that opens its editor in a BottomSheet. The editor gets `close` for a choice that finishes it. */
export default function SheetField({ label, title = label, value, disabled, children }: {
  label: string; title?: string; value: ReactNode; disabled?: boolean; children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const close = () => setOpen(false)
  return (
    <div className="m-field">
      <span id={`${id}l`} className="m-field-label">{label}</span>
      <button type="button" className="m-input m-pick" onClick={() => setOpen(true)} disabled={disabled} aria-labelledby={`${id}l ${id}v`} aria-haspopup="dialog">
        <span id={`${id}v`} className="m-pick-val">{value}</span>
        <span className="m-pick-chev" aria-hidden>⌄</span>
      </button>
      <BottomSheet open={open} onClose={close} title={title}>{children(close)}</BottomSheet>
    </div>
  )
}
