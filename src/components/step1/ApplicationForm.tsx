'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { reportError } from '@/src/lib/notify'
import { get, set, useForm, useFieldArray, type Resolver, type SubmitHandler } from 'react-hook-form'
import { Controller } from '@/src/components/Controller'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import FormSection from './FormSection'
import UnitInput from '@/src/components/UnitInput'
import { cToF, fToC, ftToM, mToFt } from '@/src/lib/questionnaire/useQUnit'
import Icon from '@/src/design-system/components/Icon'
import StepHead from '@/src/components/StepHead'
import { blankZeros, projectSchema, SCHEDULE_LIMITS, type ProjectFormData } from '@/src/lib/validations/schemas'
import type { UnitSystem } from '@/src/lib/utils/units'
import { createProject, updateProject, getProject, RECORD_FIELDS, subscribeProjects, subscribeSaveDrops } from '@/src/lib/storage'
import { isTyping, seenOf, takeChanged } from '@/src/lib/formPatch'
import { ASKED_SPECIALTIES, asksTempRange, CERTIFICATIONS, DUST_MOISTURE_OPTS, FLOOR_CONDITIONS, OPERATING_DAYS, PALLET_STACKING_TYPES, TEMPERATURES, YES_NO_UNSURE_ANSWERS } from '@/src/lib/constants/enums'
import { FORM_SECTIONS, TIER_LABELS } from '@/src/lib/constants/sections'
import { sectionStatus } from '@/src/lib/completeness'
import { asksBottomBoards, asksStacking, mirrorFirstLoad } from '@/src/lib/mirrorFirstLoad'
import { PALLET_ENTRY_OPTIONS } from '@/src/lib/palletEntry'
import { newLoadId } from '@/src/lib/questionnaire/derivedAnswers'
import SectionNav from './SectionNav'
import { emptyFlow, newFlowId } from '@/src/lib/ids'
import QuestionList, { QRow, QRows } from '@/src/components/QuestionList'
import Pick, { asOptions, INDOOR_OUTDOOR, NO_YES } from '@/src/components/Pick'
import Seg from '@/src/components/Seg'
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
  initialData?: Partial<ProjectFormData>
  projectId?: string
  unitSystem: UnitSystem
}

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
              // '') — only numeric clears (NaN, or a route's null) need the undefined treatment.
              [fk, (typeof fv === 'number' && Number.isNaN(fv)) || (fv === null && k === 'flows') ? undefined : fv],
            ),
          ),
        )]
      }
      if (k === 'rampDistanceFt' && v === null) return [k, undefined]   // cleared, and stored as absent
      return [k, cleanValue(v)]
    })
  ) as Partial<ProjectFormData>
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

const FieldError = ({ error }: { error?: { message?: string } }) =>
  error ? <div className="help" style={{ color: 'var(--bad)' }}>{error.message}</div> : null

export default function ApplicationForm({ initialData, projectId, unitSystem }: Props) {
  const router = useRouter()
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'check'>('idle')
  const [versionNumber, setVersionNumber] = useState(initialData ? 'loading…' : 'v1.0')
  const isNew = !projectId

  const { register, handleSubmit, watch, setValue, control, getValues, setError, clearErrors, formState: { errors } } = useForm<ProjectFormData, unknown, ProjectFormData>({
    resolver: resolveForm,
    mode: 'onBlur',
    defaultValues: {
      ...initialData,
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
      flows: (initialData?.flows ?? []).map(blankZeros),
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
    appendFlow(blankZeros(emptyFlow()))
    onBlurSave()
  }

  const saveAndReload = () => { onBlurSave(); reloadForm() }

  const duplicateFlowRow = (i: number) => {
    const src = getValues(`flows.${i}`)   // form state is imperial — a faithful copy
    insertFlow(i + 1, { ...src, id: newFlowId() })
    saveAndReload()
  }

  const loadFields = watch('loads') ?? []
  // Pallet entry is project-level: asked once under the load table when any row is a pallet.
  const hasPalletLoad = loadFields.some(l => l?.unitType === 'Standard Pallet')
  const stackNoun = loadFields.every(l => !l?.unitType || l.unitType === 'Standard Pallet') ? 'pallets' : 'loads'

  // With loads[0] in the single-load fields, as it is saved: what the fit line and Part B read.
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
  // Part A already asks (the gate inputs — ramps, stacking, Wi-Fi) is left out: one question, asked once.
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
  const dLabel = unitSystem === 'metric' ? 'm' : 'ft'

  const tempProps = { control, imperialUnit: '°F', metricUnit: '°C', toDisplay: fToC, toStorage: cToF, step: '1', isMetric: unitSystem === 'metric', iDec: 0, mDec: 1, empty: null }
  const pickProps = { control, onSave: onBlurSave }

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
        <SectionNav values={formValues} vehicles={vehicles} projectId={projectId} />

      <div className="form-stack">

        <TierBand label={TIER_LABELS.qualification} hint="Used by the fit check" />

        {/* ===== Section 01: What are you moving? — one block per load ===== */}
        <FormSection {...secProps('section-01')}>
          {/* Shared with the questionnaire — one row per load (src/components/LoadTable.tsx). */}
          <div data-tour="loads"><LoadTable control={control} isMetric={unitSystem === 'metric'} /></div>
          <QRows>
            {/* Drives the Pallet Entry soft gate (src/calc/gates.ts). */}
            {hasPalletLoad && (
              <QRow label="Pallet entry" hint="Checked against each vehicle in Step 2">
                <Pick {...pickProps} name="palletEntryType" options={PALLET_ENTRY_OPTIONS} />
              </QRow>
            )}
          </QRows>
          {loadFields.length > 1 && (
            <div className="help" style={{ marginTop: 8 }}>
              Each load is checked separately. A vehicle that fits only some loads is judged on the ones it takes.
            </div>
          )}
        </FormSection>

        {/* ===== Section 02: How is it transferred? ===== */}
        <FormSection {...secProps('section-02')}>
          {/* Shared with the questionnaire — one way to ask transfer type and
              pick-off / drop-off (heights drive the lift gate in Step 2). */}
          <QRows>
            <PickDropHeights control={control} isMetric={unitSystem === 'metric'} />
            {asksBottomBoards(formValues) && (
              <QRow label="Boards across the bottom?" hint="Running across where the forks go in">
                <Pick {...pickProps} name="bottomBoardsBlock" options={YES_NO_UNSURE_ANSWERS} />
              </QRow>
            )}
            {/* A forklift moving a load that can stack. Pin-and-post / cup-and-cap interlock the stack and RED-flag every
                vehicle; flat / other are a review. */}
            {asksStacking(formValues) && (
              <QRow label={`Must the vehicle stack or unstack ${stackNoun}?`}>
                <Pick {...pickProps} name="palletStacking" options={YES_NO_UNSURE_ANSWERS} onPicked={v => {
                  if (v === 'yes') return
                  setValue('palletStackingType', undefined, { shouldDirty: true })
                  setValue('palletStackCount', undefined, { shouldDirty: true })
                }} />
              </QRow>
            )}
            {palletStacking === 'yes' && <>
              <QRow follow label="Stacking type" hint="No vehicle can handle pin and post or cup and cap. Only the CB18 stacks at all.">
                <Pick {...pickProps} name="palletStackingType" options={PALLET_STACKING_TYPES} />
              </QRow>
              <QRow follow label="How many high?" hint="Pallets per stack" htmlFor="i-stack-count">
                <input id="i-stack-count" type="number" min="2" max="20" step="1" inputMode="numeric" className="mono" placeholder="2"
                  {...register('palletStackCount', { valueAsNumber: true, onBlur: onBlurSave })} />
              </QRow>
            </>}
          </QRows>
        </FormSection>

        {/* ===== Section 03: General Site Info ===== */}
        <FormSection {...secProps('section-03')}>
          <QRows>
            <QRow label="Indoor or outdoor?" hint="Outdoor rules out vehicles not rated for it">
              <Pick {...pickProps} name="outdoorRequired" keep options={INDOOR_OUTDOOR} />
            </QRow>
            <QRow label="Temperature" hint="Refrigerated is a review · Freezer rules a vehicle out unless rated">
              <Pick {...pickProps} name="temperatureEnvironment" keep options={TEMPERATURES} onPicked={v => {
                if (v !== 'ambient') return
                setValue('tempMinF', null, { shouldDirty: true })
                setValue('tempMaxF', null, { shouldDirty: true })
              }} />
            </QRow>
            {/* Asked for a cold site only; checked against each vehicle's rated range (either end outside it rules the vehicle out). */}
            {asksTempRange({ temperatureEnvironment: watch('temperatureEnvironment'), tempMinF: watch('tempMinF'), tempMaxF: watch('tempMaxF') }) && <>
              <QRow follow label="Coldest temperature">
                <UnitInput {...tempProps} name="tempMinF" ariaLabel="Coldest temperature" placeholder={unitSystem === 'metric' ? '2' : '35'} />
              </QRow>
              <QRow follow label="Warmest temperature">
                <UnitInput {...tempProps} name="tempMaxF" ariaLabel="Warmest temperature" placeholder={unitSystem === 'metric' ? '40' : '104'} />
              </QRow>
            </>}
            <QRow label="Ramps on site?" hint="Checked against each vehicle’s slope rating">
              <Controller name="rampRequired" control={control} render={({ field }) => (
                <Seg opts={[['no', 'No'], ['yes', 'Yes'], ['unsure', 'Not sure']]}
                  value={rampUnsure ? 'unsure' : field.value == null ? undefined : field.value ? 'yes' : 'no'}
                  onPick={k => {
                    field.onChange(k === 'unsure' ? undefined : k === 'yes')
                    const rest = (getValues('unsureAnswers') ?? []).filter(u => u !== 'rampRequired')
                    setValue('unsureAnswers', k === 'unsure' ? [...rest, 'rampRequired'] : rest)
                    onBlurSave()
                  }} />
              )} />
            </QRow>
            {rampRequired && <>
              <QRow follow label="Steepest slope">
                <div className="input-with-unit">
                  <input type="number" step="0.5" min="0" max="30" className="mono" placeholder="0" aria-label="Steepest slope"
                    {...register('maxRampGrade', { valueAsNumber: true, onBlur: onBlurSave })} />
                  <div className="unit">%</div>
                </div>
              </QRow>
              <QRow follow label="Ramp length">
                <UnitInput {...aisleProps} name="rampDistanceFt" ariaLabel="Ramp length" placeholder="0" />
              </QRow>
            </>}
            <QRow label="Wi-Fi along the routes?" hint="Every vehicle needs it · blank is a review">
              <Pick {...pickProps} name="networkReady" options={NO_YES} />
            </QRow>
            <QRow label="Floor condition" hint="Rough is a review">
              <Pick {...pickProps} name="floorCondition" options={asOptions(FLOOR_CONDITIONS)} />
            </QRow>
            {/* Two aisles, two checks: driving through, and turning to pick or place. */}
            <QRow label="Drive aisle width" hint="Narrowest aisle the vehicle only travels through">
              <UnitInput {...aisleProps} name="driveAisleWidthFt" ariaLabel="Drive aisle width" placeholder={unitSystem === 'metric' ? '2.4' : '8'} />
            </QRow>
            {atRack && (
              <QRow label="Rack aisle width" hint="Between rack faces, where it turns to pick or place">
                <UnitInput {...aisleProps} name="rackingAisleWidthFt" ariaLabel="Rack aisle width" placeholder={unitSystem === 'metric' ? '3.7' : '12'} />
              </QRow>
            )}
            <QRow label="Dust, wash-down or humidity?" hint="Choose any">
              <div className="cert-grid">
                {DUST_MOISTURE_OPTS.map(o => chip(o, dustMoisture.includes(o), () => setValue('dustMoisture', toggled(dustMoisture, o), { shouldDirty: true })))}
              </div>
            </QRow>
            <QRow label="Special applications" hint="Choose any">
              <div className="cert-grid">
                {ASKED_SPECIALTIES.map(o => chip(o.label, specialties.includes(o.value), () => setValue('specialtyApplications', toggled(specialties, o.value), { shouldDirty: true })))}
                {chip('Trailer loading or unloading', trailerOn, () => {
                  setValue('trailerWork', !trailerOn, { shouldDirty: true })
                  // Unticking also drops the directions, as on the questionnaire.
                  if (trailerOn) setValue('specialtyApplications', specialties.filter(s => !s.startsWith('Trailer')), { shouldDirty: true })
                }, trailerStop)}
              </div>
            </QRow>
          </QRows>
        </FormSection>

        {/* ===== Section 04: Certifications ===== */}
        <FormSection {...secProps('section-04')}>
          <QRows>
            {/* No marker: an empty certifications list is the NORMAL answer — most projects need none, and the gate
                skips when nothing is selected (ARCHITECTURE §3, "optional soft gate"). */}
            <QRow label="Required certifications" hint="A vehicle without a chosen one is ruled out · a missing ISO 3691-4 or ANSI B56.1 / B56.5 is a review">
              <div className="cert-grid">
                {CERTIFICATIONS.map(cert => chip(cert, certifications.includes(cert), () => setValue('certifications', toggled(certifications, cert), { shouldDirty: true })))}
              </div>
            </QRow>
          </QRows>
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
          <QRows>
            <QRow label="Shifts per day" hint="1 to 3" htmlFor="i-shifts">
              <input id="i-shifts" type="number" {...SCHEDULE_LIMITS.shiftsPerDay} className="mono" placeholder="2"
                {...register('shiftsPerDay', { valueAsNumber: true, onBlur: onBlurSave })} />
              <FieldError error={errors.shiftsPerDay} />
            </QRow>
            <QRow label="Hours per shift" htmlFor="i-hours"
              hint={shiftsPerDay && hoursPerShift ? `${+(shiftsPerDay * hoursPerShift).toFixed(1)} operating hours a day` : '4 to 12, decimals OK'}>
              <input id="i-hours" type="number" {...SCHEDULE_LIMITS.hoursPerShift} className="mono" placeholder="8"
                {...register('hoursPerShift', { valueAsNumber: true, onBlur: onBlurSave })} />
              <FieldError error={errors.hoursPerShift} />
            </QRow>
            <QRow label="Operating days">
              <Pick {...pickProps} name="operatingDaysPattern" keep options={asOptions(OPERATING_DAYS)} />
            </QRow>
            {operatingDaysPattern === 'Custom' && (
              <QRow follow label="Which days?">
                <div className="cert-grid">{WEEKDAYS.map(day => chip(day, operatingDaysCustom.includes(day), () => toggleCustomDay(day)))}</div>
              </QRow>
            )}
            <QRow label="Breaks per shift" htmlFor="i-breaks">
              <input id="i-breaks" type="number" min="0" max="4" className="mono" placeholder="1"
                {...register('breaksPerShift', { valueAsNumber: true, onBlur: () => {
                  // No breaks: its length leaves the page, so it must not stay behind to fail a check nobody can see.
                  if (!getValues('breaksPerShift')) setValue('breakDurationMin', undefined, { shouldDirty: true })
                  onBlurSave()
                } })} />
              <FieldError error={errors.breaksPerShift} />
            </QRow>
            {watch('breaksPerShift')! > 0 && (
              <QRow follow label="Length of a break">
                <div className="input-with-unit">
                  <input type="number" min="0" max="60" className="mono" placeholder="30" aria-label="Length of a break"
                    {...register('breakDurationMin', { valueAsNumber: true, onBlur: onBlurSave })} />
                  <div className="unit">min</div>
                </div>
                <FieldError error={errors.breakDurationMin} />
              </QRow>
            )}
          </QRows>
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
                    <UnitInput {...aisleProps} name={`flows.${i}.distanceFt`} ariaLabel={`Route ${i + 1} distance`} placeholder={unitSystem === 'metric' ? '61' : '200'}
                      readOnly={f.distanceSource === 'layout'} />
                    {errors.flows?.[i]?.distanceFt
                      ? <FieldError error={errors.flows[i].distanceFt} />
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
                    <FieldError error={errors.flows?.[i]?.thruPerHr} />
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
            One row per move. Sizing uses the same flows, and vehicles are chosen there. Enter the peak rate, not the average.
          </div>
        </FormSection>

        {/* ===== Section 09: Labor ===== */}
        <FormSection {...secProps('section-09')}>
          <QRows>
            <QRow label="Operators per shift doing this work" hint="Used for the payback · leave blank if nobody does it today" htmlFor="i-operators">
              <input id="i-operators" type="number" min="0" className="mono" placeholder="3"
                {...register('operatorsPerShift', { valueAsNumber: true, onBlur: onBlurSave })} />
            </QRow>
            {watch('operatorsPerShift')! > 0 && (
              <QRow follow label="Yearly cost per operator, all-in" hint="Wages plus benefits and overhead. $65,000 is used if blank.">
                <div className="fld-money">
                  <span className="fld-money-sym" aria-hidden>$</span>
                  <input type="number" min="0" step="1000" className="mono" placeholder="65,000" aria-label="Yearly cost per operator"
                    {...register('fullyBurdenedRateUsdPerYear', { valueAsNumber: true, onBlur: onBlurSave })} />
                </div>
              </QRow>
            )}
          </QRows>
        </FormSection>

        <TierBand label={TIER_LABELS.proposal} hint="For the proposal documents — no gate, fleet or price reads these" />

        {/* ===== Section 10: Dealer & contact ===== */}
        <FormSection {...secProps('section-10')}>
          <QRows>
            {/* Shared with the questionnaire — look-up plus street / city / state / ZIP. */}
            <QRow label="Facility address"><AddressFields control={control} /></QRow>
            <QRow label="TAL engineer" htmlFor="i-engineer">
              <input id="i-engineer" type="text" placeholder="e.g. M. Rodriguez" {...register('bastianRep', { onBlur: onBlurSave })} />
            </QRow>
            <QRow label="Proposal date" hint="Shown on the presentation" htmlFor="i-proposal">
              <input id="i-proposal" type="date" className="mono" {...register('proposalDate', { onBlur: onBlurSave })} />
            </QRow>
            <QRow label="OEM dealer">
              <Pick {...pickProps} name="oemDealer" options={asOptions(['Raymond', 'Toyota', 'Direct'])} />
            </QRow>
            {oemDealer && oemDealer !== 'Direct' && <>
              <QRow follow label="Dealership name" htmlFor="i-dealership">
                <input id="i-dealership" type="text" placeholder="e.g. Empire Forklift" {...register('dealershipName', { onBlur: onBlurSave })} />
              </QRow>
              <QRow follow label="Dealer rep" htmlFor="i-dealer-rep">
                <input id="i-dealer-rep" type="text" placeholder="e.g. J. Smith" {...register('dealerRep', { onBlur: onBlurSave })} />
              </QRow>
            </>}
          </QRows>
        </FormSection>

        {/* ===== Section 11: Timeline ===== */}
        <FormSection {...secProps('section-11')}>
          <QRows>
            <QRow label="Desired install date" hint="The customer’s target go-live" htmlFor="i-install">
              <input id="i-install" type="date" className="mono" {...register('desiredInstallDate', { onBlur: onBlurSave })} />
            </QRow>
          </QRows>
        </FormSection>

        {/* ===== Section 12: Project notes ===== */}
        <FormSection {...secProps('section-12')}>
          <QRows>
            {/* Site systems the proposal names but no price reads (moved from the Pricing card 2026-12-10). A vendor
                the project opened with keeps its box, so clearing it to retype doesn't remove it. */}
            {(formValues.wmsRequired || formValues.wmsVendor || initialData?.wmsVendor) && (
              <QRow label="WMS vendor" htmlFor="i-wms">
                <input id="i-wms" type="text" placeholder="e.g. Manhattan, SAP EWM" {...register('wmsVendor', { onBlur: onBlurSave })} />
              </QRow>
            )}
            {(formValues.sharedTrafficTypes?.includes('Other AGVs') || formValues.otherAGVVendor || initialData?.otherAGVVendor) && (
              <QRow label="Other AGV vendor on site" htmlFor="i-agv">
                <input id="i-agv" type="text" placeholder="e.g. Linde, Jungheinrich" {...register('otherAGVVendor', { onBlur: onBlurSave })} />
              </QRow>
            )}
            <QRow label="Notes" hint="Seen on every step. Not part of the fit check." htmlFor="i-notes">
              <textarea id="i-notes" rows={4} placeholder="Anything that would help understand the application" {...register('projectNotes', { onBlur: onBlurSave })} />
            </QRow>
          </QRows>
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
