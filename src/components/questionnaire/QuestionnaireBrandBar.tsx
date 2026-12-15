'use client'

import { useEffect, useState } from 'react'
import { useHydrated } from '@/src/lib/useHydrated'
import Icon from '@/src/design-system/components/Icon'
import ThemeToggle from '@/src/design-system/components/ThemeToggle'
import HoldToClearButton from '@/src/components/HoldToClearButton'
import { useTheme } from '@/src/lib/uiPrefs'
import { useQUnit } from '@/src/lib/questionnaire/useQUnit'
import { TalLogo } from '@/src/components/TalLogo'

/** The questionnaire's header — the main app's header bar (same classes, unit pill, theme
 *  toggle, Export menu, Example, press-and-hold Clear), without the project fields and step road.
 *  Export / clear reach the form (a sibling component) via window events. */
export default function QuestionnaireBrandBar() {
  const [theme, setTheme] = useTheme()
  const { unit, setUnit } = useQUnit()
  const [exportOpen, setExportOpen] = useState(false)
  // The browser's date, in its locale — after hydration, so the server's render never disagrees.
  const today = useHydrated() ? new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : ''

  useEffect(() => {
    if (!exportOpen) return
    const onDown = (e: MouseEvent) => { if (!(e.target as Element).closest?.('.header-menu-wrap')) setExportOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setExportOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [exportOpen])

  const fire = (name: string) => { setExportOpen(false); window.dispatchEvent(new Event(name)) }

  return (
    <header className="hero-bar">
      <div className="hero-top">
        <div className="hero-brand">
          <TalLogo className="logo" />
          <div className="divider" />
          <div className="app-name">
            <div className="product">AV Questionnaire</div>
            <div className="product-rev">{today}</div>
          </div>
        </div>

        <div className="hero-meta-line" />

        <div className="hero-actions">
          <div className="unit-pill" role="radiogroup" aria-label="Units">
            {(['imperial', 'metric'] as const).map(u => (
              <button key={u} type="button" role="radio" aria-checked={unit === u}
                className={`unit-pill-btn ${unit === u ? 'active' : ''}`} onClick={() => setUnit(u)}>
                {u === 'imperial' ? 'Imperial' : 'Metric'}
              </button>
            ))}
          </div>
          <ThemeToggle theme={theme} onChange={setTheme} />
          <div className="header-menu-wrap">
            <button type="button" className="tbtn-icon tbtn-export" aria-label="Export" aria-haspopup="menu"
              aria-expanded={exportOpen} title="Export the questionnaire" onClick={() => setExportOpen(o => !o)}>
              <Icon name="export" size={15} />
            </button>
            {exportOpen && (
              <div className="header-menu-popover" role="menu">
                <button type="button" className="header-menu-item" role="menuitem" onClick={() => fire('tal:q-export')}>
                  <span>Questionnaire</span>
                  <span className="hint">.pdf</span>
                </button>
                <button type="button" className="header-menu-item" role="menuitem" onClick={() => fire('tal:q-export-json')}>
                  <span>Save answers</span>
                  <span className="hint">.json</span>
                </button>
              </div>
            )}
          </div>
          {/* Fills the form with a complete sample answer (src/lib/questionnaire/exampleAnswers.ts). */}
          <button type="button" className="tbtn-example" title="Fill the form with example answers" onClick={() => fire('tal:q-example')}>
            <Icon name="eye" size={13} /> Example
          </button>
          <HoldToClearButton onConfirm={() => fire('tal:q-clear')} />
        </div>
      </div>
    </header>
  )
}
