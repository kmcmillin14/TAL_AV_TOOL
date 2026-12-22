// One vehicle's fit result as a list of checks — shared by the card's bar and hover, the review panel and the
// phone sheet, so the three never count or word it differently. Pure.
import type { GateResult, QualificationResult } from '@/src/calc/types'
import { LOAD_COUPLED_GATES, TRANSFER_COUPLED_GATES } from '@/src/calc/trafficLight'

/** 'off' = a load or move this vehicle doesn't take while it takes another: neutral, not a fault. */
export type CheckState = 'pass' | 'fail' | 'soft' | 'skip' | 'off'
export interface FitCheck {
  key: string
  name: string
  state: CheckState
  /** A review only because the question is blank. */
  unanswered?: boolean
  reason: string
  /** What the site asks and what the vehicle offers; absent on a load or move row. */
  site?: string
  vehicle?: string
  /** The Step 1 section that asks it. */
  section: string
  group?: string
  badge: string
}

const BADGE: Record<CheckState, string> = { pass: 'Pass', fail: 'Fail', soft: 'Review', skip: 'Not set', off: 'Not taken' }

/** Gate → the Step 1 section that asks it (FORM_SECTIONS ids). Anything unlisted is a site answer. */
const SECTION: Record<string, string> = {
  weight: 'section-01', payload_type: 'section-01', load_size: 'section-01', pallet_entry: 'section-01', pallet_stacking: 'section-01',
  fork_access: 'section-01', transfer_method: 'section-02', lift_height: 'section-02', stop_type: 'section-02',
  cart_train: 'section-02', certifications: 'section-04',
}

const stateOf = (g: GateResult): CheckState => (g.skipped ? 'skip' : g.passed ? 'pass' : g.severity === 'hard' ? 'fail' : 'soft')

/** Every hard gate (answered or not), the soft gates in play, and with 2+ loads or moves one row for each. */
export function fitChecks(result: QualificationResult): FitCheck[] {
  const byLoad = (result.perLoad?.length ?? 0) > 1 ? result.perLoad! : null
  const byMove = result.perTransfer ?? null
  const folded = (g: GateResult) =>
    (byLoad && LOAD_COUPLED_GATES.has(g.gateId)) || (byMove && TRANSFER_COUPLED_GATES.has(g.gateId))
  const parts = (rows: Array<{ id: string; label: string; passed: boolean; skipped: boolean; review: boolean; failedGates: string[]; reason: string }>, group: string, section: string, off: string): FitCheck[] => {
    const takesOne = rows.some(r => r.passed)
    return rows.map(r => {
      const state: CheckState = !r.passed ? (takesOne ? 'off' : 'fail') : r.skipped ? 'skip' : r.review ? 'soft' : 'pass'
      return {
        key: r.id, name: r.label, state, reason: r.reason, group,
        section: r.failedGates.length ? SECTION[r.failedGates[0]] ?? 'section-03' : section,
        badge: state === 'off' ? off : BADGE[state],
      }
    })
  }
  return [
    ...[...result.hardGates, ...result.softPreferences.filter(g => !g.skipped)].filter(g => !folded(g)).map(g => {
      const state = stateOf(g)
      return {
        key: g.gateId + g.name, name: g.name, state, unanswered: g.unanswered, reason: g.reason,
        site: g.skipped ? 'Not answered' : g.requiredValue, vehicle: g.vehicleValue, badge: BADGE[state],
        // Wrap is one of Pricing's load checks, asked with the installation questions.
        section: g.gateId === 'fork_access' && g.requiredValue.startsWith('Wrap') ? 'section-06' : SECTION[g.gateId] ?? 'section-03',
      }
    }),
    ...parts((byLoad ?? []).map(l => ({ ...l, id: `load-${l.loadId}` })), 'Loads', 'section-01', 'Not carried'),
    ...parts((byMove ?? []).map(t => ({ ...t, id: `transfer-${t.transferId}` })), 'Pick-ups and drop-offs', 'section-02', 'Not done'),
  ]
}

/** Checks passed, over the ones that apply (a load or move it doesn't take isn't a check it failed). */
export function checkCount(checks: FitCheck[]): { passed: number; of: number } {
  return { passed: checks.filter(c => c.state === 'pass').length, of: checks.filter(c => c.state !== 'off').length }
}
