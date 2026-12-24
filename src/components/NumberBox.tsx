'use client'

import type { InputHTMLAttributes } from 'react'
import TypedInput from './TypedInput'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max'> & {
  /** Undefined shows an empty box. */
  value: number | undefined
  onValue: (n: number) => void
  min: number
  max: number
  /** What an emptied box stores, and so what shows as an empty box. Without it, leaving the box empty brings the value back. */
  blank?: number
  /** Decimals shown while not typing; the stored value keeps its own. */
  decimals?: number
}

/** A number box that lets you type: what is typed stays as typed, each number in range is stored at once, and leaving
 *  the box brings an out-of-range number to the nearest limit. */
export default function NumberBox({ value, onValue, min, max, blank, decimals = 1, onBlur, ...rest }: Props) {
  const read = (raw: string) => (raw.trim() === '' ? blank : Number(raw))
  const shown = value === undefined || value === blank ? '' : String(+value.toFixed(decimals))
  return (
    <TypedInput
      placeholder={blank === undefined ? undefined : String(blank)}
      {...rest} type="number" min={min} max={max} inputMode="decimal" shown={shown}
      onText={raw => {
        const n = read(raw)
        if (n !== undefined && n >= min && n <= max) onValue(n)
      }}
      onBlur={e => {
        // Leaving the box untouched stores nothing: the shown figure is rounded.
        const n = e.target.value === shown ? undefined : read(e.target.value)
        if (n !== undefined && Number.isFinite(n) && (n < min || n > max)) onValue(Math.min(max, Math.max(min, n)))
        onBlur?.(e)
      }}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
    />
  )
}
