'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import ImportDialog, { type ImportStatus } from './ImportDialog'
import { importProjectFile, skippedLabel } from '@/src/lib/projectImport'

const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes('Files')

/** Long enough to see that something is loading; most files are read in less. */
const MIN_LOADING_MS = 900

/** Import a project file, picked (`openPicker`) or dropped anywhere on the page, show what it held, then open its vehicle library:
 *  the one import on Home and Start. Spread `dropProps` on the page's outer element, light the import control while `dragging`,
 *  and place `importView` (the pop-up) on the page. `into`: the project the page shows, which takes the
 *  import while it holds only its header details. */
export function useProjectImport({ jsonOnly = false, into }: { jsonOnly?: boolean; into?: string } = {}) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [shown, setShown] = useState<{ file: string; status: ImportStatus } | null>(null)
  const [dragging, setDragging] = useState(false)
  // Enter/leave fire in pairs as the pointer crosses child elements: count them to know when it really leaves.
  const depth = useRef(0)

  // Closed while loading: that file's result no longer shows.
  const run = useRef(0)
  const close = () => { run.current++; setShown(null) }

  const importFile = async (file: File | undefined) => {
    if (!file || shown?.status.at === 'loading') return
    const mine = ++run.current
    const show = (status: ImportStatus) => { if (run.current === mine) setShown({ file: file.name, status }) }
    show({ at: 'loading' })
    const seen = new Promise(done => setTimeout(done, MIN_LOADING_MS))
    let result: ImportStatus
    try {
      let skipped: string[] = [], savedAt: Date | undefined
      const project = await importProjectFile(file, {
        jsonOnly, into, onSavedAt: at => { savedAt = at },
        onSkipped: drops => { skipped = [...new Set(drops.map(skippedLabel))] },
      })
      result = { at: 'loaded', project, skipped, savedAt }
    } catch (err) {
      result = { at: 'failed', why: err instanceof Error ? err.message : 'Could not read the file.' }
    }
    await seen
    show(result)
  }
  const pick = () => input.current?.click()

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
      {shown && (
        <ImportDialog {...shown} onRetry={pick} onClose={close}
          onOpen={() => { if (shown.status.at === 'loaded') router.push(`/projects/${shown.status.project.id}/step2`) }} />
      )}
    </>
  )

  return { openPicker: pick, dragging, dropProps, importView }
}
