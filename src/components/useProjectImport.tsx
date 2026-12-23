'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Icon, { type IconName } from '@/src/design-system/components/Icon'
import { importProjectFile, skippedLabel } from '@/src/lib/projectImport'

type Status = { at: 'idle' } | { at: 'loading' } | { at: 'loaded'; name: string } | { at: 'partial'; id: string; skipped: string[] } | { at: 'failed'; why: string }

const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes('Files')

function Note({ icon, tone, children }: { icon: IconName; tone?: 'good' | 'bad' | 'warn'; children: React.ReactNode }) {
  return (
    <div className="decision-note" style={{ marginTop: 18, ...(tone && { borderColor: `var(--${tone})`, color: `var(--${tone})`, background: `var(--${tone}-soft)` }) }}>
      <Icon name={icon} size={16} />
      <div>{children}</div>
    </div>
  )
}

/** Import a project file, picked (`openPicker`) or dropped anywhere on the page, then open its vehicle library: the one
 *  import on Home and Start. Spread `dropProps` on the page's outer element, light the import control while `dragging`,
 *  and place `importView` (the progress and error notes) under it. `into`: the project the page shows, which takes the
 *  import while it holds only its header details. */
export function useProjectImport({ jsonOnly = false, into }: { jsonOnly?: boolean; into?: string } = {}) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>({ at: 'idle' })
  const [dragging, setDragging] = useState(false)
  // Enter/leave fire in pairs as the pointer crosses child elements: count them to know when it really leaves.
  const depth = useRef(0)

  // Leaving the page cancels the move to the imported project: the user has gone somewhere else.
  const here = useRef(true)
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])
  const open = (id: string) => { if (here.current) router.push(`/projects/${id}/step2`) }

  const importFile = async (file: File | undefined) => {
    if (!file || status.at === 'loading' || status.at === 'loaded') return
    setStatus({ at: 'loading' })
    try {
      let skipped: string[] = []
      const imported = await importProjectFile(file, { jsonOnly, into, onSkipped: drops => { skipped = [...new Set(drops.map(skippedLabel))] } })
      // Something was left out: wait for the user to read what.
      if (skipped.length) { setStatus({ at: 'partial', id: imported.id, skipped }); return }
      setStatus({ at: 'loaded', name: file.name })
      open(imported.id)
    } catch (err) {
      setStatus({ at: 'failed', why: err instanceof Error ? err.message : 'Could not read the file.' })
    }
  }

  const dropProps = {
    onDragEnter: (e: React.DragEvent) => { if (hasFiles(e)) { depth.current++; setDragging(true) } },
    onDragLeave: (e: React.DragEvent) => { if (hasFiles(e) && --depth.current <= 0) { depth.current = 0; setDragging(false) } },
    onDragOver: (e: React.DragEvent) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' } },
    // preventDefault keeps the browser from opening the file in the tab.
    onDrop: (e: React.DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault(); depth.current = 0; setDragging(false)
      importFile(e.dataTransfer.files[0])
    },
  }

  const importView = (
    <>
      <input
        ref={input} type="file" hidden
        accept={jsonOnly ? '.json,application/json' : '.pdf,.json,application/pdf,application/json'}
        onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; importFile(file) }}
      />
      {status.at === 'loading' && <Note icon="download">Importing…</Note>}
      {status.at === 'loaded' && <Note icon="check" tone="good"><strong>Loaded</strong> — {status.name}. Opening the vehicle library…</Note>}
      {status.at === 'partial' && (
        <Note icon="warn" tone="warn">
          <strong>Loaded, except {status.skipped.length === 1 ? 'one value' : `${status.skipped.length} values`} that can’t be used:</strong>{' '}
          {status.skipped.slice(0, 6).join(', ')}{status.skipped.length > 6 && ` and ${status.skipped.length - 6} more`}.{' '}
          <button type="button" className="btn" style={{ marginTop: 8, display: 'block' }} onClick={() => open(status.id)}>Open project</button>
        </Note>
      )}
      {status.at === 'failed' && <Note icon="warn" tone="bad">Could not import — {status.why}</Note>}
    </>
  )

  return {
    openPicker: () => { if (status.at === 'failed') setStatus({ at: 'idle' }); input.current?.click() },
    dragging, dropProps, importView,
  }
}
