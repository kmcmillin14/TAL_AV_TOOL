'use client'

import { useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import PersistentHeader from '@/src/components/PersistentHeader'
import { headerFromProject } from '@/src/lib/projectHeader'
import Icon from '@/src/design-system/components/Icon'
import EntryCards from '@/src/components/EntryCards'
import { importProjectFromJson, updateProject } from '@/src/lib/storage'
import { useStoredProject } from '@/src/lib/useProjectState'
import { importProjectFile } from '@/src/lib/projectImport'
import { lastStepNumber } from '@/src/lib/features'
import { useUnitSystem } from '@/src/lib/uiPrefs'
import sampleProject from '@/src/content/samples/company-a-project.json'

type MetaField = 'versionNumber' | 'opportunityType' | 'opportunityNumber' | 'customerName' | 'projectName' | 'bastianRep'

export default function Step0Page() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const fileRef = useRef<HTMLInputElement>(null)

  const project = useStoredProject(id)   // live: the header bar, undo and other tabs all show here
  const loaded = project !== undefined
  const [unitSystem, toggleUnitSystem] = useUnitSystem()
  const [importError, setImportError] = useState<string | null>(null)
  // Import progress: idle → loading (parsing) → success (loaded ✓, brief pause, then navigate).
  const [importState, setImportState] = useState<'idle' | 'loading' | 'success'>('idle')
  const [importedName, setImportedName] = useState<string>('')
  // Project header fields, fillable here and (live) in the bar above. Shown from the stored project,
  // except the field being typed in: its draft holds until blur, so an external update never clobbers
  // a keystroke.
  const [draft, setDraft] = useState<{ field: MetaField; value: string } | null>(null)
  const metaValue = (field: MetaField): string =>
    draft?.field === field ? draft.value : field === 'opportunityType' ? (project?.opportunityType ?? 'opp') : (project?.[field] ?? '')

  // Save a single field live (so the header mirrors it as you type).
  // versionNumber is project metadata; the rest are form fields.
  const saveMeta = (field: MetaField, value: string) => {
    switch (field) {
      case 'versionNumber':     updateProject(id, {}, { versionNumber: value }); break
      case 'opportunityType':   updateProject(id, { opportunityType: value as 'opp' | 'lead' }); break
      case 'opportunityNumber': updateProject(id, { opportunityNumber: value }); break
      case 'customerName':      updateProject(id, { customerName: value }); break
      case 'projectName':       updateProject(id, { projectName: value }); break
      case 'bastianRep':        updateProject(id, { bastianRep: value }); break
    }
  }

  const onMetaChange = (field: MetaField, value: string) => {
    setDraft({ field, value })
    saveMeta(field, value)
  }

  // Shared props for the inline text inputs in the title block — keeps
  // the value/change/focus/blur/Enter behavior single-sourced across all fields.
  const fieldProps = (field: MetaField) => ({
    value: metaValue(field),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onMetaChange(field, e.target.value),
    onBlur: () => setDraft(null),
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
    },
  })

  const openPicker = () => {
    setImportError(null)
    fileRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) importFile(file)
  }

  const importFile = async (file: File) => {
    setImportError(null)
    setImportState('loading')
    try {
      const imported = await importProjectFile(file)
      // Show the "loaded ✓" confirmation briefly before opening the project.
      setImportedName(file.name)
      setImportState('success')
      setTimeout(() => router.push(`/projects/${imported.id}/step2`), 1000)
    } catch (err) {
      setImportState('idle')
      setImportError(err instanceof Error ? err.message : 'Could not parse file.')
    }
  }

  // Drag and drop: a file dragged anywhere over the page lights up the import card; dropping it
  // imports like the button (preventDefault keeps the browser from opening the PDF in the tab).
  // The depth counter ignores the enter/leave pairs fired as the pointer crosses child elements.
  const [dragging, setDragging] = useState(false)
  const dragDepth = useRef(0)
  const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes('Files')
  const dropProps = {
    onDragEnter: (e: React.DragEvent) => { if (hasFiles(e)) { dragDepth.current++; setDragging(true) } },
    onDragLeave: (e: React.DragEvent) => { if (hasFiles(e) && --dragDepth.current <= 0) { dragDepth.current = 0; setDragging(false) } },
    onDragOver: (e: React.DragEvent) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' } },
    onDrop: (e: React.DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault(); dragDepth.current = 0; setDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) importFile(file)
    },
  }


  if (!loaded) return (
    <div className="app-shell">
      <div style={{ padding: 40, color: 'var(--text-tertiary)' }}>Loading…</div>
    </div>
  )

  if (!project) return (
    <div className="app-shell">
      <div style={{ padding: 40, color: 'var(--bad)' }}>Project not found.</div>
    </div>
  )

  return (
    <div className="app-shell" {...dropProps}>
      <PersistentHeader
        project={headerFromProject(project)}
        currentStep={0}
        unitSystem={unitSystem}
        onUnitToggle={toggleUnitSystem}
      />

      <div className="workspace step0-fill">
        <div className="entry-wrap">
          <div className="page-header">
            <div className="page-title">
              <span className="step-num">Step 00 / {lastStepNumber()}</span>
              <h1>Project Setup</h1>
              <div className="desc">
                Add the project details, then pick how to start.
              </div>
            </div>
          </div>

          <section className="title-block" aria-label="Project details">
            <div className="tb-main">
              <input
                className="tb-project" type="text" placeholder="Project name" aria-label="Project name"
                {...fieldProps('projectName')}
              />
              <input
                className="tb-customer" type="text" placeholder="Customer name" aria-label="Customer"
                {...fieldProps('customerName')}
              />
            </div>
              <div className="tb-cell">
                <label htmlFor="tb-rev">Revision</label>
                <input id="tb-rev" type="text" placeholder="v1.0" {...fieldProps('versionNumber')} />
              </div>
              <div className="tb-cell">
                <label htmlFor="tb-opp">Opportunity</label>
                <span className="tb-opp">
                  <select
                    value={metaValue('opportunityType')}
                    onChange={e => saveMeta('opportunityType', e.target.value)}
                    aria-label="Opportunity prefix"
                  >
                    <option value="opp">OPP</option>
                    <option value="lead">LEAD</option>
                  </select>
                  <input id="tb-opp" type="text" placeholder="Number" {...fieldProps('opportunityNumber')} />
                </span>
              </div>
              <div className="tb-cell">
                <label htmlFor="tb-eng">TAL engineer</label>
                <input id="tb-eng" type="text" placeholder="Name" {...fieldProps('bastianRep')} />
              </div>
          </section>

          <EntryCards
            onImport={openPicker}
            dropActive={dragging}
            onEvaluate={() => router.push(`/projects/${project.id}/step1`)}
            onSize={() => router.push(`/projects/${project.id}/step2?fit=off`)}
            aside={
              <button
                type="button"
                className="entry-sample-link"
                onClick={() => {
                  try {
                    const imported = importProjectFromJson(JSON.stringify(sampleProject))
                    router.push(`/projects/${imported.id}/step2`)
                  } catch {
                    setImportError('Could not load the sample project.')
                  }
                }}
              >
                <Icon name="eye" size={14} />
                Example project
              </button>
            }
          />

          {importState === 'loading' && (
            <div className="decision-note" style={{ marginTop: 18 }}>
              <Icon name="download" size={16} />
              <div>Importing…</div>
            </div>
          )}

          {importState === 'success' && (
            <div className="decision-note" style={{ marginTop: 18, borderColor: 'var(--good)', color: 'var(--good)', background: 'var(--good-soft)' }}>
              <Icon name="check" size={16} />
              <div><strong>Loaded</strong> — {importedName} imported. Opening the vehicle library…</div>
            </div>
          )}

          {importError && (
            <div className="decision-note" style={{ marginTop: 18, borderColor: 'var(--bad)', color: 'var(--bad)', background: 'var(--bad-soft)' }}>
              <Icon name="warn" size={16} />
              <div>Could not import — {importError}</div>
            </div>
          )}

        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.json,application/pdf,application/json"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </div>
    </div>
  )
}
