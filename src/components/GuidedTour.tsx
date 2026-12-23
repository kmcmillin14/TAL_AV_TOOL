'use client'

import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import Icon from '@/src/design-system/components/Icon'
import { firstStop, TOUR_STOPS } from '@/src/content/tour'
import { STEP_LABEL } from '@/src/lib/features'
import { rootZoom } from '@/src/lib/rootZoom'
import { endStepTour, goToStop, type Tour } from '@/src/lib/tour'

const GAP = 14, EDGE = 12, RING = 6

/** The stop's control, if it is on screen in this layout. */
const findTarget = (at: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-tour="${at}"]`)].find(el => el.getClientRects().length > 0)

/** The walkthrough's card, beside a ring around the real control. Opened only from the header's ? menu (owner,
 *  2026-12-07). The page stays visible and usable. */
export default function GuidedTour({ tour, step }: { tour: Tour; step: number }) {
  const router = useRouter()
  const root = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const { i, back, projectId } = tour
  const stop = TOUR_STOPS[i]
  const here = stop.step === step

  // Arriving on a step by the ribbon: the full walkthrough carries on from that step, one step's closes.
  useEffect(() => {
    if (here) return
    if (back) goToStop(firstStop(step))
    else endStepTour()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on arrival only: *Next* sets the stop before the page changes
  }, [])

  // Ring and card follow the control every frame: pages load, scroll and resize under them.
  useEffect(() => {
    if (!here) return
    next.current?.focus({ preventScroll: true })
    let frame = 0, shown: HTMLElement | undefined
    const zoom = rootZoom()
    const draw = () => {
      frame = requestAnimationFrame(draw)
      const c = card.current, r = ring.current
      if (!c || !r || !root.current) return
      const el = findTarget(stop.at)
      // A pop-up over the page hides the walkthrough until it closes, unless the control is in it.
      const popup = document.querySelector('[aria-modal="true"]')
      root.current.style.visibility = popup && !(el && popup.contains(el)) ? 'hidden' : ''
      if (el && el !== shown) {
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: still ? 'auto' : 'smooth' })
      }
      shown = el
      r.style.display = el ? '' : 'none'
      if (!el) { c.style.left = c.style.top = c.style.bottom = ''; return }
      const b = el.getBoundingClientRect(), k = c.getBoundingClientRect()
      const w = document.documentElement.clientWidth, h = window.innerHeight
      r.style.left = `${b.left / zoom - RING}px`; r.style.top = `${b.top / zoom - RING}px`
      r.style.width = `${b.width / zoom + 2 * RING}px`; r.style.height = `${b.height / zoom + 2 * RING}px`
      if (w <= 700) {   // phones: docked at the bottom, or at the top when it would cover the control
        const under = b.bottom > h - k.height - 2 * EDGE
        c.style.left = ''; c.style.top = under ? `${EDGE}px` : ''; c.style.bottom = under ? 'auto' : ''
        return
      }
      const clamp = (v: number, max: number) => Math.max(EDGE, Math.min(v, max - EDGE))
      let left = clamp(b.left, w - k.width), top = b.bottom + GAP
      if (top + k.height > h - EDGE) top = b.top - GAP - k.height
      if (top < EDGE) {   // taller than the space above and below: beside it, or over its corner
        top = clamp(b.top, h - k.height)
        const right = b.right + GAP, before = b.left - GAP - k.width
        if (right + k.width < w) left = right
        else if (before > 0) left = before
        else left = clamp(b.right - k.width - GAP, w - k.width)
      }
      c.style.left = `${left / zoom}px`; c.style.top = `${top / zoom}px`; c.style.bottom = 'auto'
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [here, stop.at])

  const close = () => {
    if (back) router.push(back)
    else endStepTour()
  }

  if (!here) return null

  const go = (to: number) => {
    goToStop(to)
    if (TOUR_STOPS[to].step !== step) router.push(`/projects/${projectId}/step${TOUR_STOPS[to].step}`)
  }
  const first = firstStop(step)
  const inStep = TOUR_STOPS.filter(s => s.step === step).length
  const after = TOUR_STOPS[i + 1]
  const leaving = !back && after && after.step !== step   // one step's last stop offers the next step

  return createPortal(
    <div className="tour-root" ref={root}>
      <div className="tour-ring" ref={ring} style={{ display: 'none' }} />
      <div className="tour-card" ref={card} role="dialog" aria-label="Walkthrough"
        /* Only with the focus in the card (each stop puts it there): elsewhere Escape belongs to the page's own pop-ups. */
        onKeyDown={e => { if (e.key === 'Escape') close() }}>
        <div className="tour-card-head">
          <span>{STEP_LABEL[step]}, {back ? `${i + 1} of ${TOUR_STOPS.length}` : `${i - first + 1} of ${inStep}`}</span>
          <button type="button" className="tour-close" onClick={close}>Close<Icon name="x" size={13} /></button>
        </div>
        <div aria-live="polite">
          <h3 className="tour-title">{stop.title}</h3>
          <p className="tour-body">{stop.body}</p>
          {back && i === 0 && <p className="tour-body">This is a made-up project. Yours stays saved.</p>}
        </div>
        <div className="tour-actions">
          {i > (back ? 0 : first) && <button type="button" className="btn ghost" onClick={() => go(i - 1)}>Back</button>}
          {leaving && <button type="button" className="btn ghost" onClick={close}>Done</button>}
          <button type="button" className="btn primary" ref={next} onClick={() => (after ? go(i + 1) : close())}>
            {!after ? (back ? 'Back to my project' : 'Done') : leaving ? `Next: ${STEP_LABEL[after.step]}` : 'Next'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
