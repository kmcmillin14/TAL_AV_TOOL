'use client'

import { useMemo, useState } from 'react'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { StoredProject } from '@/src/lib/storage'
import type { FleetSummary } from '@/src/calc/types'
import { pricingInputConfidence, pricingGate, type GateAxis } from '@/src/lib/romComplexityFromProject'
import { complexityAnswersFromProject } from '@/src/lib/complexityMatrix'
import {
  resolveRomSellPriceLine, resolveFleetSellPriceTotal, resolveFleetComplexityBaseline, romOptionCatalog,
  type RomSellPriceLine, type RomSellPriceOverride,
} from '@/src/lib/romSellPriceLine'
import RomQuotation from './RomQuotation'
import TierDivergedNote, { TierAdjust } from './RomPriceDrivers'

interface Props {
  project: StoredProject
  fleet: FleetSummary
  vehicleById: Map<string, Vehicle>
  /** Writes the project and refreshes the page (the complexity matrices answer Step 1's fields). */
  onPatch: (patch: Partial<StoredProject>) => void
}

/** Pricing (Step 05) — the fleet's investment summary (spec: Step 05, *Investment summary*), with
 *  the per-vehicle tier overrides inside each bucket's question pop-up.
 *
 *  Every figure comes from the shared resolver (src/lib/romSellPriceLine.ts)
 *  that the Dashboard (via src/lib/fleetModel.ts) and the PPTX appendix also
 *  call, so the three surfaces can't drift. Options are a project-wide,
 *  once-only cost and professional services is charged once per fleet-manager
 *  platform — both handled in src/calc/fleetSellPrice.ts, never per vehicle. */
export default function RomFleetSellPrice({ project, fleet, vehicleById, onPatch }: Props) {
  const assignedGroups = useMemo(() => fleet.groups.filter(g => g.fleetSold > 0), [fleet.groups])
  const [overrides, setOverrides] = useState(project.romSellPriceOverrides ?? {})
  // Which bucket's configure card is open: its Configure button and its Edit answers link both open it.
  const [configuring, setConfiguring] = useState<GateAxis | null>(null)

  const answers = useMemo(() => complexityAnswersFromProject(project), [project])
  const confidence = useMemo(() => pricingInputConfidence(project), [project])
  const gate = useMemo(() => pricingGate(project), [project])
  const baseline = useMemo(
    () => resolveFleetComplexityBaseline(project, fleet.totalFleetSold),
    [project, fleet.totalFleetSold]
  )

  const lines = useMemo(() => {
    const resolved: RomSellPriceLine[] = []
    for (const g of assignedGroups) {
      const vehicle = vehicleById.get(g.vehicleId)
      if (!vehicle) continue
      const line = resolveRomSellPriceLine(vehicle, g, fleet.totalFleetSold, answers, overrides[g.vehicleId])
      if (line) resolved.push(line)
    }
    return resolved
  }, [assignedGroups, vehicleById, fleet.totalFleetSold, answers, overrides])

  const fleetTotal = useMemo(() => resolveFleetSellPriceTotal(project, lines), [project, lines])
  const options = useMemo(() => romOptionCatalog(lines), [lines])
  const selections = project.romOptions ?? {}

  const setOverride = (vehicleId: string, patch: Partial<RomSellPriceOverride>) => {
    const next = { ...overrides, [vehicleId]: { ...overrides[vehicleId], ...patch } }
    setOverrides(next)
    onPatch({ romSellPriceOverrides: next })
  }

  const selectOption = (id: string, qty: number) => {
    const { [id]: _drop, ...rest } = selections
    onPatch({ romOptions: qty > 0 ? { ...rest, [id]: qty } : rest })
  }

  if (assignedGroups.length === 0) {
    return (
      <p className="rom-sp-empty">
        No vehicles assigned to any flow yet — ROM configuration appears once the engineer
        assigns a vehicle in the Fleet Engine.
      </p>
    )
  }

  return (
    <div className="rom-sp">
      {lines.length === 0 ? (
        <p className="rom-sp-empty">
          None of the {assignedGroups.length} assigned vehicle{assignedGroups.length === 1 ? '' : 's'} has
          pricing configured — missing romInputs or calc.priceRange.
        </p>
      ) : (
        <>
          <TierDivergedNote baseline={baseline} lines={lines} />

          <RomQuotation
            project={project}
            lines={lines}
            fleetTotal={fleetTotal}
            options={options}
            selections={selections}
            onSelect={selectOption}
            baseline={baseline}
            gate={gate}
            confidence={confidence}
            configuring={configuring}
            onConfigure={setConfiguring}
            onPatch={onPatch}
            adjust={axis => (
              <TierAdjust axis={axis} baseline={baseline} lines={lines} overrides={overrides} onOverride={setOverride} />
            )}
          />
        </>
      )}
    </div>
  )
}
