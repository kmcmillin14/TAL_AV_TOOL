'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { findOrCreateEntryProject, latestProject, undoLastChange } from '@/src/lib/storage'
import { useTheme, CLEARED_KEY } from '@/src/lib/uiPrefs'
import { useProjectImport } from '@/src/components/useProjectImport'
import { leaveExample } from '@/src/lib/tour'
import StepsAnimation from '@/src/components/StepsAnimation'
import StepRibbon from '@/src/components/StepRibbon'
import ThemeToggle from '@/src/design-system/components/ThemeToggle'
import { TalLogo } from '@/src/components/TalLogo'

/** Opening page (spec: *Opening page*): start a blank project or keep iterating on a saved revision. */
export default function HomePage() {
  const router = useRouter()
  const [theme, setTheme] = useTheme()
  const { openPicker, dragging, dropProps, importView } = useProjectImport({ jsonOnly: true })
  // Clear (header) lands here with the cleared project's id, so its Undo can bring the project back.
  const [clearedId, setClearedId] = useState<string | null>(null)

  /** The step the animation is showing: its tab lights in the ribbon. */
  const [playing, setPlaying] = useState<number | null>(null)

  useEffect(() => leaveExample(null), [])

  useEffect(() => {
    let id: string | null = null
    try { id = sessionStorage.getItem(CLEARED_KEY) } catch { /* toast is a convenience */ }
    if (!id) return
    // sessionStorage is browser-only, so show after hydration. The key goes only when the toast shows,
    // so a re-run effect (dev Strict Mode) still finds it.
    const shown = setTimeout(() => {
      try { sessionStorage.removeItem(CLEARED_KEY) } catch { /* ignore */ }
      setClearedId(id)
    }, 0)
    const hidden = setTimeout(() => setClearedId(null), 8000)
    return () => { clearTimeout(shown); clearTimeout(hidden) }
  }, [])

  const undoClear = () => {
    if (!clearedId) return
    const restored = undoLastChange(clearedId)
    setClearedId(null)
    if (restored) router.push(`/projects/${restored.id}/step0`)
  }

  useEffect(() => {
    if (!clearedId) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undoClear() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="app-shell" {...dropProps}>
      <header className="hero-bar">
        <div className="hero-top">
          <div className="hero-brand">
            <TalLogo className="logo" />
            <div className="divider" />
            <div className="app-name"><div className="product">Fleet Calculator</div></div>
          </div>
          <div className="hero-actions"><ThemeToggle theme={theme} onChange={setTheme} /></div>
        </div>
        {/* A tab opens the project last worked on, at that step. */}
        <StepRibbon current="home" playing={playing} onGo={to => { if (to !== 'home') router.push(`/projects/${(latestProject() ?? findOrCreateEntryProject()).id}/step${to}`) }} />
      </header>

      <div className="workspace start-page">
        <div className="start-copy">
          <h1>TAL Autonomous Vehicle Sales Tool</h1>
          <p>Qualify vehicles against a customer’s site, size the fleet, and build the estimate.</p>

          <div className="start-actions">
            <button type="button" className="start-action is-primary"
              onClick={() => router.push(`/projects/${findOrCreateEntryProject().id}/step0`)}>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><polyline points="14 3 14 9 20 9" /><line x1="12" y1="12" x2="12" y2="18" /><line x1="9" y1="15" x2="15" y2="15" /></svg>
              <span><strong>Create new project</strong><small>Start blank at Project Setup</small></span>
            </button>
            <button type="button" className={`start-action${dragging ? ' is-drop' : ''}`} onClick={openPicker}>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
              <span><strong>{dragging ? 'Drop to import' : 'Import previous revision'}</strong><small>Choose or drag in a saved .json file</small></span>
            </button>
          </div>

          {importView}
        </div>
        <StepsAnimation onStep={setPlaying} />
      </div>

      {clearedId && (
        <div className="undo-toast" role="status" aria-live="polite">
          Project cleared
          <button type="button" className="undo-toast-btn" onClick={undoClear}>Undo</button>
          <span className="undo-toast-key">Ctrl+Z</span>
        </div>
      )}
    </div>
  )
}
