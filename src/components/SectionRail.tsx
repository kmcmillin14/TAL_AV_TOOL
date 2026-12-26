'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { percentOf, type Progress } from '@/src/lib/completeness'

export interface RailItem {
  id: string        // anchor id on the page
  num: string
  short: string
  tier: string      // band heading, shown where it changes
  /** Its key questions; a total of 0 shows no ring. */
  progress: Progress
  /** A flagged answer in it is blank. */
  flagged?: boolean
}

/** A section's ring: grey, red as it fills, a green tick when done. */
function Ring({ progress }: { progress: Progress }) {
  const pct = percentOf(progress)
  return (
    <svg className={`section-ring${pct === 100 ? ' is-done' : ''}`} viewBox="0 0 18 18" aria-hidden>
      {progress.total > 0 && <circle cx="9" cy="9" r="7" className="section-ring-track" />}
      {pct > 0 && <circle cx="9" cy="9" r="7" className="section-ring-fill" pathLength={100} strokeDasharray={`${pct} 100`} transform="rotate(-90 9 9)" />}
      {pct === 100 && <path d="M6 9.2l2 2 4-4.2" className="section-ring-tick" />}
    </svg>
  )
}

/** The section list beside a long form: how complete it is, a ring per section, the one on screen highlighted, a
 *  click scrolls to it. Shared by Intake and the customer questionnaire. */
export default function SectionRail({ items, overall, children }: { items: RailItem[]; overall: Progress; children?: ReactNode }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '')
  const ids = items.map(s => s.id).join(' ')

  useEffect(() => {
    // Highlight the section currently closest to the top of the viewport.
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.filter(e => e.isIntersecting)
        if (visible.length === 0) return
        const top = visible.reduce((a, b) => (a.intersectionRatio >= b.intersectionRatio ? a : b))
        if (top.target.id) setActiveId(top.target.id)
      },
      { rootMargin: '-30% 0px -60% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    )
    for (const id of ids.split(' ')) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [ids])

  const goTo = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActiveId(id)
  }

  const pct = percentOf(overall)
  return (
    <nav className="section-nav" aria-label="Section navigation">
      <div className="section-nav-progress" data-tour="progress">
        <div className="section-nav-progress-head"><span>Complete</span><b>{pct}%</b></div>
        <div className="section-nav-progress-bar" aria-hidden>
          <div className="section-nav-progress-fill" style={{ width: `${pct}%` }} />
        </div>
        {children}
      </div>
      <ul className="section-nav-list">
        {items.map((s, i) => {
          const p = percentOf(s.progress)
          return (
            <li key={s.id}>
              {(i === 0 || items[i - 1].tier !== s.tier) && <div className="section-nav-tier">{s.tier}</div>}
              <button type="button" className={`section-nav-item${activeId === s.id ? ' active' : ''}`} onClick={() => goTo(s.id)}
                aria-label={s.flagged ? `${s.short}: a flagged answer is blank` : undefined}>
                <Ring progress={s.progress} />
                <span className="section-nav-num">{s.num}</span>
                <span className="section-nav-label">{s.short}</span>
                {s.progress.total > 0 && <span className={`section-nav-pct${p === 100 ? ' is-done' : ''}`}>{p}%</span>}
                {s.flagged && <span className="section-nav-req" title="A flagged answer is blank">*</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
