'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Icon, { type IconName } from '@/src/design-system/components/Icon'
import { importProjectFile } from '@/src/lib/projectImport'

type Status = { at: 'idle' } | { at: 'loading' } | { at: 'loaded'; name: string } | { at: 'failed'; why: string }

const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes('Files')

function Note({ icon, tone, children }: { icon: IconName; tone?: 'good' | 'bad'; children: React.ReactNode }) {
  return (
    <div className="decision-note" style={{ marginTop: 18, ...(tone && { borderColor: `var(--${tone})`, color: `var(--${tone})`, background: `var(--${tone}-soft)` }) }}>
      <Icon name={icon} size={16} />
      <div>{children}</div>
    </div>
  )
}

/** Import a project file, picked (`openPicker`) or dropped anywhere on the page, then open its vehicle library: the one
 *  import on Home and Start. Spread `dropProps` on the page's outer element, light the import control while `dragging`,
 *  and place `importView` (the progress and error notes) under it. */
export function useProjectImport({ jsonOnly = false } = {}) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>({ at: 'idle' })
  const [dragging, setDragging] = useState(false)
  // Enter/leave fire in pairs as the pointer crosses child elements: count them to know when it really leaves.
  const depth = useRef(0)

  const fail = (why: string) => setStatus({ at: 'failed', why })
  const importFile = async (file: File | undefined) => {
    if (!file || status.at === 'loading' || status.at === 'loaded') return
    setStatus({ at: 'loading' })
    try {
      const imported = await importProjectFile(file, { jsonOnly })
      // Show "Loaded" briefly before opening the project.
      setStatus({ at: 'loaded', name: file.name })
      setTimeout(() => router.push(`/projects/${imported.id}/step2`), 1000)
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not read the file.')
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
      {status.at === 'failed' && <Note icon="warn" tone="bad">Could not import — {status.why}</Note>}
    </>
  )

  return {
    openPicker: () => { if (status.at === 'failed') setStatus({ at: 'idle' }); input.current?.click() },
    fail, dragging, dropProps, importView,
  }
}
