'use client'

// The header's Clear button (spec: header, *Clear — press and hold*). Clearing a whole project is one
// destructive action, so it asks for a held press instead of a confirm dialog: a red fill sweeps across
// the button for `holdMs`, and only a press that lasts the full sweep clears. Letting go early cancels;
// a quick click shows a one-line hint.
import { useEffect, useRef, useState } from 'react'
import Icon from '@/src/design-system/components/Icon'

const HOLD_KEYS = new Set([' ', 'Enter'])

export default function HoldToClearButton({ onConfirm, holdMs = 900 }: { onConfirm: () => void; holdMs?: number }) {
  const [holding, setHolding] = useState(false)
  const [hint, setHint] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const start = () => {
    if (timer.current) return
    setHint(false)
    setHolding(true)
    timer.current = setTimeout(() => {
      timer.current = null
      setHolding(false)
      onConfirm()
    }, holdMs)
  }
  /** Ends a press. One released before the sweep finished cancels and shows the hint. */
  const cancel = (showHint: boolean) => {
    if (!timer.current) return
    clearTimeout(timer.current)
    timer.current = null
    setHolding(false)
    if (showHint) {
      setHint(true)
      if (hintTimer.current) clearTimeout(hintTimer.current)
      hintTimer.current = setTimeout(() => setHint(false), 1800)
    }
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
    if (hintTimer.current) clearTimeout(hintTimer.current)
  }, [])

  return (
    <span className="tbtn-clear-wrap">
      <button
        type="button"
        className={`tbtn-clear${holding ? ' is-holding' : ''}`}
        style={{ '--hold-ms': `${holdMs}ms` } as React.CSSProperties}
        aria-label="Clear all project data: press and hold"
        title="Press and hold to clear the project"
        onPointerDown={e => { if (e.button === 0) start() }}
        onPointerUp={() => cancel(true)}
        onPointerLeave={() => cancel(false)}
        onPointerCancel={() => cancel(false)}
        onKeyDown={e => { if (HOLD_KEYS.has(e.key)) { e.preventDefault(); if (!e.repeat) start() } }}
        onKeyUp={e => { if (HOLD_KEYS.has(e.key)) cancel(true) }}
        onBlur={() => cancel(false)}
        onContextMenu={e => e.preventDefault()}
      >
        <span className="tbtn-clear-fill" aria-hidden />
        <Icon name="trash" />
        Clear
      </button>
      {hint && <span className="tbtn-clear-hint" role="status">Press and hold to clear</span>}
    </span>
  )
}
