// Standalone TAL-branded questionnaire PDF. Imports ONLY the shared schema + the
// envelope builder (split-ready: no storage, no calc, no step internals).
import { type PartialProjectFormData } from '@/src/lib/validations/schemas'
import { buildQuestionnaireEnvelope } from './questionnaireExport'
import { winAnsiSafe } from '@/src/lib/utils/winAnsi'
import { effectivePalletEntryType, PALLET_ENTRY_LABELS } from '@/src/lib/palletEntry'
import { asksTempRange, PALLET_STACKING_LABELS, TAGGING_SCAN_METHODS, TRANSFER_TYPE_OPTIONS, YES_NO_UNSURE_LABELS } from '@/src/lib/constants/enums'
import { asksStretchWrap } from '@/src/lib/mirrorFirstLoad'
import { loadCarried, pickDropHeightLabel, transferSets } from '@/src/lib/pickDrop'
import { rampOf } from '@/src/lib/appRequirements'
import { storedLabels, TRAFFIC_FOLLOWUPS } from './complexityOptions'
import { lbsToKg, inToCm, ftToM, sqftToM2, fToC, type QUnitSystem } from './useQUnit'

const TAL_RED_RGB = [235 / 255, 10 / 255, 30 / 255] as const

// Always returns a printable string; uses '—' for unanswered fields.
function fmt(v: unknown): string {
  if (v == null || v === '') return '—'
  if (Array.isArray(v)) return v.length ? v.join(' · ') : '—'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  return String(v)
}

function fmtBool(v: boolean | undefined | null): string {
  if (v == null) return '—'
  return v ? 'Yes' : 'No'
}

/** A stored complexity answer (project.pricingAnswers) in its option labels. */
const fmtStored = (p: PartialProjectFormData, key: string) => storedLabels(key, p.pricingAnswers?.[key])

export async function exportQuestionnairePdf(p: PartialProjectFormData, unitSystem: QUnitSystem = 'imperial'): Promise<Blob> {
  // A Yes/No answered "Not sure" prints as that, not as a blank.
  const unsure = new Set(p.unsureAnswers ?? [])
  const yn = (key: string, v: boolean | undefined | null) => unsure.has(key) ? 'Not sure' : fmtBool(v)
  // Always print both units so the PDF is unambiguous regardless of how it was filled out.
  const r1 = (n: number) => Math.round(n * 10) / 10   // a metric entry is stored as a long fraction
  const fmtFt  = (v: number | null | undefined) => v != null ? `${r1(v)} ft / ${+ftToM(v).toFixed(2)} m` : '—'
  const fmtIn  = (v: number | null | undefined) => v != null ? `${r1(v)} in / ${+inToCm(v).toFixed(1)} cm` : '—'
  const fmtLbs = (v: number | null | undefined) => v != null ? `${Math.round(v).toLocaleString()} lbs / ${+lbsToKg(v).toFixed(1)} kg` : '—'
  const fmtSqft = (v: number | null | undefined) => v != null ? `${Math.round(v).toLocaleString()} sq ft / ${+sqftToM2(v).toFixed(0)} m²` : '—'
  const fmtTemp = (v: number | null | undefined) => v != null ? `${Math.round(v) || 0}°F / ${+fToC(v).toFixed(1)}°C` : '—'
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  pdfDoc.setTitle(`${p.customerName || p.projectName || 'TAL'} — AV Questionnaire`)
  pdfDoc.setAuthor('TAL Fleet Calculator')
  pdfDoc.setSubject('AGV/AMR Customer Questionnaire')

  const TAL_RED = rgb(...TAL_RED_RGB)
  const TEXT = rgb(0.1, 0.1, 0.12)
  const MUTED = rgb(0.45, 0.45, 0.5)
  const RULE = rgb(0.85, 0.85, 0.88)
  const W = 612, H = 792, MX = 56

  type PDFFont = Awaited<ReturnType<typeof pdfDoc.embedFont>>
  const wrap = (raw: string, useFont: PDFFont, size: number, maxW: number): string[] => {
    if (!raw) return ['']
    const text = winAnsiSafe(raw)
    const out: string[] = []
    for (const para of text.split(/\n+/)) {
      const words = para.split(/\s+/).filter(Boolean)
      if (!words.length) { out.push(''); continue }
      let cur = ''
      for (const word of words) {
        const cand = cur ? `${cur} ${word}` : word
        if (useFont.widthOfTextAtSize(cand, size) > maxW && cur) { out.push(cur); cur = word }
        else cur = cand
      }
      if (cur) out.push(cur)
    }
    return out
  }

  let logoImg: Awaited<ReturnType<typeof pdfDoc.embedPng>> | null = null
  try {
    const res = await fetch('/assets/TAL-Logo-Black.png')
    if (res.ok) logoImg = await pdfDoc.embedPng(new Uint8Array(await res.arrayBuffer()))
  } catch { /* logo optional */ }

  const decorate = (pg: Awaited<ReturnType<typeof pdfDoc.addPage>>) => {
    if (logoImg) {
      const d = logoImg.scaleToFit(110, 40)
      pg.drawImage(logoImg, { x: W - MX - d.width, y: H - 50, width: d.width, height: d.height })
    } else {
      pg.drawText('TAL', { x: W - MX - 40, y: H - 44, size: 20, font: bold, color: TAL_RED })
    }
    const repParts = [p.talRepName, p.talRepEmail, p.talRepPhone].filter(Boolean)
    const footer = repParts.length ? repParts.join('  ·  ') : 'Toyota Advanced Logistics'
    pg.drawText(winAnsiSafe(footer), { x: MX, y: 36, size: 8, font, color: MUTED })
  }

  let page = pdfDoc.addPage([W, H])
  decorate(page)
  let y = 0
  const lineH = 16, bottom = 64
  const VALUE_X = MX + 210, VALUE_W = W - VALUE_X - MX

  const newPage = (title: string) => {
    page = pdfDoc.addPage([W, H]); decorate(page)
    page.drawText(title, { x: MX, y: H - 70, size: 10, font: bold, color: TAL_RED })
    page.drawLine({ start: { x: MX, y: H - 80 }, end: { x: W - MX, y: H - 80 }, thickness: 0.5, color: RULE })
    y = H - 110
  }
  const ensure = (need: number) => { if (y - need < bottom) newPage('CUSTOMER QUESTIONNAIRE (cont.)') }
  const sec = (title: string) => {
    ensure(lineH + 18); y -= 14
    page.drawText(winAnsiSafe(title.toUpperCase()), { x: MX, y, size: 8, font: bold, color: TAL_RED })
    y -= 4
    page.drawLine({ start: { x: MX, y }, end: { x: W - MX, y }, thickness: 0.3, color: RULE })
    y -= lineH - 2
  }

  // Draws a label + value row. Always prints; unanswered fields show '—'.
  // `sub` indents a follow-up whose existence depends on the answer above it —
  // the form nests these visually, and without the indent the PDF flattened
  // the relationship completely (WMS vendor read as a peer of WMS required).
  // Indent only, no box-drawing glyph: those aren't WinAnsi-encodable.
  const row = (label: string, value: string, sub = false) => {
    const safe = winAnsiSafe(value)
    const lines = wrap(safe, font, 10, VALUE_W)
    const rowH = Math.max(lineH, lines.length * (lineH - 2) + 2); ensure(rowH)
    page.drawText(winAnsiSafe(label), { x: sub ? MX + 12 : MX, y, size: 9, font, color: MUTED })
    let ly = y
    for (const l of lines) { page.drawText(l, { x: VALUE_X, y: ly, size: 10, font, color: TEXT }); ly -= lineH - 2 }
    y -= rowH
  }

  // ── Cover header ────────────────────────────────────────────────────────────
  const now = new Date()
  const tz = 'America/New_York'
  const submitted = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: tz })
    + ' at ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone: tz })
  page.drawText('AV QUESTIONNAIRE', { x: MX, y: H - 110, size: 10, font: bold, color: TAL_RED })
  page.drawLine({ start: { x: MX, y: H - 120 }, end: { x: W - MX, y: H - 120 }, thickness: 0.5, color: RULE })
  const coverTitle = winAnsiSafe(p.customerName || p.projectName || 'Untitled Opportunity')
  const cover = (text: string, size: number, useFont: PDFFont, color: typeof TEXT) => {
    for (const line of wrap(text, useFont, size, W - MX * 2).slice(0, 3)) { page.drawText(line, { x: MX, y, size, font: useFont, color }); y -= size + 4 }
  }
  y = H - 156
  cover(coverTitle, 24, bold, TEXT)
  y += 6
  if (p.projectName && p.customerName && p.projectName !== p.customerName) cover(p.projectName, 14, font, MUTED)
  cover(`Submitted ${submitted}`, 11, font, MUTED)
  y -= 22

  // Section order and grouping mirror the on-screen questionnaire
  // (src/components/questionnaire/QuestionnaireForm.tsx SECTIONS). A customer
  // reads this PDF right after filling that form, so the two drifting apart is
  // what makes a returned questionnaire hard to check against what was asked.

  // ── §01  General Info ───────────────────────────────────────────────────────
  sec('General info')
  const subTypeLabel: Record<string, string> = {
    customer: 'End user (runs the site)',
    dealer: 'Toyota or Raymond dealer',
    partner: 'Partner company',
    internal: 'TAL employee',
  }
  row('Submitted by', p.submissionType ? subTypeLabel[p.submissionType] ?? p.submissionType : '—')

  row('Project name', fmt(p.projectName))
  row('Customer / company', fmt(p.customerName))
  row('Facility location', fmt(p.facilityLocation))
  const custContact = [p.customerContactName, p.customerContactRole].filter(Boolean).join(' — ')
  row('Customer contact', fmt(custContact))
  const custReach = [p.customerContactEmail, p.customerContactPhone].filter(Boolean).join('  ·  ')
  row('Customer email / phone', fmt(custReach))
  row('TAL representative', fmt(p.talRepName))
  const repReach = [p.talRepEmail, p.talRepPhone].filter(Boolean).join('  ·  ')
  row('TAL rep email / phone', fmt(repReach))

  // Channel-specific follow-ups, indented like the form's sub-questions.
  if (p.submissionType === 'dealer') {
    row('Dealer / OEM', fmt([p.oemDealer, p.dealershipName].filter(Boolean).join(' — ')), true)
    row('Dealer rep', fmt(p.dealerRep), true)
  }
  if (p.submissionType === 'partner') {
    row('Partner company', fmt(p.partnerCompanyName), true)
    row('Partner contact', fmt(p.partnerRepContact), true)
  }
  if (p.submissionType === 'internal') {
    const oppLabel = p.opportunityType === 'lead' ? 'Lead' : p.opportunityType === 'opp' ? 'Opportunity' : '—'
    row('CRM record type', oppLabel, true)
    row('Lead / Opp number', fmt(p.opportunityNumber), true)
  }

  row('RFQ', yn('isRfq', p.isRfq))
  if (p.isRfq) {
    row('RFQ number', fmt(p.rfqNumber), true)
    row('RFQ due date', fmt(p.rfqDueDate), true)
  }

  // ── §02  What you're moving ─────────────────────────────────────────────────
  sec("What you're moving")
  // Prefer multi-select unitLoadTypes; fall back to legacy singular typicalUnitType
  const loadTypes = (p.unitLoadTypes ?? []).length
    ? fmt(p.unitLoadTypes)
    : fmt(p.typicalUnitType ?? p.loads?.[0]?.unitType)
  row('Unit / load types', loadTypes)
  if (p.palletBottomBoard) row('Pallet subtype', fmt(p.palletBottomBoard))
  // One row, not three: palletHasBottomBoard / palletHasStringer are deprecated
  // (see schemas.ts) and the entry type replaced both. A project answered before
  // the change still prints here via the shared fallback.
  const palletEntry = effectivePalletEntryType(p)
  if (palletEntry) row('Pallet entry', PALLET_ENTRY_LABELS[palletEntry])
  if (p.bottomBoardsBlock) row('Boards across the bottom', YES_NO_UNSURE_LABELS[p.bottomBoardsBlock])
  if (p.palletMaterial) {
    const matLabels: Record<string, string> = { wooden: 'Wood', plastic: 'Plastic', metal: 'Metal', cardboard: 'Cardboard' }
    row('Pallet material', matLabels[p.palletMaterial] ?? p.palletMaterial)
  }
  // Print per-load detail rows when multiple loads are defined
  if ((p.loads ?? []).length > 1) {
    for (const ld of p.loads ?? []) {
      const dims = [ld.lengthIn, ld.widthIn, ld.heightIn].some(d => d != null)
        ? [ld.lengthIn, ld.widthIn, ld.heightIn].map(fmtIn).join(' × ')
        : null
      const wt = ld.weightLbs != null ? fmtLbs(ld.weightLbs) : null
      const name = ld.unitType === 'Other' && ld.otherDescription ? `Other: ${ld.otherDescription}` : ld.unitType || ld.customDescription
      const detail = [name, dims, wt].filter(Boolean).join('  ·  ')
      row('  Load', fmt(detail))
    }
  } else {
    row('Max load weight', fmtLbs(p.maxLoadWeightLbs))
    const dims = [p.loadLengthIn, p.loadWidthIn, p.loadHeightIn].some(d => d != null)
      ? [p.loadLengthIn, p.loadWidthIn, p.loadHeightIn].map(fmtIn).join(' × ')
      : '—'
    row('Load L × W × H', dims)
  }

  // ── §03  How it's moved ─────────────────────────────────────────────────────
  sec("How it's moved")
  // Every pick-up / drop-off set; the second onward under its own numbered sub-label.
  transferSets(p).forEach((t, i) => {
    const n = i === 0 ? '' : ` (${i + 1})`
    const pickLabel = t.pickContext === 'Custom' && t.pickContextCustom ? `Custom — ${t.pickContextCustom}` : fmt(t.pickContext)
    const dropLabel = t.dropContext === 'Custom' && t.dropContextCustom ? `Custom — ${t.dropContextCustom}` : fmt(t.dropContext)
    row(`Transfer type${n}`, TRANSFER_TYPE_OPTIONS.find(o => o.value === t.transferType)?.label ?? fmt(t.transferType))
    const load = loadCarried(p, t)
    if (load) row(`Load carried${n}`, load)
    row(`Pick-off from${n}`, pickLabel)
    row(pickDropHeightLabel('pick', t.pickContext, t.transferType) + n, fmtFt(t.pickHeightFt))
    row(`Drop-off at${n}`, dropLabel)
    row(pickDropHeightLabel('drop', t.dropContext, t.transferType) + n, fmtFt(t.dropHeightFt))
  })
  if (p.cartsPerTrain != null) row('Carts per train', String(p.cartsPerTrain))
  if (p.trainWeightLbs != null) row('Train weight, loaded', fmtLbs(p.trainWeightLbs))
  if (p.cartLengthIn != null || p.cartWidthIn != null) row('Cart L × W', [p.cartLengthIn, p.cartWidthIn].map(fmtIn).join(' × '))
  if (p.cartClearHeightIn != null || p.cartClearWidthIn != null) row('Clear space under cart, H × W', [p.cartClearHeightIn, p.cartClearWidthIn].map(fmtIn).join(' × '))
  // Older questionnaires asked these separately — printed only when they carry an answer.
  if (p.transferHeightFt != null) row('Transfer height', fmtFt(p.transferHeightFt))
  if (p.liftTypeNeeded) row('Lift type needed', fmt(p.liftTypeNeeded))
  if (p.maxLiftHeightFt != null) row('Max lift height', fmtFt(p.maxLiftHeightFt))
  if (p.topOfRollerHeightFt != null) row('Top of roller height', fmtFt(p.topOfRollerHeightFt))
  if (p.palletStacking != null) {
    row('AGV must stack / destack', YES_NO_UNSURE_LABELS[p.palletStacking] ?? String(p.palletStacking))
    if (p.palletStacking === 'yes') {
      row('Stacking type', p.palletStackingType ? PALLET_STACKING_LABELS[p.palletStackingType] ?? p.palletStackingType : '—', true)
      row('How many high', p.palletStackCount != null ? String(p.palletStackCount) : '—', true)
    }
  }
  row('Product height varies', yn('productHeightVaries', p.productHeightVaries))
  row('Trailer loading / unloading', yn('trailerWork', p.trailerWork))
  if (p.trailerWork) {
    const dirs = (p.specialtyApplications ?? []).filter(a => a.startsWith('Trailer '))
    row('Which', dirs.length ? dirs.join(' · ') : '—', true)
  }
  // No longer asked (2026-12-15); printed for older answers.
  if (p.dwellTimeSec != null || p.dwellTimeMin != null) row('Dwell time at station', p.dwellTimeSec != null ? `${p.dwellTimeSec} sec` : `${p.dwellTimeMin} min`)
  // Charging, dock doors, narrow aisle guidance and CAD notes: no longer asked (2026-12-26); printed for older answers.
  const chargingLabels: Record<string, string> = { plug_in: 'Plug in', opportunity: 'Opportunity charging', hydrogen: 'Hydrogen refueling', floor_contact: 'Floor contact / pantograph', inductive: 'Inductive (wireless)', battery_swap: 'Battery swap', not_sure: 'Not sure' }
  if (p.chargingStrategyPreference) row('Charging preference', chargingLabels[p.chargingStrategyPreference] ?? p.chargingStrategyPreference)
  row('Specialty applications', fmt(p.specialtyApplications))
  // Counted from the flows (or set on Pricing); printed when known.
  if (p.pickDropLocationCount != null) row('Pick-up and drop-off points', fmt(p.pickDropLocationCount))
  row('Other pick-up / drop-off types', fmtStored(p, 'pickDropStyles'))
  if (asksStretchWrap(p)) row('Stretch wrap over pockets', yn('stretchWrapOverPockets', p.stretchWrapOverPockets))
  // Other load checks are configured on Pricing; printed when an older questionnaire carries them.
  if ((p.pricingAnswers?.loadChecks as string[] | undefined)?.some(c => c !== 'wrap')) row('Checks when picking a load up', fmtStored(p, 'loadChecks'))

  // ── §04  Volume & schedule ──────────────────────────────────────────────────
  sec('Volume & schedule')
  row('Average throughput', p.requiredThroughputPerHour ? `${p.requiredThroughputPerHour} moves/hr` : '—')
  row('Peak throughput', p.peakThroughputPerHour ? `${p.peakThroughputPerHour} moves/hr` : '—')
  // No longer asked (2026-12-15); printed for older answers.
  if (p.seasonalityNote) row('Seasonality', fmt(p.seasonalityNote))
  const distTypeLabelP: Record<string, string> = { one_way: 'one-way', round_trip: 'round trip' }
  const avgDistLabel = p.avgDistanceFt
    ? `${fmtFt(p.avgDistanceFt)}${p.distanceType ? ` (${distTypeLabelP[p.distanceType] ?? p.distanceType})` : ''}`
    : '—'
  row('Average distance', avgDistLabel)
  for (const f of p.flows ?? []) {
    if (!f.origin && !f.destination && !f.distanceFt && !f.thruPerHr) continue
    const distLabel = f.distanceFt ? `${fmtFt(f.distanceFt)}${f.distanceType ? ` ${distTypeLabelP[f.distanceType] ?? f.distanceType}` : ''}` : null
    const parts = [
      `${f.origin || '?'} → ${f.destination || '?'}`,
      distLabel,
      f.thruPerHr ? `${f.thruPerHr}/hr` : null,
    ].filter(Boolean).join('  ·  ')
    row(f.sectionName ? `Flow (${f.sectionName})` : 'Flow', parts)
  }

  row('Shifts per day', fmt(p.shiftsPerDay))
  row('Hours per shift', fmt(p.hoursPerShift))
  row('Operating days', fmt(p.operatingDaysPattern))
  if ((p.operatingDaysCustom ?? []).length) row('Custom days', fmt(p.operatingDaysCustom))
  row('Breaks per shift', p.breaksPerShift ? `${p.breaksPerShift}` : '—')
  if (p.breaksPerShift) row('Break duration', p.breakDurationMin ? `${p.breakDurationMin} min` : '—')

  // ── §05  Site (certifications folded in, 2026-12-15) ────────────────────────
  sec('Site')
  row('Facility size', fmtSqft(p.facilitySizeSqFt))
  if (p.dockDoors) row('Dock doors', fmt(p.dockDoors))
  row('Indoor / outdoor', p.outdoorRequired == null ? '—' : p.outdoorRequired ? 'Outdoor' : 'Indoor')
  const tempEnvLabels: Record<string, string> = { ambient: 'Ambient', refrigerated: 'Refrigerated', freezer: 'Freezer' }
  row('Temperature environment', p.temperatureEnvironment ? tempEnvLabels[p.temperatureEnvironment] ?? p.temperatureEnvironment : '—')
  if (asksTempRange(p)) {
    row('Min temperature', fmtTemp(p.tempMinF))
    row('Max temperature', fmtTemp(p.tempMaxF))
  }
  row('Dust / moisture', Array.isArray(p.dustMoisture) ? (p.dustMoisture.length ? p.dustMoisture.join(' · ') : '—') : fmt(p.dustMoisture))
  row('Floor condition', fmt(p.floorCondition))
  row('Drive aisle width', fmtFt(p.driveAisleWidthFt))
  row('Rack aisle width', fmtFt(p.rackingAisleWidthFt))
  row('Shared traffic', fmt(p.sharedTrafficTypes))
  for (const t of TRAFFIC_FOLLOWUPS) if ((p.sharedTrafficTypes ?? []).includes(t.type)) row(t.label, fmtStored(p, t.key), true)
  const guidanceLabels: Record<string, string> = { wire: 'Wire-guided', rail: 'Rail-guided' }
  if (p.guidanceType) row('VNA guidance type', guidanceLabels[p.guidanceType] ?? p.guidanceType)
  row('Ramps / grades', yn('rampRequired', p.rampRequired))
  const ramp = rampOf(p)
  if (ramp) {
    row('Max ramp grade', ramp.gradePct ? `${ramp.gradePct}%` : '—', true)
    row('Ramp length', fmtFt(p.rampDistanceFt), true)
  }
  row('Wi-Fi along the vehicle routes', yn('networkReady', p.networkReady))
  row('IT contact', fmt(p.itContact))
  row('Site walkthrough available', yn('siteWalkthroughAvailable', p.siteWalkthroughAvailable))
  row('CAD / drawings available', yn('cadAvailable', p.cadAvailable))
  if (p.cadNotes) row('CAD notes', fmt(p.cadNotes), true)
  row('Certifications', fmt(p.certifications))
  row('Hazard zone classification', fmt(p.hazardZoneClassification))

  // ── §06  Equipment & software ───────────────────────────────────────────────
  sec('Equipment & software')
  row('PLC communication needed', yn('plcRequired', p.plcRequired))
  if (p.plcRequired) {
    row('Protocol', fmt(p.plcProtocols?.length ? p.plcProtocols : null), true)
    const equip = (p.interlocks ?? []).filter(i => i !== 'PLC Systems' && i !== 'None')
    row('Equipment it waits on', fmt(equip.length ? equip : null), true)
  } else if (p.plcRequired == null && (p.interlocks ?? []).length) row('Interlocks', fmt(p.interlocks))
  row('Scan loads', yn('barcodeScanningRequired', p.barcodeScanningRequired))
  const scan = p.taggingScanMethod
  if (p.barcodeScanningRequired) row('Tagging / scan method', scan ? TAGGING_SCAN_METHODS.find(o => o.value === scan)?.label ?? scan : '—', true)
  row('Track what is stored in each location', yn('storageTrackingRequired', p.storageTrackingRequired))
  if (p.storageTrackingRequired) row('Storage locations', fmtStored(p, 'storageLocations'), true)
  row('WMS required', yn('wmsRequired', p.wmsRequired))
  if (p.wmsRequired) {
    row('WMS vendor', fmt(p.wmsVendor), true)
    const ifaceLabels: Record<string, string> = {
      rest_api: 'REST API', file: 'File-based', middleware: 'Middleware', other: 'Other',
    }
    row('WMS interface type', p.wmsInterfaceType ? ifaceLabels[p.wmsInterfaceType] ?? p.wmsInterfaceType : '—', true)
    if (p.wmsInterfaceType === 'rest_api' || p.restApiAvailable) row('REST API available', p.restApiAvailable ? YES_NO_UNSURE_LABELS[p.restApiAvailable] ?? p.restApiAvailable : '—', true)
    row('Test copy of the WMS', fmtStored(p, 'wmsTestCopy'), true)
  }

  // ── §07  Installation ───────────────────────────────────────────────────────
  sec('Installation')
  row('Existing, operating building', unsure.has('pricingAnswers.brownfield') ? 'Not sure' : fmtStored(p, 'brownfield'))
  if (p.pricingAnswers?.brownfield === true) row('During installation', fmtStored(p, 'productionDuringInstall'), true)
  row('Installation limited to', fmtStored(p, 'installWindow'))

  // ── §08  Commercial (TAL / Toyota folded in) ────────────────────────────────
  sec('Commercial')
  row('Project stage', fmt(p.projectStage))
  row('Budget status', fmt(p.budgetStatus))
  const budgetStr = p.budgetMin != null || p.budgetMax != null
    ? [p.budgetMin != null ? `$${p.budgetMin.toLocaleString()}` : null, p.budgetMax != null ? `$${p.budgetMax.toLocaleString()}` : null].filter(Boolean).join(' – ')
    : fmt(p.budgetRange)
  row('Budget', budgetStr)
  row('Payback wanted within', p.roiTargetYears != null ? `${p.roiTargetYears}${p.roiTargetYears >= 5 ? '+' : ''} yr${p.roiTargetYears !== 1 ? 's' : ''}` : '—')
  row('Decision date', fmt(p.decisionDate))
  row('Target go-live', fmt(p.targetGoLiveDate))
  row('TMH / Raymond existing relationship', yn('toyotaRaymondPartnership', p.toyotaRaymondPartnership))
  if (p.toyotaRaymondPartnership) row('Dealership', fmt(p.toyotaRaymondDealer), true)
  row('History with TAL / Toyota', fmt(p.talHistory))

  // ── §09  Anything else (vehicles + notes) ───────────────────────────────────
  sec('Anything else')
  row('Vehicle types considered', fmt(p.vehicleTypesOfInterest?.length ? p.vehicleTypesOfInterest : null))
  row('Specific TAL vehicle in mind', yn('specificVehicleInterest', p.specificVehicleInterest))
  if (p.vehiclesOfInterest?.length) row('TAL vehicles of interest', fmt(p.vehiclesOfInterest), true)
  if (p.vehicleInMind) row('Vehicle not listed', fmt(p.vehicleInMind), true)
  row('Install date', fmt(p.desiredInstallDate))
  if (p.projectNotes) row('Notes', fmt(p.projectNotes))

  // ── §10  Why & how it's done today ──────────────────────────────────────────
  sec("Why & how it's done today")
  row('Why automating', fmt(p.projectDrivers))
  row('Current process', fmt(p.currentProcess))
  if (p.operatorsPerShift || p.fullyBurdenedRateUsdPerYear != null) row('Fully burdened rate', p.fullyBurdenedRateUsdPerYear != null ? `$${p.fullyBurdenedRateUsdPerYear.toLocaleString()}/yr per operator` : '—')
  row('Operators per shift doing this work', p.operatorsPerShift ? `${p.operatorsPerShift}` : '—')
  // No longer asked (2026-12-15); printed for older answers.
  if (p.currentHeadcount != null) row('People / forklifts doing this today', `${p.currentHeadcount}`)
  row('Existing automation', yn('hasExistingAutomation', p.hasExistingAutomation))
  if (p.hasExistingAutomation) {
    row('Automation (brand / fleet)', fmt(p.existingAutomation), true)
    // No longer asked (shared traffic → Other AGVs says it); printed for older answers.
    if (p.existingAutomationInterop) row('AV fleet paths cross?', fmt(p.existingAutomationInterop), true)
  }
  if (p.hasExistingAutomation !== true) row('Team has run AGVs / AMRs before', yn('hasAgvExperience', p.hasAgvExperience), true)
  // No longer asked (2026-12-15); printed for older answers.
  if (p.volumeGrowthNote) row('Volume growth', fmt(p.volumeGrowthNote))

  // ── Embed JSON envelope ──────────────────────────────────────────────────────
  const env = buildQuestionnaireEnvelope(p)
  const bytes = new TextEncoder().encode(JSON.stringify(env, null, 2))
  await pdfDoc.attach(bytes, 'project.json', {
    mimeType: 'application/json',
    description: 'TAL Fleet Calculator project data',
    creationDate: new Date(), modificationDate: new Date(),
  })

  const pdfBytes = await pdfDoc.save()
  return new Blob([pdfBytes.slice()], { type: 'application/pdf' })
}

function triggerDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function fileBase(p: PartialProjectFormData): string {
  const name = (p.customerName || p.projectName || 'questionnaire').replace(/[^a-z0-9-_]+/gi, '_')
  const date = new Date().toISOString().slice(0, 10)
  return `${name}_AV-Questionnaire_${date}`
}

export async function downloadQuestionnairePdf(p: PartialProjectFormData, unitSystem: QUnitSystem = 'imperial'): Promise<void> {
  triggerDownload(await exportQuestionnairePdf(p, unitSystem), `${fileBase(p)}.pdf`)
}
