// Declarative suitability-gate registry. PURE — no React, no I/O.
// Each gate is a GateSpec whose `run` resolves to a GateResult. qualifyVehicle
// (trafficLight.ts) just walks GATES and applies the GREEN/YELLOW/RED rollup.
// Adding a gate = appending one entry; SP3's comparison grid can iterate GATES.

import type { GateResult, Severity, ApplicationRequirements, LiftTypeNeeded, TransferType } from './types'
import type { Vehicle, LiftClass } from '../lib/vehicleLibrary'
import { RACKING_LOCATIONS } from '../lib/constants/enums'
import { aisleClearance } from './aisleClearance'

const SKIP_REASON = 'No requirement provided'

/** The temperature a refrigerated site is judged at when the customer gives none (°F). */
export const TYPICAL_COOLER_F = 35

/** Human label for each vertical-transfer class (gate reasons + spec display). */
export const LIFT_CLASS_LABEL: Record<LiftClass, string> = {
  forklift: 'Forklift (lifts to height)',
  lift_table: 'Lift table (deck height)',
  floor: 'Floor-to-floor',
}

/** The single source mapping a Step 1 transfer type to its gate requirements:
 *  the transfer mechanism the vehicle must support (`method`, null = "tows carts"),
 *  and the vertical-handling need (`lift`, null = no lift requirement). */
export const TRANSFER_TYPE_SPEC: Record<TransferType, { method: string | null; lift: LiftTypeNeeded | null; tow?: boolean; label: string }> = {
  forklift:     { method: 'Lift', lift: 'to_height', label: 'Forklift — lifts to height' },
  lift_table:   { method: 'Lift', lift: 'matched_height', label: 'Lift table — transfers at deck height' },
  pallet_truck: { method: 'Lift', lift: null, label: 'Pallet truck — floor-to-floor' },
  conveyor:     { method: 'Conveyor', lift: null, label: 'Conveyor' },
  tow_cart:     { method: null, lift: null, tow: true, label: 'Tow cart (tugger)' },
  custom:       { method: 'Custom', lift: null, label: 'Custom' },
}

/** Whether a delivery pattern implies a vertical lift — and therefore a
 *  lift-height hard gate. Shared by the gate engine and the Step 1 form so the
 *  rule has one definition. (Re-exported from trafficLight.ts for consumers.) */
export function deliveryPatternRequiresLift(deliveryPattern?: string | null): boolean {
  return !!deliveryPattern && (
    deliveryPattern.includes('Height') ||
    deliveryPattern === 'Conveyor-Conveyor'
  )
}

export interface GateSpec {
  id: string
  name: string
  severity: Severity
  /** What its inputs belong to: a load (runs once per load) or a pick-up / drop-off move (once per move).
   *  Absent = the site or application, run once. */
  scope?: 'load' | 'move'
  run(vehicle: Vehicle, app: ApplicationRequirements): GateResult
}

function skippedGate(
  gateId: string,
  name: string,
  severity: Severity,
  vehicleValue: string,
  unit?: string,
  skipReason: string = SKIP_REASON,
): GateResult {
  return {
    gateId,
    name,
    severity,
    passed: true,
    skipped: true,
    skipReason,
    vehicleValue,
    requiredValue: '—',
    unit,
    reason: `Not evaluated — ${skipReason.toLowerCase()}`,
  }
}

/** A blank answer that is a review, not a skip (owner, 2026-12-22): load size and Wi-Fi. */
const unansweredGate = (gateId: string, name: string, vehicleValue: string, reason: string): GateResult =>
  ({ gateId, name, severity: 'soft', passed: false, skipped: false, unanswered: true, vehicleValue, requiredValue: 'Not answered', reason })

// ── Factory helpers for the recurring gate shapes ────────────────────────────

/** Numeric comparison gate (weight, ramp, temperatures). `present` decides when
 *  a requirement counts as given; `fmt` renders both the vehicle and required
 *  display strings (unit included). */
function numericGate(o: {
  gateId: string
  name: string
  unit: string
  /** Defaults to 'hard' (RED on fail). 'soft' makes a miss a YELLOW preference. */
  severity?: Severity
  scope?: GateSpec['scope']
  req: (app: ApplicationRequirements) => number | null | undefined
  present: (r: number) => boolean
  veh: (v: Vehicle) => number
  pass: (veh: number, req: number) => boolean
  delta: (veh: number, req: number) => number
  fmt: (n: number) => string
  reason: (passed: boolean, veh: number, req: number, delta: number) => string
}): GateSpec {
  const severity: Severity = o.severity ?? 'hard'
  return {
    id: o.gateId,
    name: o.name,
    severity,
    scope: o.scope,
    run(vehicle, app) {
      const vehVal = o.veh(vehicle)
      const reqRaw = o.req(app)
      if (reqRaw == null || !o.present(reqRaw)) {
        return skippedGate(o.gateId, o.name, severity, o.fmt(vehVal), o.unit)
      }
      const passed = o.pass(vehVal, reqRaw)
      const delta = o.delta(vehVal, reqRaw)
      return {
        gateId: o.gateId,
        name: o.name,
        severity,
        passed,
        skipped: false,
        vehicleValue: o.fmt(vehVal),
        requiredValue: o.fmt(reqRaw),
        vehicleNumeric: vehVal,
        requiredNumeric: reqRaw,
        unit: o.unit,
        delta,
        reason: o.reason(passed, vehVal, reqRaw, delta),
      }
    },
  }
}


/** " (needs a pin topper)" for a vehicle that tows only with an option; empty otherwise. */
const towNote = (v: Vehicle) => (v.towingRequires ? ` (needs a ${v.towingRequires})` : '')

// ── Lift / transfer, by kind of move ─────────────────────────────────────────

/** The higher of the move's two heights (ft); 0 when neither is given or both are the floor. */
const moveHeight = (app: ApplicationRequirements) => Math.max(app.pickHeightFt ?? 0, app.dropHeightFt ?? 0, 0)

/** A lift-gate result. `review` is a soft miss: a figure still has to be confirmed. */
function liftResult(vehicle: Vehicle, verdict: 'pass' | 'review' | 'fail', requiredValue: string, reason: string): GateResult {
  return {
    gateId: 'lift_height', name: 'Lift / Transfer', severity: verdict === 'review' ? 'soft' : 'hard',
    passed: verdict === 'pass', skipped: false,
    vehicleValue: LIFT_CLASS_LABEL[vehicle.calc.liftClass], requiredValue, reason,
  }
}

/** Floor-to-floor pallets (a pallet truck's work): the vehicle must get under a pallet on the floor. A
 *  lift table drives under a stand, so it can't. A height given anyway has to be within reach. */
function floorMove(vehicle: Vehicle, app: ApplicationRequirements): GateResult {
  const hi = moveHeight(app)
  const req = hi > 0 ? `floor pallets, up to ${hi} ft` : 'Floor-to-floor'
  if (vehicle.calc.liftClass === 'lift_table') {
    return liftResult(vehicle, 'fail', req, 'Cannot pick a load up from the floor — it needs a stand or conveyor')
  }
  const reach = vehicle.calc.maxLiftHeightFt ?? 0
  return hi <= reach
    ? liftResult(vehicle, 'pass', req, 'Picks up and sets down on the floor')
    : liftResult(vehicle, 'fail', req, `Reaches ${reach} ft, need ${hi} ft`)
}

/** Transfer at deck height (lift table or conveyor). A forklift needs the reach. A lift table needs every
 *  height given within its deck range (`calc.deckHeightFt`; a review until that is on file). Its deck can
 *  move between two heights, but a conveyor needs both the same (owner, 2026-12-22). */
function deckTransfer(vehicle: Vehicle, app: ApplicationRequirements): GateResult {
  const { liftClass, maxLiftHeightFt, liftStrokeFt, deckHeightFt } = vehicle.calc
  const pick = app.pickHeightFt, drop = app.dropHeightFt
  const hi = pick == null && drop == null ? (app.transferHeightFt ?? 0) : moveHeight(app)
  const req = pick != null && drop != null && pick !== drop ? `${pick} ft → ${drop} ft`
    : hi > 0 ? `transfer at ${hi} ft` : 'Transfer at deck height'
  if (liftClass === 'floor') return liftResult(vehicle, 'fail', req, 'Floor-to-floor only — cannot transfer above the floor')
  if (liftClass === 'forklift') {
    const reach = maxLiftHeightFt ?? 0
    return hi <= reach
      ? liftResult(vehicle, 'pass', req, hi > 0 ? `Forklift reaches ${reach} ft — covers ${hi} ft` : 'Forklift can transfer at deck height')
      : liftResult(vehicle, 'fail', req, `Forklift reaches only ${reach} ft, need ${hi} ft`)
  }
  if (pick != null && drop != null) {
    if (app.transferType === 'conveyor' && Math.abs(pick - drop) > (liftStrokeFt ?? 0) + 0.01) {
      return liftResult(vehicle, 'fail', req, `Conveyors need the same pick-off and drop-off height — this move goes ${pick} → ${drop} ft`)
    }
    if (hi <= 0) return liftResult(vehicle, 'fail', 'Floor-to-floor', 'Cannot pick a load up from the floor — it needs a stand or conveyor')
  }
  if (hi <= 0) return liftResult(vehicle, 'pass', req, 'Lift table can transfer at deck height')
  if (!deckHeightFt) return liftResult(vehicle, 'review', req, `Confirm the vehicle's deck can be set to ${hi} ft`)
  const covers = `Deck covers ${deckHeightFt.min}–${deckHeightFt.max} ft`
  const heights = [pick, drop].filter((h): h is number => h != null)
  const miss = (heights.length ? heights : [hi]).find(h => h < deckHeightFt.min || h > deckHeightFt.max)
  return miss == null ? liftResult(vehicle, 'pass', req, covers) : liftResult(vehicle, 'fail', req, `${covers}, need ${miss} ft`)
}

// ── Gates made of several needs ──────────────────────────────────────────────

interface Need { hard: boolean; need: string; why: string }

/** One gate over a list of needs: RED if any is hard, YELLOW if any is a review, else a pass. */
function needsGate(gateId: string, name: string, vehicleValue: string, needs: Array<Need | false>, required?: string, pass = 'Nothing here needs a review'): GateResult {
  const open = needs.filter((n): n is Need => !!n).sort((a, b) => Number(b.hard) - Number(a.hard))
  return {
    gateId, name, severity: open[0]?.hard ? 'hard' : 'soft', passed: open.length === 0, skipped: false,
    vehicleValue, requiredValue: required ?? (open.map(n => n.need).join(', ') || 'Standard'),
    reason: open.map(n => n.why).join(' · ') || pass,
  }
}

/** Work only a forklift could do, and even then on a review. */
const forkliftOnly = (vehicle: Vehicle, need: string): Need => vehicle.calc.liftClass === 'forklift'
  ? { hard: false, need, why: `${need} — TAL engineering to review` }
  : { hard: true, need, why: `${need} — only a forklift can` }

/** Picks a pallet up on forks: a forklift or a pallet truck, not a deck vehicle or a tugger. */
const hasForks = (v: Vehicle) => v.calc.liftClass !== 'lift_table' && !v.towsCarts

const FORKLIFT_ONLY_STOPS: ReadonlySet<string> = new Set(['Trailer', 'Drive-in rack', 'Pushback rack'])
const REVIEW_CERTS: ReadonlySet<string> = new Set(['ISO 3691-4', 'ANSI B56.5'])

/** One decimal for display: a metric entry converts to a long fraction. */
const round1 = (n: number) => Math.round(n * 10) / 10

/** Any of the moves pulls carts. */
const isTowMove = (app: ApplicationRequirements) =>
  app.transferType === 'tow_cart' || !!app.transfers?.some(t => t.transferType === 'tow_cart')

/** B56.5 clearance at low speed, both sides of the vehicle together. */
const AISLE_CLEAR_FT = aisleClearance(0, 0, 'one').aisleIn / 12

// ── The order every list of checks is shown in, on every vehicle (owner, 2026-12-22): the basics first. ──────

export const CHECK_GROUPS: ReadonlyArray<{ title: string; ids: readonly string[] }> = [
  { title: 'Basics', ids: ['weight', 'load_size', 'payload_type', 'transfer_method', 'lift_height'] },
  { title: 'Space', ids: ['drive_aisle', 'racking_aisle', 'ramp'] },
  { title: 'Pick and drop', ids: ['stop_type', 'cart_train'] },
  { title: 'Pallet details', ids: ['pallet_entry', 'bottom_boards', 'pallet_stacking', 'stretch_wrap'] },
  { title: 'Site', ids: ['outdoor', 'temperature_env', 'site_conditions', 'network', 'special_work', 'certifications'] },
]

// ── The registry (`GATES`, below, is this list in the order above). ───────────

const REGISTRY: readonly GateSpec[] = [
  // ── LOAD ──
  numericGate({
    gateId: 'weight', name: 'Weight Capacity', unit: 'lbs', scope: 'load',
    req: a => a.maxLoadWeightLbs, present: r => r > 0,
    veh: v => v.calc.maxWeightLbs,
    pass: (veh, req) => veh >= req,
    delta: (veh, req) => veh - req,
    fmt: n => `${n.toLocaleString()} lbs`,
    reason: (passed, veh, req, delta) => passed
      ? `Rated ${veh.toLocaleString()} lbs vs. ${req.toLocaleString()} lbs required (${delta.toLocaleString()} lbs headroom)`
      : `Vehicle rated ${veh.toLocaleString()} lbs, need ${req.toLocaleString()} lbs (${Math.abs(delta).toLocaleString()} lbs short)`,
  }),

{ id: 'payload_type', name: 'Payload Type', severity: 'hard', scope: 'load',
    run(vehicle, app) {
      const unitType = app.typicalUnitType?.trim()
      if (!unitType) return skippedGate('payload_type', 'Payload Type', 'hard', vehicle.payloadTypes.join(', ') || 'None')
      if (unitType === 'Other') {
        return {
          gateId: 'payload_type', name: 'Payload Type', severity: 'soft', passed: false, skipped: false,
          vehicleValue: vehicle.payloadTypes.join(', ') || 'None', requiredValue: 'Other',
          reason: 'Load type is Other — confirm what it is and how it is carried',
        }
      }
      // A vehicle qualifies if it carries the load directly, OR tows carts that carry it
      // (a tugger pulling pallet-carts can move pallets).
      const directly = vehicle.payloadTypes.includes(unitType)
      const viaCart = !!vehicle.towsCarts && (vehicle.cartPayloads ?? []).includes(unitType)
      const supports = directly || viaCart
      return {
        gateId: 'payload_type', name: 'Payload Type', severity: 'hard', passed: supports, skipped: false,
        vehicleValue: vehicle.payloadTypes.join(', ') || 'None', requiredValue: unitType,
        reason: directly
          ? `Carries ${unitType}`
          : viaCart
            ? `Tows carts that carry ${unitType}${towNote(vehicle)}`
            : `Does not carry ${unitType}. Carries: ${vehicle.payloadTypes.join(', ') || 'none'}`,
      }
    } },

  // Load size (owner, 2026-12-11): SOFT — an oversized load is a YELLOW review, the engineer still judges
  // physical fit (the 2026-06-13 hard L/W/H gates stay retired). Every declared load (or the singular legacy
  // fields) against the vehicle's max load L/W/H; length and width may swap (the load can turn). A vehicle
  // with no limits on file skips — not ruled in, not ruled out. A vehicle with `calc.maxReviewLoadIn` fails HARD
  // past that size: the ML2 is not reviewed for a load bigger than a standard pallet (owner, 2026-12-22).
  { id: 'load_size', name: 'Load Size', severity: 'soft', scope: 'load',
    run(vehicle, app) {
      const c = vehicle.calc
      const fmtLim = `${c.maxLoadLengthIn ?? '—'} × ${c.maxLoadWidthIn ?? '—'} × ${c.maxLoadHeightIn ?? '—'} in`
      const loads = (app.loads?.length ? app.loads : [{ loadId: '', unitType: app.typicalUnitType, lengthIn: app.loadLengthIn, widthIn: app.loadWidthIn, heightIn: app.loadHeightIn }])
        .filter(l => (l.lengthIn ?? 0) > 0 || (l.widthIn ?? 0) > 0 || (l.heightIn ?? 0) > 0)
      if (c.maxLoadLengthIn == null && c.maxLoadWidthIn == null && c.maxLoadHeightIn == null) {
        return skippedGate('load_size', 'Load Size', 'soft', 'Not on file', undefined, 'No load-size limits in the vehicle data')
      }
      if (!loads.length) return unansweredGate('load_size', 'Load Size', fmtLim, 'Load size not given')
      const within = (v: number | null | undefined, max: number | null | undefined) => !(v && max != null && v > max)
      const fitsIn = (l: typeof loads[number], L?: number | null, W?: number | null, H?: number | null) => within(l.heightIn, H) && (
        (within(l.lengthIn, L) && within(l.widthIn, W)) || (within(l.widthIn, L) && within(l.lengthIn, W)))
      const fits = (l: typeof loads[number]) => fitsIn(l, c.maxLoadLengthIn, c.maxLoadWidthIn, c.maxLoadHeightIn)
      const size = (l: typeof loads[number]) => `${l.lengthIn ?? '—'} × ${l.widthIn ?? '—'} × ${l.heightIn ?? '—'} in`
      const over = loads.filter(l => !fits(l))
      const passed = over.length === 0
      if (passed && loads.some(l => !l.lengthIn || !l.widthIn || !l.heightIn)) {
        return { ...unansweredGate('load_size', 'Load Size', fmtLim, 'Load size is incomplete — give length, width and height'), requiredValue: loads.map(size).join(', ') }
      }
      const cut = c.maxReviewLoadIn
      const tooBig = !!cut && over.some(l => !fitsIn(l, cut.length, cut.width, cut.height))
      return {
        gateId: 'load_size', name: 'Load Size', severity: tooBig ? 'hard' : 'soft', passed, skipped: false,
        vehicleValue: fmtLim, requiredValue: loads.map(size).join(', '),
        reason: passed
          ? `Every load fits within ${fmtLim}`
          : `${over.map(l => `${l.unitType || 'Load'} ${size(l)}`).join(', ')} exceeds the vehicle's ${fmtLim}${tooBig ? '' : ' — TAL to review physical fit'}`,
      }
    },
  },

  // ── TRANSFER ──
  { id: 'transfer_method', name: 'Transfer Method', severity: 'hard', scope: 'move',
    run(vehicle, app) {
      const methods = vehicle.transferMethods.map(tm => tm.method)

      // Step 1 transfer type drives this gate when set.
      if (app.transferType) {
        const spec = TRANSFER_TYPE_SPEC[app.transferType]
        if (spec.tow) {
          const ok = !!vehicle.towsCarts
          return {
            gateId: 'transfer_method', name: 'Transfer Method', severity: 'hard', passed: ok, skipped: false,
            vehicleValue: vehicle.towsCarts ? `Tows carts${towNote(vehicle)}` : (methods.join(', ') || '—'), requiredValue: spec.label,
            reason: ok ? `Tows carts${towNote(vehicle)}` : 'Does not tow carts',
          }
        }
        // Outside the standard options: flagged for TAL, never passed or ruled out (configure-to-order).
        if (app.transferType === 'custom') {
          return {
            gateId: 'transfer_method', name: 'Transfer Method', severity: 'soft', passed: false, skipped: false,
            vehicleValue: methods.join(', ') || '—', requiredValue: spec.label,
            reason: 'Custom transfer — TAL engineering to review',
          }
        }
        const ok = methods.some(m => m.toLowerCase() === spec.method!.toLowerCase())
        return {
          gateId: 'transfer_method', name: 'Transfer Method', severity: 'hard', passed: ok, skipped: false,
          vehicleValue: methods.join(', ') || '—', requiredValue: spec.label,
          reason: ok
            ? `Supports ${spec.method}`
            : `Does not support ${spec.method}. Supports: ${methods.join(', ') || 'none'}`,
        }
      }

      // Legacy: explicit transfer-method string.
      const transferReq = app.transferMethod?.trim()
      if (!transferReq) return skippedGate('transfer_method', 'Transfer Method', 'hard', methods.join(', ') || '—')
      const supports = methods.some(m => m.toLowerCase() === transferReq.toLowerCase())
      return {
        gateId: 'transfer_method', name: 'Transfer Method', severity: 'hard', passed: supports, skipped: false,
        vehicleValue: methods.join(', ') || '—', requiredValue: transferReq,
        reason: supports
          ? `Supports ${transferReq}`
          : `Does not support ${transferReq}. Supports: ${methods.join(', ') || 'none'}`,
      }
    } },

  { id: 'lift_height', name: 'Lift / Transfer', severity: 'hard', scope: 'move',
    run(vehicle, app) {
      const klass = vehicle.calc.liftClass
      const klassLabel = LIFT_CLASS_LABEL[klass]

      // The Step 1 transfer type (preferred) or a legacy explicit lift need drives
      // the gate directly when set — clearer than inferring intent from heights.
      const tt = app.transferType
      const spec = tt ? TRANSFER_TYPE_SPEC[tt] : null
      const need = app.liftTypeNeeded ?? spec?.lift ?? null
      // The height to reach is the higher of pick-off / drop-off; projects saved
      // before those were asked fall back to their single transfer height.
      const liftDrop = app.pickHeightFt != null || app.dropHeightFt != null
        ? Math.max(app.pickHeightFt ?? 0, app.dropHeightFt ?? 0)
        : (app.transferHeightFt ?? 0)
      if (need) {
        if (need === 'floor') {
          // Floor-to-floor needed → no above-floor transfer → every vehicle qualifies.
          return {
            gateId: 'lift_height', name: 'Lift / Transfer', severity: 'hard', passed: true, skipped: false,
            vehicleValue: klassLabel, requiredValue: 'Floor-to-floor',
            reason: 'Floor-to-floor — no above-floor transfer needed',
          }
        }
        if (need === 'matched_height') return deckTransfer(vehicle, app)
        // need === 'to_height' — lift a load up to a height → forklift only.
        const reach = klass === 'forklift' ? (vehicle.calc.maxLiftHeightFt ?? 0) : 0
        const drop = liftDrop
        const ok = klass === 'forklift' && (drop <= 0 || reach >= drop)
        return {
          gateId: 'lift_height', name: 'Lift / Transfer', severity: 'hard', passed: ok, skipped: false,
          vehicleValue: klass === 'forklift' ? `Forklift · ${reach} ft reach` : klassLabel,
          requiredValue: drop > 0 ? `lift to ${drop} ft` : 'lift to height',
          vehicleNumeric: reach, requiredNumeric: drop, unit: 'ft', delta: reach - drop,
          reason: ok
            ? (drop > 0 ? `Forklift reaches ${reach} ft — covers lift to ${drop} ft` : 'Forklift lifts loads to height')
            : klass === 'forklift'
              ? `Forklift reaches only ${reach} ft, need ${drop} ft`
              : `${klassLabel} cannot lift a load up to a height`,
        }
      }

      if (tt === 'pallet_truck') return floorMove(vehicle, app)
      // A conveyor move with a height is a deck transfer; without one it only needs the method.
      if (tt === 'conveyor' && moveHeight(app) > 0) return deckTransfer(vehicle, app)

      // The rest (tow cart, custom, a conveyor with no height given) impose no lift need.
      if (tt) {
        return liftResult(vehicle, 'pass', 'Floor-to-floor', 'No above-floor transfer needed')
      }

      // Resolve pick/drop heights; fall back to the legacy single "lift to"
      // requirement (treated as a floor→drop lift) for pre-pick/drop projects.
      const pick = app.pickHeightFt ?? 0
      const drop = app.dropHeightFt
        ?? (app.pickHeightFt == null ? (app.maxLiftHeightFt ?? 0) : 0)
      const hi = Math.max(pick, drop)
      const typeLabel = klassLabel

      // No above-floor transfer requested → not a differentiator, skip.
      if (hi <= 0) {
        return skippedGate('lift_height', 'Lift / Transfer', 'hard', typeLabel, 'ft')
      }

      const sameHeight = Math.abs(drop - pick) < 0.01
      const reqDesc = sameHeight ? `transfer at ${hi} ft` : `lift ${pick}→${drop} ft`

      if (klass === 'forklift') {
        const reach = vehicle.calc.maxLiftHeightFt ?? 0
        const passed = reach >= hi
        return {
          gateId: 'lift_height', name: 'Lift / Transfer', severity: 'hard', passed, skipped: false,
          vehicleValue: `Forklift · ${reach} ft reach`, requiredValue: reqDesc,
          vehicleNumeric: reach, requiredNumeric: hi, unit: 'ft', delta: reach - hi,
          reason: passed
            ? `Forklift reaches ${reach} ft — covers ${reqDesc}`
            : `Forklift reaches only ${reach} ft, need ${hi} ft`,
        }
      }
      if (klass === 'lift_table') {
        return {
          gateId: 'lift_height', name: 'Lift / Transfer', severity: 'hard', passed: sameHeight, skipped: false,
          vehicleValue: 'Lift table · matched height', requiredValue: reqDesc,
          vehicleNumeric: 0, requiredNumeric: hi, unit: 'ft', delta: 0,
          reason: sameHeight
            ? `Lift table transfers at a matched height (${hi} ft)`
            : `Lift table needs equal pick/drop — application changes elevation ${pick}→${drop} ft`,
        }
      }
      // floor-to-floor: cannot transfer above the ground at all
      return {
        gateId: 'lift_height', name: 'Lift / Transfer', severity: 'hard', passed: false, skipped: false,
        vehicleValue: 'Floor-to-floor', requiredValue: reqDesc,
        vehicleNumeric: 0, requiredNumeric: hi, unit: 'ft', delta: -hi,
        reason: `Floor-to-floor only — cannot ${reqDesc}`,
      }
    } },

  // ── ENVIRONMENT ──
  // Operating environment. Tri-state: unset → skipped ("Not set"); Indoor
  // (false) → green pass (any vehicle works indoors); Outdoor (true) → hard,
  // vehicle must be outdoor-rated.
  { id: 'outdoor', name: 'Operating Environment', severity: 'hard',
    run(vehicle, app) {
      const req = app.outdoorRequired
      const cap = vehicle.specs.outdoorCapable
      if (req == null) return skippedGate('outdoor', 'Operating Environment', 'hard', cap ? 'Outdoor-rated' : 'Indoor only')
      if (req === false) {
        return {
          gateId: 'outdoor', name: 'Operating Environment', severity: 'hard', passed: true, skipped: false,
          vehicleValue: 'Indoor', requiredValue: 'Indoor',
          reason: 'Indoor operation — compatible',
        }
      }
      return {
        gateId: 'outdoor', name: 'Operating Environment', severity: 'hard', passed: cap, skipped: false,
        vehicleValue: cap ? 'Outdoor-rated' : 'Indoor only', requiredValue: 'Outdoor',
        reason: cap ? 'Vehicle rated for outdoor operation' : 'Vehicle is not outdoor-rated',
      }
    } },
  // Temperature environment — ONE gate with answer-driven severity. Unset →
  // skipped ("Not set"); Ambient → green pass; Refrigerated → SOFT (YELLOW) if the
  // vehicle isn't cold-rated;
  // Freezer → HARD (RED) if not freezer-rated.
  // Falls back to the legacy freezerCapable boolean (true ⇒ Freezer).
  { id: 'temperature_env', name: 'Temperature', severity: 'hard',
    run(vehicle, app) {
      const env = app.temperatureEnvironment ?? (app.freezerCapable ? 'freezer' : undefined)
      const cap = vehicle.specs.freezerCapable
      // A temperature the customer gave outside the vehicle's rating rules it out, whatever the environment.
      const { tempMinF: min, tempMaxF: max } = vehicle.specs
      const cold = !cap && app.tempMinF != null && app.tempMinF < min, hot = app.tempMaxF != null && app.tempMaxF > max
      const outside = [cold && `down to ${app.tempMinF}°F`, hot && `up to ${app.tempMaxF}°F`].filter(Boolean)
      if (outside.length) {
        return {
          gateId: 'temperature_env', name: 'Temperature', severity: 'hard', passed: false, skipped: false,
          vehicleValue: `${min} to ${max}°F`, requiredValue: outside.join(', '),
          reason: `Rated ${min} to ${max}°F, site goes ${outside.join(' and ')}`,
        }
      }
      if (env == null) return skippedGate('temperature_env', 'Temperature', 'hard', cap ? 'Freezer-rated' : 'Ambient')
      if (env === 'ambient') {
        return {
          gateId: 'temperature_env', name: 'Temperature', severity: 'hard', passed: true, skipped: false,
          vehicleValue: 'Ambient', requiredValue: 'Ambient',
          reason: 'Ambient environment — no thermal constraint',
        }
      }
      if (env === 'refrigerated') {
        // Always a review unless cold-rated (owner, 2026-12-22); the reason says whether the site is colder
        // than the vehicle's minimum. The customer's own coldest temperature, else a typical cooler.
        const coldest = app.tempMinF ?? TYPICAL_COOLER_F
        const tooCold = !cap && coldest < min
        return {
          gateId: 'temperature_env', name: 'Temperature', severity: 'soft', passed: cap, skipped: false,
          vehicleValue: cap ? 'Freezer-rated' : `Down to ${min}°F`, requiredValue: `Refrigerated, ${coldest}°F`,
          reason: cap ? 'Vehicle rated for cold/refrigerated operation'
            : tooCold ? `Rated down to ${min}°F, site is ${coldest}°F${app.tempMinF == null ? ' (typical cooler)' : ''} — confirm with the vendor`
              : `Rated down to ${min}°F — confirm condensation with the vendor`,
        }
      }
      // freezer
      return {
        gateId: 'temperature_env', name: 'Temperature', severity: 'hard', passed: cap, skipped: false,
        vehicleValue: cap ? 'Freezer-rated' : 'Ambient', requiredValue: 'Freezer',
        reason: cap ? 'Vehicle rated for freezer operation' : 'Vehicle is not freezer-rated',
      }
    } },

  // ── SITE ──
  // Ramp. Unset → skipped; No → green; Yes → judged on its grade: within the vehicle's rating → green,
  // grade not given → YELLOW, over the rating → RED (owner, 2026-12-22). Declared soft so an unanswered
  // ramp doesn't hold a project at INCOMPLETE; the RED comes per answer, as with pallet_stacking. An explicit
  // "Not sure" is a review, never a pass.
  { id: 'ramp', name: 'Ramp', severity: 'soft',
    run(vehicle, app) {
      const veh = vehicle.specs.maxRampGrade
      const legacyRamp = (app.maxRampGrade ?? 0) > 0
      if (app.rampRequired == null && app.unsureAnswers?.includes('rampRequired')) {
        return {
          gateId: 'ramp', name: 'Ramp', severity: 'soft', passed: false, skipped: false,
          vehicleValue: `${veh}%`, requiredValue: 'Ramps — not sure',
          reason: `Not sure if there are ramps — rated ${veh}%, check on the site walk`,
        }
      }
      if (app.rampRequired == null && !legacyRamp) {
        return skippedGate('ramp', 'Ramp', 'soft', `${veh}%`, '%')
      }
      if (app.rampRequired === false) {
        return {
          gateId: 'ramp', name: 'Ramp', severity: 'soft', passed: true, skipped: false,
          vehicleValue: 'No ramps', requiredValue: 'No ramps',
          reason: 'No ramps on site',
        }
      }
      const grade = app.maxRampGrade ?? 0
      const over = grade > veh
      return {
        gateId: 'ramp', name: 'Ramp', severity: over ? 'hard' : 'soft', passed: grade > 0 && !over, skipped: false,
        vehicleValue: `${veh}%`, requiredValue: grade > 0 ? `${grade}%` : 'Ramp on site',
        vehicleNumeric: veh, requiredNumeric: grade, unit: '%', delta: veh - grade,
        reason: grade <= 0 ? `Ramp on site, slope not given — rated ${veh}%`
          : over ? `Ramp is ${grade}%, vehicle is rated ${veh}%`
            : `Ramp of ${grade}% is within the ${veh}% rating`,
      }
    } },

  // ── PALLET ENTRY ──
  { id: 'pallet_entry', name: 'Pallet Entry', severity: 'soft',
    run(vehicle, app) {
      const compat = vehicle.palletEntryCompatibility
      // Not on file = any entry. An empty list = none confirmed, so every entry type is a review.
      if (!compat) return skippedGate('pallet_entry', 'Pallet Entry', 'soft', 'Any')
      const entryType = app.palletEntryType
      if (entryType === 'not_sure' && !compat.length) {
        return {
          gateId: 'pallet_entry', name: 'Pallet Entry', severity: 'soft', passed: false, skipped: false,
          vehicleValue: 'Confirm', requiredValue: 'Not sure', reason: 'Pallet entry not known — confirm the forks suit it',
        }
      }
      if (!entryType || entryType === 'not_sure') return skippedGate('pallet_entry', 'Pallet Entry', 'soft', compat.join(', ') || 'Confirm')
      const passed = compat.includes(entryType as 'stringer' | 'block')
      const entryLabel = entryType === 'stringer' ? 'Stringer (2-way)' : 'Block (4-way)'
      const compatLabel = compat.map(c => c === 'stringer' ? 'Stringer (2-way)' : 'Block (4-way)').join(', ')
      if (!compat.length) {
        return {
          gateId: 'pallet_entry', name: 'Pallet Entry', severity: 'soft', passed: false, skipped: false,
          vehicleValue: 'Confirm', requiredValue: entryLabel, reason: `Confirm the forks suit a ${entryLabel} pallet`,
        }
      }
      return {
        gateId: 'pallet_entry', name: 'Pallet Entry', severity: 'soft', passed, skipped: false,
        vehicleValue: compatLabel, requiredValue: entryLabel,
        reason: passed
          ? `Vehicle compatible with ${entryLabel} pallets`
          : `Vehicle entry (${compatLabel}) may not suit ${entryLabel} pallet — verify approach`,
      }
    } },

  // ── PALLET STACKING ──
  // Only a forklift stacks or destacks (owner, 2026-12-22): everything else fails HARD once stacking is
  // required. No chassis can split or carry an interlocked stack, so pin-and-post and cup-and-cap fail
  // HARD for the forklift too. A flat or unidentified stack is a site-walk review (SOFT) on it.
  // Declared SOFT so an unanswered question doesn't retroactively mark every
  // existing project INCOMPLETE — stacking is a new question, and it is only
  // meaningful for pallet loads. The RED verdict is returned per-answer instead
  // (same dynamic-severity pattern as temperature_env above).
  { id: 'pallet_stacking', name: 'Pallet Stacking', severity: 'soft', scope: 'load',
    run(vehicle, app) {
      if (app.palletStacking == null) {
        return skippedGate('pallet_stacking', 'Pallet Stacking', 'soft', 'Single pallets')
      }
      if (app.palletStacking === 'no') {
        return {
          gateId: 'pallet_stacking', name: 'Pallet Stacking', severity: 'soft',
          passed: true, skipped: false,
          vehicleValue: 'Single pallets', requiredValue: 'No stacking required',
          reason: 'The AGV is not asked to stack or destack',
        }
      }
      if (app.palletStacking === 'not_sure') {
        // An explicit "don't know" cannot pass: the answer it stands in for
        // might be an interlocked stack, which fails hard.
        return {
          gateId: 'pallet_stacking', name: 'Pallet Stacking', severity: 'soft',
          passed: false, skipped: false,
          vehicleValue: 'Single pallets', requiredValue: 'Stacking — not sure',
          reason: 'Whether the AGV must stack or destack is unconfirmed — settle it before quoting',
        }
      }
      const type = app.palletStackingType
      if (type === 'pin_post' || type === 'cup_cap') {
        const label = type === 'pin_post' ? 'Pin and post' : 'Cup and cap'
        return {
          gateId: 'pallet_stacking', name: 'Pallet Stacking', severity: 'hard',
          passed: false, skipped: false,
          vehicleValue: 'Single pallets', requiredValue: `Stacked — ${label}`,
          reason: `${label} stacking interlocks the pallets — no vehicle in the library can stack or destack them`,
        }
      }
      if (vehicle.calc.liftClass !== 'forklift') {
        return {
          gateId: 'pallet_stacking', name: 'Pallet Stacking', severity: 'hard',
          passed: false, skipped: false,
          vehicleValue: 'Cannot stack', requiredValue: 'Stacking required',
          reason: 'Cannot stack or destack — only a forklift can',
        }
      }
      if (type === 'flat' || type === 'other') {
        const label = type === 'flat' ? 'Flat bottom' : 'Other'
        return {
          gateId: 'pallet_stacking', name: 'Pallet Stacking', severity: 'soft',
          passed: false, skipped: false,
          vehicleValue: 'Single pallets', requiredValue: `Stacked — ${label}`,
          reason: `${label} stacking — verify stack stability and handling on a site walk`,
        }
      }
      // Stacked, but nobody said how. Review, not a pass.
      return {
        gateId: 'pallet_stacking', name: 'Pallet Stacking', severity: 'soft',
        passed: false, skipped: false,
        vehicleValue: 'Single pallets', requiredValue: 'Stacked — type not specified',
        reason: 'The AGV must stack or destack, but the stacking type is unanswered — confirm before quoting',
      }
    } },

  // ── SITE CONDITIONS, WI-FI, SPECIAL WORK, STOPS, RACKING AISLE, FORK ACCESS, CART TRAIN (owner, 2026-12-22) ──
  // Declared soft so an unanswered one never holds a project at INCOMPLETE; a RED comes per answer.
  { id: 'site_conditions', name: 'Site Conditions', severity: 'soft',
    run(_vehicle, app) {
      const dust = (app.dustMoisture ?? []).filter(Boolean)
      if (!app.floorCondition && !dust.length) return skippedGate('site_conditions', 'Site Conditions', 'soft', 'Standard site')
      return needsGate('site_conditions', 'Site Conditions', 'Standard site', [
        dust.includes('Wash-down required') && { hard: true, need: 'Wash-down', why: 'Not rated for wash-down' },
        dust.includes('Dusty environment') && { hard: false, need: 'Dusty', why: 'Dust can affect the sensors — confirm on the site walk' },
        app.floorCondition === 'Rough' && { hard: false, need: 'Rough floor', why: 'Rough floor — confirm flatness and joints on the site walk' },
      ])
    } },

  { id: 'network', name: 'Wi-Fi', severity: 'soft',
    run(_vehicle, app) {
      const ok = app.networkReady
      if (ok == null) return unansweredGate('network', 'Wi-Fi', 'Needs Wi-Fi', 'Wi-Fi along the routes not answered — every vehicle needs it')
      return {
        gateId: 'network', name: 'Wi-Fi', severity: ok ? 'soft' : 'hard', passed: ok, skipped: false,
        vehicleValue: 'Needs Wi-Fi', requiredValue: ok ? 'Wi-Fi on the routes' : 'No Wi-Fi on the routes',
        reason: ok ? 'Wi-Fi along the routes' : 'Every vehicle needs Wi-Fi along its routes',
      }
    } },

  { id: 'special_work', name: 'Special Applications', severity: 'soft',
    run(vehicle, app) {
      const picked = app.specialtyApplications ?? []
      const trailer = app.trailerWork ?? picked.some(s => s.startsWith('Trailer'))
      const vna = picked.includes('VNA')
      if (!vna && !trailer && app.trailerWork == null) return skippedGate('special_work', 'Special Applications', 'soft', 'Standard')
      // Trailer work a move already names is judged on that move (stop_type), so a tugger on another move isn't ruled out.
      const moves = app.transfers?.length ? app.transfers : [app]
      const onAMove = moves.some(m => m.pickContext === 'Trailer' || m.dropContext === 'Trailer')
      return needsGate('special_work', 'Special Applications', 'Standard', [
        vna && { hard: true, need: 'Very narrow aisles', why: 'No vehicle in the library works in very narrow aisles' },
        trailer && !onAMove && forkliftOnly(vehicle, 'Trailer loading'),
      ])
    } },

  { id: 'stop_type', name: 'Pick / Drop Location', severity: 'soft', scope: 'move',
    run(vehicle, app) {
      const stops = [...new Set([app.pickContext, app.dropContext].filter((s): s is string => !!s))]
      if (!stops.length) return skippedGate('stop_type', 'Pick / Drop Location', 'soft', 'Standard')
      return needsGate('stop_type', 'Pick / Drop Location', 'Standard',
        stops.filter(s => FORKLIFT_ONLY_STOPS.has(s)).map(s => forkliftOnly(vehicle, s)), stops.join(' → '))
    } },

  // Drive aisle (owner, 2026-12-22): the widest of the vehicle, its load and its cart, plus the B56.5 clearance
  // on both sides. A load may ride either way round: too narrow for its short side → fail, for its long side
  // → review. A cart rolls one way, so its width is its width, and it stands in for the load on it.
  { id: 'drive_aisle', name: 'Drive Aisle', severity: 'soft', scope: 'load',
    run(vehicle, app) {
      const aisle = app.driveAisleWidthFt
      const own = vehicle.calc.widthFt * 12
      const towed = vehicle.towsCarts && isTowMove(app) ? app.cartWidthIn : null
      const cart = towed || (app.typicalUnitType === 'Cart' ? app.loadWidthIn : null)
      const sides = cart ? [cart, cart] : [app.loadLengthIn, app.loadWidthIn]
      const [a, b] = sides.map(n => n || 0)
      const short = Math.min(a, b), long = Math.max(a, b)   // one side given: the other may be narrower → review only
      const needFt = (inches: number) => round1(Math.max(own, inches) / 12 + AISLE_CLEAR_FT)
      const need = needFt(short), needLong = needFt(long)
      if (!aisle) return skippedGate('drive_aisle', 'Drive Aisle', 'soft', `${need} ft to drive`, 'ft')
      const drives = aisle >= need, fits = aisle >= needLong
      const shown = drives ? needLong : need
      const inches = drives ? long : short
      const why = `needs ${shown} ft${inches > own ? ` for the ${round1(inches)} in wide ${cart ? 'cart' : 'load'}` : ''} with 6 in each side`
      return {
        gateId: 'drive_aisle', name: 'Drive Aisle', severity: drives && !fits ? 'soft' : 'hard', passed: fits, skipped: false,
        vehicleValue: `${shown} ft to drive`, requiredValue: `${round1(aisle)} ft aisle`,
        vehicleNumeric: shown, requiredNumeric: aisle, unit: 'ft', delta: aisle - shown,
        reason: fits ? `Room to drive — ${why}`
          : drives ? `Fits only with the load's narrow side across the aisle — its ${round1(long)} in side needs ${needLong} ft`
            : `Too narrow to drive — ${why}`,
      }
    } },

  // Rack aisle (owner, 2026-12-22): a tight aisle is fine to drive down, but the vehicle can't place a load
  // into the rack there. So it is checked only on a move that picks from or drops into racking, against the
  // bare space it turns in (`calc.rackingTurnFt`) plus the B56.5 clearance on both sides: under that but
  // over the bare space → review; tighter → fail.
  { id: 'racking_aisle', name: 'Rack Aisle', severity: 'soft', scope: 'move',
    run(vehicle, app) {
      const aisle = app.rackingAisleWidthFt
      const turn = vehicle.calc.rackingTurnFt
      const need = turn && round1(turn + AISLE_CLEAR_FT)
      const atRack = [app.pickContext, app.dropContext].some(s => !!s && RACKING_LOCATIONS.has(s))
      const vehicleValue = need ? `${need} ft to place` : 'Not on file'
      if (!aisle || !atRack || !turn || !need) return skippedGate('racking_aisle', 'Rack Aisle', 'soft', vehicleValue, 'ft')
      const fits = aisle >= need, turns = aisle >= turn, drives = aisle >= vehicle.calc.widthFt + AISLE_CLEAR_FT
      return {
        gateId: 'racking_aisle', name: 'Rack Aisle', severity: turns ? 'soft' : 'hard', passed: fits, skipped: false,
        vehicleValue, requiredValue: `${round1(aisle)} ft aisle`,
        vehicleNumeric: need, requiredNumeric: aisle, unit: 'ft', delta: aisle - need,
        reason: fits ? `Room to turn and place — needs ${need} ft`
          : turns ? `Can drive this aisle, but turning to place is tight — needs ${need} ft with clearance`
            : drives ? `Can drive this aisle, but can't turn to place into the rack — needs ${need} ft`
              : `Too narrow to drive — the vehicle is ${vehicle.calc.widthFt} ft wide`,
      }
    } },

  // Fork vehicles only: what can stop the forks going in. A deck vehicle or a tugger never enters a pocket.
  { id: 'stretch_wrap', name: 'Stretch Wrap', severity: 'soft',
    run(vehicle, app) {
      if (!hasForks(vehicle)) return skippedGate('stretch_wrap', 'Stretch Wrap', 'soft', 'No forks', undefined, 'No forks to check')
      if (!app.wrapOverPockets) return skippedGate('stretch_wrap', 'Stretch Wrap', 'soft', 'Clear pockets')
      return needsGate('stretch_wrap', 'Stretch Wrap', 'Clear pockets', [
        { hard: false, need: 'Wrap over the pockets', why: 'Loose film or wrap over the pockets — confirm the load can be picked up' },
      ])
    } },
  { id: 'bottom_boards', name: 'Bottom Boards', severity: 'soft',
    run(vehicle, app) {
      const boards = app.bottomBoardsBlock
      if (!hasForks(vehicle)) return skippedGate('bottom_boards', 'Bottom Boards', 'soft', 'No forks', undefined, 'No forks to check')
      if (!boards) return skippedGate('bottom_boards', 'Bottom Boards', 'soft', 'Clear pockets')
      return needsGate('bottom_boards', 'Bottom Boards', 'Clear pockets', [
        boards === 'yes' && { hard: false, need: 'Boards across the bottom', why: 'Bottom boards cross the fork path — confirm the forks and wheels clear them' },
        boards === 'not_sure' && { hard: false, need: 'Not sure', why: 'Bottom boards not known — check a pallet on the site walk' },
      ], undefined, 'Nothing blocks the forks')
    } },

  // The cart train (owner, 2026-12-22): the whole train against what the tugger pulls, and for a vehicle that
  // drives under the cart, whether it fits there. Read only on a tow-cart move, by a vehicle that tows.
  { id: 'cart_train', name: 'Cart Train', severity: 'soft', scope: 'move',
    run(vehicle, app) {
      const c = vehicle.calc
      const { cartsPerTrain: carts, trainWeightLbs: total, cartLengthIn: len, cartWidthIn: wid, cartClearHeightIn: clearH, cartClearWidthIn: clearW } = app
      const vehicleValue = `Pulls ${c.maxWeightLbs.toLocaleString()} lbs`
      if (!vehicle.towsCarts || app.transferType !== 'tow_cart' || ![carts, total, len, wid, clearH, clearW].some(n => n)) {
        return skippedGate('cart_train', 'Cart Train', 'soft', vehicleValue)
      }
      const lbs = (n: number) => `${Math.round(n).toLocaleString()} lbs`
      // A move tied to a load pulls that load; otherwise any of them, so the heaviest.
      const tied = app.loads?.filter(l => l.loadId === app.transferLoadId) ?? []
      const heaviest = tied.length ? tied[0].weightLbs ?? 0 : Math.max(app.maxLoadWeightLbs || 0, ...(app.loads ?? []).map(l => l.weightLbs ?? 0))
      const loadsOnly = !total && carts && heaviest ? carts * heaviest : 0
      const weight = total || loadsOnly
      const under = !!vehicle.drivesUnderCart, highIn = round1((c.heightFt ?? 0) * 12), wideIn = round1(c.widthFt * 12)
      const L = c.maxLoadLengthIn, W = c.maxLoadWidthIn
      const cartOver = (!!len && L != null && len > L) || (!!wid && W != null && wid > W)
      const need = [carts && `${carts} cart${carts === 1 ? '' : 's'}`, weight && lbs(weight), (len || wid) && `${len ? round1(len) : '—'} × ${wid ? round1(wid) : '—'} in`].filter(Boolean).join(', ')
      return needsGate('cart_train', 'Cart Train', vehicleValue, [
        weight > c.maxWeightLbs && { hard: true, need: '', why: `The train weighs ${lbs(weight)}${total ? '' : ' before the carts themselves'}, vehicle pulls ${lbs(c.maxWeightLbs)}` },
        under && !!clearH && clearH <= highIn && { hard: true, need: '', why: `${round1(clearH)} in high under the cart, vehicle is ${highIn} in` },
        under && !!clearW && clearW <= wideIn && { hard: true, need: '', why: `${round1(clearW)} in wide under the cart, vehicle is ${wideIn} in` },
        !total && !!carts && weight <= c.maxWeightLbs && { hard: false, need: '', why: 'Total loaded weight not given — the carts themselves are not counted' },
        cartOver && { hard: false, need: '', why: `Cart is larger than ${L} × ${W} in — TAL to review physical fit` },
      ], need || (under ? 'Space under the cart' : 'Cart details'), 'The train is within the vehicle’s limits')
    } },

  // ── COMPLIANCE ──
  // A certification the vehicle doesn't list rules it out (owner, 2026-12-22), except the two safety
  // standards, which are a review: TAL checks with the vendor. VDA 5050 is an interface, always confirmed.
  { id: 'certifications', name: 'Certifications', severity: 'soft',
    run(vehicle, app) {
      const listed = vehicle.specs.certifications
      const required = app.certifications?.filter(c => c && c.length > 0) ?? []
      if (required.length === 0) return skippedGate('certifications', 'Certifications', 'soft', listed.join(', ') || 'None listed')
      const has = new Set(listed.map(c => c.toLowerCase()))
      return needsGate('certifications', 'Certifications', listed.join(', ') || 'None listed', required.map(c =>
        c === 'VDA 5050' ? { hard: false, need: c, why: 'VDA 5050 — confirm the version with the fleet software' }
          : !has.has(c.toLowerCase()) && (REVIEW_CERTS.has(c)
            ? { hard: false, need: c, why: `Not listed: ${c} — verify with the vendor` }
            : { hard: true, need: c, why: `Not certified: ${c}` })), required.join(', '), 'All required certifications listed')
    } },
]

export const GATES: readonly GateSpec[] = CHECK_GROUPS.flatMap(g => g.ids).map(id => REGISTRY.find(g => g.id === id)!)

/** The requirements that are ACTUALLY GATING this project, derived from the
 *  gate registry itself rather than from a hand-maintained list.
 *
 *  Step 2's "Active Requirements" strip used to name four fields chosen by
 *  hand: Transfer, Pattern, Load and Aisle. Audited 2026-10-09 against the ten
 *  gates in GATES, that list was wrong three ways — it missed every hard gate
 *  except Weight (payload type, transfer method, lift height, outdoor,
 *  temperature) and every soft one (ramp, pallet entry, pallet stacking,
 *  certifications); it advertised Aisle, which is explicitly NOT a gate; and
 *  its Transfer tag read the legacy `transferMethod` field, which the Step 1
 *  form stopped writing when `transferType` replaced it — so on every current
 *  project the tag silently never rendered while the gate was live.
 *
 *  Takes the WHOLE fleet, not a sample. Most gates skip on the requirement
 *  alone, but `pallet_entry` also skips on the vehicle — it needs
 *  `palletEntryCompatibility`, which only three of the six chassis declare. A
 *  single-vehicle sample therefore showed or hid Pallet Entry depending on
 *  which chassis happened to be first in the library (audit, 2026-10-10). A
 *  requirement is active if ANY vehicle is being checked against it, so this
 *  unions across the fleet.
 *
 *  A blank that counts as a review (`unanswered`) is not a requirement, so it is left out here.
 *
 *  Severity takes the STRICTEST a gate reports. `pallet_stacking` and
 *  `temperature_env` set severity per ANSWER rather than per spec, so a gate
 *  declared soft can legitimately come back hard.
 *
 *  Pure — no React, no I/O. */
export function activeRequirements(
  app: ApplicationRequirements,
  fleet: readonly Vehicle[],
): Array<{ id: string; name: string; severity: Severity; value: string }> {
  const out: Array<{ id: string; name: string; severity: Severity; value: string }> = []
  for (const gate of GATES) {
    let hit: { id: string; name: string; severity: Severity; value: string } | null = null
    for (const vehicle of fleet) {
      const r = gate.run(vehicle, app)
      if (r.skipped || r.unanswered) continue
      if (!hit) hit = { id: r.gateId, name: r.name, severity: r.severity, value: r.requiredValue }
      else if (r.severity === 'hard') hit.severity = 'hard'
    }
    if (hit) out.push(hit)
  }
  return out
}
