'use client'

import Icon from '@/src/design-system/components/Icon'
import { useDialog } from '@/src/lib/useDialog'
import type { StoredProject } from '@/src/lib/storage'

export type ImportStatus =
  | { at: 'loading' }
  | { at: 'loaded'; project: StoredProject; skipped: string[]; savedAt?: Date }
  | { at: 'failed'; why: string }

/** Values left out that are named before the rest are counted. */
const NAMED = 6
const ICON = { good: 'check', warn: 'warn', bad: 'x' } as const

/** Which job the file is, so a wrong one is seen before it is opened. */
const facts = (p: StoredProject, savedAt?: Date): [string, string | undefined][] => [
  ['Revision', p.versionNumber], ['Customer', p.customerName], ['Project', p.projectName],
  ['Last saved', savedAt?.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })],
]

/** The pop-up while a questionnaire or revision is read, then what it held or why it can't be read. */
export default function ImportDialog({ file, status, onOpen, onRetry, onClose }: {
  file: string; status: ImportStatus; onOpen: (id: string) => void; onRetry: () => void; onClose: () => void
}) {
  const dialog = useDialog(onClose)
  const skipped = status.at === 'loaded' ? status.skipped : []
  const tone = status.at === 'loading' ? 'busy' : status.at === 'failed' ? 'bad' : skipped.length ? 'warn' : 'good'
  const title = {
    busy: 'Loading file', good: 'File loaded', bad: 'File not loaded',
    warn: `Loaded, except ${skipped.length === 1 ? 'one value' : `${skipped.length} values`}`,
  }[tone]
  return (
    <div className="cmp-overlay imp-overlay" onClick={status.at === 'loading' ? undefined : onClose}>
      <div className="cmp-modal imp-modal" role="dialog" aria-modal="true" aria-labelledby="imp-title" aria-busy={status.at === 'loading'}
        ref={dialog} onClick={e => e.stopPropagation()}>
        <button type="button" className="cmp-close imp-close" aria-label="Close" onClick={onClose}><Icon name="x" size={14} /></button>

        <div className="imp-body">
          <div aria-live="polite">
            <div className="imp-head">
              <span className={`imp-mark is-${tone}`} aria-hidden>{tone !== 'busy' && <Icon name={ICON[tone]} size={18} />}</span>
              <div>
                <h2 id="imp-title">{title}</h2>
                <p className="imp-name">{file}</p>
              </div>
            </div>
            {status.at === 'failed' && <p className="imp-note is-bad">{status.why}</p>}
            {skipped.length > 0 && (
              <p className="imp-note is-warn">
                Can’t be used, so enter again: {skipped.slice(0, NAMED).join(', ')}{skipped.length > NAMED && ` and ${skipped.length - NAMED} more`}.
              </p>
            )}
          </div>
          {status.at === 'loaded' && (
            <dl className="imp-facts">{facts(status.project, status.savedAt).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value?.trim() ? value : <span>Not given</span>}</dd></div>)}</dl>
          )}
          {status.at === 'loaded' && <button type="button" className="btn primary imp-go" autoFocus onClick={() => onOpen(status.project.id)}>Open project</button>}
          {status.at === 'failed' && <button type="button" className="btn primary imp-go" autoFocus onClick={onRetry}>Choose another file</button>}
        </div>
      </div>
    </div>
  )
}
