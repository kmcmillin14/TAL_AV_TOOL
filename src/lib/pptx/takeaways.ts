// Auto-generated title claims for the data slides — the slide's headline IS the
// takeaway ("Your operation needs a fleet of 12"). Pure model → string builders:
// short (≤ ~60 chars), second person, no trailing period. A claim that isn't
// computable returns null and the caller falls back to the descriptive
// FALLBACK_TITLE — a customer deck never shows a blank or a formula.
import type { FleetModel } from '@/src/lib/fleetModel'
import type { StoredProject } from '@/src/lib/storage'
import { usdRange, plural } from './layout'

export const FALLBACK_TITLE = {
  summary: 'Executive summary',
  requirements: 'Your application',
  vehicles: 'The vehicle that fits',
  compat: 'Every vehicle checked',
  fleet: 'Your fleet',
  flowMap: 'How loads move',
  flow: 'The routes in detail',
  complexity: 'What shapes the project',
  investment: 'Investment and payback',
  investDetail: 'Investment summary',
  assumptions: 'Project assumptions',
  timeline: 'From site survey to go-live',
} as const


/** "Standard Pallet" → "pallets" · "IBC" → "IBCs" · "Other" → its description or null. */
function unitNoun(project: StoredProject): string | null {
  let raw = project.typicalUnitType?.trim()
  if (!raw) return null
  if (raw.toLowerCase() === 'other') {
    raw = project.otherUnitTypeDescription?.trim() ?? ''
    if (!raw) return null
  }
  raw = raw.replace(/^standard\s+/i, '')
  const word = /^[A-Z0-9]+$/.test(raw) ? raw : raw.toLowerCase()   // keep acronym caps
  return word.endsWith('s') ? word : `${word}s`
}

/** S18 — "Moving 2,500-lb pallets, 16 hours a day" (schedule clause optional). */
export function requirementsTitle(project: StoredProject): string | null {
  const lbs = project.maxLoadWeightLbs
  const unit = unitNoun(project)
  if (!lbs || lbs <= 0 || !unit) return null
  const claim = `Moving ${lbs.toLocaleString()}-lb ${unit}`
  const hrPerDay = Math.min(24, (project.shiftsPerDay ?? 0) * (project.hoursPerShift ?? 0))
  return hrPerDay > 0 ? `${claim}, ${hrPerDay} hours a day` : claim
}

/** S19 — "2 vehicles fit your application" (n = distinct assigned chassis). Never claims a fit for one a check
 *  rules out. */
export function vehiclesTitle(n: number, ruledOut = 0): string | null {
  if (n <= 0) return null
  const fit = n - ruledOut
  if (fit <= 0) return `The vehicle${n === 1 ? '' : 's'} to review for your application`
  if (ruledOut) return `${fit} of ${n} vehicles ${fit === 1 ? 'fits' : 'fit'} your application`
  return n === 1 ? 'One vehicle fits your application' : `${n} vehicles fit your application`
}

/** S21 — "Your operation needs a fleet of 12". */
export function fleetTitle(model: FleetModel): string | null {
  const sold = model.fleet.totalFleetSold
  return sold > 0 ? `Your operation needs a fleet of ${sold}` : null
}

/** How loads move — "4 routes move 210 loads an hour" / "1 route moves 35 loads an hour". */
export function flowTitle(model: FleetModel): string | null {
  const n = model.flows.length
  if (n === 0) return null
  const thru = Math.round(model.flows.reduce((s, f) => s + (f.thruPerHr || 0), 0))
  const verb = n === 1 ? 'moves' : 'move'
  return thru > 0
    ? `${plural(n, 'route')} ${verb} ${thru} loads an hour`
    : `${plural(n, 'route')} across your facility`
}

/** What shapes the project — "Tier 2 site work, Tier 1 software". */
export function complexityTitle(integrationTier: 1 | 2 | 3, softwareTier: 1 | 2 | 3): string {
  return `Tier ${integrationTier} site work, Tier ${softwareTier} software`
}

/** Investment and payback — "Pays back in about 2.3 years", else the range for the fleet. Not priced
 *  (the gate is blocking): "Pricing follows the site survey". */
export function investmentTitle(model: FleetModel): string | null {
  const { rom, fleet } = model
  if (model.gate.blocked) return 'Pricing follows the site survey'
  if (rom.payback.paybackYears != null) return `Pays back in about ${rom.payback.paybackYears.toFixed(1)} years`
  if (rom.pricing.lines.length === 0 || rom.pricing.totalMid <= 0) return null
  return `${usdRange(rom.pricing.totalMin, rom.pricing.totalMax)} for ${plural(fleet.totalFleetSold, 'vehicle')}`
}

/** Project timeline — "Target go-live: March 2027", from Intake's date (YYYY-MM-DD). */
export function timelineTitle(project: StoredProject): string | null {
  const m = /^(\d{4})-(\d{2})/.exec(project.desiredInstallDate || project.targetGoLiveDate || '')
  if (!m || +m[2] < 1 || +m[2] > 12) return null
  const month = new Date(+m[1], +m[2] - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  return `Target go-live: ${month}`
}
