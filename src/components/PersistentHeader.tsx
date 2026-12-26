'use client'

import { skippedLabel } from '@/src/lib/projectImport'
import { useState, useRef, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Icon from '@/src/design-system/components/Icon'
import ThemeToggle from '@/src/design-system/components/ThemeToggle'
import type { UnitSystem } from '@/src/lib/utils/units'
import { useStorageError } from '@/src/lib/useProjectState'
import { getProject, updateProject, canUndo, undoLastChange, clearProject, subscribeProjects, subscribeSaveDrops } from '@/src/lib/storage'
import { useTheme, CLEARED_KEY } from '@/src/lib/uiPrefs'
import PillToggle from './PillToggle'
import HelpDrawer from './HelpDrawer'
import WalkthroughVideo from './WalkthroughVideo'
import GuidedTour from './GuidedTour'
import CommonQuestions from './CommonQuestions'
import { STEP_LABEL } from '@/src/lib/features'
import { leaveExample, startFullTour, startStepTour, useTour } from '@/src/lib/tour'
import AppVersionLog from './AppVersionLog'
import { APP_VERSION } from '@/src/content/appVersions'
import { topPopup } from '@/src/lib/useDialog'
import { prefetchVehicles } from '@/src/lib/vehicleCache'
import { visibleSteps } from '@/src/lib/features'
import StepRibbon from './StepRibbon'
import SaveRevisionButton from './SaveRevisionButton'
import HoldToClearButton from './HoldToClearButton'
import type { HeaderData } from '@/src/lib/projectHeader'
import { useHeaderHeight } from '@/src/lib/useHeaderHeight'
import { TalLogo } from '@/src/components/TalLogo'

type StepId = 0 | 1 | 2 | 3 | 4 | 5 | 6

interface PersistentHeaderProps {
  project: HeaderData
  currentStep: StepId
  unitSystem: UnitSystem
  onUnitToggle: () => void
}

type EditField = 'projectName' | 'customerName' | 'facilityLocation' | 'bastianRep' | 'opportunityNumber' | 'versionNumber' | 'createdAt'
type SaveStatus = 'idle' | 'saved' | 'error'

const META_FIELDS = new Set<EditField>(['versionNumber', 'createdAt'])


export default function PersistentHeader({
  project,
  currentStep,
  unitSystem,
  onUnitToggle,
}: PersistentHeaderProps) {
  const router = useRouter()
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
  /** The open header menu, if any. */
  const [menu, setMenu] = useState<'help' | null>(null)
  const [help, setHelp] = useState<'video' | 'questions' | 'guide' | null>(null)
  const tour = useTour()
  useEffect(() => leaveExample(project.id), [project.id])
  const [versionLogOpen, setVersionLogOpen] = useState(false)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const barRef = useRef<HTMLElement>(null)
  useHeaderHeight(barRef)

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

  const closeHelp = useCallback(() => setHelp(null), [])
  const openFullTour = () => {
    setMenu(null)
    router.push(startFullTour(project.id, window.location.pathname + window.location.search))
  }

  /** Saved at once: a delay here lost the edit when the user moved on quickly. */
  const saveMeta = useCallback((patch: Partial<typeof editValues>) => {
    const formPatch: Record<string, unknown> = {}
    const metaPatch: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(patch)) (META_FIELDS.has(key as EditField) ? metaPatch : formPatch)[key] = value
    const updated = updateProject(project.id, formPatch, metaPatch)
    if (!updated) { setSaveStatus('error'); return }
    setEditValues(v => ({ ...v, versionNumber: updated.versionNumber, createdAt: updated.createdAt }))
    setSaveStatus('saved')
    if (idleTimer.current) clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => setSaveStatus('idle'), 2000)
  }, [project.id])

  const [undoAvailable, setUndoAvailable] = useState(false)
  useEffect(() => {
    const refresh = () => setUndoAvailable(canUndo(project.id))
    refresh()
    // Event-driven instead of a 1 Hz poll: fire on any project mutation
    // (this header's saves/undo/clear, sibling-step saves, cross-tab changes).
    return subscribeProjects(refresh)
  }, [project.id])

  // A failed disk write (quota/serialization) must not read as "Saved ✓" — say so until it works again.
  const storageError = useStorageError()
  // A value too big or not valid is not saved. The intake says so at the field; the other steps say it here.
  const [notSaved, setNotSaved] = useState<string | null>(null)
  useEffect(() => currentStep === 1 ? undefined : subscribeSaveDrops(drops =>
    setNotSaved(`Not saved: ${[...new Set(drops.map(skippedLabel))].slice(0, 3).join(', ')}. The value is not valid or too large.`)), [currentStep])
  useEffect(() => {
    if (!notSaved) return
    const t = setTimeout(() => setNotSaved(null), 10_000)
    return () => clearTimeout(t)
  }, [notSaved])

  // Warm every step route + the vehicle library so step-dot navigation is
  // instant. router.prefetch on a non-current route triggers Next.js to
  // compile + RSC-fetch that page in the background; vehicle prefetch
  // means Step 2 lands with the grid populated instead of a "Loading" flash.
  useEffect(() => {
    for (const id of visibleSteps()) {
      if (id !== currentStep) router.prefetch(`/projects/${project.id}/step${id}`)
    }
    prefetchVehicles()
  }, [project.id, currentStep, router])

  const handleUndo = useCallback(() => {
    const restored = undoLastChange(project.id)
    // undoLastChange writes + notify()s, so any step subscribed to
    // subscribeProjects (steps 2–4) re-reads live. Step 1's form holds its own
    // RHF state, so signal it to remount with the restored values — no full reload.
    if (restored) window.dispatchEvent(new CustomEvent('tal:undo', { detail: restored.id }))
  }, [project.id])

  // Cmd/Ctrl+Z → app undo, EXCEPT inside text fields where native text undo wins.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || topPopup()) return   // a page's own undo (Simulate's layout editor) took it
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


  const handleClearAll = () => {
    const isExample = getProject(project.id)?.exampleCopy
    if (!clearProject(project.id)) return
    // Step 1's form holds its own state; the undo event remounts it if it is still on screen.
    window.dispatchEvent(new CustomEvent('tal:undo', { detail: project.id }))
    // Back to the opening page, which shows *Project cleared* with Undo (spec: Opening page) — but not for the
    // walkthrough's example: leaving it removes it, so there is nothing to bring back.
    if (!isExample) try { sessionStorage.setItem(CLEARED_KEY, project.id) } catch { /* toast is a convenience */ }
    router.push('/')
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

  const cancelEdit = (field: EditField) => {
    setEditValues(s => ({ ...s, [field]: originalValue(field) }))
    setEditing(null)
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
              if (e.key === 'Escape') cancelEdit(field)
            }}
            size={Math.min(24, Math.max(8, (editValues[field] || '').length + 2))}
          />
        </div>
      )
    }
    return (
      <button
        type="button"
        className={`hero-meta-item${displayValue.length > 12 ? ' is-long' : ''}`}
        onClick={() => setEditing(field)}
      >
        {/* An unset field shows its label alone — a dash is a character the
            reader has to interpret, and "—" next to "TAL engineer" reads as a
            value rather than an absence. The button is still the way to fill it. */}
        {label && <span className="label">{label}</span>}
        {displayValue
          ? <span className="value" title={displayValue}>{displayValue}</span>
          : <span className="value is-empty">{placeholder || 'Add'}</span>}
      </button>
    )
  }

  // Quiet transient save text.
  const statusText =
    saveStatus === 'error' ? 'Save failed' :
    saveStatus === 'saved' && !storageError ? 'Saved ✓' :
    ''

  return (
    <>
    <header className="hero-bar" ref={barRef}>
      <div className="hero-top">
        <div className="hero-brand">
          <TalLogo className="logo" />
          <div className="divider" />
          <div className="app-name">
            <div className="product">Fleet Calculator</div>
            {/* Prefixed: the app version and the project REV sat three tokens
                apart in the same bar, both reading "v1.0", and nothing said
                which was which. */}
            <button type="button" className="product-rev mono product-rev-btn" onClick={() => setVersionLogOpen(true)} title="App version history">App {APP_VERSION}</button>
          </div>
          <span className={`save-status ${saveStatus}`}>{statusText}</span>
        </div>

        {/* Step 00 shows these fields once, in its title block. */}
        {currentStep !== 0 && <div className="hero-meta-line">
          <div className="hero-meta-half hero-meta-left">
          {renderInlineItem('versionNumber', 'Rev', editValues.versionNumber, 'v1.0')}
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
              <option value="opp">Opp</option>
              <option value="lead">Lead</option>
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
                  if (e.key === 'Escape') cancelEdit('opportunityNumber')
                }}
                size={Math.min(24, Math.max(8, (editValues.opportunityNumber || '').length + 2))}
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
          {renderInlineItem('customerName', 'Customer', editValues.customerName)}
          <span className="hero-meta-sep" aria-hidden />
          {renderInlineItem('projectName',  'Project',  editValues.projectName)}
          <span className="hero-meta-sep" aria-hidden />
          {renderInlineItem('bastianRep',   'TAL engineer', editValues.bastianRep)}
          </div>
        </div>}

        <div className="hero-actions">
          <PillToggle label="Units" options={[['imperial', 'Imperial'], ['metric', 'Metric']]} value={unitSystem} onChange={onUnitToggle} />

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
                <button type="button" className="header-menu-item help-item" role="menuitem" onClick={() => { setMenu(null); setHelp('video') }}>
                  <Icon name="play" size={20} />
                  <span><b>Watch the video</b><small>Start to finish, 3½ minutes</small></span>
                </button>
                <button type="button" className="header-menu-item help-item" role="menuitem" onClick={openFullTour}>
                  <Icon name="route" size={20} />
                  <span><b>Full walkthrough</b><small>Every step, in an example project</small></span>
                </button>
                <button type="button" className="header-menu-item help-item" role="menuitem" onClick={() => { setMenu(null); startStepTour(project.id, currentStep) }}>
                  <Icon name="eye" size={20} />
                  <span><b>Show me this step</b><small>Quick stops on {STEP_LABEL[currentStep]}</small></span>
                </button>
                <button type="button" className="header-menu-item help-item" role="menuitem" onClick={() => { setMenu(null); setHelp('questions') }}>
                  <Icon name="help" size={20} />
                  <span><b>Common questions</b><small>Short answers</small></span>
                </button>
              </div>
            )}
          </div>

          <SaveRevisionButton projectId={project.id} className="tbtn-save" />
          <HoldToClearButton onConfirm={handleClearAll} />
        </div>
      </div>

      <StepRibbon current={currentStep} onGo={to => router.push(to === 'home' ? '/' : `/projects/${project.id}/step${to}`)} />
    </header>
    {(storageError ?? notSaved) && <div className="storage-warn" role="alert">{storageError ?? notSaved}</div>}
    <HelpDrawer open={help === 'guide'} onClose={closeHelp} currentStep={currentStep} />
    {help === 'video' && <WalkthroughVideo onClose={closeHelp} />}
    {help === 'questions' && <CommonQuestions onClose={closeHelp} onGuide={() => setHelp('guide')} />}
    {tour?.projectId === project.id && <GuidedTour tour={tour} step={currentStep} />}
    {versionLogOpen && <AppVersionLog onClose={() => setVersionLogOpen(false)} />}
    </>
  )
}
