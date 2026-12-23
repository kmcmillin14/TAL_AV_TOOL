'use client'

import { useState, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max'> & {
  value: number
  onValue: (n: number) => void
  min: number
  max: number
  /** What an emptied box stores. Without it, leaving the box empty brings the value back. */
  blank?: number
  /** Decimals shown while not typing; the stored value keeps its own. */
  decimals?: number
}

/** A number box that lets you type: what is typed stays as typed, each number in range is stored at once, and leaving
 *  the box brings an out-of-range number to the nearest limit. */
export default function NumberBox({ value, onValue, min, max, blank, decimals = 1, onBlur, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const read = (raw: string) => (raw.trim() === '' ? blank : Number(raw))
  const shown = String(+value.toFixed(decimals))
  return (
    <input
      {...rest} type="number" min={min} max={max} inputMode="decimal"
      value={draft ?? shown}
      onChange={e => {
        setDraft(e.target.value)
        const n = read(e.target.value)
        if (n !== undefined && n >= min && n <= max) onValue(n)
      }}
      onBlur={e => {
        // Leaving the box untouched stores nothing: the shown figure is rounded.
        const n = draft === null || draft === shown ? undefined : read(draft)
        if (n !== undefined && Number.isFinite(n) && (n < min || n > max)) onValue(Math.min(max, Math.max(min, n)))
        setDraft(null)
        onBlur?.(e)
      }}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
    />
  )
}
