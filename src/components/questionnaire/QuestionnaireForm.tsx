'use client'

import { useEffect, useMemo, useRef, useState, useCallback, type ReactNode } from 'react'
import { useForm, useFieldArray, useFormContext, useWatch, Controller, FormProvider, type Control, type Path, type SubmitHandler, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import FormSection from '@/src/components/step1/FormSection'
import { FollowUpMarker } from '@/src/components/SubQuestions'
import { QRow, QRows } from '@/src/components/QuestionList'
import Icon from '@/src/design-system/components/Icon'
import PickDropHeights from '@/src/components/PickDropHeights'
import LoadTable from '@/src/components/LoadTable'
import UnitInput from '@/src/components/UnitInput'
import { hasRackingStop, pickDropLocations } from '@/src/lib/pickDrop'
import { PALLET_ENTRY_LABELS } from '@/src/lib/palletEntry'
import VehiclePicker from './VehiclePicker'
import AddressFields from '@/src/components/AddressFields'
import QuestionnaireNav, { type QSection } from './QuestionnaireNav'
import {
  partialProjectSchema, projectSchema, type PartialProjectFormData,
} from '@/src/lib/validations/schemas'
import {
  CERTIFICATIONS, FLOOR_CONDITIONS, DUST_MOISTURE_OPTS, ASKED_SPECIALTIES,
  PROJECT_DRIVERS,
  SUBMISSION_TYPES, CHARGING_STRATEGIES, SHARED_TRAFFIC_TYPES, GUIDANCE_TYPES,
  REST_API_OPTIONS, WMS_INTERFACE_TYPES, TAGGING_SCAN_METHODS, INTERLOCKS, PLC_PROTOCOLS,
  PALLET_STACKING_TYPES, YES_NO_UNSURE_ANSWERS, VEHICLE_TYPES,
} from '@/src/lib/constants/enums'
import { EXAMPLE_ANSWERS } from '@/src/lib/questionnaire/exampleAnswers'
import { downloadQuestionnairePdf, exportQuestionnairePdf } from '@/src/lib/questionnaire/pdfQuestionnaire'
import { questionnaireJsonBlob } from '@/src/lib/questionnaire/questionnaireExport'
import { isTyping, seenOf, takeChanged, type Seen } from '@/src/lib/formPatch'
import { captureError } from '@/src/lib/notify'
import { salvageAnswers } from '@/src/lib/storage'
import { mirrorFirstLoad } from '@/src/lib/mirrorFirstLoad'
import { derivedAnswers, seedLoads } from '@/src/lib/questionnaire/derivedAnswers'
import { storedOptions, TRAFFIC_FOLLOWUPS, type StoredOption } from '@/src/lib/questionnaire/complexityOptions'
import { useQUnit, ftToM, mToFt, sqftToM2, m2ToSqft, fToC, cToF } from '@/src/lib/questionnaire/useQUnit'

const DRAFT_KEY = 'tal:questionnaire-draft'
const NOT_SAVED = 'Your answers could not be saved in this browser. Export the PDF to keep them.'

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
const OPERATING_DAYS = ['Mon–Fri', 'Mon–Sat', 'Mon–Sun', 'Custom']
const PALLET_ENTRIES = Object.entries(PALLET_ENTRY_LABELS).map(([value, label]) => ({ value, label }))
const PALLET_MATERIALS = [{ value: 'wooden', label: 'Wood' }, { value: 'plastic', label: 'Plastic' }, { value: 'metal', label: 'Metal' }, { value: 'cardboard', label: 'Cardboard' }]
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
const HOUR_CHOICES = [8, 10, 12] as const
// The specialty applications no other answer states. Outdoor and Freezer are derived; trailer work
// has its own question.
// The equipment a PLC interface waits on — the interlocks list without the PLC itself and 'None'
// (both are the PLC question's answer, derivedAnswers).
const PLC_EQUIPMENT = INTERLOCKS.filter(i => i !== 'PLC Systems' && i !== 'None')
const TRAILER_WORK = [{ value: 'Trailer loading', label: 'Loading trailers' }, { value: 'Trailer unloading', label: 'Unloading trailers' }]
const TEMPERATURES = [{ value: 'ambient', label: 'Ambient' }, { value: 'refrigerated', label: 'Refrigerated' }, { value: 'freezer', label: 'Freezer' }]
const DISTANCE_TYPES = [{ value: 'one_way', label: 'One-way' }, { value: 'round_trip', label: 'Round-trip' }]
const PROJECT_STAGES = [{ value: 'exploring', label: 'Exploring' }, { value: 'budgeting', label: 'Budgeting' }, { value: 'approved', label: 'Approved' }, { value: 'committed', label: 'Committed' }]
const BUDGET_STATUSES = [{ value: 'budgetary', label: 'Budgetary' }, { value: 'firm', label: 'Firm' }, { value: 'allocated', label: 'Allocated' }]
// Empty defaults — array fields seeded so chips/picker controllers start defined.
const EMPTY_VALUES: PartialProjectFormData = {
  projectDrivers: [], specialtyApplications: [], certifications: [], interlocks: [], vehiclesOfInterest: [], vehicleTypesOfInterest: [],
  unitLoadTypes: [], sharedTrafficTypes: [], unsureAnswers: [],
}

/** Whether anything has been answered — an empty list or blank text counts as unanswered. */
function hasAnswers(v: object): boolean {
  return Object.values(v).some(x => Array.isArray(x) ? x.length > 0
    : x && typeof x === 'object' ? hasAnswers(x) : x !== undefined && x !== null && x !== '')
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
    fields: ['projectDrivers', 'currentProcess', 'fullyBurdenedRateUsdPerYear', 'operatorsPerShift', 'hasExistingAutomation', 'existingAutomation', 'hasAgvExperience'] },
  { id: 'q-sec-loads', num: '03', short: 'What you move', tier: TIER_APP,
    fields: ['loads', 'typicalUnitType', 'otherUnitTypeDescription', 'maxLoadWeightLbs', 'loadLengthIn', 'loadWidthIn', 'loadHeightIn', 'palletEntryType', 'bottomBoardsBlock', 'palletMaterial'] },
  { id: "q-sec-handling", num: "04", short: "How it's moved", tier: TIER_APP,
    fields: ['transferType', 'pickContext', 'pickHeightFt', 'dropContext', 'dropHeightFt', 'extraTransfers', 'cartsPerTrain', 'trainWeightLbs', 'cartLengthIn', 'cartWidthIn', 'cartClearHeightIn', 'cartClearWidthIn', 'palletStacking', 'palletStackingType', 'palletStackCount', 'productHeightVaries', 'pricingAnswers.pickDropStyles', 'stretchWrapOverPockets', 'pricingAnswers.loadChecks', 'chargingStrategyPreference', 'specialtyApplications', 'trailerWork', 'guidanceType'] },
  { id: 'q-sec-throughput', num: '05', short: 'Volume & schedule', tier: TIER_APP,
    fields: ['requiredThroughputPerHour', 'peakThroughputPerHour', 'avgDistanceFt', 'distanceType', 'pickDropLocationCount', 'flows', 'shiftsPerDay', 'hoursPerShift', 'operatingDaysPattern', 'operatingDaysCustom', 'breaksPerShift', 'breakDurationMin'] },
  { id: 'q-sec-site', num: '06', short: 'Site', tier: TIER_APP,
    fields: ['driveAisleWidthFt', 'rackingAisleWidthFt', 'floorCondition', 'outdoorRequired', 'dustMoisture', 'sharedTrafficTypes', 'rampRequired', 'maxRampGrade', 'rampDistanceFt', 'temperatureEnvironment', 'tempMinF', 'tempMaxF', 'facilitySizeSqFt', 'dockDoors', 'networkReady', 'siteWalkthroughAvailable', 'cadAvailable', 'cadNotes', 'certifications', 'hazardZoneClassification'] },
  { id: 'q-sec-software', num: '07', short: 'Equipment & software', tier: TIER_APP,
    fields: ['plcRequired', 'plcProtocols', 'interlocks', 'barcodeScanningRequired', 'wmsRequired', 'wmsVendor', 'wmsInterfaceType', 'taggingScanMethod', 'restApiAvailable', 'storageTrackingRequired', 'pricingAnswers.wmsTestCopy', 'pricingAnswers.storageLocations'] },
  // Installation (2026-12-15): the complexity questions about the install itself — every one scores
  // Professional services on Pricing (spec: Customer Questionnaire, *Complexity questions*).
  { id: 'q-sec-install', num: '08', short: 'Installation', tier: TIER_APP,
    fields: ['pricingAnswers.brownfield', 'pricingAnswers.productionDuringInstall', 'pricingAnswers.installWindow'] },
  { id: 'q-sec-commercial', num: '09', short: 'Commercial', tier: TIER_DETAILS,
    fields: ['projectStage', 'budgetStatus', 'budgetMin', 'budgetMax', 'roiTargetYears', 'decisionDate', 'targetGoLiveDate', 'toyotaRaymondPartnership', 'toyotaRaymondDealer', 'talHistory'] },
  { id: 'q-sec-notes', num: '10', short: 'Anything else', tier: TIER_DETAILS,
    fields: ['vehicleTypesOfInterest', 'specificVehicleInterest', 'vehiclesOfInterest', 'vehicleInMind', 'projectNotes'] },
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

// The answer controls below live outside the form component: defined inside it, each keystroke would rebuild them and
// the box being typed in would lose its place.

// Reusable chip multiselect (matches Step 1's .cert-grid / .chk).
// Options are plain strings, or value/label pairs (a stored complexity answer); an emptied stored
// answer goes back to unanswered.
// `fixed` options are held by another answer (the pick-off / drop-off): ticked and locked, not stored here.
// `extra`: more chips in the same row that store elsewhere (the trailer chip on specialty applications).
function Chips({ name, options, fixed = [], extra }: { name: 'projectDrivers' | 'specialtyApplications' | 'certifications' | 'interlocks' | 'sharedTrafficTypes' | 'dustMoisture' | 'plcProtocols' | 'operatingDaysCustom' | 'vehicleTypesOfInterest' | `pricingAnswers.${string}`; options: readonly (string | StoredOption)[]; fixed?: readonly (string | null | undefined)[]; extra?: ReactNode }) {
  const { control } = useFormContext<PartialProjectFormData>()
  return (
  <Controller control={control} name={name} render={({ field }) => {
    const cur = Array.isArray(field.value) ? field.value as string[] : []
    return (
      <div className="cert-grid">
        {options.map(o => {
          const { value, label } = typeof o === 'string' ? { value: o, label: o } : o
          const locked = fixed.includes(value)
          const on = locked || cur.includes(value)
          // Stored in the options' order (Mon → Sun), whatever order they are clicked in.
          const onChange = () => { const set = toggle(cur, value); const next = [...options.map(o => typeof o === 'string' ? o : o.value).filter(v => set.includes(v)), ...set.filter(v => !options.some(o => (typeof o === 'string' ? o : o.value) === v))]; field.onChange(next.length || !name.startsWith('pricingAnswers.') ? next : undefined) }
          return (
            <label key={value} className={`chk${on ? ' on' : ''}${locked ? ' is-fixed' : ''}`}>
              <input type="checkbox" checked={on} disabled={locked} onChange={onChange} />
              <span className="box">{on && <Icon name="check" size={10} />}</span>
              <span>{label}</span>
            </label>
          )
        })}
        {extra}
      </div>
    )
  }} />
  )
}

// A short pick-one list as segmented buttons. Clicking the chosen one clears it.
function Seg({ name, options }: { name: Path<PartialProjectFormData>; options: readonly { value: string; label: string }[] }) {
  const { control } = useFormContext<PartialProjectFormData>()
  return (
  <Controller control={control} name={name} render={({ field }) => (
    <div className="seg-toggle">
      {options.map(o => (
        <button key={o.value} type="button" className={`seg-btn${field.value === o.value ? ' on' : ''}`} onClick={() => field.onChange(field.value === o.value ? undefined : o.value)}>{o.label}</button>
      ))}
    </div>
  )} />
  )
}

// A row of number buttons (shifts, ROI years). `orMore` lights the last one for any larger
// stored value. Clicking the chosen one clears it.
function Choice({ name, options }: { name: Path<PartialProjectFormData>; options: readonly { value: number; label: string; orMore?: boolean }[] }) {
  const { control } = useFormContext<PartialProjectFormData>()
  return (
  <Controller control={control} name={name} render={({ field }) => (
    <div className="seg-toggle">
      {options.map(o => {
        const on = typeof field.value === 'number' && (o.orMore ? field.value >= o.value : field.value === o.value)
        return <button key={o.label} type="button" className={`seg-btn${on ? ' on' : ''}`} onClick={() => field.onChange(on ? undefined : o.value)}>{o.label}</button>
      })}
    </div>
  )} />
  )
}

// No · Yes · Not sure. "Not sure" leaves the answer blank and lists the question in
// `unsureAnswers`, so the engineer knows to ask on the site visit. Clicking a chosen one clears it.
function YesNo({ name }: { name: Path<PartialProjectFormData> }) {
  const { control, getValues, setValue } = useFormContext<PartialProjectFormData>()
  const unsureAnswers = useWatch({ control, name: 'unsureAnswers' })
  return (
  <Controller control={control} name={name} render={({ field }) => {
    const unsure = (unsureAnswers ?? []).includes(name)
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
}

// 8 · 10 · 12 hours, or Custom — a number box, on whenever the stored value is another figure.
function HoursPick() {
  const { control } = useFormContext<PartialProjectFormData>()
  const [hoursCustom, setHoursCustom] = useState(false)
  return (
  <Controller control={control} name="hoursPerShift" render={({ field }) => {
    const v = field.value
    const custom = hoursCustom || (typeof v === 'number' && !(HOUR_CHOICES as readonly number[]).includes(v))
    return (
      <div className="pd-loc">
        <div className="seg-toggle">
          {HOUR_CHOICES.map(h => (
            <button key={h} type="button" className={`seg-btn${!custom && v === h ? ' on' : ''}`} onClick={() => { setHoursCustom(false); field.onChange(v === h && !custom ? undefined : h) }}>{h} h</button>
          ))}
          <button type="button" className={`seg-btn${custom ? ' on' : ''}`} onClick={() => { setHoursCustom(!custom); if (custom) field.onChange(undefined) }}>Custom</button>
        </div>
        {custom && (
          <div className="input-with-unit pd-height">
            <input type="number" min="4" max="12" step="0.5" inputMode="decimal" className="mono" aria-label="Hours per shift"
              value={v ?? ''} onChange={(e) => field.onChange(emptyToNum(e.target.value))} />
            <div className="unit">h</div>
          </div>
        )}
      </div>
    )
  }} />
  )
}

function QuestionnaireFormInner({ onRequestRemount }: { onRequestRemount: () => void }) {
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [invalidMsg, setInvalidMsg] = useState<string | null>(null)
  const [pending, setPending] = useState<{ blanks: FlaggedBlank[]; go: () => Promise<void> } | null>(null)
  // Volume can be given as overall averages OR per-flow detail — they're redundant, so pick one.
  const [thruMode, setThruMode] = useState<'avg' | 'flows'>('avg')
  const { unit, setUnit, isMetric } = useQUnit()
  const form = useForm<PartialProjectFormData>({
    resolver: zodResolver(partialProjectSchema) as Resolver<PartialProjectFormData>,
    defaultValues: EMPTY_VALUES,
  })
  const { register, handleSubmit, control, reset, watch, setValue, getValues } = form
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

  // The draft lives under its own key (never the app's tal:projects). It is read back on opening and whenever another
  // window saves it; a bad value is left out, never the whole draft.
  const draft = useRef<{ raw: string | null; seen: Seen }>({ raw: null, seen: {} })
  useEffect(() => {
    const load = () => {
      let raw: string | null = null
      try {
        raw = localStorage.getItem(DRAFT_KEY)
        if (raw === draft.current.raw) return
        if (!raw) { onRequestRemount(); return }   // cleared in another window
        const saved = salvageAnswers(JSON.parse(raw))
        const next = { ...EMPTY_VALUES, ...saved, loads: seedLoads(saved) }
        draft.current = { raw, seen: seenOf(next) }
        reset(next)
        if ((saved.flows?.length ?? 0) > 0) setThruMode('flows')
      } catch { draft.current.raw = raw }   // unreadable: start blank, and the next change saves over it
    }
    load()
    const catchUp = () => { if (!isTyping()) load() }
    window.addEventListener('storage', catchUp)
    window.addEventListener('focus', catchUp)
    return () => { window.removeEventListener('storage', catchUp); window.removeEventListener('focus', catchUp) }
  }, [reset, onRequestRemount])

  // Autosave: only what changed here, on top of what another window may have saved meanwhile.
  // Also clears the "exported" status so re-edits don't show a stale success message.
  useEffect(() => {
    const sub = watch((values) => {
      const changed = takeChanged(values, draft.current.seen)
      if (Object.keys(changed).length === 0) return
      try {
        const raw = localStorage.getItem(DRAFT_KEY)
        const next = JSON.stringify(raw === draft.current.raw || !raw ? values : { ...JSON.parse(raw), ...changed })
        localStorage.setItem(DRAFT_KEY, next)
        if (raw === draft.current.raw) draft.current.raw = next
        setInvalidMsg(m => (m === NOT_SAVED ? null : m))
      } catch { setInvalidMsg(NOT_SAVED) }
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
  const loadRows = values.loads ?? []
  const loadTypes = new Set(loadRows.map(l => l.unitType))
  const hasPallet = loadTypes.has('Standard Pallet')
  const stackLabel = loadTypes.size === 1 && hasPallet ? 'pallets' : 'loads'
  const { picks, drops } = pickDropLocations(values)
  const usesRacking = hasRackingStop(values)
  const submissionType = values.submissionType
  const isVNA = (values.specialtyApplications ?? []).includes('VNA')
  const trailerStop = picks.includes('Trailer') || drops.includes('Trailer')
  const trailerOn = values.trailerWork === true || trailerStop
  const budgetDetailOpen = values.budgetStatus != null || (values.budgetMin != null && !BUDGET_BANDS.some(b => b.min === values.budgetMin && b.max === values.budgetMax))
  const hasExistingAutomation = values.hasExistingAutomation === true
  const trafficFollowUps = TRAFFIC_FOLLOWUPS.filter(t => (values.sharedTrafficTypes ?? []).includes(t.type))

  // Answers asked once and filled in elsewhere (derivedAnswers): specialty applications, outdoor
  // exposure, AGV experience, the dealer relationship, the pick/drop point count, the load types.
  const derivedKey = JSON.stringify([values.pickContext, values.dropContext, values.extraTransfers, values.outdoorRequired, values.temperatureEnvironment,
    values.specialtyApplications, values.dustMoisture, values.hasExistingAutomation, values.hasAgvExperience, values.submissionType,
    values.dealershipName, values.toyotaRaymondPartnership, values.toyotaRaymondDealer, values.flows, values.loads, values.unitLoadTypes, values.pickDropLocationCount,
    values.vehiclesOfInterest, values.vehicleInMind, values.specificVehicleInterest, values.trailerWork,
    values.interlocks, values.plcRequired, values.stretchWrapOverPockets, values.pricingAnswers?.loadChecks])
  useEffect(() => {
    for (const [k, v] of Object.entries(derivedAnswers(getValues()))) setValue(k as keyof PartialProjectFormData, v as never)
  }, [derivedKey, getValues, setValue])

  // The first load mirrors into the singular load fields older readers use (as on the intake).
  const loadsKey = JSON.stringify(values.loads ?? [])
  useEffect(() => {
    const m = mirrorFirstLoad({ loads: getValues('loads') })
    for (const k of ['typicalUnitType', 'loadLengthIn', 'loadWidthIn', 'loadHeightIn', 'maxLoadWeightLbs'] as const) {
      if (getValues(k) !== m[k]) setValue(k, m[k] ?? undefined)
    }
  }, [loadsKey, getValues, setValue])

  const exportPdf = useCallback(async (v: PartialProjectFormData) => {
    setBusy(true)
    try {
      await downloadQuestionnairePdf(v, unit)  // PDF has JSON embedded as attachment
      setSubmitted(true)
    } catch (err) {
      captureError('questionnaire:pdf', err)
      setInvalidMsg('The PDF could not be made. Your answers are kept: try again, or use Save answers (.json) at the top.')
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
    } catch (err) {
      captureError('questionnaire:pdf', err)
      setInvalidMsg('The PDF could not be made. Your answers are kept: try again, or use Save answers (.json) at the top.')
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
    const onExample = () => {
      if (hasAnswers(getValues()) && !window.confirm('Replace your answers with the example?')) return
      reset({ ...EMPTY_VALUES, ...EXAMPLE_ANSWERS })
      setThruMode('flows')
    }
    window.addEventListener('tal:q-export', onExport)
    window.addEventListener('tal:q-export-json', onExportJson)
    window.addEventListener('tal:q-clear', onClear)
    window.addEventListener('tal:q-example', onExample)
    return () => {
      window.removeEventListener('tal:q-export', onExport)
      window.removeEventListener('tal:q-export-json', onExportJson)
      window.removeEventListener('tal:q-clear', onClear)
      window.removeEventListener('tal:q-example', onExample)
    }
  }, [handleSubmit, onSubmit, onInvalid, clearAll, getValues, reset])

  return (
    <FormProvider {...form}>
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
          {/* Every section asks one question per row: the question left, its answer right, follow-ups
              indented under the answer that reveals them (QRow, shared with the intake's Part B). */}
          <Section id="q-sec-general" title="General info">
            <FieldGroup title="About you" hint="Who TAL should get back to">
              <QRows>
                <QRow label={<>How are you submitting? <Flag /></>}>
                  <Controller control={control} name="submissionType" render={({ field }) => (
                    <div className="seg-toggle">
                      {SUBMISSION_TYPES.map(o => (
                        <button key={o.value} type="button" className={`seg-btn${field.value === o.value ? ' on' : ''}`} onClick={() => field.onChange(field.value === o.value ? undefined : o.value)}>{o.label}</button>
                      ))}
                    </div>
                  )} />
                </QRow>
                {submissionType === 'dealer' && <>
                  <QRow follow label="Dealership name" htmlFor="q-dealership"><input id="q-dealership" {...register('dealershipName')} /></QRow>
                  <QRow follow label="Dealer rep" htmlFor="q-dealer-rep"><input id="q-dealer-rep" {...register('dealerRep')} /></QRow>
                </>}
                {submissionType === 'partner' && <>
                  <QRow follow label="Partner company" htmlFor="q-partner"><input id="q-partner" autoComplete="organization" {...register('partnerCompanyName')} /></QRow>
                  <QRow follow label="Partner contact" htmlFor="q-partner-rep"><input id="q-partner-rep" {...register('partnerRepContact')} /></QRow>
                </>}
                <QRow label="Full name" htmlFor="q-name"><input id="q-name" autoComplete="name" {...register('customerContactName')} /></QRow>
                <QRow label="Job title" htmlFor="q-title"><input id="q-title" autoComplete="organization-title" {...register('customerContactRole')} placeholder="e.g. Operations manager" /></QRow>
                <QRow label="Email" htmlFor="q-email">
                  <div className={`input-check${looksLikeEmail(values.customerContactEmail) ? ' is-ok' : ''}`}>
                    <input id="q-email" type="email" inputMode="email" autoComplete="email" placeholder="name@company.com" {...register('customerContactEmail')} />
                  </div>
                </QRow>
                <QRow label="Phone" htmlFor="q-phone">
                  <input id="q-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(555) 555-0123"
                    {...register('customerContactPhone', { onBlur: e => setValue('customerContactPhone', formatPhone(e.target.value)) })} />
                </QRow>
              </QRows>
            </FieldGroup>

            <FieldGroup title="Facility" hint="Where the vehicles will run">
              <QRows>
                <QRow label="Company" htmlFor="q-company"><input id="q-company" autoComplete="organization" {...register('customerName')} /></QRow>
                <QRow label="Address"><AddressFields control={control} /></QRow>
              </QRows>
            </FieldGroup>

            <FieldGroup title="The opportunity" hint="Optional — helps TAL plan the follow-up">
              <QRows>
                <QRow label="Project name" htmlFor="q-project"><input id="q-project" {...register('projectName')} placeholder="e.g. Distribution center phase 2" /></QRow>
                <QRow label="TAL contact" htmlFor="q-tal"><input id="q-tal" {...register('talRepName')} placeholder="Name, if you have one" /></QRow>
                {submissionType === 'internal' && <>
                  <QRow label="Lead or opportunity?">
                    <Controller control={control} name="opportunityType" render={({ field }) => (
                      <div className="seg-toggle">
                        <button type="button" className={`seg-btn${field.value === 'lead' ? ' on' : ''}`} onClick={() => field.onChange(field.value === 'lead' ? undefined : 'lead')}>Lead</button>
                        <button type="button" className={`seg-btn${field.value === 'opp' ? ' on' : ''}`} onClick={() => field.onChange(field.value === 'opp' ? undefined : 'opp')}>Opportunity</button>
                      </div>
                    )} />
                  </QRow>
                  <QRow label="Lead / opportunity number" htmlFor="q-opp"><input id="q-opp" className="mono" {...register('opportunityNumber')} placeholder="e.g. OPP-12345" /></QRow>
                </>}
                <QRow label={<>Is there an RFQ? <FollowUpMarker /></>}><YesNo name="isRfq" /></QRow>
                {isRfq && <>
                  <QRow follow label="RFQ number" htmlFor="q-rfq"><input id="q-rfq" className="mono" {...register('rfqNumber')} /></QRow>
                  <QRow follow label="RFQ due date" htmlFor="q-rfq-due"><input id="q-rfq-due" type="date" {...register('rfqDueDate')} /></QRow>
                </>}
              </QRows>
            </FieldGroup>
          </Section>

          <Section id="q-sec-why" title="Why & how it's done today">
            <QRows>
              <QRow label="Why are you automating?" hint="Choose any"><Chips name="projectDrivers" options={PROJECT_DRIVERS} /></QRow>
              <QRow label="How is this done today?" htmlFor="q-today"><textarea id="q-today" {...register('currentProcess')} placeholder="Manual forklifts, hand carts, …" /></QRow>
              <QRow label="Yearly cost per operator, all-in" hint="Wages plus benefits and overhead">
                <div className="fld-money">
                  <span className="fld-money-sym">$</span>
                  <ThousandsInput name="fullyBurdenedRateUsdPerYear" control={control} placeholder="65,000" className="mono" />
                </div>
              </QRow>
              {/* The operators the fleet would free up — the ROI reads this (operatorsPerShift × shifts). */}
              <QRow label="Operators per shift doing this work" htmlFor="q-ops"><input id="q-ops" type="number" min="0" inputMode="numeric" className="mono" {...register('operatorsPerShift', { setValueAs: emptyToNum })} /></QRow>
              <QRow label={<>Any driverless vehicles (AGVs / AMRs) on site today? <FollowUpMarker /></>}><YesNo name="hasExistingAutomation" /></QRow>
              {hasExistingAutomation && (
                <QRow follow label="Which brand, and how many?" htmlFor="q-existing"><input id="q-existing" {...register('existingAutomation')} placeholder="e.g. 3 tuggers, Brand X" /></QRow>
              )}
              {/* Yes above already answers this (derivedAnswers), so it is asked only after a No. */}
              {values.hasExistingAutomation === false && (
                <QRow follow label="Has your team run AGVs or AMRs before?"><YesNo name="hasAgvExperience" /></QRow>
              )}
            </QRows>
          </Section>

          {/* ── Your application ── */}
          <Section id="q-sec-loads" title="What you're moving">
            {/* Stored as the intake's `loads`; the types list (unitLoadTypes) is derived from the rows. */}
            <LoadTable control={control} isMetric={isMetric} />
            {hasPallet && (
              <QRows>
                <QRow label="Pallet entry" hint="Stringer: forks from the ends only. Block: from all four sides.">
                  <Seg name="palletEntryType" options={PALLET_ENTRIES} />
                </QRow>
                <QRow label="Boards across the bottom?" hint="Running across where the forks go in">
                  <Seg name="bottomBoardsBlock" options={YES_NO_UNSURE_ANSWERS} />
                </QRow>
                <QRow label="Pallet material"><Seg name="palletMaterial" options={PALLET_MATERIALS} /></QRow>
              </QRows>
            )}
          </Section>

          <Section id="q-sec-handling" title="How it's moved">
            <QRows>
              {/* Shared with the intake — transfer type, then pick-off and drop-off, each with its
                  height on the same line once a location is chosen. */}
              <PickDropHeights control={control} isMetric={isMetric} rows />
              <QRow label={<>Must the vehicle stack or unstack {stackLabel}? <FollowUpMarker /></>}>
                <Controller control={control} name="palletStacking" render={({ field }) => (
                  <div className="seg-toggle">
                    {YES_NO_UNSURE_ANSWERS.map(o => (
                      <button key={o.value} type="button" className={`seg-btn${field.value === o.value ? ' on' : ''}`}
                        onClick={() => {
                          const next = field.value === o.value ? undefined : o.value
                          field.onChange(next)
                          if (next !== 'yes') { setValue('palletStackingType', undefined); setValue('palletStackCount', undefined) }
                        }}>{o.label}</button>
                    ))}
                  </div>
                )} />
              </QRow>
              {values.palletStacking === 'yes' && <>
                <QRow follow label="Stacking type"><Seg name="palletStackingType" options={PALLET_STACKING_TYPES} /></QRow>
                <QRow follow label="How many high?" htmlFor="q-stack-count">
                  <input id="q-stack-count" type="number" min="2" max="20" step="1" inputMode="numeric" className="mono" placeholder="2" {...register('palletStackCount', { setValueAs: emptyToNum })} />
                </QRow>
              </>}
              <QRow label="Does product height vary?" hint="From one load to the next"><YesNo name="productHeightVaries" /></QRow>
              <QRow label="Any other stop types along the routes?" hint="Your pick-off and drop-off are already ticked">
                <Chips name="pricingAnswers.pickDropStyles" options={storedOptions('pickDropStyles')} fixed={[...picks, ...drops]} />
              </QRow>
              {/* The 'wrap' load check on Pricing (derivedAnswers); the other load checks are configured there. */}
              <QRow label="Stretch wrap over pockets?" hint="Film across the fork pockets"><YesNo name="stretchWrapOverPockets" /></QRow>
              {/* Outdoor and freezer work are read from the answers that state them (derivedAnswers). */}
              {/* Trailer work is its own answer (trailerWork); a Trailer pick-off / drop-off answers it and locks
                  its direction (derivedAnswers). Unticking stores No, which clears the directions. */}
              <QRow label={<>Specialty applications <FollowUpMarker /></>} hint="Choose any that apply">
                <Chips name="specialtyApplications" options={ASKED_SPECIALTIES} extra={
                  <label className={`chk${trailerOn ? ' on' : ''}${trailerStop ? ' is-fixed' : ''}`}>
                    <input type="checkbox" checked={trailerOn} disabled={trailerStop} onChange={() => setValue('trailerWork', !trailerOn, { shouldDirty: true })} />
                    <span className="box">{trailerOn && <Icon name="check" size={10} />}</span>
                    <span>Trailer loading or unloading</span>
                  </label>
                } />
              </QRow>
              {isVNA && (
                <QRow follow label="How are trucks guided in the narrow aisles?"><Seg name="guidanceType" options={GUIDANCE_TYPES} /></QRow>
              )}
              {trailerOn && (
                <QRow follow label="Trailer work" hint="Choose any">
                  <Chips name="specialtyApplications" options={TRAILER_WORK}
                    fixed={[drops.includes('Trailer') ? 'Trailer loading' : null, picks.includes('Trailer') ? 'Trailer unloading' : null]} />
                </QRow>
              )}
              <QRow label="How should the vehicles charge?"><Seg name="chargingStrategyPreference" options={CHARGING_STRATEGIES} /></QRow>
            </QRows>
          </Section>

          <Section id="q-sec-throughput" title="Volume &amp; schedule">
            <QRows>
              <QRow label="How would you like to describe volume?" hint="Whichever is easier">
                <div className="seg-toggle">
                  <button type="button" className={`seg-btn${thruMode === 'avg' ? ' on' : ''}`} onClick={() => setThruMode('avg')}>Overall averages</button>
                  <button type="button" className={`seg-btn${thruMode === 'flows' ? ' on' : ''}`} onClick={() => setThruMode('flows')}>Each move (from → to)</button>
                </div>
              </QRow>
              {thruMode === 'avg' && <>
                <QRow label="Average throughput" hint="Typical loads moved per hour">
                  <div className="input-with-unit">
                    <input type="number" min="0" inputMode="numeric" className="mono" placeholder="60" aria-label="Average throughput" {...register('requiredThroughputPerHour', { setValueAs: emptyToNum })} />
                    <div className="unit">/hr</div>
                  </div>
                </QRow>
                <QRow label="Peak throughput" hint="The busiest hour">
                  <div className="input-with-unit">
                    <input type="number" min="0" inputMode="numeric" className="mono" placeholder="90" aria-label="Peak throughput" {...register('peakThroughputPerHour', { setValueAs: emptyToNum })} />
                    <div className="unit">/hr</div>
                  </div>
                </QRow>
                <QRow label="Average distance per move"><UnitInput ariaLabel="Average distance" name="avgDistanceFt" control={control} imperialUnit="ft" metricUnit="m" toDisplay={ftToM} toStorage={mToFt} placeholder={isMetric ? '75' : '250'} step="1" isMetric={isMetric} iDec={0} mDec={1} /></QRow>
                {values.avgDistanceFt != null && <QRow follow label="Is that one-way or round-trip?"><Seg name="distanceType" options={DISTANCE_TYPES} /></QRow>}
                {/* Listing each move counts the points itself (derivedAnswers); with averages, ask it. */}
                <QRow label="Pick-up and drop-off points" htmlFor="q-pd-points" hint="How many places the vehicles pick up from or drop off at">
                  <input id="q-pd-points" type="number" min="0" inputMode="numeric" className="mono" placeholder="12" {...register('pickDropLocationCount', { setValueAs: emptyToNum })} />
                </QRow>
              </>}
            </QRows>

            {thruMode === 'flows' && (
            <div className="q-flows">
              {flowFields.length > 0 && (
                <div className="step1-flows">
                  {flowFields.map((f, i) => (
                    <div className="step1-flow-row" key={f.id}>
                      <div className="fld"><label>From</label><input type="text" placeholder="Dock A" {...register(`flows.${i}.origin`)} /></div>
                      <div className="fld"><label>To</label><input type="text" placeholder="Storage 1" {...register(`flows.${i}.destination`)} /></div>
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
                        <Seg name={`flows.${i}.distanceType`} options={DISTANCE_TYPES} />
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
              <button type="button" className="btn ghost step1-flow-add" onClick={addFlow}>+ Add a move</button>
            </div>
            )}
            <FieldGroup title="Operating schedule">
              <QRows>
                <QRow label="Shifts per day"><Choice name="shiftsPerDay" options={SHIFT_CHOICES} /></QRow>
                <QRow label="Hours per shift"><HoursPick /></QRow>
                <QRow label={<>Operating days <FollowUpMarker /></>}><Seg name="operatingDaysPattern" options={OPERATING_DAYS.map(d => ({ value: d, label: d }))} /></QRow>
                {values.operatingDaysPattern === 'Custom' && (
                  <QRow follow label="Which days?" hint="Choose any"><Chips name="operatingDaysCustom" options={WEEKDAYS} /></QRow>
                )}
                <QRow label="Breaks per shift" htmlFor="q-breaks"><input id="q-breaks" type="number" min="0" inputMode="numeric" className="mono" {...register('breaksPerShift', { setValueAs: emptyToNum })} /></QRow>
                <QRow label="Minutes per break" htmlFor="q-break-min"><input id="q-break-min" type="number" min="0" inputMode="numeric" className="mono" {...register('breakDurationMin', { setValueAs: emptyToNum })} /></QRow>
              </QRows>
            </FieldGroup>
          </Section>

          <Section id="q-sec-site" title="Site">
            <QRows>
              <QRow label="Facility size"><UnitInput ariaLabel="Facility size" name="facilitySizeSqFt" control={control} imperialUnit="sq ft" metricUnit="m²" toDisplay={sqftToM2} toStorage={m2ToSqft} placeholder={isMetric ? '4,650' : '50,000'} step="1" isMetric={isMetric} iDec={0} mDec={0} commas /></QRow>
              <QRow label="Dock doors" htmlFor="q-docks"><input id="q-docks" type="number" inputMode="numeric" className="mono" {...register('dockDoors', { setValueAs: emptyToNum })} /></QRow>
              <QRow label="Drive aisle width" hint="Narrowest aisle the vehicle only travels through"><UnitInput ariaLabel="Drive aisle width" name="driveAisleWidthFt" control={control} imperialUnit="ft" metricUnit="m" toDisplay={ftToM} toStorage={mToFt} placeholder={isMetric ? '2.4' : '8'} isMetric={isMetric} iDec={1} mDec={2} /></QRow>
              {/* Asked only while a pick or drop location is racking — derived, not asked. */}
              {usesRacking && (
                <QRow label="Rack aisle width" hint="Between rack faces, where it turns to pick or place">
                  <UnitInput ariaLabel="Rack aisle width" name="rackingAisleWidthFt" control={control} imperialUnit="ft" metricUnit="m" toDisplay={ftToM} toStorage={mToFt} placeholder={isMetric ? '3.7' : '12'} isMetric={isMetric} iDec={1} mDec={2} />
                </QRow>
              )}
              <QRow label="Floor condition"><Seg name="floorCondition" options={FLOOR_CONDITIONS.map(c => ({ value: c, label: c }))} /></QRow>
              <QRow label="Indoor or outdoor?">
                <Controller control={control} name="outdoorRequired" render={({ field }) => (
                  <div className="seg-toggle">
                    <button type="button" className={`seg-btn${field.value === false ? ' on' : ''}`} onClick={() => field.onChange(field.value === false ? undefined : false)}>Indoor</button>
                    <button type="button" className={`seg-btn${field.value === true ? ' on' : ''}`} onClick={() => field.onChange(field.value === true ? undefined : true)}>Outdoor</button>
                  </div>
                )} />
              </QRow>
              <QRow label="Temperature"><Seg name="temperatureEnvironment" options={TEMPERATURES} /></QRow>
              <QRow label="Coldest temperature"><UnitInput ariaLabel="Coldest temperature" name="tempMinF" control={control} imperialUnit="°F" metricUnit="°C" toDisplay={fToC} toStorage={cToF} placeholder={isMetric ? '2' : '35'} step="1" isMetric={isMetric} iDec={0} mDec={1} /></QRow>
              <QRow label="Warmest temperature"><UnitInput ariaLabel="Warmest temperature" name="tempMaxF" control={control} imperialUnit="°F" metricUnit="°C" toDisplay={fToC} toStorage={cToF} placeholder={isMetric ? '38' : '100'} step="1" isMetric={isMetric} iDec={0} mDec={1} /></QRow>
              <QRow label="Dust, wash-down or humidity?" hint="Choose any"><Chips name="dustMoisture" options={DUST_MOISTURE_OPTS} /></QRow>
              <QRow label={<>Who else uses the routes? {trafficFollowUps.length > 0 && <FollowUpMarker />}</>} hint="Choose any">
                <Chips name="sharedTrafficTypes" options={SHARED_TRAFFIC_TYPES} />
              </QRow>
              {trafficFollowUps.map(t => <QRow key={t.key} follow label={t.label}><StoredPick k={t.key} control={control} /></QRow>)}
              <QRow label={<>Any ramps or slopes on the routes? <FollowUpMarker /></>}><YesNo name="rampRequired" /></QRow>
              {values.rampRequired && <>
                <QRow follow label="Steepest slope">
                  <div className="input-with-unit">
                    <input type="number" step="0.1" min="0" inputMode="decimal" className="mono" aria-label="Steepest slope" {...register('maxRampGrade', { setValueAs: emptyToNum })} />
                    <div className="unit">%</div>
                  </div>
                </QRow>
                <QRow follow label="Longest ramp"><UnitInput ariaLabel="Longest ramp" name="rampDistanceFt" control={control} imperialUnit="ft" metricUnit="m" toDisplay={ftToM} toStorage={mToFt} placeholder={isMetric ? '3' : '10'} isMetric={isMetric} iDec={1} mDec={2} /></QRow>
              </>}
              <QRow label="Wi-Fi along the vehicle routes?"><YesNo name="networkReady" /></QRow>
              <QRow label="Can TAL walk the site?"><YesNo name="siteWalkthroughAvailable" /></QRow>
              <QRow label={<>CAD drawings available? <FollowUpMarker /></>}><YesNo name="cadAvailable" /></QRow>
              {cadAvailable && <QRow follow label="CAD notes" htmlFor="q-cad"><input id="q-cad" {...register('cadNotes')} placeholder="Format, what's included…" /></QRow>}
              <QRow label="Required certifications" hint="Choose any"><Chips name="certifications" options={CERTIFICATIONS} /></QRow>
              {showHazardZone && (
                <QRow follow label={<>Hazard zone classification <Flag /></>} hint="Needed for ATEX / IECEx sites" htmlFor="q-hazard">
                  <input id="q-hazard" {...register('hazardZoneClassification')} placeholder="e.g. Zone 1 / Class I Div 1" />
                </QRow>
              )}
            </QRows>
          </Section>

          <Section id="q-sec-software" title="Equipment &amp; software">
            <QRows>
              <QRow label={<>PLC communication needed? <FollowUpMarker /></>}><YesNo name="plcRequired" /></QRow>
              {values.plcRequired === true && <>
                <QRow follow label="Which protocol?" hint="Choose any"><Chips name="plcProtocols" options={PLC_PROTOCOLS} /></QRow>
                <QRow follow label="Equipment the vehicles wait on" hint="Choose any"><Chips name="interlocks" options={PLC_EQUIPMENT} /></QRow>
              </>}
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
              <QRow label={<>Existing, operating building? <FollowUpMarker /></>}><YesNo name="pricingAnswers.brownfield" /></QRow>
              {values.pricingAnswers?.brownfield === true && (
                <QRow follow label="During installation"><StoredPick k="productionDuringInstall" control={control} /></QRow>
              )}
              <QRow label="Installation limited to certain times?" hint="Leave blank if the install can run any time">
                <StoredPick k="installWindow" control={control} />
              </QRow>
            </QRows>
          </Section>

          {/* ── Project details (commercial / context) ── */}
          <Section id="q-sec-commercial" title="Commercial">
            <QRows>
              <QRow label="Project stage"><Seg name="projectStage" options={PROJECT_STAGES} /></QRow>
              <QRow label="Budget range">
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
                {/* Budget status and exact figures: one click away (open once either is set off-band). */}
                <details className="q-exact" open={budgetDetailOpen || undefined}>
                  <summary>More budget detail</summary>
                  <div className="q-exact-body">
                    <Seg name="budgetStatus" options={BUDGET_STATUSES} />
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
                  </div>
                </details>
              </QRow>
              <QRow label="Payback wanted within"><Choice name="roiTargetYears" options={ROI_CHOICES} /></QRow>
              <QRow label="Decision date" htmlFor="q-decision"><input id="q-decision" type="date" {...register('decisionDate')} /></QRow>
              <QRow label="Target go-live" htmlFor="q-golive"><input id="q-golive" type="date" {...register('targetGoLiveDate')} /></QRow>
              {/* A dealer filling in the form already works with a dealer (derivedAnswers). */}
              {submissionType !== 'dealer' && <>
                <QRow label={<>Already work with a Toyota or Raymond dealer? <FollowUpMarker /></>}><YesNo name="toyotaRaymondPartnership" /></QRow>
                {values.toyotaRaymondPartnership && (
                  <QRow follow label="Dealership name" htmlFor="q-tr-dealer"><input id="q-tr-dealer" {...register('toyotaRaymondDealer')} placeholder="Dealer name / location" /></QRow>
                )}
              </>}
              <QRow label="History with TAL or Toyota" htmlFor="q-history"><textarea id="q-history" {...register('talHistory')} placeholder="Existing fleet, prior projects…" /></QRow>
            </QRows>
          </Section>

          <Section id="q-sec-notes" title="Anything else">
            <QRows>
              <QRow label="Vehicle types you're considering" hint="Choose any"><Chips name="vehicleTypesOfInterest" options={VEHICLE_TYPES} /></QRow>
              <QRow label={<>Interested in a specific TAL vehicle? <FollowUpMarker /></>}><YesNo name="specificVehicleInterest" /></QRow>
            </QRows>
            {values.specificVehicleInterest === true && (
              <div className="q-vehicles">
                <Controller control={control} name="vehiclesOfInterest" render={({ field }) => (
                  <VehiclePicker value={field.value ?? []} onChange={field.onChange} />
                )} />
                <QRows>
                  <QRow follow label="A vehicle not listed here" htmlFor="q-vehicle"><input id="q-vehicle" {...register('vehicleInMind')} placeholder="Anything specific in mind" /></QRow>
                </QRows>
              </div>
            )}
            <QRows>
              <QRow label="Notes" htmlFor="q-notes"><textarea id="q-notes" {...register('projectNotes')} placeholder="Anything that would help us understand the application" /></QRow>
            </QRows>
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
    </FormProvider>
  )
}

export default function QuestionnaireForm() {
  // A Clear remounts the inner form (key bump) for a guaranteed-pristine state.
  const [formKey, setFormKey] = useState(0)
  const remount = useCallback(() => setFormKey(k => k + 1), [])
  return <QuestionnaireFormInner key={formKey} onRequestRemount={remount} />
}
