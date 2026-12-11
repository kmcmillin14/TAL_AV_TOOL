// The fit check's summaries, pure (no React, no storage):
// - roadStatus: Sizing's fit note (spec: Fleet Engine, *Fit note*) — which flows use a vehicle that fails this site.
// - fitSummary: Intake's fit panel (spec: Step 1, *Fit check panel*) — how much the fit check can read yet.

import type { StoredProject } from './storage'
import type { Vehicle } from './vehicleLibrary'
import { appRequirementsFromProject } from './appRequirements'
import { activeRequirements, GATES } from '../calc/gates'
import { qualifyVehicle } from '../calc/trafficLight'

/** A Sizing flow whose vehicle fails this site's hard gates. */
export interface MisfitFlow { flowId: string; route: string; vehicleName: string; gate: string }

export interface RoadStatus {
  /** Intake has at least one live gate answered — the library then shows fit verdicts. */
  answered: boolean
  /** Flows using a vehicle that is RED at this site — only when answered. */
  misfits: MisfitFlow[]
}

export function roadStatus(project: StoredProject, vehicles: Vehicle[]): RoadStatus {
  const req = appRequirementsFromProject(project)
  const answered = activeRequirements(req, vehicles).length > 0
  if (!answered) return { answered, misfits: [] }
  const byId = new Map(vehicles.map(v => [v.id, v]))
  const misfits = (project.flows ?? []).flatMap(f => {
    const v = f.vehicleId ? byId.get(f.vehicleId) : undefined
    const r = v ? qualifyVehicle(v, req) : undefined
    if (!v || r?.status !== 'RED') return []
    const gate = r.hardGates.find(g => !g.skipped && !g.passed)?.name ?? 'a hard requirement'
    return [{ flowId: f.id, route: `${f.origin || 'Origin'} → ${f.destination || 'Destination'}`, vehicleName: v.name, gate }]
  })
  return { answered, misfits }
}

export interface FitSummary {
  /** Fit checks Intake's answers switch on (activeRequirements) — of `total` in the gate registry. */
  answered: number
  total: number
  compatible: number
  incompatible: number
}

export function fitSummary(project: StoredProject, vehicles: Vehicle[]): FitSummary {
  const req = appRequirementsFromProject(project)
  const answered = activeRequirements(req, vehicles).length
  let compatible = 0, incompatible = 0
  if (answered) for (const v of vehicles) {
    const s = qualifyVehicle(v, req).status
    if (s === 'GREEN') compatible++
    else if (s === 'RED') incompatible++
  }
  return { answered, total: GATES.length, compatible, incompatible }
}
