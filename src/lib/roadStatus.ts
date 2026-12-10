// Sizing's fit check (spec: Fleet Engine, *Fit note*): which flows use a vehicle that fails this site, and
// whether the site has been answered at all. Pure — no React, no storage.

import type { StoredProject } from './storage'
import type { Vehicle } from './vehicleLibrary'
import { appRequirementsFromProject } from './appRequirements'
import { activeRequirements } from '../calc/gates'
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
