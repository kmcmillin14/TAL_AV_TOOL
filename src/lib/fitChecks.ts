// One vehicle's fit result as a list of checks — shared by the card's bar and hover, the review panel and the
// phone sheet, so the three never count, order or word it differently. Pure.
import type { GateResult, QualificationResult } from '@/src/calc/types'
import { CHECK_GROUPS } from '@/src/calc/gates'
import { LOAD_COUPLED_GATES, TRANSFER_COUPLED_GATES } from '@/src/calc/trafficLight'

/** 'off' = neutral, never counted: the check doesn't apply to this vehicle, or it only fails on a load or move
 *  the vehicle leaves to another while it takes one. */
export type CheckState = 'pass' | 'fail' | 'soft' | 'skip' | 'off'
export interface FitCheck {
  key: string
  name: string
  state: CheckState
  /** A review only because the question is blank. */
  unanswered?: boolean
  /** With several loads or moves, which one and why; empty when there is nothing to explain. */
  reason: string
  /** What the site asks (a line per load or move when they differ) and what the vehicle offers. */
  site: string
  vehicle: string
  /** The Step 1 section that asks it; absent when the check doesn't apply here. */
  section?: string
  group: string
  badge: string
  /** The worst of those reasons on its own, for the hover list. */
  short: string
  /** It takes only some of the loads or moves on this check: what it is on the others. */
  partial?: 'fail' | 'soft'
}

/** Gate → the Step 1 section that asks it (FORM_SECTIONS ids). Anything unlisted is a site answer. */
const SECTION: Record<string, string> = {
  weight: 'section-01', payload_type: 'section-01', load_size: 'section-01', pallet_entry: 'section-01', pallet_stacking: 'section-01',
  bottom_boards: 'section-01', transfer_method: 'section-02', lift_height: 'section-02', stop_type: 'section-02',
  cart_train: 'section-02', certifications: 'section-04',
  // One of Pricing's load checks, asked with the installation questions.
  stretch_wrap: 'section-06',
}

/** A soft check that was skipped has nothing to say about this vehicle. */
const applies = (g: GateResult) => !g.skipped || g.severity === 'hard'

/** The checks this project needs: any that applies to at least one vehicle. Pass it to `fitChecks`, so every
 *  vehicle shows the same rows. */
export const checksInPlay = (results: QualificationResult[]): ReadonlySet<string> =>
  new Set(results.flatMap(r => [...r.hardGates, ...r.softPreferences]).filter(applies).map(g => g.gateId))

const BADGE = { pass: 'Pass', fail: 'Fail', soft: 'Review', skip: 'Not set' }
/** Worst first: a check run on several loads or moves shows its worst result. */
const WORST: CheckState[] = ['fail', 'soft', 'skip', 'off', 'pass']

/** One row per check in play, always in CHECK_GROUPS order. */
export function fitChecks(result: QualificationResult, inPlay = checksInPlay([result])): FitCheck[] {
  const all = [...result.hardGates, ...result.softPreferences]
  const failed = (g: GateResult) => g.severity === 'hard' && !g.skipped && !g.passed

  return CHECK_GROUPS.flatMap(({ title, ids }) => ids.filter(id => inPlay.has(id)).map((id): FitCheck => {
    const ran = all.filter(g => g.gateId === id), used = ran.filter(applies)
    const parts = ran[0]?.part ? (LOAD_COUPLED_GATES.has(id) ? result.perLoad : result.perTransfer) ?? [] : []
    const scope = LOAD_COUPLED_GATES.has(id) ? LOAD_COUPLED_GATES : TRANSFER_COUPLED_GATES
    const takesOne = parts.some(p => p.passed)
    /** On a load or move the vehicle leaves to another, neither a fail nor its reviews count (as in the verdict). */
    const left = (g: GateResult) => takesOne && all.some(o => scope.has(o.gateId) && o.part?.id === g.part?.id && failed(o))
    const stateOf = (g: GateResult): CheckState =>
      g.skipped ? 'skip' : g.passed ? 'pass' : left(g) ? 'off' : g.severity === 'hard' ? 'fail' : 'soft'

    const name = ran[0] ? ran[0].part ? ran[0].name.slice(0, -` — ${ran[0].part.label}`.length) : ran[0].name : id
    const row = { key: id, name, section: SECTION[id] ?? 'section-03', group: title }
    if (!used.length) {
      const noData = ran[0]?.vehicleValue === 'Not on file'
      return { ...row, section: undefined, state: 'off', reason: '', short: '', site: '—', vehicle: noData ? 'Not on file' : "Doesn't apply", badge: noData ? 'No data' : 'N/A' }
    }
    const state = WORST.find(s => used.some(g => stateOf(g) === s))!
    const worst = used.filter(g => stateOf(g) === state)
    const quiet = state === 'pass' || state === 'skip'
    const lines = (of: GateResult[], text: (g: GateResult) => string) => {
      const said = [...new Set(of.map(text))]
      return said.length === 1 && of.length === used.length ? said[0] : of.map(g => (g.part && text(g) !== g.part.label ? `${g.part.label}: ` : '') + text(g)).join('\n')
    }
    return {
      ...row, state, partial: state !== 'off' ? undefined : worst.some(failed) ? 'fail' : 'soft',
      unanswered: state === 'soft' && worst.every(g => g.unanswered),
      reason: quiet ? '' : lines(worst, g => g.reason),
      short: quiet ? '' : worst.reduce((a, b) => ((b.delta ?? 0) < (a.delta ?? 0) ? b : a)).reason,
      site: lines(used, g => (g.skipped ? 'Not answered' : g.requiredValue)),
      vehicle: lines(used, g => g.vehicleValue),
      badge: state === 'off' ? (LOAD_COUPLED_GATES.has(id) ? 'Some loads' : 'Some moves') : BADGE[state],
    }
  }))
}

/** Checks passed, over the ones that count for this vehicle. */
export function checkCount(checks: FitCheck[]): { passed: number; of: number } {
  return { passed: checks.filter(c => c.state === 'pass').length, of: checks.filter(c => c.state !== 'off').length }
}
