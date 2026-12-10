'use client'

import { useMemo, useState } from 'react'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { StoredProject } from '@/src/lib/storage'
import type { FleetSummary } from '@/src/calc/types'
import { pricingInputConfidence, pricingGate, type GateAxis } from '@/src/lib/romComplexityFromProject'
import { resolveFleetPricing, resolveFleetSellPriceTotal, romOptionCatalog, type RomTierOverride } from '@/src/lib/romSellPriceLine'
import RomQuotation from './RomQuotation'
import TierControl from './TierControl'

interface Props {
  project: StoredProject
  fleet: FleetSummary
  vehicleById: Map<string, Vehicle>
  /** Writes the project and refreshes the page (the complexity matrices answer Step 1's fields). */
  onPatch: (patch: Partial<StoredProject>) => void
}

/** Pricing (Step 05) — the fleet's investment summary (spec: Step 05, *Investment summary*), with
 *  the fleet-wide tier control in the top corner of each bucket's question pop-up.
 *
 *  Every figure comes from the shared resolver (src/lib/romSellPriceLine.ts)
 *  that the Dashboard (via src/lib/fleetModel.ts) and the PPTX appendix also
 *  call, so the three surfaces can't drift. Options are a project-wide,
 *  once-only cost and professional services is charged once per fleet-manager
 *  platform — both handled in src/calc/fleetSellPrice.ts, never per vehicle. */
export default function RomFleetSellPrice({ project, fleet, vehicleById, onPatch }: Props) {
  const assignedCount = useMemo(() => fleet.groups.filter(g => g.fleetSold > 0).length, [fleet.groups])
  // Which bucket's question pop-up is open: its + Inputs for pricing button and Edit answers link both open it.
  const [configuring, setConfiguring] = useState<GateAxis | null>(null)

  const confidence = useMemo(() => pricingInputConfidence(project), [project])
  const gate = useMemo(() => pricingGate(project), [project])
  const { baseline, tiers, lines } = useMemo(
    () => resolveFleetPricing(project, fleet, vehicleById), [project, fleet, vehicleById],
  )
  const fleetTotal = useMemo(() => resolveFleetSellPriceTotal(project, lines), [project, lines])
  const options = useMemo(() => romOptionCatalog(lines), [lines])
  const selections = project.romOptions ?? {}

  const setTier = (axis: GateAxis, next: RomTierOverride | undefined) => {
    const { [axis]: _drop, ...rest } = project.romTierOverrides ?? {}
    onPatch({ romTierOverrides: next ? { ...rest, [axis]: next } : rest })
  }

  const selectOption = (id: string, qty: number) => {
    const { [id]: _drop, ...rest } = selections
    onPatch({ romOptions: qty > 0 ? { ...rest, [id]: qty } : rest })
  }

  if (assignedCount === 0) {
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
          None of the {assignedCount} assigned vehicle{assignedCount === 1 ? '' : 's'} has
          pricing configured — missing romInputs or calc.priceRange.
        </p>
      ) : (
        <RomQuotation
          project={project}
          lines={lines}
          fleetTotal={fleetTotal}
          options={options}
          selections={selections}
          onSelect={selectOption}
          baseline={baseline}
          tiers={tiers}
          gate={gate}
          confidence={confidence}
          configuring={configuring}
          onConfigure={setConfiguring}
          onPatch={onPatch}
          tierControl={axis => (
            <TierControl axis={axis} baseline={baseline}
              override={project.romTierOverrides?.[axis]} onChange={next => setTier(axis, next)} />
          )}
        />
      )}
    </div>
  )
}
