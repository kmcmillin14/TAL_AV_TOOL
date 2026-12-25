'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from '@/src/design-system/components/Icon'
import type { activeRequirements } from '@/src/calc/trafficLight'

/** Short labels for the Active Requirements strip. The gate NAMES are written
 *  for the compatibility matrix, where there is room — "Operating Environment"
 *  alone was a 104px tag. With nine gates live the strip ran to 1,870px of
 *  content in a 1,536px row and wrapped to two lines.
 *
 *  Keyed by gate id with a fallback to the full name, so a gate added later
 *  degrades to its long label rather than disappearing. `reqShortNames.test.ts`
 *  asserts every gate currently in the registry has an entry. */
export const REQ_SHORT: Record<string, string> = {
  weight: 'Weight',
  payload_type: 'Payload',
  load_size: 'Size',
  transfer_method: 'Transfer',
  lift_height: 'Lift',
  outdoor: 'Env',
  temperature_env: 'Temp',
  ramp: 'Ramp',
  pallet_entry: 'Pallet',
  pallet_stacking: 'Stacking',
  site_conditions: 'Site',
  special_work: 'Special',
  stop_type: 'Location',
  network: 'Wi-Fi',
  drive_aisle: 'Drive aisle',
  racking_aisle: 'Rack aisle',
  stretch_wrap: 'Wrap',
  bottom_boards: 'Boards',
  cart_train: 'Train',
  certifications: 'Certs',
}

/** Every requirement being checked, on one line: the ones that fit, then *+N more* to open the rest. */
export default function RequirementsStrip({ reqs }: { reqs: ReturnType<typeof activeRequirements> }) {
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(0)
  // The list wraps and shows its first line only, so what does not fit sits on a lower line.
  useEffect(() => {
    const el = list.current
    if (!el) return
    const count = () => {
      const tags = [...el.children] as HTMLElement[]
      setHidden(tags.filter(t => t.offsetTop > tags[0].offsetTop).length)
    }
    const ro = new ResizeObserver(count)   // also counts once at the start
    // The tags too: they change width when Toyota Type loads, and the list then keeps its own size.
    for (const box of [el, ...el.children]) ro.observe(box)
    return () => ro.disconnect()
  }, [reqs])
  return (
    <div className="req-summary" data-tour="requirements">
      <span className="req-summary-label">
        <Icon name="info" size={12} /> Active Requirements
        <span className="req-count mono">{reqs.length}</span>
      </span>
      <div ref={list} id="req-list" className={`req-list${open ? ' is-open' : ''}`}>
        {reqs.map(r => (
          <span key={r.id} className={`req-tag is-${r.severity}`}
            title={`${r.name}: ${r.value} — ${r.severity === 'hard' ? 'hard gate: a vehicle that fails this is RED' : 'soft gate: a vehicle that fails this is YELLOW'}`}>
            <span className="req-k">{REQ_SHORT[r.id] ?? r.name}</span>
            <strong>{r.value}</strong>
          </span>
        ))}
      </div>
      {hidden > 0 && (
        <button type="button" className="inv-link" aria-expanded={open} aria-controls="req-list" onClick={() => setOpen(!open)}>
          {open ? 'Show less' : `+${hidden} more`}
        </button>
      )}
    </div>
  )
}
