'use client'

import { useEffect, useMemo, useState, useCallback, type ReactNode } from 'react'
import { useForm, useFieldArray, Controller, type Control, type Path, type SubmitHandler, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import FormSection from '@/src/components/step1/FormSection'
import SubQuestions, { FollowUpMarker } from '@/src/components/SubQuestions'
import { QRow, QRows } from '@/src/components/QuestionList'
import Icon from '@/src/design-system/components/Icon'
import PickDropHeights from '@/src/components/PickDropHeights'
import { RACKING_LOCATIONS } from '@/src/lib/pickDrop'
import VehiclePicker from './VehiclePicker'
import LoadTypePicker from './LoadTypePicker'
import AddressFields from '@/src/components/AddressFields'
import QuestionnaireNav, { type QSection } from './QuestionnaireNav'
import {
  partialProjectSchema, projectSchema, type PartialProjectFormData,
} from '@/src/lib/validations/schemas'
import {
  UNIT_LOAD_TYPE_OPTIONS, CERTIFICATIONS,
  SPECIALTY_APPLICATIONS, PROJECT_DRIVERS, PALLET_SUBTYPES,
  SUBMISSION_TYPES, CHARGING_STRATEGIES, SHARED_TRAFFIC_TYPES, GUIDANCE_TYPES,
  REST_API_OPTIONS, WMS_INTERFACE_TYPES, TAGGING_SCAN_METHODS, INTERLOCKS,
  PALLET_STACKING_TYPES, PALLET_STACKING_ANSWERS, STACKABLE_UNIT_TYPES,
} from '@/src/lib/constants/enums'
import { downloadQuestionnairePdf, exportQuestionnairePdf } from '@/src/lib/questionnaire/pdfQuestionnaire'
import { questionnaireJsonBlob } from '@/src/lib/questionnaire/questionnaireExport'
import { mirrorFirstLoad } from '@/src/lib/mirrorFirstLoad'
import { storedOptions, TRAFFIC_FOLLOWUPS, type StoredOption } from '@/src/lib/questionnaire/complexityOptions'
import { useQUnit, lbsToKg, kgToLbs, inToCm, cmToIn, ftToM, mToFt, sqftToM2, m2ToSqft, fToC, cToF } from '@/src/lib/questionnaire/useQUnit'

const DRAFT_KEY = 'tal:questionnaire-draft'
/** Load types that get their own size-and-weight row (as many as the intake's load table shows). */
const MAX_LOADS = 4

const SHIFT_CHOICES = [{ value: 1, label: '1' }, { value: 2, label: '2' }, { value: 3, label: '3' }] as const
const ROI_CHOICES = [
  { value: 1, label: '1 year' }, { value: 2, label: '2 years' }, { value: 3, label: '3 years' }, { value: 5, label: '5+ years', orMore: true },
] as const
// Budget bands set budgetMin / budgetMax together; exact figures stay one click away.
const BUDGET_BANDS: readonly { label: string; min: number; max?: number }[] = [
  { label: 'Under $250k', min: 0, max: 250_000 },
  { label: '$250k–$500k', min: 250_000, max: 500_000 },
  { label: '$500k–$1M', min: 500_000, max: 1_000_000 },
  { label: '$1M–$2.5M', min: 1_000_000, max: 2_500_000 },
  { label: '$2.5M+', min: 2_500_000 },
]

// Local display lists — mirror the constants in ApplicationForm (kept local to
// avoid coupling the standalone questionnaire to Step 1 internals).
const FLOOR_CONDITIONS = ['Smooth', 'Standard', 'Rough']
const DUST_MOISTURE_OPTS = ['None', 'Dusty environment', 'Wash-down required', 'High humidity', 'Outdoor exposure']
const OPERATING_DAYS = ['Mon–Fri', 'Mon–Sat', 'Mon–Sun', 'Custom']

// Empty defaults — array fields seeded so chips/picker controllers start defined.
const EMPTY_VALUES: PartialProjectFormData = {
  projectDrivers: [], specialtyApplications: [], certifications: [], interlocks: [], vehiclesOfInterest: [],
  unitLoadTypes: [], sharedTrafficTypes: [], unsureAnswers: [],
}

// Three tiers: start light (who + what they're drawn to), then the application
// scoping an apps engineer actually needs, then commercial/context detail last.
const TIER_START = 'Getting started'
const TIER_APP = 'Your application'
const TIER_DETAILS = 'Project details'

// Single source for the section list — drives the rail, the anchors, the
// section headings' numbers, and the per-section "started" progress meter.
//
// Order follows how a customer actually thinks about their own project: who
// they are, why they're here, what they move, how and where it moves, then the
// specialist topics (certs, interlocks, software), then commercial context.
// Vehicle interest sits near the end deliberately — asking which truck they
// want before understanding the application invites anchoring on the wrong one.
//
// Ids are semantic, not positional, so reordering this list never leaves an
// anchor pointing at the wrong section.
const SECTIONS: readonly QSection[] = [
  { id: 'q-sec-general', num: '01', short: 'General info', tier: TIER_START,
    fields: ['submissionType', 'projectName', 'customerName', 'facilityLocation', 'customerContactName', 'customerContactRole', 'customerContactEmail', 'customerContactPhone', 'talRepName', 'dealershipName', 'dealerRep', 'partnerCompanyName', 'partnerRepContact', 'opportunityType', 'opportunityNumber', 'isRfq', 'rfqNumber', 'rfqDueDate'] },
  { id: 'q-sec-why', num: '02', short: 'Why & today', tier: TIER_START,
    fields: ['projectDrivers', 'currentProcess', 'hasExistingAutomation', 'existingAutomation', 'existingAutomationInterop', 'currentHeadcount', 'operatorsPerShift', 'fullyBurdenedRateUsdPerYear', 'volumeGrowthNote', 'seasonalityNote'] },
  { id: 'q-sec-loads', num: '03', short: 'What you move', tier: TIER_APP,
    fields: ['unitLoadTypes', 'typicalUnitType', 'otherUnitTypeDescription', 'maxLoadWeightLbs', 'loadLengthIn', 'loadWidthIn', 'loadHeightIn', 'palletEntryType', 'palletStacking', 'palletStackingType', 'palletStackCount'] },
  { id: "q-sec-handling", num: "04", short: "How it's moved", tier: TIER_APP,
    fields: ['pickContext', 'dropContext', 'pickDropLocationCount', 'pricingAnswers.pickDropStyles', 'pricingAnswers.loadChecks', 'transferType', 'pickHeightFt', 'dropHeightFt', 'dwellTimeSec', 'chargingStrategyPreference', 'specialtyApplications'] },
  { id: 'q-sec-site', num: '05', short: 'Site', tier: TIER_APP,
    fields: ['driveAisleWidthFt', 'rackingAisleWidthFt', 'floorCondition', 'outdoorRequired', 'dustMoisture', 'sharedTrafficTypes', 'guidanceType', 'rampRequired', 'maxRampGrade', 'rampDistanceFt', 'temperatureEnvironment', 'tempMinF', 'tempMaxF', 'facilitySizeSqFt', 'dockDoors', 'networkReady', 'siteWalkthroughAvailable', 'cadAvailable', 'cadNotes', 'certifications', 'hazardZoneClassification'] },
  { id: 'q-sec-throughput', num: '06', short: 'Volume & schedule', tier: TIER_APP,
    fields: ['requiredThroughputPerHour', 'peakThroughputPerHour', 'avgDistanceFt', 'distanceType', 'flows', 'shiftsPerDay', 'hoursPerShift', 'operatingDaysPattern', 'breaksPerShift', 'breakDurationMin'] },
  { id: 'q-sec-software', num: '07', short: 'Equipment & software', tier: TIER_APP,
    fields: ['interlocks', 'barcodeScanningRequired', 'wmsRequired', 'wmsVendor', 'wmsInterfaceType', 'taggingScanMethod', 'restApiAvailable', 'storageTrackingRequired', 'pricingAnswers.wmsTestCopy', 'pricingAnswers.storageLocations'] },
  // Installation (2026-12-15): the complexity questions about the install itself — every one scores
  // Professional services on Pricing (spec: Customer Questionnaire, *Complexity questions*).
  { id: 'q-sec-install', num: '08', short: 'Installation', tier: TIER_APP,
    fields: ['hasAgvExperience', 'pricingAnswers.brownfield', 'pricingAnswers.productionDuringInstall', 'pricingAnswers.installWindow'] },
  { id: 'q-sec-commercial', num: '09', short: 'Commercial', tier: TIER_DETAILS,
    fields: ['projectStage', 'budgetStatus', 'budgetMin', 'budgetMax', 'roiTargetYears', 'decisionDate', 'targetGoLiveDate', 'toyotaRaymondPartnership', 'toyotaRaymondDealer', 'talHistory'] },
  { id: 'q-sec-notes', num: '10', short: 'Anything else', tier: TIER_DETAILS,
    fields: ['vehiclesOfInterest', 'vehicleInMind', 'projectNotes'] },
]

const SECTION_NUM: Record<string, string> = Object.fromEntries(SECTIONS.map(s => [s.id, s.num]))

/** FormSection bound to SECTIONS: the heading number is looked up from the
 *  single source rather than hardcoded, so reordering the list above renumbers
 *  the headings, the rail and the validation messages together. Defined at
 *  module scope — a component declared inside the form body would remount every
 *  section on each keystroke. */
/** A named group inside a section — a short heading so a long section reads in parts. */
function FieldGroup({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="fld-group">
      <div className="fld-group-head"><span className="fld-group-title">{title}</span>{hint && <span className="fld-group-hint">{hint}</span>}</div>
      {children}
    </div>
  )
}

/** The red asterisk: an answer TAL wants. Flagged at export when blank — never blocks. */
function Flag() {
  return <span className="req-star" title="Please answer — listed at export if left blank">*</span>
}

type FlaggedBlank = { label: string; section: string }
/** The flagged answers (red asterisk) left blank — listed at export, never blocking. */
function flaggedBlanks(v: PartialProjectFormData): FlaggedBlank[] {
  const out: FlaggedBlank[] = []
  if (!v.submissionType) out.push({ label: 'How are you submitting?', section: 'q-sec-general' })
  const certs = v.certifications ?? []
  if ((certs.includes('ATEX') || certs.includes('IECEx')) && !v.hazardZoneClassification?.trim())
    out.push({ label: 'Hazard zone classification', section: 'q-sec-site' })
  return out
}

const looksLikeEmail = (v?: string | null) => !!v && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
/** US numbers read (555) 555-0123; anything else is left as typed. */
function formatPhone(v: string): string {
  const d = v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : v.trim()
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <FormSection id={id} sectionNum={SECTION_NUM[id] ?? ''} title={title}>{children}</FormSection>
}

/** A one-pick complexity answer kept in project.pricingAnswers, its options from the one question list
 *  (complexityOptions) — the same controls as the intake's QuestionList. Clicking the chosen option clears it. Module scope so it isn't remounted per render. */
function StoredPick({ k, control }: { k: string; control: Control<PartialProjectFormData> }) {
  return (
    <Controller control={control} name={`pricingAnswers.${k}`} render={({ field }) => {
      const opts = storedOptions(k)
      const pick = (v: string) => field.onChange(field.value === v ? undefined : v)
      // Up to three options as a segmented control; more as round (radio) chips, so a long list wraps.
      return opts.length <= 3 ? (
        <div className="seg-toggle">
          {opts.map(o => (
            <button key={o.value} type="button" className={`seg-btn${field.value === o.value ? ' on' : ''}`}
              onClick={() => pick(o.value)}>{o.label}</button>
          ))}
        </div>
      ) : (
        <div className="cert-grid is-radio">
          {opts.map(o => {
            const on = field.value === o.value
            return (
              <label key={o.value} className={`chk${on ? ' on' : ''}`}>
                <input type="checkbox" checked={on} onChange={() => pick(o.value)} />
                <span className="box">{on && <Icon name="check" size={10} />}</span>
                <span>{o.label}</span>
              </label>
            )
          })}
        </div>
      )
    }} />
  )
}

/** Toggle a string in a string[] field (chip behavior). */
function toggle(list: string[] | undefined, value: string): string[] {
  const cur = list ?? []
  return cur.includes(value) ? cur.filter(v => v !== value) : [...cur, value]
}

// RHF value coercion: empty selects emit "" and empty number inputs emit NaN —
// both fail Zod enum/number validation. Map empties to undefined so optional
// fields stay valid.
const emptyToUndef = (v: unknown) => (v === '' || v == null ? undefined : v)
const emptyToNum = (v: unknown) => {
  if (v === '' || v == null) return undefined
  const n = Number(v)
  return Number.isNaN(n) ? undefined : n
}

// Formatted number input: shows locale-formatted value (with commas) when blurred,
// raw digits when focused. Integers only unless allowDecimals is set.
function ThousandsInput({
  name, control, placeholder, className, allowDecimals = false,
}: {
  name: keyof PartialProjectFormData
  control: Control<PartialProjectFormData>
  placeholder?: string
  className?: string
  allowDecimals?: boolean
}) {
  const [focused, setFocused] = useState(false)
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => {
        const raw = field.value as number | undefined | null
        const displayValue = focused
          ? (raw != null ? String(raw) : '')
          : (raw != null ? Number(raw).toLocaleString() : '')
        return (
          <input
            type="text"
            inputMode={allowDecimals ? 'decimal' : 'numeric'}
            className={className}
            placeholder={placeholder}
            value={displayValue}
            ref={field.ref}
            onFocus={() => setFocused(true)}
            onBlur={() => { setFocused(false); field.onBlur() }}
            onChange={(e) => {
              const stripped = e.target.value.replace(allowDecimals ? /[^0-9.]/g : /[^0-9]/g, '')
              field.onChange(stripped === '' ? undefined : Number(stripped))
            }}
          />
        )
      }}
    />
  )
}

// Unit-aware number input. Displays in the user's chosen unit system; stores in
// imperial. toDisplay converts storage→display; toStorage converts display→storage.
// iDec/mDec: fixed decimal places for imperial/metric display (avoids floating-point drift on round-trips).
// commas: show thousands separators (uses text input so browser formatting is controlled).
function UnitInput({
  name, control, imperialUnit, metricUnit, toDisplay, toStorage,
  placeholder, step = '0.1', isMetric, iDec, mDec, commas,
}: {
  name: Path<PartialProjectFormData>
  control: Control<PartialProjectFormData>
  imperialUnit: string
  metricUnit: string
  toDisplay: (v: number) => number
  toStorage: (v: number) => number
  placeholder?: string
  step?: string
  isMetric: boolean
  iDec?: number
  mDec?: number
  commas?: boolean
}) {
  const stepDec = step.includes('.') ? step.split('.')[1].length : 0
  const imperialDec = iDec ?? stepDec
  const metricDec   = mDec ?? Math.max(stepDec + 1, 1)

  return (
    <Controller name={name} control={control} render={({ field }) => {
      const stored = field.value as number | undefined | null
      const numVal = stored != null
        ? (isMetric ? +toDisplay(stored).toFixed(metricDec) : +stored.toFixed(imperialDec))
        : null

      const onChange = (raw: string) => {
        const stripped = raw.replace(/,/g, '')
        const n = stripped === '' ? undefined : Number(stripped)
        field.onChange(n == null || isNaN(n) ? undefined : (isMetric ? toStorage(n) : n))
      }

      if (commas) {
        const displayStr = numVal != null
          ? numVal.toLocaleString('en-US', { maximumFractionDigits: isMetric ? metricDec : imperialDec })
          : ''
        return (
          <div className="input-with-unit">
            <input
              type="text" inputMode="numeric" className="mono"
              placeholder={placeholder}
              value={displayStr}
              ref={field.ref}
              onChange={(e) => onChange(e.target.value)}
              onBlur={field.onBlur}
            />
            <div className="unit">{isMetric ? metricUnit : imperialUnit}</div>
          </div>
        )
      }

      return (
        <div className="input-with-unit">
          <input
            type="number" step={step} inputMode="decimal" className="mono"
            placeholder={placeholder}
            value={numVal ?? ''}
            ref={field.ref}
            onChange={(e) => {
              const raw = e.target.value === '' ? undefined : Number(e.target.value)
              field.onChange(raw == null || isNaN(raw) ? undefined : (isMetric ? toStorage(raw) : raw))
            }}
            onBlur={field.onBlur}
          />
          <div className="unit">{isMetric ? metricUnit : imperialUnit}</div>
        </div>
      )
    }} />
  )
}

// Friendly labels for the rare validation block (range-constrained fields).
const FIELD_LABELS: Record<string, string> = {
  shiftsPerDay: 'Shifts / day (1–3)',
  hoursPerShift: 'Hours / shift (4–12)',
  requiredThroughputPerHour: 'Average throughput (whole moves/hr)',
  peakThroughputPerHour: 'Peak throughput (whole moves/hr)',
  breaksPerShift: 'Breaks / shift',
  breakDurationMin: 'Break duration',
}

function downloadJson(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  // Defer revoke: some browsers dispatch the download async after click() returns,
  // and revoking synchronously can cancel it (esp. with a second download in the same tick).
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function QuestionnaireFormInner({ onRequestRemount }: { onRequestRemount: () => void }) {
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [invalidMsg, setInvalidMsg] = useState<string | null>(null)
  const [pending, setPending] = useState<{ blanks: FlaggedBlank[]; go: () => Promise<void> } | null>(null)
  // Volume can be given as overall averages OR per-flow detail — they're redundant, so pick one.
  const [thruMode, setThruMode] = useState<'avg' | 'flows'>('avg')
  const { unit, setUnit, isMetric } = useQUnit()
  const { register, handleSubmit, control, reset, watch, setValue, getValues } = useForm<PartialProjectFormData>({
    resolver: zodResolver(partialProjectSchema) as Resolver<PartialProjectFormData>,
    defaultValues: EMPTY_VALUES,
  })
  const { fields: flowFields, append: appendFlow, remove: removeFlow } = useFieldArray({ control, name: 'flows' })
  const addFlow = () => appendFlow({
    id: 'f_' + Math.random().toString(36).slice(2, 10),
    origin: '', destination: '', distanceFt: 0, thruPerHr: 0, routeLayout: 'medium', liftHeightFt: 0,
    distanceType: 'one_way',
  })
  const copyFlow = (i: number) => {
    const src = getValues(`flows.${i}`)
    appendFlow({
      origin: '', destination: '', distanceFt: 0, thruPerHr: 0, routeLayout: 'medium', liftHeightFt: 0,
      ...src,
      id: 'f_' + Math.random().toString(36).slice(2, 10),
    })
  }

  // Restore a previously-saved draft (validated; corrupt/stale shapes dropped).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const parsed = partialProjectSchema.safeParse(JSON.parse(raw))
      if (parsed.success) {
        reset(parsed.data)
        if ((parsed.data.flows?.length ?? 0) > 0) setThruMode('flows')
      }
    } catch { /* ignore corrupt draft */ }
  }, [reset])

  // Autosave draft to its own key (never touches the app's tal:projects).
  // Also clears the "exported" status so re-edits don't show a stale success message.
  useEffect(() => {
    const sub = watch((values) => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(values)) } catch { /* quota */ }
      setSubmitted(false)
    })
    return () => sub.unsubscribe()
  }, [watch])

  const values = watch()

  // Branch flags (progressive disclosure).
  const isRfq = values.isRfq
  const cadAvailable = values.cadAvailable
  const wmsRequired = values.wmsRequired
  const certs = values.certifications ?? []
  const showHazardZone = certs.includes('ATEX') || certs.includes('IECEx')
  const unitLoadTypes = values.unitLoadTypes ?? []
  const loadRows = values.loads ?? []
  const palletRow = loadRows.findIndex(l => l.unitType === 'Standard Pallet')
  // Racks and "Other" stack too — the question is about what the AGV must do.
  const canStack = unitLoadTypes.some(t => STACKABLE_UNIT_TYPES.has(t))
  const stackLabel = unitLoadTypes.length === 1 && unitLoadTypes[0] === 'Standard Pallet' ? 'pallets' : 'loads'
  const usesRacking = RACKING_LOCATIONS.has(values.pickContext ?? '') || RACKING_LOCATIONS.has(values.dropContext ?? '')
  const submissionType = values.submissionType
  const specialties = values.specialtyApplications ?? []
  const isVNA = specialties.includes('VNA')
  const isOutdoor = values.outdoorRequired === true
  const tempEnv = values.temperatureEnvironment
  const showTempRange = tempEnv === 'refrigerated' || tempEnv === 'freezer'
  const hasExistingAutomation = values.hasExistingAutomation === true
  const trafficFollowUps = TRAFFIC_FOLLOWUPS.filter(t => (values.sharedTrafficTypes ?? []).includes(t.type))

  // One size-and-weight row per picked load type (the intake's `loads`, so every load is
  // fit-checked on import). Rows follow the picker; a row keeps its answers while its type
  // stays picked. An older draft's single size and weight seed the first row.
  const typesKey = unitLoadTypes.slice(0, MAX_LOADS).join('|')
  useEffect(() => {
    const have = getValues('loads') ?? []
    const want = typesKey ? typesKey.split('|') : []
    const legacy = have.length === 0 ? getValues() : null
    const next = want.map((t, i) => have.find(l => l.unitType === t) ?? {
      id: `q-load-${t}`, unitType: t,
      ...(i === 0 && legacy ? { lengthIn: legacy.loadLengthIn, widthIn: legacy.loadWidthIn, heightIn: legacy.loadHeightIn, weightLbs: legacy.maxLoadWeightLbs } : {}),
    })
    if (next.length !== have.length || next.some((l, i) => l !== have[i])) setValue('loads', next)
  }, [typesKey, getValues, setValue])

  // The first load mirrors into the singular load fields older readers use (as on the intake).
  const loadsKey = JSON.stringify(values.loads ?? [])
  useEffect(() => {
    const m = mirrorFirstLoad({ loads: getValues('loads') })
    for (const k of ['typicalUnitType', 'loadLengthIn', 'loadWidthIn', 'loadHeightIn', 'maxLoadWeightLbs'] as const) {
      if (getValues(k) !== m[k]) setValue(k, m[k] ?? undefined)
    }
  }, [loadsKey, getValues, setValue])

  // Keep legacy minAisleWidthFt (main-app informational) = narrower of the two.
  // The racking width only counts while a pick/drop location IS racking: the
  // input hides when the context changes, and a hidden 6 ft racking aisle used
  // to keep winning the min() for a project with no racking at all.
  useEffect(() => {
    const d = values.driveAisleWidthFt
    const r = usesRacking ? values.rackingAisleWidthFt : undefined
    const nums = [d, r].filter((n): n is number => typeof n === 'number')
    setValue('minAisleWidthFt', nums.length ? Math.min(...nums) : undefined)
  }, [setValue, values.driveAisleWidthFt, values.rackingAisleWidthFt, usesRacking])

  const exportPdf = useCallback(async (v: PartialProjectFormData) => {
    setBusy(true)
    try {
      await downloadQuestionnairePdf(v, unit)  // PDF has JSON embedded as attachment
      setSubmitted(true)
    } finally { setBusy(false) }
  }, [unit])

  const sendToEngineer = useCallback(async (v: PartialProjectFormData) => {
    setBusy(true)
    try {
      await downloadQuestionnairePdf(v, unit)  // PDF has JSON embedded — attach this to the email
      const subject = encodeURIComponent(`TAL AV Questionnaire — ${v.customerName || v.projectName || 'New Opportunity'}`)
      const body = encodeURIComponent(
        `Hi,\n\nPlease find the attached AV questionnaire PDF for ${v.customerName || 'the customer below'}.\n\n` +
        `Customer: ${v.customerName || '—'}\n` +
        `Project: ${v.projectName || '—'}\n` +
        `Facility: ${v.facilityLocation || '—'}\n` +
        `Submitted by: ${v.customerContactName || v.talRepName || '—'}\n\n` +
        `The PDF has been downloaded — please attach it to this email. ` +
        `It contains embedded project data that can be imported directly into the TAL Fleet Calculator.\n\nThank you`
      )
      window.open(`mailto:AppsEngineering@bastiansolutions.com?subject=${subject}&body=${body}`, '_self')
      setSubmitted(true)
    } finally { setBusy(false) }
  }, [unit])

  // Flagged answers never block: a blank one opens a short check (go to it, or carry on).
  const guarded = useCallback((run: (v: PartialProjectFormData) => Promise<void>) => (v: PartialProjectFormData) => {
    setInvalidMsg(null)
    const blanks = flaggedBlanks(v)
    if (blanks.length === 0) return run(v)
    setSubmitted(false)
    setPending({ blanks, go: () => { setPending(null); return run(v) } })
    requestAnimationFrame(() => document.getElementById('q-flag-check')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }, [])
  const onSubmit: SubmitHandler<PartialProjectFormData> = useMemo(() => guarded(exportPdf), [guarded, exportPdf])
  const onSendToEngineer = useMemo(() => guarded(sendToEngineer), [guarded, sendToEngineer])

  const onInvalid = useCallback((errors: Record<string, unknown>) => {
    setSubmitted(false)
    const names = Object.keys(errors).map(k => FIELD_LABELS[k] ?? k)
    setInvalidMsg(`Please check these fields: ${names.join(', ')}`)
  }, [])

  // The header's Clear is press-and-hold (the main app's), so no confirm dialog here.
  const clearAll = useCallback(() => {
    try { localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
    // Remount the form for a guaranteed-pristine state (reset() alone leaves
    // uncontrolled selects with their defaultValue). Draft already cleared, so
    // the fresh mount starts blank.
    onRequestRemount()
  }, [onRequestRemount])

  // The export/clear icons live in the brand-bar header (a sibling component);
  // they reach the form via window events.
  useEffect(() => {
    const onExport = () => handleSubmit(onSubmit, onInvalid)()
    const onExportJson = () => {
      const v = getValues()
      const name = (v.customerName || v.projectName || 'questionnaire').replace(/[^\w-]+/g, '_')
      downloadJson(questionnaireJsonBlob(v), `TAL_AV_Questionnaire_${name}.json`)
    }
    const onClear = () => clearAll()
    window.addEventListener('tal:q-export', onExport)
    window.addEventListener('tal:q-export-json', onExportJson)
    window.addEventListener('tal:q-clear', onClear)
    return () => {
      window.removeEventListener('tal:q-export', onExport)
      window.removeEventListener('tal:q-export-json', onExportJson)
      window.removeEventListener('tal:q-clear', onClear)
    }
  }, [handleSubmit, onSubmit, onInvalid, clearAll, getValues])

  // Reusable chip multiselect (matches Step 1's .cert-grid / .chk).
  // Options are plain strings, or value/label pairs (a stored complexity answer); an emptied stored
  // answer goes back to unanswered.
  const Chips = ({ name, options }: { name: 'projectDrivers' | 'specialtyApplications' | 'certifications' | 'interlocks' | 'unitLoadTypes' | 'sharedTrafficTypes' | 'dustMoisture' | `pricingAnswers.${string}`; options: readonly (string | StoredOption)[] }) => (
    <Controller control={control} name={name} render={({ field }) => {
      const cur = Array.isArray(field.value) ? field.value as string[] : []
      return (
        <div className="cert-grid">
          {options.map(o => {
            const { value, label } = typeof o === 'string' ? { value: o, label: o } : o
            const on = cur.includes(value)
            const onChange = () => { const next = toggle(cur, value); field.onChange(next.length || !name.startsWith('pricingAnswers.') ? next : undefined) }
            return (
              <label key={value} className={`chk${on ? ' on' : ''}`}>
                <input type="checkbox" checked={on} onChange={onChange} />
                <span className="box">{on && <Icon name="check" size={10} />}</span>
                <span>{label}</span>
              </label>
            )
          })}
        </div>
      )
    }} />
  )

  // Reusable No/Yes segmented toggle for a tri-state boolean. Clicking the
  // already-selected option clears it back to unanswered (undefined).
  // A row of number buttons (shifts, ROI years). `orMore` lights the last one for any larger
  // stored value. Clicking the chosen one clears it.
  const Choice = ({ name, options }: { name: Path<PartialProjectFormData>; options: readonly { value: number; label: string; orMore?: boolean }[] }) => (
    <Controller control={control} name={name} render={({ field }) => (
      <div className="seg-toggle">
        {options.map(o => {
          const on = typeof field.value === 'number' && (o.orMore ? field.value >= o.value : field.value === o.value)
          return <button key={o.label} type="button" className={`seg-btn${on ? ' on' : ''}`} onClick={() => field.onChange(on ? undefined : o.value)}>{o.label}</button>
        })}
      </div>
    )} />
  )

  // No · Yes · Not sure. "Not sure" leaves the answer blank and lists the question in
  // `unsureAnswers`, so the engineer knows to ask on the site visit. Clicking a chosen one clears it.
  const YesNo = ({ name }: { name: Path<PartialProjectFormData> }) => (
    <Controller control={control} name={name} render={({ field }) => {
      const unsure = (values.unsureAnswers ?? []).includes(name)
      const pick = (v: boolean | 'unsure') => {
        const wasOn = v === 'unsure' ? unsure : field.value === v
        field.onChange(v === 'unsure' || wasOn ? undefined : v)
        const rest = (getValues('unsureAnswers') ?? []).filter(k => k !== name)
        setValue('unsureAnswers', v === 'unsure' && !wasOn ? [...rest, name] : rest)
      }
      return (
        <div className="seg-toggle">
          <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => pick(false)}>No</button>
          <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => pick(true)}>Yes</button>
          <button type="button" className={`seg-btn is-unsure${unsure ? ' on' : ''}`} onClick={() => pick('unsure')}>Not sure</button>
        </div>
      )
    }} />
  )

  return (
    <form className="workspace q-form" onSubmit={handleSubmit(onSubmit, onInvalid)}
      onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') e.preventDefault() }}>
      <div className="page-header">
        <div className="page-title">
          <span className="step-num">AV Questionnaire</span>
          <h1>
            {values.customerName?.trim() || 'New Questionnaire'}
            {values.projectName?.trim() && <span className="q-title-project"> — {values.projectName.trim()}</span>}
          </h1>
        </div>
      </div>

      <div className="form-with-nav q-page-nav">
        <QuestionnaireNav sections={SECTIONS} values={values} />

        <div className="form-stack">
          {/* ── Getting started ── */}
          <Section id="q-sec-general" title="General info">
            <FieldGroup title="About you" hint="Who TAL should get back to">
              <div className="fld-grid-2">
                <div className="fld span-4">
                  <label>How are you submitting? <Flag /></label>
                  <Controller control={control} name="submissionType" render={({ field }) => (
                    <div className="seg-toggle">
                      {SUBMISSION_TYPES.map(o => (
                        <button key={o.value} type="button" className={`seg-btn${field.value === o.value ? ' on' : ''}`} onClick={() => field.onChange(field.value === o.value ? undefined : o.value)}>{o.label}</button>
                      ))}
                    </div>
                  )} />
                </div>
                <div className="fld"><label htmlFor="q-name">Full name</label><input id="q-name" autoComplete="name" {...register('customerContactName')} /></div>
                <div className="fld"><label htmlFor="q-title">Job title</label><input id="q-title" autoComplete="organization-title" {...register('customerContactRole')} placeholder="e.g. Operations manager" /></div>
                <div className="fld">
                  <label htmlFor="q-email">Email</label>
                  <div className={`input-check${looksLikeEmail(values.customerContactEmail) ? ' is-ok' : ''}`}>
                    <input id="q-email" type="email" inputMode="email" autoComplete="email" placeholder="name@company.com" {...register('customerContactEmail')} />
                  </div>
                </div>
                <div className="fld">
                  <label htmlFor="q-phone">Phone</label>
                  <input id="q-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(555) 555-0123"
                    {...register('customerContactPhone', { onBlur: e => setValue('customerContactPhone', formatPhone(e.target.value)) })} />
                </div>
                {submissionType === 'dealer' && (<>
                  <div className="fld"><label>Dealership name</label><input {...register('dealershipName')} /></div>
                  <div className="fld"><label>Dealer rep</label><input {...register('dealerRep')} /></div>
                </>)}
                {submissionType === 'partner' && (<>
                  <div className="fld"><label>Partner company</label><input autoComplete="organization" {...register('partnerCompanyName')} /></div>
                  <div className="fld"><label>Partner contact</label><input {...register('partnerRepContact')} /></div>
                </>)}
              </div>
            </FieldGroup>

            <FieldGroup title="Facility" hint="Where the vehicles will run">
              <div className="fld-grid-2">
                <div className="fld span-4"><label htmlFor="q-company">Company</label><input id="q-company" autoComplete="organization" {...register('customerName')} /></div>
              </div>
              <AddressFields control={control} />
            </FieldGroup>

            <FieldGroup title="The opportunity" hint="Optional — helps TAL plan the follow-up">
              <div className="fld-grid-2">
                <div className="fld"><label htmlFor="q-project">Project name</label><input id="q-project" {...register('projectName')} placeholder="e.g. Distribution center phase 2" /></div>
                <div className="fld"><label htmlFor="q-tal">TAL contact</label><input id="q-tal" {...register('talRepName')} placeholder="Name, if you have one" /></div>
                {submissionType === 'internal' && (<>
                  <div className="fld">
                    <label>Lead or opportunity?</label>
                    <Controller control={control} name="opportunityType" render={({ field }) => (
                      <div className="seg-toggle">
                        <button type="button" className={`seg-btn${field.value === 'lead' ? ' on' : ''}`} onClick={() => field.onChange(field.value === 'lead' ? undefined : 'lead')}>Lead</button>
                        <button type="button" className={`seg-btn${field.value === 'opp' ? ' on' : ''}`} onClick={() => field.onChange(field.value === 'opp' ? undefined : 'opp')}>Opportunity</button>
                      </div>
                    )} />
                  </div>
                  <div className="fld"><label>Lead / opportunity number</label><input className="mono" {...register('opportunityNumber')} placeholder="e.g. OPP-12345" /></div>
                </>)}
                <div className="fld">
                  <label>Is there an RFQ? <FollowUpMarker /></label>
                  <YesNo name="isRfq" />
                  {isRfq && (
                    <SubQuestions>
                      <div className="fld"><label>RFQ number</label><input className="mono" {...register('rfqNumber')} /></div>
                      <div className="fld"><label>RFQ due date</label><input type="date" {...register('rfqDueDate')} /></div>
                    </SubQuestions>
                  )}
                </div>
              </div>
            </FieldGroup>
          </Section>

          <Section id="q-sec-why" title="Why & how it's done today">
            <div className="fld-grid-4">
              <div className="fld span-4">
                <label>Why are you automating?</label>
                <Chips name="projectDrivers" options={PROJECT_DRIVERS} />
              </div>
            </div>
            <div className="fld-grid-2">
              <div className="fld"><label>How is this done today?</label><textarea {...register('currentProcess')} placeholder="Manual forklifts, hand carts, …" /></div>
              <div className="fld"><label>Operators per shift, in total</label><input type="number" min="0" inputMode="numeric" className="mono" {...register('currentHeadcount', { setValueAs: emptyToNum })} /></div>
              <div className="fld"><label>Of those, how many do this task?</label><input type="number" min="0" inputMode="numeric" className="mono" {...register('operatorsPerShift', { setValueAs: emptyToNum })} /></div>
              <div className="fld">
                <label>Yearly cost per operator, all-in</label>
                <div className="fld-money">
                  <span className="fld-money-sym">$</span>
                  <ThousandsInput name="fullyBurdenedRateUsdPerYear" control={control} placeholder="65,000" className="mono" />
                </div>
                <div className="help">Wages plus benefits and overhead</div>
              </div>
              <div className="fld">
                <label>Any driverless vehicles (AGVs / AMRs) on site today? <FollowUpMarker /></label>
                <YesNo name="hasExistingAutomation" />
                {hasExistingAutomation && (
                  <SubQuestions>
                    <div className="fld"><label>Which brand, and how many?</label><textarea {...register('existingAutomation')} placeholder="Any AGVs/AMRs already on site" /></div>
                    <div className="fld"><label>Will the new vehicles share routes with them?</label><input {...register('existingAutomationInterop')} placeholder="Shared traffic, handoffs, controls…" /></div>
                  </SubQuestions>
                )}
              </div>
              <div className="fld"><label>Volume growth</label><input {...register('volumeGrowthNote')} placeholder="e.g. +10%/yr" /></div>
              <div className="fld"><label>Seasonality</label><input {...register('seasonalityNote')} placeholder="e.g. Q4 peak" /></div>
            </div>
          </Section>

          {/* ── Your application ── */}
          <Section id="q-sec-loads" title="What you're moving">
            <div className="fld-grid-4">
              <div className="fld span-4">
                <label>What kinds of loads do you move?</label>
                <Controller control={control} name="unitLoadTypes" render={({ field }) => (
                  <LoadTypePicker value={field.value ?? []} onChange={field.onChange} />
                )} />
                <div className="help">Select all that apply.</div>
              </div>
            </div>
            {loadRows.length > 0 && (
              <div className="q-loads">
                <div className="fld-group-head"><span className="fld-group-title">Size and weight of each</span><span className="fld-group-hint">Outside size with the goods on it · the heaviest one you move</span></div>
                {loadRows.map((l, i) => (
                  <div className="q-load-row" key={l.id}>
                    <div className="q-load-name">{l.unitType === 'Other' ? 'Other load' : l.unitType}</div>
                    <div className="fld"><label>Length</label><UnitInput name={`loads.${i}.lengthIn`} control={control} isMetric={isMetric} imperialUnit="in" metricUnit="cm" toDisplay={inToCm} toStorage={cmToIn} placeholder={isMetric ? '122' : '48'} iDec={1} mDec={1} /></div>
                    <div className="fld"><label>Width</label><UnitInput name={`loads.${i}.widthIn`} control={control} isMetric={isMetric} imperialUnit="in" metricUnit="cm" toDisplay={inToCm} toStorage={cmToIn} placeholder={isMetric ? '102' : '40'} iDec={1} mDec={1} /></div>
                    <div className="fld"><label>Height</label><UnitInput name={`loads.${i}.heightIn`} control={control} isMetric={isMetric} imperialUnit="in" metricUnit="cm" toDisplay={inToCm} toStorage={cmToIn} placeholder={isMetric ? '152' : '60'} iDec={1} mDec={1} /></div>
                    <div className="fld"><label>Weight</label><UnitInput name={`loads.${i}.weightLbs`} control={control} isMetric={isMetric} imperialUnit="lbs" metricUnit="kg" toDisplay={lbsToKg} toStorage={kgToLbs} placeholder={isMetric ? '900' : '2000'} step="1" iDec={0} mDec={1} /></div>
                    {l.unitType === 'Other' && (
                      <div className="fld q-load-wide"><label>Describe it</label><input {...register(`loads.${i}.otherDescription`)} placeholder="e.g. steel coil on a skid" /></div>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="fld-grid-4">
              {unitLoadTypes.includes('Standard Pallet') && (<>
                <div className="fld span-2">
                  <label>Pallet subtype</label>
                  <select
                    value={palletRow >= 0 ? (loadRows[palletRow].palletSubtype ?? '') : ''}
                    onChange={(e) => {
                      if (palletRow < 0) return
                      const sub = e.target.value
                      setValue(`loads.${palletRow}.palletSubtype`, sub || undefined, { shouldDirty: true })
                      const AUTOFILL: Record<string, { l: number; w: number; h: number }> = {
                        GMA:  { l: 48, w: 40, h: 5.7 },
                        Euro: { l: 47.2, w: 31.5, h: 5.7 },
                        CHEP: { l: 45.9, w: 45.9, h: 5.7 },
                      }
                      const d = AUTOFILL[sub.split(' ')[0]]
                      if (d) {
                        setValue(`loads.${palletRow}.lengthIn`, d.l, { shouldDirty: true })
                        setValue(`loads.${palletRow}.widthIn`, d.w, { shouldDirty: true })
                        setValue(`loads.${palletRow}.heightIn`, d.h, { shouldDirty: true })
                      }
                    }}
                  >
                    <option value="">Select subtype…</option>
                    {PALLET_SUBTYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                  <div className="help">Fills in the pallet’s size above</div>
                </div>
                {/* "Stringer pallet?" and "Bottom board present?" were two Yes/No
                    questions describing one thing — pallet construction — and
                    neither fed anything: the Pallet Entry gate reads
                    `palletEntryType`, which the questionnaire never asked. One
                    select replaces both and answers the gate (2026-09-14). */}
                <div className="fld span-2">
                  <label>Pallet entry</label>
                  <select {...register('palletEntryType', { setValueAs: emptyToUndef })} defaultValue="">
                    <option value="">Not sure</option>
                    <option value="stringer">Stringer (2-way)</option>
                    <option value="block">Block (4-way)</option>
                  </select>
                  <div className="help">Stringer pallets take forks from the ends only; block pallets take them from all four sides.</div>
                </div>
                <div className="fld span-2">
                  <label>Pallet material</label>
                  <select {...register('palletMaterial', { setValueAs: emptyToUndef })} defaultValue="">
                    <option value="">Select…</option>
                    <option value="wooden">Wood</option>
                    <option value="plastic">Plastic</option>
                    <option value="metal">Metal</option>
                    <option value="cardboard">Cardboard</option>
                  </select>
                </div>
              </>)}
              {canStack && (
                <div className="fld span-2">
                  <label>AGV required to stack or destack {stackLabel}? <FollowUpMarker /></label>
                  <Controller control={control} name="palletStacking" render={({ field }) => (
                    <div className="seg-toggle">
                      {PALLET_STACKING_ANSWERS.map(o => (
                        <button
                          key={o.value} type="button"
                          className={`seg-btn${field.value === o.value ? ' on' : ''}`}
                          onClick={() => {
                            const next = field.value === o.value ? undefined : o.value
                            field.onChange(next)
                            if (next !== 'yes') {
                              setValue('palletStackingType', undefined)
                              setValue('palletStackCount', undefined)
                            }
                          }}
                        >{o.label}</button>
                      ))}
                    </div>
                  )} />
                  {values.palletStacking === 'yes' && (
                    <SubQuestions>
                      <div className="fld">
                        <label>Stacking type</label>
                        <select {...register('palletStackingType', { setValueAs: emptyToUndef })} defaultValue="">
                          <option value="">Select…</option>
                          {PALLET_STACKING_TYPES.map(t => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="fld">
                        <label>How many stacked?</label>
                        <input type="number" min="2" max="20" step="1" inputMode="numeric" className="mono"
                          placeholder="2"
                          {...register('palletStackCount', { setValueAs: emptyToNum })} />
                        <div className="help">Pallets per stack.</div>
                      </div>
                    </SubQuestions>
                  )}
                </div>
              )}
            </div>
          </Section>

          <Section id="q-sec-handling" title="How it's moved">
            {/* Shared with the intake — one way to ask transfer type and pick-off / drop-off. */}
            <PickDropHeights control={control} isMetric={isMetric} />
            <div className="fld-grid-2">
              <div className="fld">
                <label>How long does a load wait at each stop?</label>
                <div className="input-with-unit">
                  <input type="number" step="1" min="0" inputMode="numeric" className="mono" {...register('dwellTimeSec', { setValueAs: emptyToNum })} />
                  <div className="unit">sec</div>
                </div>
                <div className="help">A rough guess is fine</div>
              </div>
              <div className="fld">
                <label>How should the vehicles charge?</label>
                <select {...register('chargingStrategyPreference', { setValueAs: emptyToUndef })} defaultValue="">
                  <option value="">Select…</option>
                  {CHARGING_STRATEGIES.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
            <div className="fld-grid-4">
              <div className="fld span-4">
                <label>Specialty applications</label>
                <Chips name="specialtyApplications" options={SPECIALTY_APPLICATIONS} />
                <div className="help">Trailer loading/unloading, high reach, etc.</div>
              </div>
              <div className="fld">
                <label>How many pick-up and drop-off points?</label>
                <input type="number" step="1" min="0" inputMode="numeric" className="mono" {...register('pickDropLocationCount', { setValueAs: emptyToNum })} />
                <div className="help">Distinct places the vehicles pick up or set down</div>
              </div>
              <div className="fld span-3">
                <label>Any other pick-up or drop-off types along the routes?</label>
                <Chips name="pricingAnswers.pickDropStyles" options={storedOptions('pickDropStyles')} />
              </div>
              <div className="fld span-4">
                <label>Checks needed when picking a load up</label>
                <Chips name="pricingAnswers.loadChecks" options={storedOptions('loadChecks')} />
              </div>
            </div>
          </Section>

          <Section id="q-sec-site" title="Site">
            <div className="fld-grid-3">
              <div className="fld"><label>Facility size ({isMetric ? 'm²' : 'sq ft'})</label><UnitInput name="facilitySizeSqFt" control={control} imperialUnit="sq ft" metricUnit="m²" toDisplay={sqftToM2} toStorage={m2ToSqft} placeholder={isMetric ? '4,650' : '50,000'} step="1" isMetric={isMetric} iDec={0} mDec={0} commas /></div>
              <div className="fld"><label>Dock doors</label><input type="number" inputMode="numeric" className="mono" {...register('dockDoors', { setValueAs: emptyToNum })} /></div>
              <div className="fld">
                <label>Drive aisle width ({isMetric ? 'm' : 'ft'})</label>
                <UnitInput name="driveAisleWidthFt" control={control} imperialUnit="ft" metricUnit="m" toDisplay={ftToM} toStorage={mToFt} placeholder={isMetric ? '2.4' : '8'} isMetric={isMetric} iDec={1} mDec={2} />
              </div>
              {/* "Picking from racking?" was a question the form could already
                  answer: four of the pick/drop options ARE racking. Derived now,
                  so the racking aisle width appears when it is relevant and the
                  customer isn't asked to restate a choice they just made. */}
              {usesRacking && (
                <div className="fld">
                  <label>Racking aisle width ({isMetric ? 'm' : 'ft'})</label>
                  <UnitInput name="rackingAisleWidthFt" control={control} imperialUnit="ft" metricUnit="m" toDisplay={ftToM} toStorage={mToFt} placeholder={isMetric ? '1.8' : '6'} isMetric={isMetric} iDec={1} mDec={2} />
                  <div className="help">
                    {isVNA
                      ? 'VNA selected — racking aisle width is critical for fit.'
                      : 'Shown because a pick or drop location is racking.'}
                  </div>
                </div>
              )}
              <div className="fld">
                <label>Floor condition</label>
                <select {...register('floorCondition', { setValueAs: emptyToUndef })} defaultValue="">
                  <option value="">Select…</option>
                  {FLOOR_CONDITIONS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="fld">
                <label>Indoor / outdoor</label>
                <Controller control={control} name="outdoorRequired" render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => field.onChange(field.value === false ? undefined : false)}>Indoor</button>
                    <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => field.onChange(field.value === true ? undefined : true)}>Outdoor</button>
                  </div>
                )} />
              </div>
              <div className="fld">
                <label>Temperature <FollowUpMarker /></label>
                <Controller control={control} name="temperatureEnvironment" render={({ field }) => (
                  <div className="seg-toggle">
                    {(['ambient', 'refrigerated', 'freezer'] as const).map(opt => (
                      <button key={opt} type="button" className={`seg-btn${field.value === opt ? ' on' : ''}`} onClick={() => field.onChange(field.value === opt ? undefined : opt)}>
                        {opt === 'ambient' ? 'Ambient' : opt === 'refrigerated' ? 'Refrigerated' : 'Freezer'}
                      </button>
                    ))}
                  </div>
                )} />
                {showTempRange && (
                <SubQuestions>
                <div className="fld"><label>Min temperature ({isMetric ? '°C' : '°F'})</label><UnitInput name="tempMinF" control={control} imperialUnit="°F" metricUnit="°C" toDisplay={fToC} toStorage={cToF} placeholder={isMetric ? '-20' : '-5'} step="1" isMetric={isMetric} iDec={0} mDec={1} /></div>
                <div className="fld"><label>Max temperature ({isMetric ? '°C' : '°F'})</label><UnitInput name="tempMaxF" control={control} imperialUnit="°F" metricUnit="°C" toDisplay={fToC} toStorage={cToF} placeholder={isMetric ? '38' : '100'} step="1" isMetric={isMetric} iDec={0} mDec={1} /></div>
                </SubQuestions>
                )}
              </div>
              <div className="fld span-3">
                <label>Environment variables</label>
                <Chips name="dustMoisture" options={DUST_MOISTURE_OPTS} />
              </div>
              <div className="fld span-3">
                <label>Shared traffic in the area {trafficFollowUps.length > 0 && <FollowUpMarker />}</label>
                <Chips name="sharedTrafficTypes" options={SHARED_TRAFFIC_TYPES} />
                {trafficFollowUps.length > 0 && (
                  <SubQuestions>
                    {trafficFollowUps.map(t => (
                      <div key={t.key} className="fld"><label>{t.label}</label><StoredPick k={t.key} control={control} /></div>
                    ))}
                  </SubQuestions>
                )}
              </div>
              {isVNA && (
                <div className="fld">
                  <label>How are trucks guided in the narrow aisles?</label>
                  <select {...register('guidanceType', { setValueAs: emptyToUndef })} defaultValue="">
                    <option value="">Select&hellip;</option>
                    {GUIDANCE_TYPES.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              )}
              <div className="fld">
                <label>Any ramps or slopes on the routes?</label>
                <YesNo name="rampRequired" />
              </div>
              {values.rampRequired && (<>
                <div className="fld">
                  <label>Steepest slope</label>
                  <div className="input-with-unit">
                    <input type="number" step="0.1" min="0" inputMode="decimal" className="mono" {...register('maxRampGrade', { setValueAs: emptyToNum })} />
                    <div className="unit">%</div>
                  </div>
                </div>
                <div className="fld">
                  <label>Longest ramp ({isMetric ? 'm' : 'ft'})</label>
                  <UnitInput name="rampDistanceFt" control={control} imperialUnit="ft" metricUnit="m" toDisplay={ftToM} toStorage={mToFt} placeholder={isMetric ? '3' : '10'} isMetric={isMetric} iDec={1} mDec={2} />
                </div>
              </>)}
              <div className="fld"><label>Wi-Fi available along the vehicle routes?</label><YesNo name="networkReady" /></div>
              <div className="fld"><label>Site walkthrough available?</label><YesNo name="siteWalkthroughAvailable" /></div>
              <div className="fld"><label>CAD / drawings available?</label><YesNo name="cadAvailable" /></div>
              {cadAvailable && <div className="fld span-2"><label>CAD notes</label><input {...register('cadNotes')} placeholder="Format, what's included…" /></div>}
            </div>
            <FieldGroup title="Certifications" hint="Safety ratings the site needs">
            <div className="fld-grid-4">
              <div className="fld span-4"><label>Required certifications</label><Chips name="certifications" options={CERTIFICATIONS} /></div>
              {showHazardZone && (
                <div className="fld span-4">
                  <label>Hazard zone classification <Flag /></label>
                  <input {...register('hazardZoneClassification')} placeholder="e.g. Zone 1 / Class I Div 1" />
                  <div className="help">Needed for ATEX / IECEx sites</div>
                </div>
              )}
            </div>
            </FieldGroup>
          </Section>

          <Section id="q-sec-throughput" title="Volume &amp; schedule">
            <div className="fld-grid-4">
              <div className="fld span-4">
                <label>How would you like to describe volume?</label>
                <div className="seg-toggle">
                  <button type="button" className={`seg-btn${thruMode === 'avg' ? ' on' : ''}`} onClick={() => setThruMode('avg')}>Overall averages</button>
                  <button type="button" className={`seg-btn${thruMode === 'flows' ? ' on' : ''}`} onClick={() => setThruMode('flows')}>Per-flow detail</button>
                </div>
                <div className="help">Give simple averages, or list each origin → destination material flow — whichever is easier.</div>
              </div>
            </div>
            {thruMode === 'avg' && (
            <div className="fld-grid-4">
              <div className="fld"><label>Average throughput</label>
                <div className="input-with-unit">
                  <input type="number" min="0" inputMode="numeric" className="mono" placeholder="60" {...register('requiredThroughputPerHour', { setValueAs: emptyToNum })} />
                  <div className="unit">/hr</div>
                </div>
                <div className="help">Typical loads moved per hour</div>
              </div>
              <div className="fld"><label>Peak throughput</label>
                <div className="input-with-unit">
                  <input type="number" min="0" inputMode="numeric" className="mono" placeholder="90" {...register('peakThroughputPerHour', { setValueAs: emptyToNum })} />
                  <div className="unit">/hr</div>
                </div>
                <div className="help">Busiest-hour rate</div>
              </div>
              <div className="fld"><label>Average distance ({isMetric ? 'm' : 'ft'})</label>
                <UnitInput name="avgDistanceFt" control={control} imperialUnit="ft" metricUnit="m" toDisplay={ftToM} toStorage={mToFt} placeholder={isMetric ? '75' : '250'} step="1" isMetric={isMetric} iDec={0} mDec={1} />
              </div>
              <div className="fld">
                <label>Distance type</label>
                <Controller control={control} name="distanceType" render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === 'one_way' ? ' on' : ''}`} onClick={() => field.onChange(field.value === 'one_way' ? undefined : 'one_way')}>One-way</button>
                    <button type="button" className={`seg-btn${field.value === 'round_trip' ? ' on' : ''}`} onClick={() => field.onChange(field.value === 'round_trip' ? undefined : 'round_trip')}>Round-trip</button>
                  </div>
                )} />
              </div>
            </div>
            )}

            {thruMode === 'flows' && (
            <div className="fld span-4" style={{ marginTop: 18 }}>
              <label>Material flows</label>
              {flowFields.length > 0 && (
                <div className="step1-flows">
                  {flowFields.map((f, i) => (
                    <div className="step1-flow-row" key={f.id}>
                      <div className="fld"><label>Origin</label><input type="text" placeholder="Dock A" {...register(`flows.${i}.origin`)} /></div>
                      <div className="fld"><label>Destination</label><input type="text" placeholder="Storage 1" {...register(`flows.${i}.destination`)} /></div>
                      <div className="fld"><label>Distance (ft)</label>
                        <div className="input-with-unit">
                          <input type="number" min="0" inputMode="numeric" className="mono" placeholder="200" {...register(`flows.${i}.distanceFt`, { setValueAs: v => (v === '' || v == null ? 0 : Number(v)) })} />
                          <div className="unit">ft</div>
                        </div>
                      </div>
                      <div className="fld"><label>Throughput</label>
                        <div className="input-with-unit">
                          <input type="number" min="0" inputMode="numeric" className="mono" placeholder="60" {...register(`flows.${i}.thruPerHr`, { setValueAs: v => (v === '' || v == null ? 0 : Number(v)) })} />
                          <div className="unit">/hr</div>
                        </div>
                      </div>
                      <div className="fld">
                        <label>Distance type</label>
                        <Controller control={control} name={`flows.${i}.distanceType`} render={({ field }) => (
                          <div className="seg-toggle">
                            <button type="button" className={`seg-btn${field.value === 'one_way' ? ' on' : ''}`} onClick={() => field.onChange(field.value === 'one_way' ? undefined : 'one_way')}>One-way</button>
                            <button type="button" className={`seg-btn${field.value === 'round_trip' ? ' on' : ''}`} onClick={() => field.onChange(field.value === 'round_trip' ? undefined : 'round_trip')}>Round-trip</button>
                          </div>
                        )} />
                      </div>
                      <div className="step1-flow-actions">
                        <button type="button" className="tbtn-icon" aria-label="Copy material flow" title="Copy material flow" onClick={() => copyFlow(i)}>
                          <Icon name="copy" size={13} />
                        </button>
                        <button type="button" className="tbtn-icon" aria-label="Delete material flow" title="Delete material flow" onClick={() => removeFlow(i)}>
                          <Icon name="x" size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <button type="button" className="btn ghost step1-flow-add" onClick={addFlow}>+ Add material flow</button>
              <div className="help" style={{ marginTop: 8 }}>One row per origin → destination move. These are the same material flows your TAL engineer sizes in Step 3.</div>
            </div>
            )}
            <FieldGroup title="Operating schedule">
            <div className="fld-grid-3">
              <div className="fld"><label>Shifts per day</label><Choice name="shiftsPerDay" options={SHIFT_CHOICES} /></div>
              <div className="fld"><label>Hours per shift</label><input type="number" min="4" max="12" inputMode="numeric" className="mono" {...register('hoursPerShift', { setValueAs: emptyToNum })} /></div>
              <div className="fld">
                <label>Operating days</label>
                <select {...register('operatingDaysPattern', { setValueAs: emptyToUndef })} defaultValue="">
                  <option value="">Select…</option>
                  {OPERATING_DAYS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="fld"><label>Breaks per shift</label><input type="number" min="0" inputMode="numeric" className="mono" {...register('breaksPerShift', { setValueAs: emptyToNum })} /></div>
              <div className="fld"><label>Minutes per break</label><input type="number" min="0" inputMode="numeric" className="mono" {...register('breakDurationMin', { setValueAs: emptyToNum })} /></div>
            </div>
            </FieldGroup>
          </Section>


          {/* Interlocks, Software and Installation are the complexity questions: one row per question,
              question left, answer right, follow-ups indented under the answer (QRow, shared with
              the intake's Part B). */}
          <Section id="q-sec-software" title="Equipment &amp; software">
            <QRows>
              <QRow label="Equipment the vehicles must talk to or wait on" hint="Choose any">
                <Chips name="interlocks" options={INTERLOCKS} />
              </QRow>
              <QRow label={<>Connect to your warehouse system (WMS)? <FollowUpMarker /></>}><YesNo name="wmsRequired" /></QRow>
              {wmsRequired && <>
                <QRow follow label="WMS vendor" htmlFor="q-wms-vendor"><input id="q-wms-vendor" {...register('wmsVendor')} /></QRow>
                <QRow follow label="How does it connect?">
                  <select {...register('wmsInterfaceType', { setValueAs: emptyToUndef })} defaultValue="">
                    <option value="">Select…</option>
                    {WMS_INTERFACE_TYPES.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </QRow>
                <QRow follow label="REST API available?">
                  <select {...register('restApiAvailable', { setValueAs: emptyToUndef })} defaultValue="">
                    <option value="">Select…</option>
                    {REST_API_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </QRow>
                <QRow follow label="Test copy of the WMS available?"><StoredPick k="wmsTestCopy" control={control} /></QRow>
              </>}
              <QRow label={<>Track what is stored in each location? <FollowUpMarker /></>}><YesNo name="storageTrackingRequired" /></QRow>
              {values.storageTrackingRequired && (
                <QRow follow label="How many storage locations?"><StoredPick k="storageLocations" control={control} /></QRow>
              )}
              <QRow label={<>Scan loads (barcode, QR, RFID)? <FollowUpMarker /></>}><YesNo name="barcodeScanningRequired" /></QRow>
              {values.barcodeScanningRequired && (
                <QRow follow label="Tagging / scan method">
                  <select {...register('taggingScanMethod', { setValueAs: emptyToUndef })} defaultValue="">
                    <option value="">Select…</option>
                    {TAGGING_SCAN_METHODS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </QRow>
              )}
            </QRows>
          </Section>

          <Section id="q-sec-install" title="Installation">
            <QRows>
              <QRow label="Has your team run AGVs or AMRs before?"><YesNo name="hasAgvExperience" /></QRow>
              <QRow label={<>Existing, operating building? <FollowUpMarker /></>}><YesNo name="pricingAnswers.brownfield" /></QRow>
              {values.pricingAnswers?.brownfield === true && (
                <QRow follow label="During installation"><StoredPick k="productionDuringInstall" control={control} /></QRow>
              )}
              <QRow label="Installation limited to certain times?" hint="Leave blank if the install can run any time">
                <Chips name="pricingAnswers.installWindow" options={storedOptions('installWindow')} />
              </QRow>
            </QRows>
          </Section>

          {/* ── Project details (commercial / context) ── */}
          <Section id="q-sec-commercial" title="Commercial">
            <div className="fld-grid-3">
              <div className="fld">
                <label>Project stage</label>
                <select {...register('projectStage', { setValueAs: emptyToUndef })} defaultValue="">
                  <option value="">Select…</option>
                  <option value="exploring">Exploring</option>
                  <option value="budgeting">Budgeting</option>
                  <option value="approved">Approved</option>
                  <option value="committed">Committed</option>
                </select>
              </div>
              <div className="fld">
                <label>Budget status</label>
                <select {...register('budgetStatus', { setValueAs: emptyToUndef })} defaultValue="">
                  <option value="">Select…</option>
                  <option value="budgetary">Budgetary</option>
                  <option value="firm">Firm</option>
                  <option value="allocated">Allocated</option>
                </select>
              </div>
              <div className="fld span-2">
                <label>Budget range</label>
                <div className="seg-toggle">
                  {BUDGET_BANDS.map(b => {
                    const on = values.budgetMin === b.min && values.budgetMax === b.max
                    return (
                      <button key={b.label} type="button" className={`seg-btn${on ? ' on' : ''}`} onClick={() => {
                        setValue('budgetMin', on ? undefined : b.min, { shouldDirty: true })
                        setValue('budgetMax', on ? undefined : b.max, { shouldDirty: true })
                      }}>{b.label}</button>
                    )
                  })}
                </div>
                <details className="q-exact" open={values.budgetMin != null && !BUDGET_BANDS.some(b => b.min === values.budgetMin && b.max === values.budgetMax) || undefined}>
                  <summary>Enter exact figures</summary>
                  <div className="fld-budget-range">
                    <div className="fld-money">
                      <span className="fld-money-sym">$</span>
                      <ThousandsInput name="budgetMin" control={control} placeholder="500,000" className="mono" />
                    </div>
                    <span className="fld-range-sep">—</span>
                    <div className="fld-money">
                      <span className="fld-money-sym">$</span>
                      <ThousandsInput name="budgetMax" control={control} placeholder="2,000,000" className="mono" />
                    </div>
                  </div>
                </details>
              </div>
              <div className="fld"><label>Payback wanted within</label><Choice name="roiTargetYears" options={ROI_CHOICES} /></div>
              <div className="fld"><label>Decision date</label><input type="date" {...register('decisionDate')} /></div>
              <div className="fld"><label>Target go-live</label><input type="date" {...register('targetGoLiveDate')} /></div>
            </div>
            <FieldGroup title="Toyota and Raymond">
            <div className="fld-grid-2">
              <div className="fld">
                <label>Already work with a Toyota or Raymond dealer? <FollowUpMarker /></label>
                <YesNo name="toyotaRaymondPartnership" />
                {values.toyotaRaymondPartnership && (
                  <SubQuestions>
                    <div className="fld"><label>Dealership name</label><input {...register('toyotaRaymondDealer')} placeholder="Dealer name / location" /></div>
                  </SubQuestions>
                )}
              </div>
            </div>
            <div className="fld-grid-2">
              <div className="fld span-2"><label>History with TAL or Toyota</label><textarea {...register('talHistory')} placeholder="Existing fleet, prior projects, current relationship…" /></div>
            </div>
            </FieldGroup>
          </Section>

          <Section id="q-sec-notes" title="Anything else">
            <FieldGroup title="Vehicles you're interested in" hint="Optional">
            <div className="fld-grid-4">
              <div className="fld span-4">
                <Controller control={control} name="vehiclesOfInterest" render={({ field }) => (
                  <VehiclePicker value={field.value ?? []} onChange={field.onChange} />
                )} />
              </div>
              <div className="fld span-2"><label>A vehicle not listed here</label><input {...register('vehicleInMind')} placeholder="Anything specific in mind" /></div>
            </div>
            </FieldGroup>
            <div className="fld-grid-4">
              <div className="fld span-4"><label>Notes</label><textarea {...register('projectNotes')} placeholder="Anything that would help us understand the application" /></div>
            </div>
          </Section>
        </div>
      </div>

      <div className="q-actions">
        {pending && (
          <div className="flag-check" id="q-flag-check" role="alert">
            <div className="flag-check-title">
              {pending.blanks.length === 1 ? '1 flagged answer is blank' : `${pending.blanks.length} flagged answers are blank`}
            </div>
            <ul>{pending.blanks.map(b => <li key={b.label}>{b.label} <span className="flag-check-sec">· {SECTIONS.find(x => x.id === b.section)?.short}</span></li>)}</ul>
            <div className="flag-check-btns">
              <button type="button" className="btn" onClick={() => {
                const first = pending.blanks[0].section
                setPending(null)
                document.getElementById(first)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}>Go to question</button>
              <button type="button" className="btn primary" disabled={busy} onClick={() => { void pending.go() }}>Continue anyway</button>
            </div>
          </div>
        )}
        <div className="q-actions-btns">
          <button type="submit" className="btn primary q-export-btn" disabled={busy} aria-label="Export PDF">
            <Icon name="export" size={16} />
            {busy ? 'Preparing…' : 'Export PDF'}
          </button>
          <button
            type="button"
            className="btn q-send-btn"
            disabled={busy}
            aria-label="Send to TAL Engineer"
            onClick={() => handleSubmit(onSendToEngineer, onInvalid)()}
          >
            <Icon name="mail" size={16} />
            Send to TAL Engineer
          </button>
        </div>
        <div className="q-actions-status">
          {!submitted && !invalidMsg && <span className="q-actions-note">Export a PDF (with embedded project data), or send directly to your TAL applications engineer.</span>}
          {submitted && <span className="q-status q-status-ok"><Icon name="check" size={14} /> PDF downloaded — attach it to the email that just opened.</span>}
          {invalidMsg && <span className="q-status q-status-bad"><Icon name="warn" size={14} /> {invalidMsg}</span>}
        </div>
      </div>
    </form>
  )
}

export default function QuestionnaireForm() {
  // A Clear remounts the inner form (key bump) for a guaranteed-pristine state.
  const [formKey, setFormKey] = useState(0)
  return <QuestionnaireFormInner key={formKey} onRequestRemount={() => setFormKey(k => k + 1)} />
}
