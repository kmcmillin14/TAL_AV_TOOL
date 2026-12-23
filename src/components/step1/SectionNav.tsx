'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FORM_SECTIONS, TIER_LABELS, sectionStatus, type SectionStatus } from '@/src/lib/constants/sections'
import type { ProjectFormData } from '@/src/lib/validations/schemas'
import type { StoredProject } from '@/src/lib/storage'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { fetchVehiclesCached } from '@/src/lib/vehicleCache'
import { fitSummary } from '@/src/lib/roadStatus'

interface Props {
  values: Partial<ProjectFormData>
  /** Links the fit panel to this project's library; omitted on an unsaved project. */
  projectId?: string
}

function dotClass(status: SectionStatus): string {
  switch (status) {
    case 'complete':    return 'section-dot complete'
    case 'partial':     return 'section-dot partial'
    case 'optional':    return 'section-dot optional'
    default:            return 'section-dot untouched'
  }
}

export default function SectionNav({ values, projectId }: Props) {
  const [activeId, setActiveId] = useState<string>(FORM_SECTIONS[0].id)
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  useEffect(() => { fetchVehiclesCached().then(setVehicles).catch(() => {}) }, [])
  // The fit panel counts the fit check's own list (spec: Step 1, *Fit check panel*),
  // so it can never disagree with the verdicts the library shows.
  const fit = fitSummary(values as StoredProject, vehicles)

  useEffect(() => {
    // Highlight the section currently closest to the top of the viewport.
    const observer = new IntersectionObserver(
      entries => {
        // Pick the entry with the highest intersectionRatio that's currently intersecting.
        const visible = entries.filter(e => e.isIntersecting)
        if (visible.length === 0) return
        const top = visible.reduce((a, b) => a.intersectionRatio >= b.intersectionRatio ? a : b)
        if (top.target.id) setActiveId(top.target.id)
      },
      { rootMargin: '-30% 0px -60% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    )
    for (const s of FORM_SECTIONS) {
      const el = document.getElementById(s.id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])

  const handleClick = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActiveId(id)
  }

  const pct = Math.round((fit.answered / fit.total) * 100)

  return (
    <nav className="section-nav" aria-label="Section navigation">
      <div className="section-nav-progress" data-tour="progress">
        <div className="section-nav-progress-pct">{fit.answered}<span className="section-nav-progress-of"> / {fit.total}</span></div>
        <div className="section-nav-progress-stat">Fit checks answered</div>
        <div className="section-nav-progress-bar">
          <div className="section-nav-progress-fill" style={{ width: `${pct}%` }} />
        </div>
        {fit.answered > 0 && vehicles.length > 0 && (
          <div className="section-nav-fit">
            {fit.compatible} compatible · {fit.incompatible} incompatible
            {projectId && <Link href={`/projects/${projectId}/step2`} data-tour="see-library">See the library</Link>}
          </div>
        )}
      </div>
      <ul className="section-nav-list">
        {FORM_SECTIONS.map((s, i) => {
          const status = sectionStatus(s, values)
          const isActive = activeId === s.id
          const tierStart = i === 0 || FORM_SECTIONS[i - 1].tier !== s.tier
          return (
            <li key={s.id}>
              {tierStart && <div className="section-nav-tier">{TIER_LABELS[s.tier]}</div>}
              <button
                type="button"
                className={`section-nav-item${isActive ? ' active' : ''}`}
                onClick={() => handleClick(s.id)}
              >
                <span className={dotClass(status)} aria-hidden />
                <span className="section-nav-num">{s.num}</span>
                <span className="section-nav-label">{s.short}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
