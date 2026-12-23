'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { findOrCreateEntryProject, latestProject, undoLastChange } from '@/src/lib/storage'
import { useFileDrop } from '@/src/lib/useFileDrop'
import { importProjectFile } from '@/src/lib/projectImport'
import { useTheme, CLEARED_KEY } from '@/src/lib/uiPrefs'
import Icon from '@/src/design-system/components/Icon'
import StepsAnimation from '@/src/components/StepsAnimation'
import StepRibbon from '@/src/components/StepRibbon'
import ThemeToggle from '@/src/design-system/components/ThemeToggle'
import { TalLogo } from '@/src/components/TalLogo'

/** Opening page (spec: *Opening page*): start a blank project or keep iterating on a saved revision. */
export default function HomePage() {
  const router = useRouter()
  const [theme, setTheme] = useTheme()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importState, setImportState] = useState<'idle' | 'loading' | 'success'>('idle')
  const [importError, setImportError] = useState<string | null>(null)
  const [importedName, setImportedName] = useState('')
  // Clear (header) lands here with the cleared project's id, so its Undo can bring the project back.
  const [clearedId, setClearedId] = useState<string | null>(null)

  /** The step the animation is showing: its tab lights in the ribbon. */
  const [playing, setPlaying] = useState<number | null>(null)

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

  const importFile = async (file: File) => {
    if (importState !== 'idle') return
    setImportError(null)
    setImportState('loading')
    try {
      const imported = await importProjectFile(file, { jsonOnly: true })
      setImportedName(file.name)
      setImportState('success')
      setTimeout(() => router.push(`/projects/${imported.id}/step2`), 1000)
    } catch (err) {
      setImportState('idle')
      setImportError(err instanceof Error ? err.message : 'Could not read the file.')
    }
  }
  // A file dropped anywhere on the page imports like the button.
  const { dragging, dropProps } = useFileDrop(importFile)

  return (
    <div className="app-shell" {...dropProps}>
      <header className="hero-bar">
        <div className="hero-top start-top">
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
            <button type="button" className={`start-action${dragging ? ' is-drop' : ''}`}
              onClick={() => { setImportError(null); fileRef.current?.click() }}>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
              <span><strong>{dragging ? 'Drop to import' : 'Import previous revision'}</strong><small>Choose or drag in a saved .json file</small></span>
            </button>
          </div>

        {importState === 'loading' && (
          <div className="decision-note" style={{ marginTop: 18 }}>
            <Icon name="download" size={16} />
            <div>Importing…</div>
          </div>
        )}
        {importState === 'success' && (
          <div className="decision-note" style={{ marginTop: 18, borderColor: 'var(--good)', color: 'var(--good)', background: 'var(--good-soft)' }}>
            <Icon name="check" size={16} />
            <div><strong>Loaded</strong> — {importedName}. Opening the vehicle library…</div>
          </div>
        )}
        {importError && (
          <div className="decision-note" style={{ marginTop: 18, borderColor: 'var(--bad)', color: 'var(--bad)', background: 'var(--bad-soft)' }}>
            <Icon name="warn" size={16} />
            <div>Could not import — {importError}</div>
          </div>
        )}

        </div>
        <StepsAnimation onStep={setPlaying} />
        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }}
          onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) importFile(file) }} />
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
