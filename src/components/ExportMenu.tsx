'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from '@/src/design-system/components/Icon'
import { downloadProject, type StoredProject } from '@/src/lib/storage'
import type { PptxSelection } from '@/src/lib/pptx/sections'

const CHOICES = [
  { id: 'pptx', name: 'Presentation (.pptx)', note: 'Edit and send in PowerPoint' },
  { id: 'json', name: 'Project file (.json)', note: 'Open it here again later' },
  { id: 'both', name: 'Both', note: 'Two files' },
] as const

/** *Export* — the tool's only exports (owner, 2026-12-23): the deck, the project file, or both. The same menu on ROM
 *  Pricing and Presentation; `selection` is the slides ticked there, else the default deck. With none ticked
 *  (`noSlides`) only the project file is offered: PowerPoint can't open a deck without slides. */
export default function ExportMenu({ project, selection, noSlides, className }: { project: StoredProject; selection?: PptxSelection; noSlides?: boolean; className: string }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null)
  const wrap = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const run = async (what: typeof CHOICES[number]['id']) => {
    setOpen(false); setBusy(true); setNote(null)
    try {
      // The project file first: it can't fail on the network the way the deck's template can.
      if (what !== 'pptx') downloadProject(project.id)
      if (what !== 'json') {
        const deck = await import('@/src/lib/pptxTemplateExport')
        await deck.exportBrandedRomPptx(project, selection ?? deck.defaultSelection(project))
      }
      setNote({ text: what === 'both' ? 'Both files downloaded' : 'Downloaded' })
    } catch (e) {
      console.error('[export]', e)
      setNote({ text: `The presentation could not be built. Try again.${what === 'both' ? ' The project file was saved.' : ''}`, bad: true })
    } finally { setBusy(false) }
  }

  return (
    <span className="save-rev export-menu" ref={wrap}>
      {note && <span className={note.bad ? 'pres-error' : 'pres-bar-note'} role="status">{note.text}</span>}
      <button type="button" className={className} data-tour="download" aria-expanded={open} disabled={busy} onClick={() => setOpen(o => !o)}>
        <Icon name="download" size={14} /> {busy ? 'Building…' : 'Export'}
      </button>
      {open && (
        <div className="save-rev-panel is-up export-panel" role="group" aria-label="Export">
          {CHOICES.map(c => {
            const off = noSlides && c.id !== 'json'
            return <button key={c.id} type="button" disabled={off} onClick={() => run(c.id)}><b>{c.name}</b><span>{off ? 'Tick a slide first' : c.note}</span></button>
          })}
        </div>
      )}
    </span>
  )
}
