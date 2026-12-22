// Declarative suitability-gate registry. PURE — no React, no I/O.
// Each gate is a GateSpec whose `run` resolves to a GateResult. qualifyVehicle
// (trafficLight.ts) just walks GATES and applies the GREEN/YELLOW/RED rollup.
// Adding a gate = appending one entry; SP3's comparison grid can iterate GATES.

import type { GateResult, Severity, ApplicationRequirements, LiftTypeNeeded, TransferType } from './types'
import type { Vehicle, LiftClass } from '../lib/vehicleLibrary'

const SKIP_REASON = 'No requirement provided'

/** Human label for each vertical-transfer class (gate reasons + spec display). */
export const LIFT_CLASS_LABEL: Record<LiftClass, string> = {
  forklift: 'Forklift (lifts to height)',
  lift_table: 'Lift table (matched height)',
  floor: 'Floor-to-floor',
}

/** The single source mapping a Step 1 transfer type to its gate requirements:
 *  the transfer mechanism the vehicle must support (`method`, null = "tows carts"),
 *  and the vertical-handling need (`lift`, null = no lift requirement). */
export const TRANSFER_TYPE_SPEC: Record<TransferType, { method: string | null; lift: LiftTypeNeeded | null; tow?: boolean; label: string }> = {
  forklift:     { method: 'Lift', lift: 'to_height', label: 'Forklift — lifts to height' },
  lift_table:   { method: 'Lift', lift: 'matched_height', label: 'Lift table — same-height transfer' },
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

// ── The registry. Order = display order in Step 2's matrix bar/tooltip, grouped
//    by concern: LOAD → TRANSFER → ENVIRONMENT → SITE → COMPLIANCE. ────────────

export const GATES: readonly GateSpec[] = [
  // ── LOAD ──
  numericGate({
    gateId: 'weight', name: 'Weight Capacity', unit: 'lbs',
    req: a => a.maxLoadWeightLbs, present: r => r > 0,
    veh: v => v.calc.maxWeightLbs,
    pass: (veh, req) => veh >= req,
    delta: (veh, req) => veh - req,
    fmt: n => `${n.toLocaleString()} lbs`,
    reason: (passed, veh, req, delta) => passed
      ? `Rated ${veh.toLocaleString()} lbs vs. ${req.toLocaleString()} lbs required (${delta.toLocaleString()} lbs headroom)`
      : `Vehicle rated ${veh.toLocaleString()} lbs, need ${req.toLocaleString()} lbs (${Math.abs(delta).toLocaleString()} lbs short)`,
  }),

{ id: 'payload_type', name: 'Payload Type', severity: 'hard',
    run(vehicle, app) {
      const unitType = app.typicalUnitType?.trim()
      if (!unitType) return skippedGate('payload_type', 'Payload Type', 'hard', vehicle.payloadTypes.join(', ') || 'None')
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
  // with no limits on file skips — not ruled in, not ruled out.
  { id: 'load_size', name: 'Load Size', severity: 'soft',
    run(vehicle, app) {
      const c = vehicle.calc
      const fmtLim = `${c.maxLoadLengthIn ?? '—'} × ${c.maxLoadWidthIn ?? '—'} × ${c.maxLoadHeightIn ?? '—'} in`
      const loads = (app.loads?.length ? app.loads : [{ loadId: '', unitType: app.typicalUnitType, lengthIn: app.loadLengthIn, widthIn: app.loadWidthIn, heightIn: app.loadHeightIn }])
        .filter(l => (l.lengthIn ?? 0) > 0 || (l.widthIn ?? 0) > 0 || (l.heightIn ?? 0) > 0)
      if (!loads.length) return skippedGate('load_size', 'Load Size', 'soft', fmtLim)
      if (c.maxLoadLengthIn == null && c.maxLoadWidthIn == null && c.maxLoadHeightIn == null) {
        return skippedGate('load_size', 'Load Size', 'soft', 'Not on file', undefined, 'No load-size limits in the vehicle data')
      }
      const within = (v: number | null | undefined, max: number | null | undefined) => !(v && max != null && v > max)
      const fits = (l: typeof loads[number]) => within(l.heightIn, c.maxLoadHeightIn) && (
        (within(l.lengthIn, c.maxLoadLengthIn) && within(l.widthIn, c.maxLoadWidthIn)) ||
        (within(l.widthIn, c.maxLoadLengthIn) && within(l.lengthIn, c.maxLoadWidthIn)))
      const size = (l: typeof loads[number]) => `${l.lengthIn ?? '—'} × ${l.widthIn ?? '—'} × ${l.heightIn ?? '—'} in`
      const over = loads.filter(l => !fits(l))
      const passed = over.length === 0
      return {
        gateId: 'load_size', name: 'Load Size', severity: 'soft', passed, skipped: false,
        vehicleValue: fmtLim, requiredValue: loads.map(size).join(', '),
        reason: passed
          ? `Every load fits within ${fmtLim}`
          : `${over.map(l => `${l.unitType || 'Load'} ${size(l)}`).join(', ')} exceeds the vehicle's ${fmtLim} — TAL to review physical fit`,
      }
    },
  },

  // ── TRANSFER ──
  { id: 'transfer_method', name: 'Transfer Method', severity: 'hard',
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

  { id: 'lift_height', name: 'Lift / Transfer', severity: 'hard',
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
        if (need === 'matched_height') {
          const ok = klass === 'forklift' || klass === 'lift_table'
          return {
            gateId: 'lift_height', name: 'Lift / Transfer', severity: 'hard', passed: ok, skipped: false,
            vehicleValue: klassLabel, requiredValue: 'Same-height transfer',
            reason: ok
              ? `${klassLabel} can transfer at a matched height`
              : 'Floor-to-floor only — cannot transfer above the floor',
          }
        }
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

      // Transfer type chosen but it imposes no lift requirement (pallet truck /
      // conveyor / tow cart / custom) → floor-to-floor, every vehicle qualifies.
      if (tt) {
        return {
          gateId: 'lift_height', name: 'Lift / Transfer', severity: 'hard', passed: true, skipped: false,
          vehicleValue: klassLabel, requiredValue: 'Floor-to-floor',
          reason: 'No above-floor transfer needed',
        }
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
  // skipped ("Not set"); Ambient → green pass; Refrigerated → SOFT (YELLOW) if
  // the vehicle isn't cold-rated; Freezer → HARD (RED) if not freezer-rated.
  // Falls back to the legacy freezerCapable boolean (true ⇒ Freezer).
  { id: 'temperature_env', name: 'Temperature', severity: 'hard',
    run(vehicle, app) {
      const env = app.temperatureEnvironment ?? (app.freezerCapable ? 'freezer' : undefined)
      const cap = vehicle.specs.freezerCapable
      if (env == null) return skippedGate('temperature_env', 'Temperature', 'hard', cap ? 'Freezer-rated' : 'Ambient')
      if (env === 'ambient') {
        return {
          gateId: 'temperature_env', name: 'Temperature', severity: 'hard', passed: true, skipped: false,
          vehicleValue: 'Ambient', requiredValue: 'Ambient',
          reason: 'Ambient environment — no thermal constraint',
        }
      }
      if (env === 'refrigerated') {
        return {
          gateId: 'temperature_env', name: 'Temperature', severity: 'soft', passed: cap, skipped: false,
          vehicleValue: cap ? 'Freezer-rated' : 'Ambient', requiredValue: 'Refrigerated',
          reason: cap ? 'Vehicle rated for cold/refrigerated operation' : 'Refrigerated rating unconfirmed — verify with vendor',
        }
      }
      // freezer
      return {
        gateId: 'temperature_env', name: 'Temperature', severity: 'hard', passed: cap, skipped: false,
        vehicleValue: cap ? 'Freezer-rated' : 'Ambient', requiredValue: 'Freezer',
        reason: cap ? 'Vehicle rated for freezer operation' : 'Vehicle is not freezer-rated',
      }
    } },

  // Min/Max Temperature are NO LONGER gates — the Temperature Environment tier
  // (Ambient/Refrigerated/Freezer) is the single temperature qualifier. tempMinF/
  // tempMaxF remain informational (spec sheet, exports), not qualification inputs.

  // ── SITE ──
  // Ramp. Tri-state: unset → skipped ("Not set"); No (false) → green pass; Yes
  // (true, or legacy maxRampGrade > 0) → soft YELLOW site review regardless of
  // rated grade. Soft — never blocks.
  { id: 'ramp', name: 'Ramp', severity: 'soft',
    run(vehicle, app) {
      const veh = vehicle.specs.maxRampGrade
      const legacyRamp = (app.maxRampGrade ?? 0) > 0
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
      return {
        gateId: 'ramp', name: 'Ramp', severity: 'soft', passed: false, skipped: false,
        vehicleValue: `${veh}%`, requiredValue: grade > 0 ? `${grade}%` : 'Ramp on site',
        vehicleNumeric: veh, requiredNumeric: grade, unit: '%', delta: veh - grade,
        reason: grade > 0
          ? `Ramp on site (${grade}%) — verify gradeability (rated ${veh}%)`
          : `Ramp on site — verify gradeability (rated ${veh}%)`,
      }
    } },

  // ── PALLET ENTRY ──
  { id: 'pallet_entry', name: 'Pallet Entry', severity: 'soft',
    run(vehicle, app) {
      const compat = vehicle.palletEntryCompatibility
      if (!compat || compat.length === 0) return skippedGate('pallet_entry', 'Pallet Entry', 'soft', 'Any')
      const entryType = app.palletEntryType
      if (!entryType || entryType === 'not_sure') return skippedGate('pallet_entry', 'Pallet Entry', 'soft', compat.join(', '))
      const passed = compat.includes(entryType as 'stringer' | 'block')
      const entryLabel = entryType === 'stringer' ? 'Stringer (2-way)' : 'Block (4-way)'
      const compatLabel = compat.map(c => c === 'stringer' ? 'Stringer (2-way)' : 'Block (4-way)').join(', ')
      return {
        gateId: 'pallet_entry', name: 'Pallet Entry', severity: 'soft', passed, skipped: false,
        vehicleValue: compatLabel, requiredValue: entryLabel,
        reason: passed
          ? `Vehicle compatible with ${entryLabel} pallets`
          : `Vehicle entry (${compatLabel}) may not suit ${entryLabel} pallet — verify approach`,
      }
    } },

  // ── PALLET STACKING ──
  // Severity is a property of the stack, not of any vehicle: no chassis in the
  // library can split or carry an interlocked stack, so pin-and-post and
  // cup-and-cap fail HARD for everything. A flat or unidentified stack is a
  // site-walk review (SOFT) — it may be handleable, but not without eyes on it.
  // Declared SOFT so an unanswered question doesn't retroactively mark every
  // existing project INCOMPLETE — stacking is a new question, and it is only
  // meaningful for pallet loads. The RED verdict is returned per-answer instead
  // (same dynamic-severity pattern as temperature_env above).
  { id: 'pallet_stacking', name: 'Pallet Stacking', severity: 'soft',
    run(_vehicle, app) {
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

  // ── COMPLIANCE ──
  { id: 'certifications', name: 'Certifications', severity: 'soft',
    run(vehicle, app) {
      const requiredCerts = app.certifications?.filter(c => c && c.length > 0) ?? []
      if (requiredCerts.length === 0) {
        return skippedGate('certifications', 'Certifications', 'soft', vehicle.specs.certifications.join(', ') || 'None listed')
      }
      const vehicleCertsLower = vehicle.specs.certifications.map(c => c.toLowerCase())
      const missing = requiredCerts.filter(c => !vehicleCertsLower.includes(c.toLowerCase()))
      const passed = missing.length === 0
      return {
        gateId: 'certifications', name: 'Certifications', severity: 'soft', passed, skipped: false,
        vehicleValue: vehicle.specs.certifications.join(', ') || 'None listed', requiredValue: requiredCerts.join(', '),
        reason: passed
          ? 'All required certifications listed'
          : `Not listed: ${missing.join(', ')} — verify availability with vendor`,
      }
    } },
]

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
      if (r.skipped) continue
      if (!hit) hit = { id: r.gateId, name: r.name, severity: r.severity, value: r.requiredValue }
      else if (r.severity === 'hard') hit.severity = 'hard'
    }
    if (hit) out.push(hit)
  }
  return out
}
