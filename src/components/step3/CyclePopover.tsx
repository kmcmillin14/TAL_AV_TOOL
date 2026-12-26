'use client'

import { useEffect, useRef } from 'react'
import type { CycleBreakdown } from '@/src/calc/types'

interface Props {
  breakdown: CycleBreakdown
  onClose: () => void
  triggerRef: React.RefObject<HTMLElement | null>
}

function fmt(sec: number): string {
  return `${sec.toFixed(1)}s`
}

export default function CyclePopover({ breakdown, onClose, triggerRef }: Props) {
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (popoverRef.current?.contains(target)) return
      if (triggerRef.current?.contains(target)) return
      onClose()
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose, triggerRef])

  // Composition bar — the share of the cycle each phase takes, labeled.
  const travelSec = breakdown.travelLoadedSec + breakdown.travelEmptySec
  const transferSec = breakdown.pickSec + breakdown.dropSec
  const segments = [
    { label: 'Travel', sec: travelSec, cls: 'cab-travel' },
    { label: 'Transfer', sec: transferSec, cls: 'cab-transfer' },
    { label: 'Lift', sec: breakdown.liftTimeSec, cls: 'cab-lift' },
  ].filter(s => s.sec > 0)

  return (
    <div ref={popoverRef} className="cycle-popover" role="dialog" aria-label="Cycle breakdown">
      <div className="cycle-popover-head">
        <span className="cycle-popover-title">Cycle breakdown</span>
        <span className="cycle-popover-tag">{breakdown.speedBasis}</span>
      </div>
      {breakdown.totalSec > 0 && (
        <div className="cycle-popover-comp">
          <div className="cycle-comp-bar">
            {segments.map(s => (
              <span key={s.label} className={`cab-seg ${s.cls}`} style={{ flexGrow: s.sec / breakdown.totalSec }} />
            ))}
          </div>
          <div className="cycle-comp-legend mono">
            {segments.map(s => (
              <span key={s.label} className={`cycle-comp-key ${s.cls}`}>{s.label} {fmt(s.sec)}</span>
            ))}
          </div>
        </div>
      )}
      <dl className="cycle-popover-list">
        <div className="cycle-popover-subhead">Round-trip travel</div>
        <div className="cycle-popover-row cycle-popover-row-indent">
          <dt>Travel loaded</dt>
          <dd className="mono">{fmt(breakdown.travelLoadedSec)}</dd>
        </div>
        <div className="cycle-popover-row cycle-popover-row-indent">
          <dt>Travel empty</dt>
          <dd className="mono">{fmt(breakdown.travelEmptySec)}</dd>
        </div>
        <div className="cycle-popover-row">
          <dt>Pick up</dt>
          <dd className="mono">{fmt(breakdown.pickSec)}</dd>
        </div>
        <div className="cycle-popover-row">
          <dt>Drop off</dt>
          <dd className="mono">{fmt(breakdown.dropSec)}</dd>
        </div>
        <div className="cycle-popover-row">
          <dt>Lift{breakdown.liftHeightFt > 0 ? ` (${breakdown.liftHeightFt.toFixed(1)} ft)` : ''}</dt>
          <dd className="mono">{fmt(breakdown.liftTimeSec)}</dd>
        </div>
        <div className="cycle-popover-row total">
          <dt>Total</dt>
          <dd className="mono">{fmt(breakdown.totalSec)}</dd>
        </div>
      </dl>
    </div>
  )
}
