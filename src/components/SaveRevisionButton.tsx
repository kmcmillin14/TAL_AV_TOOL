'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Icon from '@/src/design-system/components/Icon'
import { downloadProject, getProject, updateProject } from '@/src/lib/storage'
import { nextRevision, projectFilename } from '@/src/lib/projectFilename'

/** *Save revision* (spec: Persistent header): name the revision, save the project as a file to open later, then carry on
 *  as the next one if wanted. The same button in the header and on ROM Presentation (`up`: its panel opens upward). */
export default function SaveRevisionButton({ projectId, className, up = false }: { projectId: string; className: string; up?: boolean }) {
  const [open, setOpen] = useState(false)
  const [rev, setRev] = useState('')
  const [saved, setSaved] = useState<string | null>(null)
  const wrap = useRef<HTMLSpanElement>(null)
  const revId = useId()

  const toggle = () => {
    if (!open) { setRev(getProject(projectId)?.versionNumber.trim() || 'v1.0'); setSaved(null) }
    setOpen(o => !o)
  }
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const name = rev.trim() || 'v1.0'
    updateProject(projectId, {}, { versionNumber: name })
    downloadProject(projectId)
    setSaved(name)
  }
  const project = open ? getProject(projectId) : null
  const next = saved && nextRevision(saved)

  return (
    <span className="save-rev" ref={wrap}>
      <button type="button" className={className} aria-haspopup="dialog" aria-expanded={open} title="Save this project as a file to open later" onClick={toggle}>
        <Icon name="save" size={14} /> Save revision
      </button>
      {project && (
        <div className={`save-rev-panel${up ? ' is-up' : ''}`} role="dialog" aria-label="Save revision">
          {saved ? (<>
            <p className="save-rev-done" role="status"><Icon name="check" size={15} /> {saved} saved to your downloads</p>
            <p>To open it later: Home, then <b>Import previous revision</b>.</p>
            <div className="save-rev-row">
              {next && <button type="button" className="btn primary sm" autoFocus onClick={() => { updateProject(projectId, {}, { versionNumber: next }); setOpen(false) }}>Continue as {next}</button>}
              <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Stay on {saved}</button>
            </div>
          </>) : (
            <form onSubmit={save}>
              <label htmlFor={revId}>Revision</label>
              <div className="save-rev-row">
                <input id={revId} value={rev} onChange={e => setRev(e.target.value)} onFocus={e => e.target.select()} autoFocus autoComplete="off" />
                <button type="submit" className="btn primary sm">Save</button>
              </div>
              <p className="save-rev-file">{projectFilename({ ...project, versionNumber: rev }, 'json')}</p>
            </form>
          )}
        </div>
      )}
    </span>
  )
}
