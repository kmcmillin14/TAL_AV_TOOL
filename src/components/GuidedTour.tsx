'use client'

import { useEffect, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import Icon from '@/src/design-system/components/Icon'

// The walkthrough: opened only from the header's Help (?) menu → Walkthrough. It never
// opens on its own (owner, 2026-12-07).

interface GuideStep {
  /** CSS selector for the element to highlight with `.tour-highlight`. */
  target: string
  title: string
  body: string
}

// Anchored to the always-present header step bar. The intro spotlights the whole
// nav; each following step highlights one tab. Framed by the Cut → Connect → Add
// engineering discipline the tool is built around.
const STEPS: GuideStep[] = [
  {
    target: '.hero-nav .step-dots',
    title: 'Seven steps, one flow',
    body: 'This tool sizes, verifies and prices an AGV/AMR fleet in seven steps. The engineering discipline behind it: Cut waste → Connect the moves → Add the economics. Here is where each step lives.',
  },
  {
    target: '.hero-nav .step-dot:nth-child(2)',
    title: '① Requirements',
    body: 'Capture what you move, how it transfers, and the environment. These answers qualify vehicles — nothing here is required to move on.',
  },
  {
    target: '.hero-nav .step-dot:nth-child(3)',
    title: '② Vehicles',
    body: 'See which vehicles pass your requirements (green / yellow / red). Informational — you never pick a vehicle here; you just learn the candidates.',
  },
  {
    target: '.hero-nav .step-dot:nth-child(4)',
    title: '③ Fleet Engine',
    body: 'Define your material flows and assign a vehicle to each. This is the heart of the tool — cycle times and raw demand compute live as you go.',
  },
  {
    target: '.hero-nav .step-dot:nth-child(5)',
    title: '④ Simulation',
    body: 'Optional: see how the fleet operates, and check it on the site layout — the fleet reads Verified, or a new count is suggested.',
  },
  {
    target: '.hero-nav .step-dot:nth-child(6)',
    title: '⑤ Pricing',
    body: 'The quotation — hardware, software, professional services and adders — then the return: CAPEX, payback and cost of ownership.',
  },
  {
    target: '.hero-nav .step-dot:nth-child(7)',
    title: '⑥ Export',
    body: 'Choose the presentation’s sections and download it, with the internal workbook and the project file.',
  },
]


// ─── Highlight helpers ────────────────────────────────────────────────────────

const HIGHLIGHT_CLASS = 'tour-highlight'

/** Remove the highlight ring from any currently-highlighted elements. */
function clearHighlight(): void {
  document.querySelectorAll<HTMLElement>(`.${HIGHLIGHT_CLASS}`).forEach(el => {
    el.classList.remove(HIGHLIGHT_CLASS)
  })
}

/** Apply the highlight ring to the target selector; returns whether it found a target. */
function applyHighlight(selector: string | null): boolean {
  clearHighlight()
  if (!selector) return false
  const el = document.querySelector<HTMLElement>(selector)
  if (!el) return false
  el.classList.add(HIGHLIGHT_CLASS)
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  return true
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function GuidedTour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const last = i === STEPS.length - 1

  // Highlight the step's target while open; clean up on close/unmount.
  useEffect(() => {
    if (!open) { clearHighlight(); return }
    applyHighlight(step.target)
    return () => clearHighlight()
  }, [open, step.target])

  // Each opening starts from the first step.
  useEffect(() => { if (open) setI(0) }, [open])

  const finish = useCallback(() => { clearHighlight(); onClose() }, [onClose])

  // Escape closes (no scroll lock — the walkthrough lets the user scroll).
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') finish() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, finish])

  const back = () => setI(n => Math.max(0, n - 1))
  const next = () => (last ? finish() : setI(i + 1))

  // ── Render ─────────────────────────────────────────────────────────────────

  if (!open || typeof document === 'undefined') return null


  return createPortal(
    <div className="tour-root">
      {/* No scrim — page remains fully visible and interactive. The .tour-highlight
          class on the target element provides the active-section treatment. */}

      <div className="tour-card" role="dialog" aria-label="Guided tour">
        <div className="tour-card-head">
          <span className="tour-step-count mono">{i + 1} / {STEPS.length}</span>
          <button type="button" className="tour-skip" onClick={finish}>Skip<Icon name="x" size={13} /></button>
        </div>
        <h3 className="tour-title">{step.title}</h3>
        <p className="tour-body">{step.body}</p>
        <div className="tour-dots" aria-hidden>
          {STEPS.map((_, n) => <span key={n} className={`tour-dot${n === i ? ' is-on' : ''}`} />)}
        </div>
        <div className="tour-actions">
          {i > 0
            ? <button type="button" className="btn ghost" onClick={back}>Back</button>
            : <span />}
          <button type="button" className="btn primary" onClick={next}>
            {last ? 'Get started' : 'Next'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
