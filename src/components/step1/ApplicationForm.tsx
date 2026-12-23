'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { reportError } from '@/src/lib/notify'
import { get, set, useForm, useFieldArray, Controller, type Resolver, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import FormSection from './FormSection'
import UnitInput from '@/src/components/UnitInput'
import { cToF, fToC, ftToM, mToFt } from '@/src/lib/questionnaire/useQUnit'
import Icon from '@/src/design-system/components/Icon'
import StepHead from '@/src/components/StepHead'
import { projectSchema, type ProjectFormData } from '@/src/lib/validations/schemas'
import { formatImperialForDisplay, parseImperialInput, type UnitSystem } from '@/src/lib/utils/units'
import { createProject, updateProject, getProject, RECORD_FIELDS, subscribeProjects, subscribeSaveDrops } from '@/src/lib/storage'
import { isTyping, seenOf, takeChanged } from '@/src/lib/formPatch'
import { ASKED_SPECIALTIES, CERTIFICATIONS, DUST_MOISTURE_OPTS, FLOOR_CONDITIONS, PALLET_STACKING_TYPES, YES_NO_UNSURE_ANSWERS, STACKABLE_UNIT_TYPES } from '@/src/lib/constants/enums'
import { FORM_SECTIONS, TIER_LABELS, sectionStatus } from '@/src/lib/constants/sections'
import { mirrorFirstLoad } from '@/src/lib/mirrorFirstLoad'
import { PALLET_ENTRY_LABELS } from '@/src/lib/palletEntry'
import SubQuestions, { FollowUpMarker } from '@/src/components/SubQuestions'
import SectionNav from './SectionNav'
import { newFlowId } from '@/src/lib/ids'
import QuestionList from '@/src/components/QuestionList'
import { hasRackingStop, pickDropLocations } from '@/src/lib/pickDrop'
import PickDropHeights from '@/src/components/PickDropHeights'
import LoadTable from '@/src/components/LoadTable'
import AddressFields from '@/src/components/AddressFields'
import { bindingFields, QUESTIONS } from '@/src/lib/complexityMatrix'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { withSource } from '@/src/lib/answerSources'
import { qualificationFields } from '@/src/lib/intakeFields'
import { useStorageError, useVehicleLibrary } from '@/src/lib/useProjectState'
import type { StoredProject } from '@/src/lib/storage'


const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface Props {
  initialData?: Partial<ProjectFormData> & { createdAt?: string }
  projectId?: string
  unitSystem: UnitSystem
}

function toDateInput(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

const newLoadId = () => 'l_' + Math.random().toString(36).slice(2, 10)

type LoadRow = NonNullable<ProjectFormData['loads']>[number]

/** Loads list for the form: declared loads, else one row synthesized from the
 *  legacy singular fields (projects predating the loads model), else none — the
 *  load table's + buttons add the first row with its type. */
function initialLoadRows(initialData?: Partial<ProjectFormData>): LoadRow[] {
  if (initialData?.loads?.length) return initialData.loads
  const d = initialData
  const legacy = [d?.typicalUnitType, d?.loadLengthIn, d?.loadWidthIn, d?.loadHeightIn, d?.maxLoadWeightLbs, d?.palletBottomBoard]
  if (legacy.every(v => v == null || v === '' || v === 0)) return []
  return [{
    id: newLoadId(),
    unitType: initialData?.typicalUnitType ?? '',
    lengthIn: initialData?.loadLengthIn,
    widthIn: initialData?.loadWidthIn,
    heightIn: initialData?.loadHeightIn,
    weightLbs: initialData?.maxLoadWeightLbs || undefined,
    palletSubtype: initialData?.palletBottomBoard,
    customDescription: initialData?.customPalletDescription,
    otherDescription: initialData?.otherUnitTypeDescription,
  }]
}

/** Legacy projects captured one avgDistance + throughput pair instead of flows.
 *  Synthesize a single starter flow row from them (round-trip ÷ 2, same as the
 *  retired Step 3 seed button) — persisted only once the user edits the form. */
function initialFlowRows(initialData?: Partial<ProjectFormData>): ProjectFormData['flows'] {
  if (initialData?.flows?.length) return initialData.flows
  const thru = initialData?.requiredThroughputPerHour ?? 0
  const dist = initialData?.avgDistanceFt ?? 0
  if (thru <= 0 && dist <= 0) return []
  return [{
    id: newFlowId(),
    origin: '',
    destination: '',
    distanceFt: initialData?.distanceType === 'round_trip' ? dist / 2 : dist,
    thruPerHr: thru,
    routeLayout: 'medium',
    liftHeightFt: 0,
  }]
}

// Empty strings and NaN mean "the user cleared this field". Keep the key with
// `undefined` so the spread merge in updateProject removes the prior value
// (JSON.stringify drops undefined keys). Dropping the entry instead, as the
// previous code did, left ghost values in storage that Step 2 kept qualifying
// against. Flow rows get the same treatment one level down: a mid-edit NaN
// becomes undefined so the flowSchema `.default(0)` fills it — otherwise one
// half-typed distance would make the whole flows array fail validation and be
// dropped from that keystroke's save.
// Simulation data (layout, settings — from the Simulation branch) is not edited here. The form carries them only because
// its defaults are the whole stored project, so they are left out of what Step 1 saves — otherwise
// every blur would re-validate the layout and could write an old copy over a newer one.
// `answerSources` is kept by the save path itself (withSource), never by the form's stale copy.
const NOT_STEP1 = new Set(['simLayout', 'simSettings', 'answerSources'])
/** The record's own bookkeeping: a change to it is not a change to an answer. */
const NOT_FORM = new Set<string>([...NOT_STEP1, ...RECORD_FIELDS, 'versionNumber'])

const checkAnswers = zodResolver(projectSchema) as unknown as Resolver<ProjectFormData, unknown, ProjectFormData>

/** Checked as it will be saved, so an emptied number box is just blank, not an error. Text a number box can't read
 *  (`1e`) also arrives as empty, so that one is asked for again. */
const resolveForm: typeof checkAnswers = async (values, context, options) => {
  const result = await checkAnswers(cleanFormData(values) as ProjectFormData, context, options)
  const unread = (options.names ?? []).filter(n => (get(options.fields, n)?.ref as HTMLInputElement | undefined)?.validity?.badInput)
  if (!unread.length) return result
  const errors = { ...result.errors }
  for (const n of unread) set(errors, n, { type: 'badInput', message: 'Enter a number' })
  return { values: {}, errors }
}

export function cleanFormData(data: Partial<ProjectFormData>): Partial<ProjectFormData> {
  const cleanValue = (v: unknown): unknown => {
    if (typeof v === 'number' && Number.isNaN(v)) return undefined
    if (v === '') return undefined
    return v
  }
  return Object.fromEntries(
    Object.entries(data).filter(([k]) => !NOT_STEP1.has(k)).map(([k, v]) => {
      if ((k === 'flows' || k === 'loads') && Array.isArray(v)) {
        return [k, v.map(row =>
          Object.fromEntries(
            Object.entries(row as Record<string, unknown>).map(([fk, fv]) =>
              // Keep empty strings inside rows (flow origin/destination default
              // '') — only numeric clears need the undefined treatment.
              [fk, typeof fv === 'number' && Number.isNaN(fv) ? undefined : fv],
            ),
          ),
        )]
      }
      return [k, cleanValue(v)]
    })
  ) as Partial<ProjectFormData>
}

/** Field markers. Fit-check inputs carry no per-field mark: Part A's heading says it once
 *  ("Used by the fit check"), and the inputs no gate reads sit behind "More site details".
 *  Inputs another step reads get a small grey tag naming that step. Hover gives the detail.
 *  No intake answer is required — red is kept for the questionnaire's flagged answers.
 */
const MARK_TITLES = {
  compat: 'Used by the fit check — Step 2 matches this against every vehicle, and a blank leaves the vehicle In Progress rather than Compatible',
  widens: 'Feeds ROM pricing — leaving it blank scores as "simple" and widens the quoted range',
  sizing: 'Used by Fleet Sizing — sets the hours the fleet runs',
} as const

type MarkRole = keyof typeof MARK_TITLES
const TAG_TEXT: Partial<Record<MarkRole, string>> = { widens: 'ROM Pricing', sizing: 'Sizing' }

function Mark({ roles }: { roles: MarkRole[] }) {
  const tags = roles.map(r => TAG_TEXT[r]).filter(Boolean)
  if (tags.length === 0) return null
  return <span className="fld-tag" title={roles.map(r => MARK_TITLES[r]).join(' · ')}>{tags.join(' · ')}</span>
}

function TierBand({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="form-tier-band">
      <span className="form-tier-label">{label}</span>
      {hint && <span className="form-tier-hint">{hint}</span>}
    </div>
  )
}

// Remount the form from storage so unit-converted inputs re-render through their
// `defaultValue` transform. Programmatic injection (insert/setValue) otherwise
// leaves the raw imperial number in a metric-labelled field, which then re-parses
// (÷ factor) into a corrupted value on the next edit. The Step-1 page listens.
const reloadForm = () => window.dispatchEvent(new Event('tal:form-reload'))

export default function ApplicationForm({ initialData, projectId, unitSystem }: Props) {
  const router = useRouter()
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'check'>('idle')
  const [versionNumber, setVersionNumber] = useState(initialData ? 'loading…' : 'v1.0')
  const [proposalDate, setProposalDate] = useState(initialData?.createdAt || new Date().toISOString())
  const isNew = !projectId

  const { register, handleSubmit, watch, setValue, control, getValues, setError, clearErrors, formState: { errors } } = useForm<ProjectFormData, unknown, ProjectFormData>({
    resolver: resolveForm,
    mode: 'onBlur',
    defaultValues: {
      ...initialData,
      breaksPerShift: initialData?.breaksPerShift ?? 0,
      breakDurationMin: initialData?.breakDurationMin ?? 0,
      operatorsPerShift: initialData?.operatorsPerShift ?? 0,
      rampDistanceFt: initialData?.rampDistanceFt ?? 0,
      maxRampGrade: initialData?.maxRampGrade ?? 0,
      certifications: initialData?.certifications ?? [],
      interlocks: initialData?.interlocks ?? [],
      otherAGVs: initialData?.otherAGVs ?? false,
      // Tri-state environment fields — no default so nothing is pre-selected.
      outdoorRequired: initialData?.outdoorRequired,
      temperatureEnvironment: initialData?.temperatureEnvironment,
      rampRequired: initialData?.rampRequired,
      wmsRequired: initialData?.wmsRequired,
      // Tri-state ROM pricing complexity inputs — no default so an
      // unanswered field stays unanswered (drives unresolvedComplexityGaps).
      storageTrackingRequired: initialData?.storageTrackingRequired,
      hasAgvExperience: initialData?.hasAgvExperience,
      barcodeScanningRequired: initialData?.barcodeScanningRequired,
      sharedTrafficTypes: initialData?.sharedTrafficTypes ?? [],
      distanceType: initialData?.distanceType ?? 'one_way',
      flows: initialFlowRows(initialData),
      loads: initialLoadRows(initialData),
    },
  })

  /** The fields as last loaded or saved, so a save sends only what changed here. */
  const [seen] = useState(() => seenOf(mirrorFirstLoad(cleanFormData(getValues()))))
  const saving = useRef(false)
  const storageError = useStorageError()
  const dropped = useRef(false)

  // Note: RHF's field snapshots overwrite `id` with its internal key (fine as a
  // React key); the flow's REAL id lives in form values — handlers must read it
  // via getValues, never from the snapshot.
  const { fields: flowFields, append: appendFlow, insert: insertFlow, remove: removeFlow } =
    useFieldArray({ control, name: 'flows' })

  const addFlowRow = () => {
    appendFlow({
      id: newFlowId(), origin: '', destination: '',
      distanceFt: 0, thruPerHr: 0, routeLayout: 'medium', liftHeightFt: 0,
    })
    onBlurSave()
  }

  const saveAndReload = () => { onBlurSave(); reloadForm() }

  const duplicateFlowRow = (i: number) => {
    const src = getValues(`flows.${i}`)   // form state is imperial — a faithful copy
    insertFlow(i + 1, { ...src, id: newFlowId() })
    saveAndReload()
  }

  const loadFields = watch('loads') ?? []
  // palletEntryType and palletStacking are project-level: asked once under the load table when any row
  // is of the applicable type (a [Tote, Standard Pallet] project still asks both — code review, 2026-10-02).
  const hasPalletLoad = loadFields.some(l => l?.unitType === 'Standard Pallet')
  const hasStackableLoad = loadFields.some(l => STACKABLE_UNIT_TYPES.has(l?.unitType ?? ''))
  const stackNoun = loadFields.every(l => !l?.unitType || l.unitType === 'Standard Pallet') ? 'pallets' : 'loads'

  // Section badges + the readiness meter read the legacy singular load fields
  // (maxLoadWeightLbs, typicalUnitType, loadLengthIn/WidthIn/HeightIn). The form
  // no longer registers those — they are derived from loads[0] on the way to
  // storage — so reading raw watch() values pinned the meter at 3 of 8 and kept
  // section 01 off 'complete' no matter what was typed in the load table. Mirror
  // through the same function the save path uses, so one mapping serves both.
  const formValues = mirrorFirstLoad(watch())
  const oemDealer = watch('oemDealer')
  const certifications = watch('certifications') || []
  const palletStacking = watch('palletStacking')
  const shiftsPerDay = watch('shiftsPerDay')
  const hoursPerShift = watch('hoursPerShift')
  const operatingDaysPattern = watch('operatingDaysPattern')
  const operatingDaysCustom = watch('operatingDaysCustom') || []
  const rampRequired = watch('rampRequired')

  // ── Part B: Pricing's complexity questions, asked as a questionnaire ─────────────────
  // Answers patch project fields; each goes through setValue so the form's own autosave carries it
  // (writing storage directly would be overwritten by the form's next save). A question whose answer
  // Part A already asks (the gate inputs — ramps, stacking) is left out: one question, asked once.
  // Fleet size comes from Sizing and the custom-load check from Part A's load types, so neither is asked.
  const { vehicles } = useVehicleLibrary()
  const partA = qualificationFields(vehicles)
  const cxProject = { ...formValues, id: projectId ?? '' } as StoredProject
  const partBQuestions = (axis: GateAxis) => QUESTIONS[axis].filter(q =>
    (q.kind === 'yesno' || q.kind === 'any' || q.kind === 'number') && !bindingFields(q.answer).every(f => partA.has(f)))
  const patchComplexity = (patch: Partial<StoredProject>) => {
    // Each setValue fires the form's watch → autosave; no extra save needed.
    for (const [k, v] of Object.entries(patch)) setValue(k as keyof ProjectFormData, v as never, { shouldDirty: true })
  }

  const secProps = (id: string) => {
    const m = FORM_SECTIONS.find(s => s.id === id)!
    return { sectionNum: m.num, title: m.label, id: m.id, status: sectionStatus(m, formValues), defaultOpen: !m.startCollapsed, notMatched: m.notMatched }
  }

  // Save synchronously on blur. The previous 2-second debounce raced router
  // navigation: clicking Continue scheduled the write, then router.push ran
  // immediately, so Step 2 mounted and read storage before the timer fired.
  const autoSave = useCallback((data: Partial<ProjectFormData>) => {
    if (!projectId) return
    const patch = takeChanged(mirrorFirstLoad(cleanFormData(data)), seen)
    const stored = getProject(projectId)
    if (!stored || Object.keys(patch).length === 0) return
    saving.current = true
    dropped.current = false
    try {
      const updated = updateProject(projectId, withSource(stored, patch, 'intake'))
      if (updated) {
        setVersionNumber(updated.versionNumber)
        setSaveStatus(dropped.current ? 'check' : 'saved')
        if (!dropped.current) setTimeout(() => setSaveStatus(s => (s === 'saved' ? 'idle' : s)), 2000)
      }
    } catch {
      setSaveStatus('idle')
    } finally {
      saving.current = false
    }
  }, [projectId, seen])

  // Edits made elsewhere — the header, another window — come into the form, so it never shows or saves old values.
  useEffect(() => {
    if (!projectId) return
    let was = getProject(projectId), reload = false
    // Never under someone typing: a reload that has to wait runs once they leave the box.
    const reloadWhenIdle = () => { if (reload && !isTyping()) { reload = false; reloadForm() } }
    const onLeaveBox = () => { setTimeout(reloadWhenIdle) }
    window.addEventListener('focusout', onLeaveBox)
    const unsubscribe = subscribeProjects(() => {
      const before = was as Record<string, unknown> | null
      const next = was = getProject(projectId)
      if (!before || !next || saving.current) return
      for (const k of new Set([...Object.keys(before), ...Object.keys(next)])) {
        if (NOT_FORM.has(k)) continue
        const v = (next as unknown as Record<string, unknown>)[k], old = before[k]
        if (v === old || JSON.stringify(v) === JSON.stringify(old)) continue
        const isText = (x: unknown) => x == null || typeof x === 'string'
        if (!isText(v) || !isText(old)) { reload = true; continue }
        seen[k] = JSON.stringify(v === '' ? undefined : v)
        setValue(k as keyof ProjectFormData, (v ?? '') as never)
      }
      reloadWhenIdle()
    })
    return () => { unsubscribe(); window.removeEventListener('focusout', onLeaveBox) }
  }, [projectId, seen, setValue])

  // Load version on mount if editing
  useEffect(() => {
    if (projectId) {
      const proj = getProject(projectId)
      if (proj) setVersionNumber(proj.versionNumber)
    }
  }, [projectId])

  // errors changes identity on every setError/clearErrors — read it through a ref
  // so the autosave watch subscription is NOT torn down/resubscribed on each one.
  const errorsRef = useRef(errors)
  useEffect(() => { errorsRef.current = errors })

  // Persist on every form change, not just on blur. macOS doesn't shift focus
  // (and so doesn't fire blur) when the user clicks a <button> like a step
  // dot in PersistentHeader — so a blur-only save would leak stale data into
  // Step 2 on step-dot navigation. Saving on every change keeps storage live.
  useEffect(() => {
    if (!projectId) return
    const subscription = watch((values, info) => {
      // Clear any saveDrop error for the field that just changed — the user is
      // correcting it; let the next autosave verdict speak.
      if (info?.name) {
        const fieldName = info.name as keyof typeof errors
        if (errorsRef.current[fieldName]?.type === 'saveDrop') {
          clearErrors(info.name as never)
        }
      }
      autoSave(values as Partial<ProjectFormData>)
    })
    return () => subscription.unsubscribe()
  }, [watch, autoSave, projectId, clearErrors])

  // Surface salvage-parse drops (silently discarded out-of-range fields) inline,
  // via RHF's error slot — the form already renders errors under fields.
  useEffect(() => subscribeSaveDrops(drops => {
    dropped.current = true
    for (const d of drops) {
      setError(d.key as Parameters<typeof setError>[0], { type: 'saveDrop', message: `Not saved — ${d.message}` })
    }
  }), [setError])

  const onBlurSave = () => {
    if (!projectId) return
    autoSave(watch())
  }

  const onSubmit: SubmitHandler<ProjectFormData> = (data) => {
    const cleaned = mirrorFirstLoad(cleanFormData(data))
    if (isNew) {
      const created = createProject(withSource({}, cleaned, 'intake'))
      router.push(`/projects/${created.id}/step2`)
    } else if (projectId) {
      autoSave(data)
      router.push(`/projects/${projectId}/step2`)
    }
  }

  const handleContinue = () => {
    const values = getValues()
    const cleaned = mirrorFirstLoad(cleanFormData(values))
    if (isNew) {
      try {
        const created = createProject(withSource({}, cleaned, 'intake'))
        router.push(`/projects/${created.id}/step2`)
      } catch (err) {
        setSaveStatus('idle')
        reportError('project:create', err, 'Could not save the project. Please retry; your entries remain on screen.')
      }
    } else if (projectId) {
      autoSave(values)
      router.push(`/projects/${projectId}/step2`)
    }
  }

  // Display helpers
  const dispFt = (ft?: number | null) =>
    formatImperialForDisplay(ft ?? null, 'ft', unitSystem)
  const dLabel = unitSystem === 'metric' ? 'm' : 'ft'

  // Checked against each vehicle's rated range (either end outside it rules the vehicle out).
  const tempProps = { control, imperialUnit: '°F', metricUnit: '°C', toDisplay: fToC, toStorage: cToF, step: '1', isMetric: unitSystem === 'metric', iDec: 0, mDec: 1, empty: null }
  const tempRange = (<>
    <div className="fld">
      <label>Coldest temperature</label>
      <UnitInput {...tempProps} name="tempMinF" ariaLabel="Coldest temperature" placeholder={unitSystem === 'metric' ? '2' : '35'} />
    </div>
    <div className="fld">
      <label>Warmest temperature</label>
      <UnitInput {...tempProps} name="tempMaxF" ariaLabel="Warmest temperature" placeholder={unitSystem === 'metric' ? '40' : '104'} />
    </div>
  </>)

  const toggled = (list: string[], value: string) => (list.includes(value) ? list.filter(x => x !== value) : [...list, value])
  const chip = (label: string, on: boolean, onChange: () => void, locked = false) => (
    <label key={label} className={`chk${on ? ' on' : ''}${locked ? ' is-fixed' : ''}`}>
      {/* Toggle on the input's change event only — an onClick on the label fires twice per user click
          (the label forwards a second click to its inner checkbox), which can re-toggle the value. */}
      <input type="checkbox" checked={on} disabled={locked} onChange={() => { onChange(); onBlurSave() }} />
      <span className="box">{on && <Icon name="check" size={10} />}</span>
      <span>{label}</span>
    </label>
  )
  const dustMoisture = watch('dustMoisture') ?? []
  const specialties = watch('specialtyApplications') ?? []
  const rampUnsure = rampRequired == null && (watch('unsureAnswers') ?? []).includes('rampRequired')
  // A Trailer pick-up or drop-off already answers trailer work, so its chip is on and locked.
  const stops = pickDropLocations(formValues)
  const atRack = hasRackingStop(formValues)
  const aisleProps = { empty: null, control, isMetric: unitSystem === 'metric', imperialUnit: 'ft', metricUnit: 'm', toDisplay: ftToM, toStorage: mToFt, iDec: 1, mDec: 2 } as const
  const trailerStop = [...stops.picks, ...stops.drops].includes('Trailer')
  const trailerOn = trailerStop || (watch('trailerWork') ?? specialties.some(s => s.startsWith('Trailer')))

  const toggleCustomDay = (day: string) => {
    const next = operatingDaysCustom.includes(day)
      ? operatingDaysCustom.filter(d => d !== day)
      : [...operatingDaysCustom, day]
    // Canonical Mon→Sun order regardless of click order (PDF joins with ', ').
    next.sort((a, b) => WEEKDAYS.indexOf(a) - WEEKDAYS.indexOf(b))
    setValue('operatingDaysCustom', next, { shouldDirty: true })
    onBlurSave()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <StepHead step={1} title="Application Requirements" desc="What you’re moving, how, and where.">
        <div className="row" style={{ gap: 10 }}>
          {/* A failed save is the header's one warning (storage error), never "Saved" beside it. */}
          <span className={`save-status${saveStatus === 'check' ? ' error' : saveStatus === 'saved' && !storageError ? ' saved' : ''}`}>
            {saveStatus === 'check' ? 'Check the marked field' : saveStatus === 'saved' && !storageError ? 'Saved ✓' : versionNumber}
          </span>
        </div>
      </StepHead>

      <div className="form-with-nav">
        <SectionNav values={formValues} projectId={projectId} />

      <div className="form-stack">

        <TierBand label={TIER_LABELS.qualification} hint="Used by the fit check" />

        {/* ===== Section 01: What are you moving? — one block per load ===== */}
        <FormSection {...secProps('section-01')}>
          {/* Shared with the questionnaire — one row per load (src/components/LoadTable.tsx). */}
          <div data-tour="loads"><LoadTable control={control} isMetric={unitSystem === 'metric'} mark={<Mark roles={['compat']} />} /></div>
          {(hasPalletLoad || hasStackableLoad) && (
            <div className="fld-grid-4" style={{ marginTop: 16 }}>
              {/* Pallet entry drives the Pallet Entry soft gate
                  (src/calc/gates.ts) — project-level, asked once under the table. */}
              {hasPalletLoad && (
                <div className="fld">
                  <label>Pallet Entry <Mark roles={['compat']} /></label>
                  <select
                    {...register('palletEntryType', {
                      setValueAs: v => (v === '' ? undefined : v),
                      onBlur: onBlurSave,
                    })}
                    defaultValue={initialData?.palletEntryType || ''}
                  >
                    <option value="">Select…</option>
                    {Object.entries(PALLET_ENTRY_LABELS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                  </select>
                  <div className="help">Matched against each vehicle in Step 2.</div>
                </div>
              )}

              {hasPalletLoad && (
                <div className="fld">
                  <label>Boards across the bottom?</label>
                  <Controller
                    name="bottomBoardsBlock"
                    control={control}
                    render={({ field }) => (
                      <div className="seg-toggle">
                        {YES_NO_UNSURE_ANSWERS.map(o => (
                          <button key={o.value} type="button" className={`seg-btn${field.value === o.value ? ' on' : ''}`}
                            onClick={() => { field.onChange(field.value === o.value ? undefined : o.value); onBlurSave() }}>{o.label}</button>
                        ))}
                      </div>
                    )}
                  />
                  <div className="help">Where the forks go in</div>
                </div>
              )}

              {/* Stacking is project-level like pallet entry, asked once under the
                  table. Pin-and-post / cup-and-cap interlock
                  the stack and RED-flag every vehicle; flat / other are a
                  site-walk review (src/calc/gates.ts). */}
              {hasStackableLoad && (
                <div className="fld">
                  <label>AGV required to stack or destack {stackNoun}? <Mark roles={['compat']} /> <FollowUpMarker /></label>
                  <Controller
                    name="palletStacking"
                    control={control}
                    render={({ field }) => (
                      <div className="seg-toggle">
                        {YES_NO_UNSURE_ANSWERS.map(o => (
                          <button
                            key={o.value} type="button"
                            className={`seg-btn${field.value === o.value ? ' on' : ''}`}
                            onClick={() => {
                              const next = field.value === o.value ? undefined : o.value
                              field.onChange(next)
                              if (next !== 'yes') {
                                setValue('palletStackingType', undefined, { shouldDirty: true })
                                setValue('palletStackCount', undefined, { shouldDirty: true })
                              }
                              onBlurSave()
                            }}
                          >{o.label}</button>
                        ))}
                      </div>
                    )}
                  />
                  {palletStacking === 'yes' && (
                    <SubQuestions>
                      <div className="fld">
                        <label>Stacking type</label>
                        <select
                          {...register('palletStackingType', { setValueAs: v => (v === '' ? undefined : v), onBlur: onBlurSave })}
                          defaultValue={initialData?.palletStackingType || ''}
                        >
                          <option value="">Select…</option>
                          {PALLET_STACKING_TYPES.map(t => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                          ))}
                        </select>
                        <div className="help">Pin and post or cup and cap interlock the stack, so no vehicle can handle it. Only the CB18 stacks at all.</div>
                      </div>
                      <div className="fld">
                        <label>How many stacked?</label>
                        <input
                          type="number" min="2" max="20" step="1" inputMode="numeric" className="mono"
                          placeholder="2"
                          defaultValue={initialData?.palletStackCount ?? ''}
                          {...register('palletStackCount', { valueAsNumber: true, onBlur: onBlurSave })}
                        />
                        <div className="help">Pallets per stack.</div>
                      </div>
                    </SubQuestions>
                  )}
                </div>
              )}

            </div>
          )}
          {loadFields.length > 1 && (
            <div className="help" style={{ marginTop: 8 }}>
              Each load is checked separately in Step 2. A vehicle that fits some
              (not all) loads is judged on the ones it takes.
            </div>
          )}
        </FormSection>

        {/* ===== Section 02: How is it transferred? ===== */}
        <FormSection {...secProps('section-02')}>
          {/* Shared with the questionnaire — one way to ask transfer type and
              pick-off / drop-off (heights drive the lift gate in Step 2). */}
          <PickDropHeights control={control} isMetric={unitSystem === 'metric'} />
        </FormSection>

        {/* ===== Section 03: General Site Info ===== */}
        <FormSection {...secProps('section-03')}>
          <div className="fld-grid-4">
            <div className="fld">
              <label>Operating Environment <Mark roles={['compat']} /></label>
              <Controller
                name="outdoorRequired"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => { field.onChange(false); onBlurSave() }}>Indoor</button>
                    <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => { field.onChange(true); onBlurSave() }}>Outdoor</button>
                  </div>
                )}
              />
              <div className="help">Outdoor red-flags vehicles not rated for it</div>
            </div>
            <div className="fld">
              <label>Temperature Environment <Mark roles={['compat']} /></label>
              <Controller
                name="temperatureEnvironment"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    {(['ambient', 'refrigerated', 'freezer'] as const).map(opt => (
                      <button
                        key={opt}
                        type="button"
                        className={`seg-btn${field.value === opt ? ' on' : ''}`}
                        onClick={() => { field.onChange(opt); onBlurSave() }}
                      >
                        {opt === 'ambient' ? 'Ambient' : opt === 'refrigerated' ? 'Refrigerated' : 'Freezer'}
                      </button>
                    ))}
                  </div>
                )}
              />
              <div className="help">Refrigerated is a review · Freezer rules a vehicle out unless rated</div>
            </div>
            {tempRange}
            <div className="fld">
              <label>Ramps on Site? <Mark roles={['compat', 'widens']} /></label>
              <Controller
                name="rampRequired"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    {([[false, 'No'], [true, 'Yes'], [undefined, 'Not sure']] as const).map(([v, label]) => (
                      <button key={label} type="button" className={`seg-btn${(v === undefined ? rampUnsure : field.value === v) ? ' on' : ''}`}
                        onClick={() => {
                          field.onChange(v)
                          const rest = (getValues('unsureAnswers') ?? []).filter(k => k !== 'rampRequired')
                          setValue('unsureAnswers', v === undefined ? [...rest, 'rampRequired'] : rest)
                          onBlurSave()
                        }}>{label}</button>
                    ))}
                  </div>
                )}
              />
              <div className="help">Checked against each vehicle&rsquo;s slope rating</div>
            </div>
            {rampRequired && (
              <>
                <div className="fld">
                  <label>Max Ramp Grade</label>
                  <div className="input-with-unit">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="30"
                      className="mono"
                      placeholder="0"
                      {...register('maxRampGrade', { valueAsNumber: true, onBlur: onBlurSave })}
                    />
                    <div className="unit">%</div>
                  </div>
                </div>
                <div className="fld">
                  <label>Ramp Distance ({dLabel})</label>
                  <div className="input-with-unit">
                    <input
                      type="number"
                      step="1"
                      min="0"
                      className="mono"
                      placeholder="0"
                      defaultValue={dispFt(initialData?.rampDistanceFt)}
                      {...register('rampDistanceFt', {
                        valueAsNumber: true,
                        setValueAs: v => parseImperialInput(String(v), 'ft', unitSystem),
                        onBlur: onBlurSave,
                      })}
                    />
                    <div className="unit">{dLabel}</div>
                  </div>
                </div>
              </>
            )}
            <div className="fld">
              <label>Wi-Fi Along the Routes? <Mark roles={['widens']} /></label>
              <Controller
                name="networkReady"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => { field.onChange(field.value === false ? undefined : false); onBlurSave() }}>No</button>
                    <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => { field.onChange(field.value === true ? undefined : true); onBlurSave() }}>Yes</button>
                  </div>
                )}
              />
              <div className="help">Every vehicle needs it · blank is a review</div>
            </div>
            <div className="fld">
              <label>Floor Condition</label>
              <Controller
                name="floorCondition"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    {FLOOR_CONDITIONS.map(c => (
                      <button key={c} type="button" className={`seg-btn${field.value === c ? ' on' : ''}`} onClick={() => { field.onChange(field.value === c ? '' : c); onBlurSave() }}>{c}</button>
                    ))}
                  </div>
                )}
              />
              <div className="help">Rough is a review</div>
            </div>
            {/* Two aisles, two checks: driving through, and turning to pick or place. */}
            <div className="fld">
              <label>Drive aisle width</label>
              <UnitInput {...aisleProps} name="driveAisleWidthFt" ariaLabel="Drive aisle width" placeholder={unitSystem === 'metric' ? '2.4' : '8'} />
              <div className="help">Narrowest aisle the vehicle only travels through</div>
            </div>
            {atRack && (
              <div className="fld">
                <label>Rack aisle width</label>
                <UnitInput {...aisleProps} name="rackingAisleWidthFt" ariaLabel="Rack aisle width" placeholder={unitSystem === 'metric' ? '3.7' : '12'} />
                <div className="help">Between rack faces, where it turns to pick or place</div>
              </div>
            )}
          </div>
          <div className="fld-grid-4" style={{ marginTop: 16 }}>
            <div className="fld span-2">
              <label>Dust, Wash-down or Humidity?</label>
              <div className="cert-grid">
                {DUST_MOISTURE_OPTS.map(o => chip(o, dustMoisture.includes(o), () => setValue('dustMoisture', toggled(dustMoisture, o), { shouldDirty: true })))}
              </div>
            </div>
            <div className="fld span-2">
              <label>Special Applications</label>
              <div className="cert-grid">
                {ASKED_SPECIALTIES.map(o => chip(o.label, specialties.includes(o.value), () => setValue('specialtyApplications', toggled(specialties, o.value), { shouldDirty: true })))}
                {chip('Trailer loading or unloading', trailerOn, () => {
                  setValue('trailerWork', !trailerOn, { shouldDirty: true })
                  // Unticking also drops the directions, as on the questionnaire.
                  if (trailerOn) setValue('specialtyApplications', specialties.filter(s => !s.startsWith('Trailer')), { shouldDirty: true })
                }, trailerStop)}
              </div>
            </div>
          </div>
        </FormSection>

        {/* ===== Section 04: Certifications ===== */}
        <FormSection {...secProps('section-04')}>
          <div className="fld-grid-4">
            <div className="fld span-4">
              {/* No marker: an empty certifications list is the NORMAL answer —
                  most projects need none, and the gate skips when nothing is
                  selected (ARCHITECTURE §3, "optional soft gate"). Marking it
                  would nag every project for a field that is already answered
                  by being left alone. */}
              <label>Required Certifications</label>
              <div className="cert-grid">
                {CERTIFICATIONS.map(cert => chip(cert, certifications.includes(cert), () => setValue('certifications', toggled(certifications, cert), { shouldDirty: true })))}
              </div>
              <div className="help">
                A vehicle without a selected certification is ruled out · a missing ISO 3691-4 is a review, and so is VDA 5050
              </div>
            </div>
          </div>
        </FormSection>

        <TierBand label={TIER_LABELS.complexity} hint="Answers here configure Software and Professional services on ROM Pricing" />

        {/* ===== Sections 05–06: Software · Installation — Pricing's complexity questions, one list ===== */}
        {FORM_SECTIONS.flatMap(({ id, axis }) => axis ? [{ id, axis }] : []).map(({ id, axis }) => {
          return (
            <FormSection key={id} {...secProps(id)}>
              <QuestionList questions={partBQuestions(axis)} project={cxProject} onPatch={patchComplexity} />
            </FormSection>
          )
        })}

        <TierBand label={TIER_LABELS.sizing} hint="Sets the hours and moves the fleet is sized for" />

        {/* ===== Section 07: Operating schedule ===== */}
        <FormSection {...secProps('section-07')}>
          <div className="fld-row-3">
            <div className="fld">
              <label>Shifts per Day <Mark roles={['sizing']} /></label>
              <input
                type="number"
                min="1"
                max="3"
                className="mono"
                placeholder="2"
                {...register('shiftsPerDay', { valueAsNumber: true, onBlur: onBlurSave })}
              />
              <div className="help">Integer, 1–3</div>
              {errors.shiftsPerDay && (
                <div className="help" style={{ color: 'var(--bad)' }}>{errors.shiftsPerDay.message}</div>
              )}
            </div>

            <div className="fld">
              <label>Hours per Shift <Mark roles={['sizing']} /></label>
              <input
                type="number"
                min="4"
                max="12"
                step="0.5"
                className="mono"
                placeholder="8"
                {...register('hoursPerShift', { valueAsNumber: true, onBlur: onBlurSave })}
              />
              <div className="help">4–12, decimal OK (e.g. 8.5)</div>
              {errors.hoursPerShift && (
                <div className="help" style={{ color: 'var(--bad)' }}>{errors.hoursPerShift.message}</div>
              )}
            </div>

            <div className="fld">
              <label>Op. Hours / Day</label>
              <input
                readOnly
                className="mono"
                style={{ background: 'var(--bg-surface-2)', color: 'var(--text-tertiary)' }}
                value={shiftsPerDay && hoursPerShift ? `${(shiftsPerDay * hoursPerShift).toFixed(1)} hr/day` : '—'}
              />
              <div className="help">Auto: shifts × hours</div>
            </div>
          </div>

          <div className="fld-row-3">
            <div className="fld">
              <label>Operating Days Pattern <Mark roles={['sizing']} /></label>
              <Controller
                name="operatingDaysPattern"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    {['Mon–Fri', 'Mon–Sat', 'Mon–Sun', 'Custom'].map(opt => (
                      <button
                        key={opt}
                        type="button"
                        className={`seg-btn${field.value === opt ? ' on' : ''}`}
                        onClick={() => { field.onChange(opt); onBlurSave() }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              />
              {operatingDaysPattern === 'Custom' && (
                <div className="cert-grid" style={{ marginTop: 8 }}>
                  {WEEKDAYS.map(day => {
                    const on = operatingDaysCustom.includes(day)
                    return (
                      <label key={day} className={`chk${on ? ' on' : ''}`}>
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleCustomDay(day)}
                        />
                        <span className="box">
                          {on && <Icon name="check" size={10} />}
                        </span>
                        <span>{day}</span>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="fld">
              <label>Breaks per Shift</label>
              <input
                type="number"
                min="0"
                max="4"
                className="mono"
                placeholder="1"
                {...register('breaksPerShift', { valueAsNumber: true, onBlur: onBlurSave })}
              />
              {errors.breaksPerShift && (
                <div className="help" style={{ color: 'var(--bad)' }}>{errors.breaksPerShift.message}</div>
              )}
            </div>

            <div className="fld">
              <label>Break Duration (min)</label>
              <div className="input-with-unit">
                <input
                  type="number"
                  min="0"
                  max="60"
                  className="mono"
                  placeholder="30"
                  {...register('breakDurationMin', { valueAsNumber: true, onBlur: onBlurSave })}
                />
                <div className="unit">min</div>
              </div>
              {errors.breakDurationMin && (
                <div className="help" style={{ color: 'var(--bad)' }}>{errors.breakDurationMin.message}</div>
              )}
            </div>
          </div>
        </FormSection>

        {/* ===== Section 08: Throughput & distance — the same flows Step 3 sizes ===== */}
        <FormSection {...secProps('section-08')}>
          {flowFields.length > 0 && (
            <div className="step1-flows">
              {flowFields.map((f, i) => (
                <div className="step1-flow-row" key={f.id}>
                  <div className="fld">
                    <label>Origin</label>
                    <input
                      type="text"
                      placeholder="Dock A"
                      {...register(`flows.${i}.origin`, { onBlur: onBlurSave })}
                    />
                  </div>
                  <div className="fld">
                    <label>Destination</label>
                    <input
                      type="text"
                      placeholder="Storage 1"
                      {...register(`flows.${i}.destination`, { onBlur: onBlurSave })}
                    />
                  </div>
                  <div className="fld">
                    <label>Distance ({dLabel}, one-way){f.distanceSource === 'layout' ? ' · from layout' : ''}</label>
                    <div className="input-with-unit">
                      <input
                        type="number"
                        step="1"
                        min="0"
                        className="mono"
                        placeholder="200"
                        readOnly={f.distanceSource === 'layout'}
                        defaultValue={dispFt(f.distanceFt)}
                        {...register(`flows.${i}.distanceFt`, {
                          setValueAs: v => v === '' ? 0 : parseImperialInput(String(v), 'ft', unitSystem),
                          onBlur: onBlurSave,
                        })}
                      />
                      <div className="unit">{dLabel}</div>
                    </div>
                    {errors.flows?.[i]?.distanceFt
                      ? <div className="help" style={{ color: 'var(--bad)' }}>{errors.flows[i].distanceFt.message}</div>
                      : <div className="help">One-way — the cycle adds the return leg</div>}
                  </div>
                  <div className="fld">
                    <label>Throughput (peak)</label>
                    <div className="input-with-unit">
                      <input
                        type="number"
                        min="0"
                        className="mono"
                        placeholder="60"
                        {...register(`flows.${i}.thruPerHr`, { valueAsNumber: true, onBlur: onBlurSave })}
                      />
                      <div className="unit">moves/hr</div>
                    </div>
                    {errors.flows?.[i]?.thruPerHr && <div className="help" style={{ color: 'var(--bad)' }}>{errors.flows[i].thruPerHr.message}</div>}
                  </div>
                  <div className="step1-flow-actions">
                    <button
                      type="button"
                      className="tbtn-icon"
                      aria-label="Duplicate material flow"
                      title="Duplicate material flow"
                      onClick={() => duplicateFlowRow(i)}
                    >
                      <Icon name="copy" size={13} />
                    </button>
                    <button
                      type="button"
                      className="tbtn-icon"
                      aria-label="Delete material flow"
                      title="Delete material flow"
                      onClick={() => { removeFlow(i); onBlurSave() }}
                    >
                      <Icon name="x" size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <button type="button" className="btn ghost step1-flow-add" onClick={addFlowRow}>
            + Add flow
          </button>
          <div className="help" style={{ marginTop: 8 }}>
            Material flows — one row per origin → destination movement. These are the same
            flows the Fleet Engine sizes in Step 3; vehicles are assigned there, never here.
            Throughput is peak capacity, not average.
          </div>
        </FormSection>

        {/* ===== Section 09: Labor ===== */}
        <FormSection {...secProps('section-09')}>
          <div className="fld-grid-4">
            <div className="fld">
              <label>Operators per Shift</label>
              <input
                type="number"
                min="0"
                className="mono"
                placeholder="3"
                {...register('operatorsPerShift', { valueAsNumber: true, onBlur: onBlurSave })}
              />
              <div className="help">Used for labor ROI calculation (optional)</div>
            </div>
            <div className="fld">
              <label>Fully-burdened rate / operator</label>
              <div className="fld-money">
                <span className="fld-money-sym" aria-hidden>$</span>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  className="mono"
                  placeholder="65,000"
                  {...register('fullyBurdenedRateUsdPerYear', { valueAsNumber: true, onBlur: onBlurSave })}
                />
              </div>
              <div className="help">$/yr all-in (wage + benefits + overhead). Feeds the payback on Presentation (default $65,000).</div>
            </div>
          </div>
        </FormSection>

        <TierBand label={TIER_LABELS.proposal} hint="For the proposal documents — no gate, fleet or price reads these" />

        {/* ===== Section 10: Dealer & contact ===== */}
        <FormSection {...secProps('section-10')}>
          {/* Shared with the questionnaire — look-up plus street / city / state / ZIP. */}
          <AddressFields control={control} />
          <div className="fld-grid-4">
            <div className="fld">
              <label>TAL Engineer</label>
              <input
                type="text"
                placeholder="e.g. M. Rodriguez"
                {...register('bastianRep', { onBlur: onBlurSave })}
              />
            </div>
            <div className="fld">
              <label>Proposal Date</label>
              <input
                type="date"
                className="mono"
                value={toDateInput(proposalDate)}
                onChange={e => {
                  const v = e.target.value
                  const iso = v ? new Date(v + 'T00:00:00').toISOString() : new Date().toISOString()
                  setProposalDate(iso)
                  if (projectId) updateProject(projectId, {}, { createdAt: iso })
                }}
              />
              <div className="help">Used on customer-facing proposal output</div>
            </div>
          </div>

          <div className="fld-grid-4" style={{ marginTop: 14 }}>
            <div className="fld">
              <label>OEM Dealer</label>
              <Controller
                name="oemDealer"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    {['Raymond', 'Toyota', 'Direct'].map(opt => (
                      <button
                        key={opt}
                        type="button"
                        className={`seg-btn${field.value === opt ? ' on' : ''}`}
                        onClick={() => { field.onChange(field.value === opt ? '' : opt); onBlurSave() }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              />
            </div>
            {oemDealer && oemDealer !== 'Direct' && (
              <>
                <div className="fld">
                  <label>Dealership Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Empire Forklift"
                    {...register('dealershipName', { onBlur: onBlurSave })}
                  />
                </div>
                <div className="fld">
                  <label>Dealer Representative</label>
                  <input
                    type="text"
                    placeholder="e.g. J. Smith"
                    {...register('dealerRep', { onBlur: onBlurSave })}
                  />
                </div>
              </>
            )}
          </div>
        </FormSection>

        {/* ===== Section 11: Timeline ===== */}
        <FormSection {...secProps('section-11')}>
          <div className="fld-grid-4">
            <div className="fld">
              <label>Desired Install Date</label>
              <input
                type="date"
                className="mono"
                defaultValue={initialData?.desiredInstallDate || ''}
                {...register('desiredInstallDate', { onBlur: onBlurSave })}
              />
              <div className="help">Customer&apos;s target go-live date</div>
            </div>
          </div>
        </FormSection>

        {/* ===== Section 12: Project notes ===== */}
        <FormSection {...secProps('section-12')}>
          <div className="fld-grid-4">
            {/* Site systems the proposal names but no price reads (moved from the Pricing card 2026-12-10). */}
            <div className="fld span-2">
              <label>WMS vendor</label>
              <input type="text" placeholder="e.g. Manhattan, SAP EWM" {...register('wmsVendor', { onBlur: onBlurSave })} />
            </div>
            <div className="fld span-2">
              <label>Other AGV vendor on site</label>
              <input type="text" placeholder="e.g. Linde, Jungheinrich" {...register('otherAGVVendor', { onBlur: onBlurSave })} />
            </div>
            <div className="fld span-4">
              <label>Notes</label>
              <textarea
                rows={4}
                placeholder="Any additional context, constraints, or notes about this project…"
                {...register('projectNotes', { onBlur: onBlurSave })}
              />
              <div className="help">Visible to all steps. Not included in automated qualification.</div>
            </div>
          </div>
        </FormSection>

      </div>
      </div>{/* /form-with-nav */}

      {/* Step navigation */}
      <div className="step-nav">
        <button type="button" className="btn ghost" onClick={() => router.push('/')}>
          <Icon name="arrowL" size={13} /> Back to start
        </button>
        <div className="row">
          <span className="hint">Fill in any fields you have — you can return to complete later</span>
          <button
            type="button"
            className="btn primary"
            onClick={handleContinue}
          >
            Continue to Vehicle library <Icon name="arrowR" size={13} />
          </button>
        </div>
      </div>
    </form>
  )
}
