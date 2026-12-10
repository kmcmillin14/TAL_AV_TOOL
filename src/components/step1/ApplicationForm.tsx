'use client'

import { lastStepNumber } from '@/src/lib/features'
import { useCallback, useEffect, useRef, useState } from 'react'
import { reportError } from '@/src/lib/notify'
import { useForm, useFieldArray, Controller, type Resolver, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import FormSection from './FormSection'
import Icon from '@/src/design-system/components/Icon'
import { projectSchema, type ProjectFormData } from '@/src/lib/validations/schemas'
import { formatImperialForDisplay, parseImperialInput, type UnitSystem } from '@/src/lib/utils/units'
import { createProject, updateProject, getProject, subscribeSaveDrops } from '@/src/lib/storage'
import { TYPICAL_UNIT_TYPES, CERTIFICATIONS, TRANSFER_TYPE_OPTIONS, SHARED_TRAFFIC_TYPES, INTERLOCKS, PALLET_STACKING_TYPES, PALLET_STACKING_ANSWERS, STACKABLE_UNIT_TYPES } from '@/src/lib/constants/enums'
import { FORM_SECTIONS, TIER_LABELS, sectionStatus } from '@/src/lib/constants/sections'
import { mirrorFirstLoad } from '@/src/lib/mirrorFirstLoad'
import { PALLET_ENTRY_LABELS } from '@/src/lib/palletEntry'
import SubQuestions, { FollowUpMarker } from '@/src/components/SubQuestions'
import SectionNav from './SectionNav'
import { newFlowId } from '@/src/lib/ids'



// Pallet dimension auto-fill (stored in inches)
const PALLET_AUTOFILL: Record<string, { l: number; w: number; h: number }> = {
  GMA:  { l: 48, w: 40, h: 5.7 },
  Euro: { l: 47.2, w: 31.5, h: 5.7 },
  CHEP: { l: 45.9, w: 45.9, h: 5.9 },
}

/** Patch a load's dimensions from a pallet subtype, in raw IMPERIAL inches
 *  (storage is imperial-first — never convert here, or metric round-trips corrupt
 *  the value, e.g. 48 → 48/25.4). Returns a new array, or null when the subtype
 *  has no standard dims ("Custom") or the row is missing. Pure — unit-tested. */
export function palletLoadPatch<L extends { lengthIn?: number | null; widthIn?: number | null; heightIn?: number | null }>(
  loads: L[], i: number, subtype: string,
): L[] | null {
  const d = PALLET_AUTOFILL[subtype.split(' ')[0]]
  if (!d || !loads[i]) return null
  const next = loads.slice()
  next[i] = { ...next[i], lengthIn: d.l, widthIn: d.w, heightIn: d.h }
  return next
}

const PALLET_SUBTYPES = ['GMA (48×40)', 'Euro (47.2×31.5)', 'CHEP (45.9×45.9)', 'Custom']
const FLOOR_CONDITIONS = ['Smooth', 'Standard', 'Rough']
const DUST_MOISTURE_OPTS = ['None', 'Dusty environment', 'Wash-down required', 'High humidity', 'Outdoor exposure']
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

const emptyLoadRow = (): LoadRow => ({ id: newLoadId(), unitType: '' })

/** Loads list for the form: declared loads, else one row synthesized from the
 *  legacy singular fields (projects predating the loads model), else one blank
 *  row — section 01 always shows at least one load block. */
function initialLoadRows(initialData?: Partial<ProjectFormData>): LoadRow[] {
  if (initialData?.loads?.length) return initialData.loads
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
const NOT_STEP1 = new Set(['simLayout', 'simSettings'])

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

/** The single required-field marker. All three roles render the same red
 *  asterisk — the owner's rule — so the role lives in the tooltip, and a field
 *  with two roles gets ONE star carrying both reasons rather than `* *`.
 *
 *  `gate` mirrors PRICING_GATE_INPUTS in src/lib/romComplexityFromProject.ts;
 *  `compat` mirrors the gate engine in src/calc/gates.ts. */
const MARK_TITLES: Record<string, string> = {
  gate: 'Required for pricing — until this is answered, Professional services and Software show $0 on Pricing',
  compat: 'Required for compatibility — Step 2 matches this against every vehicle, and a blank leaves the vehicle In Progress rather than Compatible',
  widens: 'Feeds ROM pricing — leaving it blank scores as "simple" and widens the quoted range',
}

function Mark({ roles }: { roles: Array<'gate' | 'compat' | 'widens'> }) {
  return <span className="req" title={roles.map(r => MARK_TITLES[r]).join(' · ')}>*</span>
}

/* Six words. Each marker's own tooltip already says what that field decides —
   a paragraph here repeated it for all of them at once. */
const MARK_LEGEND = '* needed for an accurate result'

function TierBand({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="form-tier-band">
      <span className="form-tier-label">{label}</span>
      {hint && <span className="form-tier-hint">{hint}</span>}
    </div>
  )
}

export default function ApplicationForm({ initialData, projectId, unitSystem }: Props) {
  const router = useRouter()
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle')
  const [versionNumber, setVersionNumber] = useState(initialData ? 'loading…' : 'v1.0')
  const [proposalDate, setProposalDate] = useState(initialData?.createdAt || new Date().toISOString())
  const isNew = !projectId

  const { register, handleSubmit, watch, setValue, control, getValues, setError, clearErrors, formState: { errors } } = useForm<ProjectFormData, unknown, ProjectFormData>({
    resolver: zodResolver(projectSchema) as unknown as Resolver<ProjectFormData, unknown, ProjectFormData>,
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

  // Remount the form from storage so unit-converted inputs re-render through their
  // `defaultValue` transform. Programmatic injection (insert/setValue) otherwise
  // leaves the raw imperial number in a metric-labelled field, which then re-parses
  // (÷ factor) into a corrupted value on the next edit. The Step-1 page listens.
  const reloadForm = () => window.dispatchEvent(new Event('tal:form-reload'))
  const saveAndReload = () => { onBlurSave(); reloadForm() }

  const duplicateFlowRow = (i: number) => {
    const src = getValues(`flows.${i}`)   // form state is imperial — a faithful copy
    insertFlow(i + 1, { ...src, id: newFlowId() })
    saveAndReload()
  }

  const { fields: loadFields, append: appendLoad, remove: removeLoad } =
    useFieldArray({ control, name: 'loads' })
  const loadsValues = watch('loads')
  // palletEntryType and palletStacking are project-level, so exactly one load
  // row asks. It must be the first row OF THE APPLICABLE TYPE, not row 0 — a
  // project declaring [Tote, Standard Pallet] previously could never answer
  // either question, so both gates silently skipped on a project that does
  // move pallets (code review, 2026-10-02). -1 when no row qualifies.
  const firstPalletIdx = (loadsValues ?? []).findIndex(l => l?.unitType === 'Standard Pallet')
  const firstStackableIdx = (loadsValues ?? []).findIndex(l => STACKABLE_UNIT_TYPES.has(l?.unitType ?? ''))

  const addLoadRow = () => {
    appendLoad(emptyLoadRow())
    onBlurSave()
  }

  // Section badges + the readiness meter read the legacy singular load fields
  // (maxLoadWeightLbs, typicalUnitType, loadLengthIn/WidthIn/HeightIn). The form
  // no longer registers those — they are derived from loads[0] on the way to
  // storage — so reading raw watch() values pinned the meter at 3 of 8 and kept
  // section 01 off 'complete' no matter what was typed in the load table. Mirror
  // through the same function the save path uses, so one mapping serves both.
  const formValues = mirrorFirstLoad(watch())
  const transferTypeValue = watch('transferType')
  const showTransferHeight = transferTypeValue === 'forklift' || transferTypeValue === 'lift_table'
  const oemDealer = watch('oemDealer')
  const otherAGVs = watch('otherAGVs')
  const wmsRequired = watch('wmsRequired')
  const certifications = watch('certifications') || []
  const interlocks = watch('interlocks') || []
  const sharedTrafficTypes = watch('sharedTrafficTypes') || []
  const palletStacking = watch('palletStacking')
  const shiftsPerDay = watch('shiftsPerDay')
  const hoursPerShift = watch('hoursPerShift')
  const operatingDaysPattern = watch('operatingDaysPattern')
  const operatingDaysCustom = watch('operatingDaysCustom') || []
  const rampRequired = watch('rampRequired')

  const secProps = (id: string) => {
    const m = FORM_SECTIONS.find(s => s.id === id)!
    return { sectionNum: m.num, title: m.label, id: m.id, status: sectionStatus(m, formValues), defaultOpen: !m.startCollapsed, notMatched: m.notMatched }
  }

  // Pallet subtype auto-fill — the dimensions are imperial (inches). The registered
  // inputs parse their value as the CURRENT unit, so injecting via `setValue` would
  // re-parse the raw inches as mm (48 → 48/25.4). Instead we persist the current form,
  // write the exact imperial dims straight to storage (storage is imperial-first), and
  // remount — the inputs then re-render through their unit-aware `defaultValue`.
  const handlePalletSubtype = (i: number, subtype: string) => {
    onBlurSave()   // persist the subtype pick (+ any pending edits) first
    if (!projectId) return
    const patched = palletLoadPatch(getProject(projectId)?.loads ?? [], i, subtype)
    if (!patched) return   // "Custom" (no standard dims) or missing row
    updateProject(projectId, { loads: patched })
    reloadForm()
  }

  // Save synchronously on blur. The previous 2-second debounce raced router
  // navigation: clicking Continue scheduled the write, then router.push ran
  // immediately, so Step 2 mounted and read storage before the timer fired.
  const autoSave = useCallback((data: Partial<ProjectFormData>) => {
    if (!projectId) return
    const cleaned = mirrorFirstLoad(cleanFormData(data))
    try {
      const updated = updateProject(projectId, cleaned)
      if (updated) {
        setVersionNumber(updated.versionNumber)
        setSaveStatus('saved')
        setTimeout(() => setSaveStatus('idle'), 2000)
      }
    } catch {
      setSaveStatus('idle')
    }
  }, [projectId])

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
      const created = createProject(cleaned)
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
        const created = createProject(cleaned)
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
  const dispW = (lbs?: number | null) =>
    formatImperialForDisplay(lbs ?? null, 'lbs', unitSystem)
  const dispFt = (ft?: number | null) =>
    formatImperialForDisplay(ft ?? null, 'ft', unitSystem)
  const dispIn = (inches?: number | null) =>
    formatImperialForDisplay(inches ?? null, 'in', unitSystem)
  const dispF = (f?: number | null) =>
    formatImperialForDisplay(f ?? null, 'F', unitSystem)

  const wLabel = unitSystem === 'metric' ? 'kg' : 'lbs'
  const dLabel = unitSystem === 'metric' ? 'm' : 'ft'
  const iLabel = unitSystem === 'metric' ? 'mm' : 'in'
  const tLabel = unitSystem === 'metric' ? '°C' : '°F'

  const toggleArrayItem = (fieldName: 'certifications' | 'interlocks' | 'sharedTrafficTypes', value: string) => {
    const current = fieldName === 'certifications' ? certifications
      : fieldName === 'interlocks' ? interlocks
      : sharedTrafficTypes
    const next = current.includes(value)
      ? current.filter(x => x !== value)
      : [...current, value]
    setValue(fieldName, next, { shouldDirty: true })
    onBlurSave()
  }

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
      <div className="page-header">
        <div className="page-title">
          <span className="step-num">Step 01 / {lastStepNumber()}</span>
          <h1>Application Requirements</h1>
          <div className="desc">What you&rsquo;re moving, how, and where.</div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <span className={`save-status${saveStatus === 'saved' ? ' saved' : ''}`}>
            {saveStatus === 'saved' ? 'Saved ✓' : versionNumber}
          </span>
        </div>
      </div>

      <div className="form-with-nav">
        <SectionNav values={formValues} />

      <div className="form-stack">

        <TierBand label={TIER_LABELS.qualification} hint={MARK_LEGEND} />

        {/* ===== Section 01: What are you moving? — one block per load ===== */}
        <FormSection {...secProps('section-01')}>
          {loadFields.map((lf, i) => {
            const unitType = loadsValues?.[i]?.unitType ?? ''
            const isPalletRow = unitType === 'Standard Pallet'
            return (
              <div className={`step1-load${i > 0 ? ' step1-load-extra' : ''}`} key={lf.id}>
                {loadFields.length > 1 && (
                  <div className="step1-load-head">
                    <span className="step1-load-num mono">Load {i + 1}</span>
                    <button
                      type="button"
                      className="tbtn-icon"
                      aria-label={`Delete load ${i + 1}`}
                      title="Delete load"
                      onClick={() => { removeLoad(i); onBlurSave() }}
                    >
                      <Icon name="x" size={13} />
                    </button>
                  </div>
                )}
                <div className="fld-grid-4">
                  <div className="fld">
                    <label>Max Load Weight {i === 0 && <Mark roles={['compat']} />}</label>
                    <div className="input-with-unit">
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        placeholder="2000"
                        className="mono"
                        defaultValue={dispW(lf.weightLbs)}
                        {...register(`loads.${i}.weightLbs`, {
                          setValueAs: v => v === '' ? null : parseImperialInput(String(v), 'lbs', unitSystem),
                          onBlur: onBlurSave,
                        })}
                      />
                      <div className="unit">{wLabel}</div>
                    </div>
                  </div>

                  <div className="fld">
                    <label>Unit / Load Type {i === 0 && <Mark roles={['compat']} />}</label>
                    <select
                      {...register(`loads.${i}.unitType`, { onBlur: onBlurSave })}
                      defaultValue={lf.unitType || ''}
                    >
                      <option value="" disabled>Select type…</option>
                      {TYPICAL_UNIT_TYPES.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>

                  {isPalletRow && (
                    <div className="fld">
                      <label>Pallet Subtype</label>
                      <select
                        defaultValue={lf.palletSubtype || ''}
                        onChange={e => {
                          setValue(`loads.${i}.palletSubtype`, e.target.value, { shouldDirty: true })
                          handlePalletSubtype(i, e.target.value)
                        }}
                      >
                        <option value="" disabled>Select subtype…</option>
                        {PALLET_SUBTYPES.map(t => <option key={t}>{t}</option>)}
                      </select>
                      <div className="help">Selects standard dimensions</div>
                    </div>
                  )}

                  {/* Pallet entry drives the Pallet Entry soft gate
                      (src/calc/gates.ts) — project-level, so only the first
                      load block asks. Had no field in Step 1 until 2026-09-11. */}
                  {i === firstPalletIdx && (
                    <div className="fld">
                      <label>Pallet Entry <Mark roles={['compat']} /></label>
                      <select
                        {...register('palletEntryType', {
                          setValueAs: v => (v === '' ? undefined : v),
                          onBlur: onBlurSave,
                        })}
                        defaultValue={initialData?.palletEntryType || ''}
                      >
                        <option value="">Not sure</option>
                        <option value="stringer">{PALLET_ENTRY_LABELS.stringer}</option>
                        <option value="block">{PALLET_ENTRY_LABELS.block}</option>
                      </select>
                      <div className="help">Matched against each vehicle in Step 2.</div>
                    </div>
                  )}

                  {isPalletRow && loadsValues?.[i]?.palletSubtype === 'Custom' && (
                    <div className="fld">
                      <label>Custom Pallet Description</label>
                      <input
                        type="text"
                        placeholder="48×40 double-faced block"
                        {...register(`loads.${i}.customDescription`, { onBlur: onBlurSave })}
                      />
                    </div>
                  )}

                  {/* Stacking is project-level like pallet entry, so only the
                      first load block asks. Pin-and-post / cup-and-cap interlock
                      the stack and RED-flag every vehicle; flat / other are a
                      site-walk review (src/calc/gates.ts). */}
                  {i === firstStackableIdx && (
                    <div className="fld">
                      <label>AGV required to stack or destack {isPalletRow ? 'pallets' : 'loads'}? <Mark roles={['compat']} /> <FollowUpMarker /></label>
                      <Controller
                        name="palletStacking"
                        control={control}
                        render={({ field }) => (
                          <div className="seg-toggle">
                            {PALLET_STACKING_ANSWERS.map(o => (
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
                            <div className="help">Pin and post or cup and cap interlock the stack — no vehicle can handle it.</div>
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

                  {unitType === 'Other' && (
                    <div className="fld">
                      <label>Describe Load Type</label>
                      <input
                        type="text"
                        placeholder="Describe your load…"
                        {...register(`loads.${i}.otherDescription`, { onBlur: onBlurSave })}
                      />
                    </div>
                  )}
                </div>

                <div className="fld-row-3" style={{ marginTop: 14 }}>
                  <div className="fld">
                    <label>Load Length ({iLabel})</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="48"
                      className="mono"
                      defaultValue={dispIn(lf.lengthIn)}
                      {...register(`loads.${i}.lengthIn`, {
                        setValueAs: v => v === '' ? null : parseImperialInput(String(v), 'in', unitSystem),
                        onBlur: onBlurSave,
                      })}
                    />
                    <div className="help">Optional — auto-fills from pallet type</div>
                  </div>
                  <div className="fld">
                    <label>Load Width ({iLabel})</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="40"
                      className="mono"
                      defaultValue={dispIn(lf.widthIn)}
                      {...register(`loads.${i}.widthIn`, {
                        setValueAs: v => v === '' ? null : parseImperialInput(String(v), 'in', unitSystem),
                        onBlur: onBlurSave,
                      })}
                    />
                  </div>
                  <div className="fld">
                    <label>Load Height ({iLabel})</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="60"
                      className="mono"
                      defaultValue={dispIn(lf.heightIn)}
                      {...register(`loads.${i}.heightIn`, {
                        setValueAs: v => v === '' ? null : parseImperialInput(String(v), 'in', unitSystem),
                        onBlur: onBlurSave,
                      })}
                    />
                  </div>
                </div>
              </div>
            )
          })}
          {loadFields.length < 4 && (
            <button type="button" className="btn ghost step1-load-add" onClick={addLoadRow}>
              + Add another load type
            </button>
          )}
          {loadFields.length > 1 && (
            <div className="help" style={{ marginTop: 8 }}>
              Each load is qualified separately in Step 2 — a vehicle compatible with some
              (not all) loads shows YELLOW with the compatible loads named.
            </div>
          )}
        </FormSection>

        {/* ===== Section 02: How is it transferred? ===== */}
        <FormSection {...secProps('section-02')}>
          <div className="fld-grid-3">
            <div className="fld">
              <label>Transfer type <Mark roles={['compat']} /></label>
              <select
                {...register('transferType', { setValueAs: v => (v === '' ? null : v), onBlur: onBlurSave })}
                defaultValue={initialData?.transferType || ''}
              >
                <option value="" disabled>Select type…</option>
                {TRANSFER_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <div className="help">How the load is handled — drives which vehicles qualify in Step 2.</div>
            </div>

            {showTransferHeight && (
              <div className="fld">
                <label>Transfer height ({dLabel}) <Mark roles={['compat']} /></label>
                <div className="input-with-unit">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="0"
                    className="mono"
                    defaultValue={dispFt(initialData?.transferHeightFt)}
                    {...register('transferHeightFt', {
                      setValueAs: v => v === '' ? null : parseImperialInput(String(v), 'ft', unitSystem),
                      onBlur: onBlurSave,
                    })}
                  />
                  <div className="unit">{dLabel}</div>
                </div>
                <div className="help">
                  {transferTypeValue === 'forklift'
                    ? 'Height the load is lifted to (e.g. onto racking).'
                    : 'The matched transfer height.'}
                </div>
              </div>
            )}

            {/* Pick/drop heights drive the lift & transfer HARD gate
                (src/calc/gates.ts) but had no field in either form until
                2026-09-11 — they could only be set by hand-editing JSON. */}
            <div className="fld">
              <label>Pick height, primary ({dLabel}) <Mark roles={['compat']} /></label>
              <div className="input-with-unit">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="0"
                  className="mono"
                  defaultValue={dispFt(initialData?.pickHeightFt)}
                  {...register('pickHeightFt', {
                    setValueAs: v => v === '' ? null : parseImperialInput(String(v), 'ft', unitSystem),
                    onBlur: onBlurSave,
                  })}
                />
                <div className="unit">{dLabel}</div>
              </div>
              <div className="help">The main pick height — the tallest in the movement you&rsquo;re sizing for, not the average. One-off exceptions are handled per material flow in Step 3. Drives the lift gate in Step 2.</div>
            </div>
            <div className="fld">
              <label>Drop height, primary ({dLabel}) <Mark roles={['compat']} /></label>
              <div className="input-with-unit">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="0"
                  className="mono"
                  defaultValue={dispFt(initialData?.dropHeightFt)}
                  {...register('dropHeightFt', {
                    setValueAs: v => v === '' ? null : parseImperialInput(String(v), 'ft', unitSystem),
                    onBlur: onBlurSave,
                  })}
                />
                <div className="unit">{dLabel}</div>
              </div>
              <div className="help">The main drop height — the tallest in the movement you&rsquo;re sizing for, not the average. One-off exceptions are handled per material flow in Step 3. Drives the lift gate in Step 2.</div>
            </div>

            <div className="fld">
              <label>Pick/Drop Location Count <Mark roles={['gate']} /></label>
              <input
                type="number"
                step="1"
                min="0"
                className="mono"
                placeholder="0"
                defaultValue={initialData?.pickDropLocationCount ?? ''}
                {...register('pickDropLocationCount', { valueAsNumber: true, onBlur: onBlurSave })}
              />
              <div className="help">Distinct pick/drop stops in the material flow.</div>
            </div>
          </div>
        </FormSection>

        {/* ===== Section 03: Environment & site ===== */}
        <FormSection {...secProps('section-03')}>
          <div className="fld-row-3">
            <div className="fld">
              <label>Min Aisle Width ({dLabel}) <span className="req">*</span></label>
              <div className="input-with-unit">
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="12.0"
                  className="mono"
                  defaultValue={dispFt(initialData?.minAisleWidthFt)}
                  {...register('minAisleWidthFt', {
                    valueAsNumber: true,
                    setValueAs: v => parseImperialInput(String(v), 'ft', unitSystem),
                    onBlur: onBlurSave,
                  })}
                />
                <div className="unit">{dLabel}</div>
              </div>
              <div className="help" style={{ color: 'var(--info)' }}>
                Informational only — doesn’t affect qualification. Engineer verifies on-site.
              </div>
              {errors.minAisleWidthFt && (
                <div className="help" style={{ color: 'var(--bad)' }}>{errors.minAisleWidthFt.message}</div>
              )}
            </div>

            <div className="fld">
              <label>Min Temperature ({tLabel})</label>
              <div className="input-with-unit">
                <input
                  type="number"
                  step="1"
                  className="mono"
                  placeholder={unitSystem === 'metric' ? '-20' : '-4'}
                  defaultValue={dispF(initialData?.tempMinF)}
                  {...register('tempMinF', {
                    setValueAs: v => v === '' ? null : parseImperialInput(String(v), 'F', unitSystem),
                    onBlur: onBlurSave,
                  })}
                />
                <div className="unit">{tLabel}</div>
              </div>
            </div>
            <div className="fld">
              <label>Max Temperature ({tLabel})</label>
              <div className="input-with-unit">
                <input
                  type="number"
                  step="1"
                  className="mono"
                  placeholder={unitSystem === 'metric' ? '40' : '104'}
                  defaultValue={dispF(initialData?.tempMaxF)}
                  {...register('tempMaxF', {
                    setValueAs: v => v === '' ? null : parseImperialInput(String(v), 'F', unitSystem),
                    onBlur: onBlurSave,
                  })}
                />
                <div className="unit">{tLabel}</div>
              </div>
            </div>
          </div>

          <div className="fld-grid-4" style={{ marginTop: 14 }}>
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
              <div className="help">Refrigerated = review (yellow) · Freezer = required (red)</div>
            </div>
            <div className="fld">
              <label>Ramps on Site? <Mark roles={['compat', 'widens']} /></label>
              <Controller
                name="rampRequired"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => { field.onChange(false); onBlurSave() }}>No</button>
                    <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => { field.onChange(true); onBlurSave() }}>Yes</button>
                  </div>
                )}
              />
              <div className="help">Any ramp on site is a YELLOW review</div>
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
              <label>Floor Condition</label>
              <select
                {...register('floorCondition', { onBlur: onBlurSave })}
                defaultValue={initialData?.floorCondition || ''}
              >
                <option value="" disabled>Select condition…</option>
                {FLOOR_CONDITIONS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="fld">
              <label>Dust / Moisture</label>
              <select
                {...register('dustMoisture', { onBlur: onBlurSave })}
                defaultValue={initialData?.dustMoisture || ''}
              >
                <option value="">None</option>
                {DUST_MOISTURE_OPTS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            {/* Facility size is the single biggest integration pricing driver
                (+4 points at 500K+ sq ft) but was questionnaire-only until
                2026-09-11 — a project arriving without a questionnaire could
                never confirm it, and unanswered scores as zero. */}
            <div className="fld">
              <label>Facility size <Mark roles={['gate']} /></label>
              <div className="input-with-unit">
                <input
                  type="number"
                  step="1000"
                  min="0"
                  placeholder="0"
                  className="mono"
                  defaultValue={initialData?.facilitySizeSqFt ?? ''}
                  {...register('facilitySizeSqFt', { valueAsNumber: true, onBlur: onBlurSave })}
                />
                <div className="unit">sq ft</div>
              </div>
            </div>
            {/* Shared traffic drives BOTH pricing axes — pedestrians +1 and
                forklifts +2 on integration, other-vendor AGVs +6 on software —
                the largest combined pricing driver. It lives here rather than
                under Software because it describes the operating area, which is
                also where the questionnaire asks it. */}
            <div className="fld span-4">
              <label>Shared Traffic in the Operating Area <Mark roles={['gate']} /></label>
              <div className="cert-grid">
                {SHARED_TRAFFIC_TYPES.map(item => {
                  const on = sharedTrafficTypes.includes(item)
                  return (
                    <label key={item} className={`chk${on ? ' on' : ''}`}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggleArrayItem('sharedTrafficTypes', item)}
                      />
                      <span className="box">
                        {on && <Icon name="check" size={10} />}
                      </span>
                      <span>{item}</span>
                    </label>
                  )
                })}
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
                {CERTIFICATIONS.map(cert => {
                  const on = certifications.includes(cert)
                  return (
                    <label
                      key={cert}
                      className={`chk${on ? ' on' : ''}`}
                    >
                      {/* Toggle on the input's change event only — an onClick on the
                          label fires twice per user click (the label forwards a second
                          click to its inner checkbox), which can re-toggle the value. */}
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggleArrayItem('certifications', cert)}
                      />
                      <span className="box">
                        {on && <Icon name="check" size={10} />}
                      </span>
                      <span>{cert}</span>
                    </label>
                  )
                })}
              </div>
              <div className="help">
                Selected certifications are matched in Step 2 — vehicles missing them are flagged YELLOW for review
              </div>
            </div>
          </div>
        </FormSection>

        <TierBand label={TIER_LABELS.sizing} hint={MARK_LEGEND} />

        {/* ===== Section 05: Operating schedule ===== */}
        <FormSection {...secProps('section-05')}>
          <div className="fld-row-3">
            <div className="fld">
              <label>Shifts per Day <span className="req">*</span></label>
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
              <label>Hours per Shift <span className="req">*</span></label>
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
              <label>Operating Days Pattern <span className="req">*</span></label>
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

        {/* ===== Section 06: Throughput & distance — the same flows Step 3 sizes ===== */}
        <FormSection {...secProps('section-06')}>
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
                    <div className="help">One-way — the cycle adds the return leg</div>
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

        {/* ===== Section 07: Labor ===== */}
        <FormSection {...secProps('section-07')}>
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
              <div className="help">$/yr all-in (wage + benefits + overhead). Feeds the payback on Pricing (default $65,000).</div>
            </div>
          </div>
        </FormSection>

        {/* ===== Section 08: Automation interlocks ===== */}
        <FormSection {...secProps('section-08')}>
          <div className="fld-grid-4">
            <div className="fld span-4">
              <label>Equipment the fleet must interlock with <Mark roles={['gate']} /></label>
              <div className="cert-grid">
                {INTERLOCKS.map(item => {
                  const on = interlocks.includes(item)
                  return (
                    <label
                      key={item}
                      className={`chk${on ? ' on' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggleArrayItem('interlocks', item)}
                      />
                      <span className="box">
                        {on && <Icon name="check" size={10} />}
                      </span>
                      <span>{item}</span>
                    </label>
                  )
                })}
              </div>
              <div className="help">Anything the vehicles must talk to or wait on — doors, lifts, conveyors, controls, alarms.</div>
            </div>
          </div>
        </FormSection>

        {/* ===== Section 09: Software & integration ===== */}
        <FormSection {...secProps('section-09')}>
          <div className="fld-grid-4">
            <div className="fld">
              <label>WMS Required? <Mark roles={['gate']} /> <FollowUpMarker /></label>
              <Controller
                name="wmsRequired"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => { field.onChange(true); onBlurSave() }}>Yes</button>
                    <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => { field.onChange(false); onBlurSave() }}>No</button>
                  </div>
                )}
              />
              {wmsRequired && (
                <SubQuestions>
                  <div className="fld">
                    <label>WMS Vendor / System</label>
                    <input
                      type="text"
                      placeholder="e.g. Manhattan, SAP EWM"
                      {...register('wmsVendor', { onBlur: onBlurSave })}
                    />
                  </div>
                </SubQuestions>
              )}
            </div>
            <div className="fld">
              <label>Barcode Scanning Required? <Mark roles={['widens']} /></label>
              <Controller
                name="barcodeScanningRequired"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => { field.onChange(true); onBlurSave() }}>Yes</button>
                    <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => { field.onChange(false); onBlurSave() }}>No</button>
                  </div>
                )}
              />
            </div>

            <div className="fld">
              <label>Storage Tracking Required? <Mark roles={['gate']} /></label>
              <Controller
                name="storageTrackingRequired"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => { field.onChange(true); onBlurSave() }}>Yes</button>
                    <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => { field.onChange(false); onBlurSave() }}>No</button>
                  </div>
                )}
              />
            </div>
            <div className="fld">
              <label>Customer Has AGV/AMR Experience? <Mark roles={['gate']} /></label>
              <Controller
                name="hasAgvExperience"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => { field.onChange(true); onBlurSave() }}>Yes</button>
                    <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => { field.onChange(false); onBlurSave() }}>No</button>
                  </div>
                )}
              />
            </div>
            <div className="fld">
              <label>Other AGVs on Site? <FollowUpMarker /></label>
              <Controller
                name="otherAGVs"
                control={control}
                render={({ field }) => (
                  <div className="seg-toggle">
                    <button
                      type="button"
                      className={`seg-btn${field.value ? ' on' : ''}`}
                      onClick={() => { field.onChange(true); onBlurSave() }}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={`seg-btn${!field.value ? ' on' : ''}`}
                      onClick={() => { field.onChange(false); onBlurSave() }}
                    >
                      No
                    </button>
                  </div>
                )}
              />
              {otherAGVs && (
                <SubQuestions>
                  <div className="fld">
                    <label>Other AGV Vendor(s)</label>
                    <input
                      type="text"
                      placeholder="e.g. Linde, Jungheinrich"
                      {...register('otherAGVVendor', { onBlur: onBlurSave })}
                    />
                  </div>
                </SubQuestions>
              )}
            </div>


          </div>
        </FormSection>

        <TierBand label={TIER_LABELS.proposal} hint="Captured for the proposal PDF — does not affect any gate or price" />

        {/* ===== Section 10: Dealer & contact ===== */}
        <FormSection {...secProps('section-10')}>
          <div className="fld-grid-4">
            <div className="fld">
              <label>Facility Location</label>
              <input
                type="text"
                placeholder="e.g. Phoenix, AZ"
                {...register('facilityLocation', { onBlur: onBlurSave })}
              />
            </div>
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
          <Icon name="arrowL" size={13} /> Back to Projects
        </button>
        <div className="row">
          <span className="hint">Fill in any fields you have — you can return to complete later</span>
          <button
            type="button"
            className="btn primary"
            onClick={handleContinue}
          >
            Continue to Vehicles <Icon name="arrowR" size={13} />
          </button>
        </div>
      </div>
    </form>
  )
}
