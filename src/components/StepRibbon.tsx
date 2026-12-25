'use client'

import { useEffect, useRef } from 'react'
import Icon from '@/src/design-system/components/Icon'
import { STEP_LABEL, stepNumber, visibleSteps } from '@/src/lib/features'

/** The ribbon on every page: Home (the opening page, no number: it comes before the project), then the workflow's steps.
 *  `playing`: the step the opening page's animation is showing. */
export default function StepRibbon({ current, playing, onGo }: { current: number | 'home'; playing?: number | null; onGo: (to: number | 'home') => void }) {
  const ref = useRef<HTMLDivElement>(null)
  // Where it scrolls sideways, bring the current step into view.
  useEffect(() => {
    const wrap = ref.current, dot = wrap?.querySelector<HTMLElement>('.step-dot.current')
    if (!wrap || !dot || wrap.scrollWidth <= wrap.clientWidth) return
    wrap.scrollTo({ left: Math.max(0, dot.offsetLeft - (wrap.clientWidth - dot.offsetWidth) / 2), behavior: 'smooth' })
  }, [current])
  const state = (id: number) => (id === current ? 'current' : id === playing ? 'playing' : current !== 'home' && id < Number(current) ? 'complete' : 'upcoming')
  return (
    <nav className="hero-nav" aria-label="Steps">
      <div className="step-dots" ref={ref}>
        <button type="button" className={`step-dot is-home ${current === 'home' ? 'current' : 'complete'}`} aria-label="Home" title="Home" aria-current={current === 'home' ? 'page' : undefined} onClick={() => onGo('home')}>
          <div className="bar" />
          <div className="label"><Icon name="home" size={17} /></div>
        </button>
        {visibleSteps().map(id => (
          <button key={id} type="button" className={`step-dot ${state(id)}`} aria-current={id === current ? 'step' : undefined} onClick={() => onGo(id)}>
            <div className="bar" />
            <div className="label"><span className="num">{stepNumber(id)}</span><span className="name">{STEP_LABEL[id]}</span></div>
          </button>
        ))}
      </div>
    </nav>
  )
}
