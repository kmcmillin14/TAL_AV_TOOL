// Traffic Light qualification logic
// PURE FUNCTION — no React, no database, no side effects.
// Gate definitions live in ./gates as a declarative registry; this file walks
// them and applies the GREEN/YELLOW/RED rollup — including the multi-load
// rollup: the load-coupled gates run once per declared load, the transfer-coupled
// gates once per pick-up / drop-off set, everything else once.

import type {
  QualificationResult,
  ApplicationRequirements,
  GateResult,
  LoadSpec,
  LoadVerdict,
  Severity,
  TransferSpec,
  TransferVerdict,
} from './types'
import type { Vehicle } from '../lib/vehicleLibrary'
import { STACKABLE_UNIT_TYPES } from '../lib/constants/enums'
import { GATES, deliveryPatternRequiresLift } from './gates'

// Re-exported for the Step 1 form, which gates the lift-height question on it.
export { deliveryPatternRequiresLift }

/** The gates whose inputs belong to a LOAD (not the application/site). With
 *  multiple loads these run once per load; all other gates run once. */
export const LOAD_COUPLED_GATES = new Set(GATES.filter(g => g.scope === 'load').map(g => g.id))
/** The gates whose inputs belong to a pick-up / drop-off set. With 2+ sets
 *  these run once per set. */
export const TRANSFER_COUPLED_GATES = new Set(GATES.filter(g => g.scope === 'move').map(g => g.id))

/** Project one load onto the requirements shape so the existing gate specs run
 *  unchanged. A blank weight falls back to the project's own only for a single load: beside other loads that
 *  field is the first load's weight, so the blank stays unanswered. */
function loadProjection(app: ApplicationRequirements, load: LoadSpec): ApplicationRequirements {
  return {
    ...app,
    loads: [],
    maxLoadWeightLbs: load.weightLbs ?? ((app.loads?.length ?? 0) > 1 ? 0 : app.maxLoadWeightLbs),
    typicalUnitType: load.unitType,
    loadLengthIn: load.lengthIn,
    loadWidthIn: load.widthIn,
    loadHeightIn: load.heightIn,
    // Stacking is about the pallets: beside a stackable load, a tote or cart isn't asked to stack — so an
    // ML2 on the totes isn't ruled out by the pallets it never touches.
    ...(!STACKABLE_UNIT_TYPES.has(load.unitType) && app.loads?.some(l => STACKABLE_UNIT_TYPES.has(l.unitType))
      ? { palletStacking: undefined, palletStackingType: undefined } : {}),
  }
}

/** Project one pick-up / drop-off set. Set 1 IS the project's fields (legacy
 *  fallbacks included); later sets carry only the new fields, so the legacy
 *  ones are cleared rather than leaking in from set 1. */
function transferProjection(app: ApplicationRequirements, t: TransferSpec, i: number): ApplicationRequirements {
  if (i === 0) return { ...app, transferLoadId: t.loadId }
  return {
    ...app,
    transferLoadId: t.loadId,
    transferType: t.transferType ?? null,
    pickHeightFt: t.pickHeightFt,
    dropHeightFt: t.dropHeightFt,
    pickContext: t.pickContext,
    dropContext: t.dropContext,
    transferMethod: '', liftTypeNeeded: null, transferHeightFt: null, maxLiftHeightFt: null,
  }
}

/** Run a group of coupled gates against one part (a load or a transfer set). */
function runPart(vehicle: Vehicle, app: ApplicationRequirements, ids: Set<string>, label: string | null) {
  const ran = GATES.filter(spec => ids.has(spec.id)).map(spec => spec.run(vehicle, app))
  const passed = !ran.some(g => g.severity === 'hard' && !g.skipped && !g.passed)
  // With several parts, suffix the row so Step 2's breakdown reads per part
  // ("Payload Type — Tote"); a single part keeps clean names.
  const named = label ? ran.map(r => ({ ...r, name: `${r.name} — ${label}`, part: { label, passed } })) : ran
  const hard = named.filter(g => g.severity !== 'soft'), soft = named.filter(g => g.severity === 'soft')
  const failed = hard.filter(g => !g.skipped && !g.passed)
  const reviews = soft.filter(g => !g.skipped && !g.passed)
  return {
    hard, soft,
    passed,
    skipped: hard.length > 0 && hard.every(g => g.skipped),
    review: passed && reviews.length > 0,
    failedGates: failed.map(g => g.gateId),
    reason: (failed.length ? failed : reviews).map(g => g.reason).join(' · '),
  }
}

export function qualifyVehicle(vehicle: Vehicle, app: ApplicationRequirements): QualificationResult {
  const loads = app.loads ?? []
  const useLoads = loads.length > 0
  const transfers = app.transfers ?? []
  const useTransfers = transfers.length > 1

  const hardGates: GateResult[] = []
  const softPreferences: GateResult[] = []

  // Load-independent gates (environment, certs…) — and, on the legacy no-loads
  // / single-transfer path, the coupled gates against the singular fields,
  // preserving pre-loads behavior bit-for-bit.
  for (const spec of GATES) {
    if (useLoads && LOAD_COUPLED_GATES.has(spec.id)) continue
    if (useTransfers && TRANSFER_COUPLED_GATES.has(spec.id)) continue
    const result = spec.run(vehicle, app)
    // Group by the RESULT's severity, not the spec's — a gate may decide its
    // severity from the answer (e.g. Temperature: Refrigerated = soft/YELLOW,
    // Freezer = hard/RED).
    if (result.severity === 'soft') softPreferences.push(result)
    else hardGates.push(result)
  }
  const independentHardFail = hardGates.some(g => !g.skipped && !g.passed)

  // A part the vehicle can't take is not a fault while it takes at least one
  // other part of the same kind — a mixed fleet splits the loads and moves (an
  // ML2 on totes, a CB18 on heavy pallets). So a failed part's soft reviews
  // (e.g. load size) don't count against the vehicle either.
  const ignoredSoft = new Set<GateResult>()
  const partResults = new Map<string, GateResult[]>()
  /** A part the load-to-move tie rules out: its own results no longer count. */
  const ruleOut = (id: string) => partResults.get(id)?.forEach(g => { if (g.part) g.part.passed = false; ignoredSoft.add(g) })

  // Per-transfer evaluation of the transfer-coupled gates.
  let perTransfer: TransferVerdict[] | undefined
  if (useTransfers) {
    perTransfer = transfers.map((t, i) => {
      const r = runPart(vehicle, transferProjection(app, t, i), TRANSFER_COUPLED_GATES, t.label)
      hardGates.push(...r.hard)
      softPreferences.push(...r.soft)
      if (!r.passed) r.soft.forEach(g => ignoredSoft.add(g))
      partResults.set(`move ${t.transferId}`, [...r.hard, ...r.soft])
      return { transferId: t.transferId, label: t.label, passed: r.passed, skipped: r.skipped, review: r.review, failedGates: r.failedGates, reason: r.reason }
    })
  }

  // Per-load evaluation of the load-coupled gates.
  let perLoad: LoadVerdict[] | undefined
  if (useLoads) {
    perLoad = loads.map(load => {
      const label = load.label || load.unitType || 'Load'
      const r = runPart(vehicle, loadProjection(app, load), LOAD_COUPLED_GATES, loads.length > 1 ? label : null)
      hardGates.push(...r.hard)
      softPreferences.push(...r.soft)
      if (!r.passed) r.soft.forEach(g => ignoredSoft.add(g))
      partResults.set(`load ${load.loadId}`, [...r.hard, ...r.soft])
      return { loadId: load.loadId, unitType: load.unitType, label, passed: r.passed, skipped: r.skipped, review: r.review, failedGates: r.failedGates, reason: r.reason }
    })
  }

  // A move tied to a load needs a vehicle that takes both. Without this, a vehicle that carries only the
  // pallets and does only the tote conveyor passes one load and one move, and can do neither job.
  if (perLoad && perTransfer) {
    const loadOf = (i: number) => perLoad!.find(l => l.loadId === transfers[i].loadId)
    const moves = perTransfer
    perTransfer = moves.map((t, i) => {
      const load = loadOf(i)
      if (!t.passed || !load || load.passed) return t
      ruleOut(`move ${t.transferId}`)
      return { ...t, passed: false, skipped: false, review: false, failedGates: load.failedGates, reason: `Does not take ${load.label}` }
    })
    perLoad = perLoad.map(l => {
      const own = moves.filter((_, i) => { const load = loadOf(i); return !load || load.loadId === l.loadId })
      if (!l.passed || !own.length || own.some(t => t.passed)) return l
      ruleOut(`load ${l.loadId}`)
      return { ...l, passed: false, skipped: false, review: false, failedGates: own[0].failedGates, reason: `Cannot do its move: ${own[0].reason}` }
    })
  }

  // Rollup. Load-independent hard fail → RED, always. Loads and pick-up /
  // drop-off sets alike: no part passes → RED; otherwise the vehicle is judged
  // on the parts it takes (the card says how many) — GREEN unless something it
  // does take asks for review.
  // The perLoad / perTransfer keys are omitted (not set undefined) on the legacy
  // path so the result shape — and the characterization snapshot — is unchanged.
  const detail = { ...(perLoad ? { perLoad } : {}), ...(perTransfer ? { perTransfer } : {}) }
  if (independentHardFail) return { status: 'RED', hardGates, softPreferences, ...detail }
  for (const parts of [perLoad, perTransfer]) {
    if (parts && !parts.some(l => l.passed)) return { status: 'RED', hardGates, softPreferences, ...detail }
  }

  // No hard gate fails. If any hard gate is still unanswered, qualification
  // isn't done — show INCOMPLETE ("In Progress") rather than claim Compatible.
  const hardIncomplete = hardGates.some(g => g.skipped)
  if (hardIncomplete) return { status: 'INCOMPLETE', hardGates, softPreferences, ...detail }

  const softFail = softPreferences.some(g => !g.skipped && !g.passed && !ignoredSoft.has(g))
  if (softFail) return { status: 'YELLOW', hardGates, softPreferences, ...detail }

  return { status: 'GREEN', hardGates, softPreferences, ...detail }
}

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
  // Every load and every move is checked, so each vehicle's own results are the list.
  const results = fleet.map(v => { const q = qualifyVehicle(v, app); return [...q.hardGates, ...q.softPreferences] })
  return GATES.flatMap(gate => {
    const perVehicle = results.map(rs => rs.filter(r => r.gateId === gate.id && !r.skipped && !r.unanswered)).filter(rs => rs.length)
    if (!perVehicle.length) return []
    return [{
      id: gate.id, name: gate.name,
      severity: perVehicle.flat().some(r => r.severity === 'hard') ? 'hard' as const : perVehicle[0][0].severity,
      value: [...new Set(perVehicle[0].map(r => r.requiredValue))].join(' · '),
    }]
  })
}
