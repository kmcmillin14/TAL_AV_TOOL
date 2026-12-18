import type { PartialProjectFormData } from '@/src/lib/validations/schemas'
import { pickDropLocations } from '@/src/lib/pickDrop'

type V = PartialProjectFormData
type Load = NonNullable<V['loads']>[number]

/** Answers the customer questionnaire works out instead of asking twice (spec: Customer
 *  Questionnaire, *Asked once*). Each rule only writes when its source answer is given, so an
 *  older draft's own value stands until the source is answered. Returns just the fields that
 *  change — an empty object when everything already agrees. Pure. */
export function derivedAnswers(v: V): Partial<V> {
  const out: Partial<V> = {}
  // An empty list and no list are the same answer: nothing to write.
  const norm = (x: unknown) => JSON.stringify(Array.isArray(x) && x.length === 0 ? null : x ?? null)
  const set = <K extends keyof V>(k: K, next: V[K]) => {
    if (norm(next) !== norm(v[k])) out[k] = next
  }

  // Trailer work: a Trailer pick-off / drop-off (or a direction already ticked) means Yes; a No clears
  // the directions. The pick-off / drop-off wins over a No.
  const TRAILER = ['Trailer loading', 'Trailer unloading']
  const { picks, drops } = pickDropLocations(v)
  const trailerStop = picks.includes('Trailer') || drops.includes('Trailer')
  const trailerTicked = (v.specialtyApplications ?? []).some(s => TRAILER.includes(s))
  if (trailerStop || (trailerTicked && v.trailerWork == null)) set('trailerWork', true)
  const noTrailers = v.trailerWork === false && !trailerStop

  // PLC communication is the 'PLC Systems' interlock: an older draft's list answers the question;
  // Yes adds it, No means no interlocks ('None' — the equipment list is a follow-up of Yes).
  const locks = v.interlocks ?? []
  if (v.plcRequired == null) {
    if (locks.includes('PLC Systems')) set('plcRequired', true)
    else if (locks.includes('None')) set('plcRequired', false)
  } else if (v.plcRequired) set('interlocks', toggled(locks, [['PLC Systems', true], ['None', false]]))
  else set('interlocks', ['None'])

  // Stretch wrap over the pockets is the 'wrap' load check (Pricing reads loadChecks).
  const checks = Array.isArray(v.pricingAnswers?.loadChecks) ? v.pricingAnswers.loadChecks as string[] : []
  if (v.stretchWrapOverPockets == null) { if (checks.includes('wrap')) set('stretchWrapOverPockets', true) }
  else {
    const next = toggled(checks, [['wrap', v.stretchWrapOverPockets]])
    if (norm(next) !== norm(checks)) set('pricingAnswers', { ...v.pricingAnswers, loadChecks: next.length ? next : undefined })
  }

  // Specialty applications that another answer already states.
  const sources: Array<[string, boolean | undefined]> = [
    // A trailer pick-off / drop-off adds trailer work; other locations leave it alone — the
    // trailer question also covers trailers on routes other than the main one.
    ['Trailer loading', drops.includes('Trailer') || (noTrailers ? false : undefined)],
    ['Trailer unloading', picks.includes('Trailer') || (noTrailers ? false : undefined)],
    ['Outdoor', v.outdoorRequired ?? undefined],
    ['Freezer', v.temperatureEnvironment ? v.temperatureEnvironment === 'freezer' : undefined],
  ]
  set('specialtyApplications', toggled(v.specialtyApplications ?? [], sources))

  // "Outdoor exposure" is the Indoor / outdoor answer.
  if (v.outdoorRequired != null || (v.dustMoisture ?? []).includes('Outdoor exposure'))
    set('dustMoisture', toggled(v.dustMoisture ?? [], [['Outdoor exposure', v.outdoorRequired ?? undefined]]))

  // Driverless vehicles on site today → the team has run them.
  if (v.hasExistingAutomation === true) set('hasAgvExperience', true)

  // A TAL vehicle already picked (or named) answers "Interested in a specific TAL vehicle?" when it is unanswered (a No stays No).
  if ((v.vehiclesOfInterest?.length || v.vehicleInMind) && v.specificVehicleInterest == null) set('specificVehicleInterest', true)

  // A dealer filling in the form already works with a dealer: itself.
  if (v.submissionType === 'dealer') {
    set('toyotaRaymondPartnership', true)
    if (v.dealershipName?.trim()) set('toyotaRaymondDealer', v.dealershipName.trim())
  }

  // The material flows name every pick-up and drop-off point.
  const points = new Set((v.flows ?? []).flatMap(f => [f.origin, f.destination]).map(s => s?.trim().toLowerCase()).filter(Boolean))
  if (points.size > 0) set('pickDropLocationCount', points.size)

  // The load types are the types of the load rows.
  if ((v.loads ?? []).length > 0)
    set('unitLoadTypes', [...new Set((v.loads ?? []).map(l => l.unitType).filter(Boolean))])

  return out
}

/** Add or remove each named item whose source is known; leave the rest as they are. */
function toggled(list: string[], items: Array<[string, boolean | undefined]>): string[] {
  let next = list
  for (const [item, on] of items) {
    if (on === undefined) continue
    if (on && !next.includes(item)) next = [...next, item]
    if (!on && next.includes(item)) next = next.filter(x => x !== item)
  }
  return next
}

let seq = 0
export const newLoadId = () => `q-load-${Date.now().toString(36)}-${(seq++).toString(36)}`

/** Load rows for a draft saved before loads were rows: one per ticked type (the first keeps the
 *  single size and weight), else one from the single fields. Drafts that have rows keep them. */
export function seedLoads(v: V): Load[] {
  if ((v.loads ?? []).length > 0) return v.loads ?? []
  const types = (v.unitLoadTypes ?? []).length ? v.unitLoadTypes ?? [] : v.typicalUnitType ? [v.typicalUnitType] : []
  const hasSize = [v.loadLengthIn, v.loadWidthIn, v.loadHeightIn, v.maxLoadWeightLbs].some(n => n != null)
  if (types.length === 0 && !hasSize) return []
  return (types.length ? types : ['']).map((t, i) => ({
    id: newLoadId(), unitType: t,
    ...(i === 0 ? { lengthIn: v.loadLengthIn, widthIn: v.loadWidthIn, heightIn: v.loadHeightIn, weightLbs: v.maxLoadWeightLbs } : {}),
  }))
}
