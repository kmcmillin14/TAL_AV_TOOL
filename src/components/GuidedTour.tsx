'use client'

import { useEffect, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import Icon from '@/src/design-system/components/Icon'
import { visibleSteps } from '@/src/lib/features'

// The walkthrough: opened only from the header's Help (?) menu → Walkthrough. It never
// opens on its own (owner, 2026-12-07).

interface GuideStep {
  /** CSS selector for the element to highlight with `.tour-highlight`. */
  target: string
  /** The workflow step this card introduces (its tab is found by position, so a hidden step shifts the rest). */
  step?: number
  title: string
  body: string
}

// Anchored to the always-present header step bar. The intro spotlights the whole
// nav; each following step highlights one tab. Framed by the Cut → Connect → Add
// engineering discipline the tool is built around.
const ALL_STEPS: (Omit<GuideStep, 'target'> & { target?: string })[] = [
  {
    target: '.hero-nav .step-dots',
    title: 'Seven steps, one flow',
    body: 'This tool sizes, verifies and prices an AGV/AMR fleet in seven steps. The engineering discipline behind it: Cut waste → Connect the moves → Add the economics. Here is where each step lives.',
  },
  {
    step: 1,
    title: 'Requirements',
    body: 'Capture what you move, how it transfers, and the environment. These answers qualify vehicles — nothing here is required to move on.',
  },
  {
    step: 2,
    title: 'Vehicles',
    body: 'See which vehicles pass your requirements (green / yellow / red). Informational — you never pick a vehicle here; you just learn the candidates.',
  },
  {
    step: 3,
    title: 'Fleet Engine',
    body: 'Define your material flows and assign a vehicle to each. This is the heart of the tool — cycle times and raw demand compute live as you go.',
  },
  {
    step: 4,
    title: 'Simulation',
    body: 'Optional: see how the fleet operates, and check it on the site layout — the fleet reads Verified, or a new count is suggested.',
  },
  {
    step: 5,
    title: 'Pricing',
    body: 'The quotation — hardware, software, professional services and adders — then the return: CAPEX, payback and cost of ownership.',
  },
  {
    step: 6,
    title: 'Export',
    body: 'Choose the presentation’s sections and download it, with the internal workbook and the project file.',
  },
]


const CIRCLED = '⓪①②③④⑤⑥'
/** The cards for the visible workflow: a hidden step's card drops out; the others point at their tab by
 *  position and take its number. */
function tourSteps(): GuideStep[] {
  const shown = visibleSteps()
  const words = shown.length === 7 ? 'Seven' : 'Six'
  return ALL_STEPS.filter(g => g.step == null || shown.includes(g.step)).map(g => {
    if (g.step == null) return { ...g, target: g.target ?? '', title: g.title.replace('Seven', words), body: g.body.replace('seven', words.toLowerCase()) }
    const pos = shown.indexOf(g.step)
    return { ...g, target: `.hero-nav .step-dot:nth-child(${pos + 1})`, title: `${CIRCLED[pos]} ${g.title}` }
  })
}
const STEPS = tourSteps()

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

/** Mounted only while open, so each opening starts at the first step. */
export default function GuidedTour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const last = i === STEPS.length - 1

  // Highlight the step's target; clean up on step change and close (unmount).
  useEffect(() => {
    applyHighlight(step.target)
    return () => clearHighlight()
  }, [step.target])

  const finish = useCallback(() => { clearHighlight(); onClose() }, [onClose])

  // Escape closes (no scroll lock — the walkthrough lets the user scroll).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') finish() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [finish])

  const back = () => setI(n => Math.max(0, n - 1))
  const next = () => (last ? finish() : setI(i + 1))

  // ── Render ─────────────────────────────────────────────────────────────────

  if (typeof document === 'undefined') return null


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
