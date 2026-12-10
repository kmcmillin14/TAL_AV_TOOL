'use client'

import { useProjectState, useVehicleLibrary } from './useProjectState'
import { useMemo } from 'react'
import { projectFleetSettings } from './fleetModel'
import { useProjectSync } from './useProjectSync'
import type { FleetSettings, Flow } from '@/src/calc/types'
import { fleetFromFlows } from '@/src/calc/fleet'

/** Centralizes the Fleet Engine data chain: load project + vehicles, derive flow
 *  metrics, group by vehicle, build settings, compute the FleetSummary. Used by the
 *  Fleet Engine (step3) and the ROM Dashboard (step4). Refreshes on storage/focus. */
export function useFleetData(id: string) {
  const { project, setProject, loaded } = useProjectState(id)
  const library = useVehicleLibrary()
  const vehicles = library.vehicles
  const loading = !loaded || (!!project && library.loading)
  const error = loaded && !project ? 'Project not found.' : library.error

  useProjectSync(id, setProject)

  const vehicleById = useMemo(() => new Map(vehicles.map(v => [v.id, v])), [vehicles])
  const flows: Flow[] = useMemo(() => project?.flows ?? [], [project])

  const settings: FleetSettings = useMemo(() => projectFleetSettings(project ?? {}), [project])
  const { derivedByFlowId, groups, fleet } = useMemo(() => fleetFromFlows(flows, vehicleById, settings), [flows, vehicleById, settings])

  return { project, setProject, vehicles, vehicleById, loading, error, flows, derivedByFlowId, groups, settings, fleet }
}
