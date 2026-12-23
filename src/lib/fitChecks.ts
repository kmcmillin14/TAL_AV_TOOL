// One vehicle's fit result as a list of checks — shared by the card's bar and hover, the review panel and the
// phone sheet, so the three never count, order or word it differently. Pure.
import type { GateResult, QualificationResult } from '@/src/calc/types'
import { CHECK_GROUPS, GATES } from '@/src/calc/gates'
import { LOAD_COUPLED_GATES } from '@/src/calc/trafficLight'

/** Never counted: 'nodata' = it applies, but the vehicle file has no figure for it; 'off' = it doesn't apply to this
 *  vehicle, or only fails on a load or move the vehicle leaves to another while it takes one. */
export type CheckState = 'pass' | 'fail' | 'soft' | 'skip' | 'off' | 'nodata'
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

/** One line when every load or move says the same, otherwise a line each, naming it. */
const lines = (of: GateResult[], used: GateResult[], text: (g: GateResult) => string) => {
  const said = [...new Set(of.map(text))]
  return said.length === 1 && of.length === used.length ? said[0] : of.map(g => (g.part && text(g) !== g.part.label ? `${g.part.label}: ` : '') + text(g)).join('\n')
}

/** Check → what this site asks. */
export type InPlay = ReadonlyMap<string, string>
/** The checks this project needs: any that applies to at least one vehicle. Pass it to `fitChecks`, so every
 *  vehicle shows the same rows and the same site answers. */
export function checksInPlay(results: QualificationResult[]): InPlay {
  const site = new Map<string, string>()
  for (const r of results) {
    const used = [...r.hardGates, ...r.softPreferences].filter(applies)
    for (const id of new Set(used.map(g => g.gateId))) {
      const of = used.filter(g => g.gateId === id)
      if (!site.has(id)) site.set(id, lines(of, of, g => (g.skipped ? 'Not answered' : g.requiredValue)))
    }
  }
  return site
}

const BADGE = { pass: 'Pass', fail: 'Fail', soft: 'Review', skip: 'Not set', nodata: 'No data' }
/** Worst first: a check run on several loads or moves shows its worst result. */
const WORST: CheckState[] = ['fail', 'soft', 'skip', 'off', 'pass']

/** One row per check in play, always in CHECK_GROUPS order. */
export function fitChecks(result: QualificationResult, inPlay = checksInPlay([result])): FitCheck[] {
  const all = [...result.hardGates, ...result.softPreferences]
  // A load it can't take is left to another vehicle only while it has a job left: some load and some move it does.
  const takesOne = [result.perLoad, result.perTransfer].every(parts => !parts || parts.some(p => p.passed))
  return CHECK_GROUPS.flatMap(({ title, ids }) => ids.filter(id => inPlay.has(id)).map((id): FitCheck => {
    const ran = all.filter(g => g.gateId === id), used = ran.filter(applies)
    const byLoad = LOAD_COUPLED_GATES.has(id)
    /** On a load or move the vehicle leaves to another, neither a fail nor its reviews count (as in the verdict). */
    const left = (g: GateResult) => takesOne && g.part?.passed === false
    const stateOf = (g: GateResult): CheckState =>
      g.skipped ? 'skip' : g.passed ? 'pass' : left(g) ? 'off' : g.severity === 'hard' ? 'fail' : 'soft'

    const row = { key: id, name: GATES.find(g => g.id === id)!.name, section: SECTION[id] ?? 'section-03', group: title, site: inPlay.get(id)! }
    if (!used.length) {
      const noData = ran[0]?.noData
      return { ...row, section: undefined, state: noData ? 'nodata' : 'off', reason: '', short: '', vehicle: noData ? 'Not on file' : "Doesn't apply", badge: noData ? BADGE.nodata : 'N/A' }
    }
    const state = WORST.find(s => used.some(g => stateOf(g) === s))!
    const worst = used.filter(g => stateOf(g) === state)
    const quiet = state === 'pass' || state === 'skip'
    return {
      ...row, state, partial: state !== 'off' ? undefined : worst.some(g => g.severity === 'hard') ? 'fail' : 'soft',
      unanswered: state === 'soft' && worst.every(g => g.unanswered),
      reason: quiet ? '' : lines(worst, used, g => g.reason),
      short: quiet ? '' : worst.reduce((a, b) => ((b.delta ?? 0) < (a.delta ?? 0) ? b : a)).reason,
      vehicle: lines(used, used, g => g.vehicleValue),
      badge: state === 'off' ? (byLoad ? 'Some loads' : 'Some moves') : BADGE[state],
    }
  }))
}

/** The checks with an answer for this vehicle: the segments of a card's bar. N/A and No data are in the lists only. */
export const counted = (checks: FitCheck[]) => checks.filter(c => c.state !== 'off' && c.state !== 'nodata')
/** The rows a count leaves out, by badge, in the words used beside it. */
const LEFT_OUT = { 'N/A': 'N/A', 'No data': 'no data', 'Some loads': 'on some loads', 'Some moves': 'on some moves' }
/** Checks passed, over the ones that count, and in `rest` how many are left out: together, every check in play. */
export function checkCount(checks: FitCheck[]): { passed: number; of: number; rest: string } {
  const rest = Object.entries(LEFT_OUT).map(([badge, text]) => [checks.filter(c => c.badge === badge).length, text] as const)
  return { passed: checks.filter(c => c.state === 'pass').length, of: counted(checks).length, rest: rest.filter(([n]) => n).map(([n, t]) => ` · ${n} ${t}`).join('') }
}
