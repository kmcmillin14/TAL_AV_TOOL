'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Icon from '@/src/design-system/components/Icon'
import ThemeToggle from '@/src/design-system/components/ThemeToggle'
import type { UnitSystem } from '@/src/lib/utils/units'
import { updateProject, downloadProject, getProject, canUndo, undoLastChange, clearProject, subscribeProjects, subscribeStorageError, type StoredProject } from '@/src/lib/storage'
import { useTheme } from '@/src/lib/uiPrefs'
import HelpDrawer from './HelpDrawer'
import GuidedTour from './GuidedTour'
import AppVersionLog from './AppVersionLog'
import { APP_VERSION } from '@/src/content/appVersions'
import { prefetchVehicles } from '@/src/lib/vehicleCache'
import { stepNumber, visibleSteps } from '@/src/lib/features'
import PptxSectionPicker from './rom/PptxSectionPicker'
import { downloadXlsx } from '@/src/lib/downloadXlsx'
import HoldToClearButton from './HoldToClearButton'
import type { HeaderData } from '@/src/lib/projectHeader'

type StepId = 0 | 1 | 2 | 3 | 4 | 5 | 6

interface PersistentHeaderProps {
  project: HeaderData
  currentStep: StepId
  unitSystem: UnitSystem
  onUnitToggle: () => void
}

type EditField = 'projectName' | 'customerName' | 'facilityLocation' | 'bastianRep' | 'opportunityNumber' | 'versionNumber' | 'createdAt'
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

const STEPS: ReadonlyArray<{ id: StepId; label: string; desc: string }> = [
  { id: 0, label: 'Start',                   desc: 'Import or create' },
  { id: 1, label: 'Intake',                  desc: 'Load, transfer, environment' },
  { id: 2, label: 'Vehicle library',         desc: 'Vehicles and site fit' },
  { id: 3, label: 'Sizing',                  desc: 'Material flows, charging & buffer' },
  { id: 5, label: 'Pricing',                 desc: 'Sell price & return' },
  { id: 6, label: 'Export',                  desc: 'Customer presentation' },
]

const META_FIELDS = new Set<EditField>(['versionNumber', 'createdAt'])

/** sessionStorage key carrying a just-cleared project's id to Start's header (its Undo toast). */
const CLEARED_KEY = 'tal:cleared'

export default function PersistentHeader({
  project,
  currentStep,
  unitSystem,
  onUnitToggle,
}: PersistentHeaderProps) {
  const router = useRouter()
  const steps = STEPS.filter(s => visibleSteps().includes(s.id))
  const [editing, setEditing] = useState<EditField | null>(null)
  const [editValues, setEditValues] = useState({
    projectName: project.projectName,
    customerName: project.customerName,
    facilityLocation: project.facilityLocation || '',
    bastianRep: project.bastianRep || '',
    opportunityNumber: project.opportunityNumber || '',
    opportunityType: (project.opportunityType ?? 'opp') as 'opp' | 'lead',
    versionNumber: project.versionNumber,
    createdAt: project.createdAt || new Date().toISOString(),
  })
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [theme, setTheme] = useTheme()
  /** The open header menu (Help ? or Export), if any. */
  const [menu, setMenu] = useState<'help' | 'export' | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const [versionLogOpen, setVersionLogOpen] = useState(false)
  const [pptxProject, setPptxProject] = useState<StoredProject | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const stepDotsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      if (inputRef.current.type !== 'date') inputRef.current.select()
    }
  }, [editing])

  // Mirror external edits (e.g. the Step 00 title block writes the same
  // fields) into local state — but never clobber a field the user is editing here.
  // Keyed on the project field values, not `editing`, so blurring a header field
  // doesn't momentarily revert it before its debounced save lands. Adjusted while
  // rendering (React's "update state when an input changes"), not in an effect.
  const externalKey = JSON.stringify([
    project.projectName, project.customerName, project.facilityLocation,
    project.bastianRep, project.opportunityNumber, project.opportunityType,
    project.versionNumber,
  ])
  const [mirroredKey, setMirroredKey] = useState(externalKey)
  if (mirroredKey !== externalKey) {
    setMirroredKey(externalKey)
    setEditValues(v => ({
      ...v,
      projectName:       editing === 'projectName'       ? v.projectName       : project.projectName,
      customerName:      editing === 'customerName'      ? v.customerName      : project.customerName,
      facilityLocation:  editing === 'facilityLocation'  ? v.facilityLocation  : (project.facilityLocation || ''),
      bastianRep:        editing === 'bastianRep'        ? v.bastianRep        : (project.bastianRep || ''),
      opportunityNumber: editing === 'opportunityNumber' ? v.opportunityNumber : (project.opportunityNumber || ''),
      opportunityType:   project.opportunityType ?? v.opportunityType,
      versionNumber:     editing === 'versionNumber'     ? v.versionNumber     : project.versionNumber,
    }))
  }


  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    if (idleTimer.current) clearTimeout(idleTimer.current)
  }, [])


  useEffect(() => {
    if (!menu) return
    const onDown = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.('.header-menu-wrap')) setMenu(null)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menu])

  const saveMeta = useCallback((patch: Partial<typeof editValues>) => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaveStatus('saving')
    saveTimer.current = setTimeout(() => {
      try {
        const formPatch: Record<string, unknown> = {}
        const metaPatch: { versionNumber?: string; createdAt?: string } = {}
        for (const [key, value] of Object.entries(patch)) {
          if (value === undefined) continue
          if (META_FIELDS.has(key as EditField)) {
            (metaPatch as Record<string, unknown>)[key] = value
          } else {
            formPatch[key] = value
          }
        }
        const updated = updateProject(project.id, formPatch, Object.keys(metaPatch).length ? metaPatch : undefined)
        if (updated) {
          setEditValues(v => ({ ...v, versionNumber: updated.versionNumber, createdAt: updated.createdAt }))
          setSaveStatus('saved')
          if (idleTimer.current) clearTimeout(idleTimer.current)
          idleTimer.current = setTimeout(() => setSaveStatus('idle'), 2000)
        } else {
          setSaveStatus('error')
        }
      } catch {
        setSaveStatus('error')
      }
    }, 400)
  }, [project.id])

  const handleExportJson = () => {
    downloadProject(project.id)
    setMenu(null)
  }

  const handleExportPptx = () => {
    setMenu(null)
    const current = getProject(project.id)
    if (current) setPptxProject(current)
  }

  const handleExportXlsx = async () => {
    setMenu(null)
    const current = getProject(project.id)
    if (current) await downloadXlsx(current)
  }

  const [undoAvailable, setUndoAvailable] = useState(false)
  useEffect(() => {
    const refresh = () => setUndoAvailable(canUndo(project.id))
    refresh()
    // Event-driven instead of a 1 Hz poll: fire on any project mutation
    // (this header's saves/undo/clear, sibling-step saves, cross-tab changes).
    return subscribeProjects(refresh)
  }, [project.id])

  // A failed disk write (quota/serialization) must not read as "Saved ✓" — surface it.
  useEffect(() => subscribeStorageError(() => setSaveStatus('error')), [])

  // Warm every step route + the vehicle library so step-dot navigation is
  // instant. router.prefetch on a non-current route triggers Next.js to
  // compile + RSC-fetch that page in the background; vehicle prefetch
  // means Step 2 lands with the grid populated instead of a "Loading" flash.
  useEffect(() => {
    for (const s of steps) {
      if (s.id !== currentStep) router.prefetch(`/projects/${project.id}/step${s.id}`)
    }
    prefetchVehicles()
  }, [project.id, currentStep, router])

  // On a phone the step ribbon scrolls horizontally; bring the current step into
  // view so the user sees where they are instead of landing mid-scroll.
  useEffect(() => {
    const wrap = stepDotsRef.current
    if (!wrap) return
    const dot = wrap.querySelector<HTMLElement>('.step-dot.current')
    if (dot && wrap.scrollWidth > wrap.clientWidth) {
      const target = dot.offsetLeft - (wrap.clientWidth - dot.offsetWidth) / 2
      wrap.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
    }
  }, [currentStep])

  /** The *Project cleared* toast with its Undo (see handleClearAll). */
  const [clearedNotice, setClearedNotice] = useState(false)

  const handleUndo = useCallback(() => {
    const restored = undoLastChange(project.id)
    setClearedNotice(false)
    // undoLastChange writes + notify()s, so any step subscribed to
    // subscribeProjects (steps 2–4) re-reads live. Step 1's form holds its own
    // RHF state, so signal it to remount with the restored values — no full reload.
    if (restored) window.dispatchEvent(new CustomEvent('tal:undo', { detail: restored.id }))
  }, [project.id])

  // Cmd/Ctrl+Z → app undo, EXCEPT inside text fields where native text undo wins.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return   // a page's own undo (Simulate's layout editor) took it
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
      if (!canUndo(project.id)) return
      e.preventDefault()
      handleUndo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [project.id, handleUndo])

  // Clear returns to Start with an Undo toast. The toast must survive the route change (a new page mounts
  // a new header), so the cleared project's id rides in sessionStorage until Start's header reads it.
  useEffect(() => {
    try { if (sessionStorage.getItem(CLEARED_KEY) !== project.id) return } catch { return }
    // sessionStorage exists only in the browser, so the toast starts hidden (matching the server render)
    // and shows on the next tick. The key is dropped only then, so a re-run effect still finds it.
    const t = setTimeout(() => {
      try { sessionStorage.removeItem(CLEARED_KEY) } catch { /* ignore */ }
      setClearedNotice(true)
    }, 0)
    return () => clearTimeout(t)
  }, [project.id])
  useEffect(() => {
    if (!clearedNotice) return
    const t = setTimeout(() => setClearedNotice(false), 8000)
    return () => clearTimeout(t)
  }, [clearedNotice])

  const handleClearAll = () => {
    if (!clearProject(project.id)) return
    // Step 1's form holds its own state; the undo event remounts it if it is still on screen.
    window.dispatchEvent(new CustomEvent('tal:undo', { detail: project.id }))
    if (currentStep === 0) { setClearedNotice(true); return }
    try { sessionStorage.setItem(CLEARED_KEY, project.id) } catch { /* toast is a convenience */ }
    router.push(`/projects/${project.id}/step0`)
  }

  const originalValue = (field: EditField): string => {
    switch (field) {
      case 'projectName':       return project.projectName
      case 'customerName':      return project.customerName
      case 'facilityLocation':  return project.facilityLocation ?? ''
      case 'bastianRep':        return project.bastianRep ?? ''
      case 'opportunityNumber': return project.opportunityNumber ?? ''
      case 'versionNumber':     return project.versionNumber
      case 'createdAt':         return project.createdAt ?? ''
    }
  }

  const commitEdit = (field: EditField) => {
    setEditing(null)
    if (editValues[field] === originalValue(field)) return
    saveMeta({ [field]: editValues[field] } as Partial<typeof editValues>)
  }

  const stepClass = (id: number) =>
    id === currentStep ? 'current' : id < currentStep ? 'complete' : 'upcoming'

  const navigateTo = (stepId: number) => {
    router.push(`/projects/${project.id}/step${stepId}`)
  }

  const renderInlineItem = (
    field: EditField,
    label: string | null,
    displayValue: string,
    placeholder?: string,
  ) => {
    const isEditing = editing === field
    // Editing and display are rendered as separate elements rather than an
    // <input> nested inside a <button> — interactive controls must not nest.
    if (isEditing) {
      return (
        <div className="hero-meta-item">
          {label && <span className="label">{label}</span>}
          <input
            ref={inputRef}
            type="text"
            className="hero-meta-input"
            placeholder={placeholder}
            value={editValues[field] || ''}
            onChange={e => setEditValues(s => ({ ...s, [field]: e.target.value }))}
            onBlur={() => commitEdit(field)}
            onKeyDown={e => {
              if (e.key === 'Enter') commitEdit(field)
              if (e.key === 'Escape') setEditing(null)
            }}
            size={Math.max(8, (editValues[field] || '').length + 2)}
          />
        </div>
      )
    }
    return (
      <button
        type="button"
        className="hero-meta-item"
        onClick={() => setEditing(field)}
      >
        {/* An unset field shows its label alone — a dash is a character the
            reader has to interpret, and "—" next to "TAL ENGINEER" reads as a
            value rather than an absence. The button is still the way to fill it. */}
        {label && <span className="label">{label}</span>}
        {displayValue
          ? <span className="value">{displayValue}</span>
          : <span className="value is-empty">{placeholder || 'Add'}</span>}
      </button>
    )
  }

  // Quiet transient save text — the labeled Save Revision / Export to Customer
  // actions live in the Fleet Engine and ROM Dashboard page headers
  // (src/components/ExportActions.tsx), keeping this bar compact and the meta
  // line exactly page-centered on every step.
  const statusText =
    saveStatus === 'saving' ? 'Saving…' :
    saveStatus === 'saved'  ? 'Saved ✓' :
    saveStatus === 'error'  ? 'Save failed' :
    ''

  return (
    <>
    <header className="hero-bar">
      <div className="hero-top">
        <div className="hero-brand">
          {/* eslint-disable-next-line @next/next/no-img-element -- fixed-height brand logo, static asset */}
          <img
            className="logo"
            src={theme === 'dark' ? '/assets/TAL-Logo-White.png' : '/assets/TAL-Logo-Black.png'}
            alt="TAL"
          />
          <div className="divider" />
          <div className="app-name">
            <div className="product">Fleet Calculator</div>
            {/* Prefixed: the app version and the project REV sat three tokens
                apart in the same bar, both reading "v1.0", and nothing said
                which was which. */}
            <button type="button" className="product-rev mono product-rev-btn" onClick={() => setVersionLogOpen(true)} title="App version history">App {APP_VERSION}</button>
          </div>
        </div>

        {/* Step 00 shows these fields once, in its title block; the empty line keeps the grid's centre. */}
        <div className="hero-meta-line">
          {currentStep !== 0 && <>
          <div className="hero-meta-half hero-meta-left">
          {renderInlineItem('versionNumber', 'REV', editValues.versionNumber, 'v1.0')}
          <span className="hero-meta-sep" aria-hidden />

          <div className="hero-meta-item opp-item">
            <select
              className="opp-prefix-select"
              value={editValues.opportunityType}
              onChange={e => {
                const t = e.target.value as 'opp' | 'lead'
                setEditValues(s => ({ ...s, opportunityType: t }))
                saveMeta({ opportunityType: t } as Partial<typeof editValues>)
              }}
              aria-label="Opportunity prefix"
            >
              <option value="opp">OPP</option>
              <option value="lead">LEAD</option>
            </select>
            {editing === 'opportunityNumber' ? (
              <input
                ref={inputRef}
                type="text"
                className="hero-meta-input"
                placeholder="Opportunity number"
                value={editValues.opportunityNumber || ''}
                onChange={e => setEditValues(s => ({ ...s, opportunityNumber: e.target.value }))}
                onBlur={() => commitEdit('opportunityNumber')}
                onKeyDown={e => {
                  if (e.key === 'Enter') commitEdit('opportunityNumber')
                  if (e.key === 'Escape') setEditing(null)
                }}
                size={Math.max(8, (editValues.opportunityNumber || '').length + 2)}
              />
            ) : (
              <span
                className="value"
                onClick={() => setEditing('opportunityNumber')}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setEditing('opportunityNumber')
                  }
                }}
                role="button"
                tabIndex={0}
              >
                {editValues.opportunityNumber || <span className="value is-empty">Add</span>}
              </span>
            )}
          </div>
          </div>

          <span className="hero-meta-sep hero-meta-center" aria-hidden />

          <div className="hero-meta-half hero-meta-right">
          {renderInlineItem('customerName', 'CUSTOMER', editValues.customerName)}
          <span className="hero-meta-sep" aria-hidden />
          {renderInlineItem('projectName',  'PROJECT',  editValues.projectName)}
          <span className="hero-meta-sep" aria-hidden />
          {renderInlineItem('bastianRep',   'TAL ENGINEER', editValues.bastianRep)}
          </div>
          </>}
        </div>

        <div className="hero-actions">
          <span className={`save-status ${saveStatus}`}>{statusText}</span>

          <div className="unit-pill" role="radiogroup" aria-label="Units">
            <button
              type="button"
              role="radio"
              aria-checked={unitSystem === 'imperial'}
              className={`unit-pill-btn ${unitSystem === 'imperial' ? 'active' : ''}`}
              onClick={() => { if (unitSystem !== 'imperial') onUnitToggle() }}
            >
              Imperial
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={unitSystem === 'metric'}
              className={`unit-pill-btn ${unitSystem === 'metric' ? 'active' : ''}`}
              onClick={() => { if (unitSystem !== 'metric') onUnitToggle() }}
            >
              Metric
            </button>
          </div>

          <button
            type="button"
            className="tbtn-icon"
            onClick={handleUndo}
            disabled={!undoAvailable}
            aria-label="Undo last change"
            title={undoAvailable ? 'Undo last change' : 'Nothing to undo'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M9 14L4 9l5-5" />
              <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
            </svg>
          </button>
          <ThemeToggle theme={theme} onChange={setTheme} />
          <div className="header-menu-wrap">
            <button
              type="button"
              className="tbtn-icon"
              aria-label="Help"
              aria-haspopup="menu"
              aria-expanded={menu === 'help'}
              title="Help"
              onClick={() => setMenu(m => (m === 'help' ? null : 'help'))}
            >
              <Icon name="help" />
            </button>
            {menu === 'help' && (
              <div className="header-menu-popover" role="menu">
                <button type="button" className="header-menu-item" role="menuitem" onClick={() => { setMenu(null); setTourOpen(true) }}>
                  <span>Walkthrough</span>
                </button>
                <button type="button" className="header-menu-item" role="menuitem" onClick={() => { setMenu(null); setHelpOpen(true) }}>
                  <span>FAQ</span>
                </button>
              </div>
            )}
          </div>

          <div className="header-menu-wrap">
            <button
              type="button"
              className="tbtn-icon tbtn-export"
              aria-label="Export"
              aria-haspopup="menu"
              aria-expanded={menu === 'export'}
              title="Export proposal, workbook, or save file"
              onClick={() => setMenu(m => (m === 'export' ? null : 'export'))}
            >
              <Icon name="export" size={15} />
            </button>
            {menu === 'export' && (
              <div className="header-menu-popover" role="menu">
                <div className="header-menu-cap">One format per audience</div>
                <button type="button" className="header-menu-item" role="menuitem" onClick={handleExportPptx}>
                  <span>Customer deck</span>
                  <span className="hint">.pptx</span>
                </button>
                <button type="button" className="header-menu-item" role="menuitem" onClick={handleExportXlsx}>
                  <span>Internal model</span>
                  <span className="hint">.xlsx</span>
                </button>
                <button type="button" className="header-menu-item" role="menuitem" onClick={handleExportJson}>
                  <span>Save revision</span>
                  <span className="hint">.json</span>
                </button>
              </div>
            )}
          </div>

          <HoldToClearButton onConfirm={handleClearAll} />
        </div>
      </div>

      <nav className="hero-nav">
        <div className="step-dots" ref={stepDotsRef}>
          {steps.map(s => (
            <button
              key={s.id}
              className={`step-dot ${stepClass(s.id)}`}
              onClick={() => navigateTo(s.id)}
            >
              <div className="bar" />
              <div className="label">
                <span className="num">{stepNumber(s.id)}</span>
                <span className="name">{s.label}</span>
                <span className="desc">{s.desc}</span>
              </div>
            </button>
          ))}
        </div>
      </nav>
    </header>
    <HelpDrawer open={helpOpen} onClose={() => setHelpOpen(false)} currentStep={currentStep} />
    {tourOpen && <GuidedTour onClose={() => setTourOpen(false)} />}
    {pptxProject && <PptxSectionPicker project={pptxProject} onClose={() => setPptxProject(null)} />}
    {versionLogOpen && <AppVersionLog onClose={() => setVersionLogOpen(false)} />}
    {clearedNotice && (
      <div className="undo-toast" role="status" aria-live="polite">
        Project cleared
        <button type="button" className="undo-toast-btn" onClick={handleUndo}>Undo</button>
        <span className="undo-toast-key">Ctrl+Z</span>
      </div>
    )}
    </>
  )
}
