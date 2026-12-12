'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { findOrCreateEntryProject, undoLastChange } from '@/src/lib/storage'
import { importProjectFile } from '@/src/lib/projectImport'
import { useTheme, CLEARED_KEY } from '@/src/lib/uiPrefs'
import Icon from '@/src/design-system/components/Icon'
import { EntryCardGrid, ROAD_AFTER, entrySvg, type EntryCardSpec } from '@/src/components/EntryCards'

/** Opening page (spec: *Opening page*): start a blank project or keep iterating on a saved revision. */
export default function HomePage() {
  const router = useRouter()
  const [theme] = useTheme()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importState, setImportState] = useState<'idle' | 'loading' | 'success'>('idle')
  const [importError, setImportError] = useState<string | null>(null)
  const [importedName, setImportedName] = useState('')
  // Clear (header) lands here with the cleared project's id, so its Undo can bring the project back.
  const [clearedId, setClearedId] = useState<string | null>(null)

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

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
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

  const cards: EntryCardSpec[] = [
    { title: 'Create new project', detail: 'Start blank. Add the project details, then choose how to begin.',
      path: ['Project Setup', ...ROAD_AFTER], cta: 'Create project',
      onClick: () => router.push(`/projects/${findOrCreateEntryProject().id}/step0`),
      icon: entrySvg(<><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><polyline points="14 3 14 9 20 9" /><line x1="12" y1="12" x2="12" y2="18" /><line x1="9" y1="15" x2="15" y2="15" /></>) },
    { title: 'Upload previous revision', detail: 'Pick up a saved revision (.json) and keep iterating.',
      path: ['Upload', ...ROAD_AFTER], cta: 'Choose a .json file', secondary: true,
      onClick: () => { setImportError(null); fileRef.current?.click() },
      icon: entrySvg(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></>) },
  ]

  return (
    <div className="app-shell">
      <header className="hero-bar">
        <div className="hero-top start-top">
          <div className="hero-brand">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed-height brand logo, static asset */}
            <img className="logo" src={theme === 'dark' ? '/assets/TAL-Logo-White.png' : '/assets/TAL-Logo-Black.png'} alt="TAL" />
            <div className="divider" />
            <div className="app-name"><div className="product">Fleet Calculator</div></div>
          </div>
        </div>
      </header>

      <div className="workspace start-page">
        <div className="page-header">
          <div className="page-title">
            <h1>Open a project</h1>
            <div className="desc">Start a new estimate, or upload a saved revision to keep working on it.</div>
          </div>
        </div>

        <EntryCardGrid cards={cards} />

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

        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={onFile} />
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
