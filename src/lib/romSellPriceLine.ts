// src/lib/romSellPriceLine.ts — resolves ONE engineer-assigned chassis into a
// priced ROM sell-price line (scoring + overrides + computeSellPriceRom), the
// project-wide list of them, the ROM option list for that fleet, and the fleet-wide total (options + ROM band,
// computed once — see src/calc/fleetSellPrice.ts). Single source of truth for
// this pipeline — both the ROM Configuration step UI
// (RomFleetSellPrice.tsx) and the PPTX appendix (romSellPriceSlide in src/lib/pptx/slideContent.ts)
// call this instead of each re-deriving it, so a missing-romInputs vehicle
// behaves identically in both places (dropped — "pricing not configured" is a
// per-line exclusion, not a partial result).
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { StoredProject } from '@/src/lib/storage'
import type { FleetGroup, FleetSummary } from '@/src/calc/types'
import { getValidRomInputs } from './romPricingValidation'
import { pricingInputConfidence } from './romComplexityFromProject'
import { complexityAnswersFromProject, QUESTIONS, SCORING } from './complexityMatrix'
import { buildTriggers, type ComplexityAnswers } from '@/src/calc/complexityInputs'
import { scoreTier, type TierResult } from '@/src/calc/scoreTier'
import { computeSellPriceRom, type RomPricingResult } from '@/src/calc/sellPriceRom'
import { aggregateFleetSellPrice, type FleetSellPriceTotal, type RomOptionItem } from '@/src/calc/fleetSellPrice'
import { PRICING_ASSUMPTIONS, ROM_OPTIONS } from './pricingContent'

export type RomTierOverride = NonNullable<NonNullable<StoredProject['romTierOverrides']>['software']>

export interface RomSellPriceLine {
  vehicle: Vehicle
  vehicleId: string
  vehicleName: string
  qty: number
  integrationResult: TierResult
  softwareResult: TierResult
  pricing: RomPricingResult
}

/** The tier each pricing axis is priced at — ONE per axis for the whole fleet, every line the same. */
export interface FleetTiers {
  integration: TierResult
  software: TierResult
}

/** Resolves one vehicle group into a priced line at the fleet's tiers, or null when the vehicle has
 *  no valid `romInputs`/`calc.priceRange` ("pricing not configured"). */
export function resolveRomSellPriceLine(vehicle: Vehicle, group: FleetGroup, tiers: FleetTiers): RomSellPriceLine | null {
  const romInputs = getValidRomInputs(vehicle)
  if (!romInputs) return null
  const pricing = computeSellPriceRom({
    vehicle,
    romInputs,
    qty: group.fleetSold,
    integrationResult: tiers.integration,
    softwareResult: tiers.software,
    assumptions: PRICING_ASSUMPTIONS,
  })
  return {
    vehicle,
    vehicleId: group.vehicleId,
    vehicleName: vehicle.name,
    qty: group.fleetSold,
    integrationResult: tiers.integration,
    softwareResult: tiers.software,
    pricing,
  }
}

export type FleetComplexityBaseline = FleetTiers

/** The fleet-wide complexity SCORES — what the answers alone say. Both axes score purely from
 *  project-level answers plus the program's total fleet size, so this is one result for the whole
 *  fleet: the tier is a property of the site's integration, never of the vehicle type. */
export function resolveFleetComplexityBaseline(project: StoredProject, totalFleetSize: number): FleetComplexityBaseline {
  const answers = complexityAnswersFromProject(project)
  return {
    integration: scoreTier(buildTriggers(QUESTIONS.integration, answers, totalFleetSize), SCORING.integration),
    software: scoreTier(buildTriggers(QUESTIONS.software, answers, totalFleetSize), SCORING.software),
  }
}

/** The tier each axis is PRICED at, for the whole fleet: the engineer's tier when set, else the
 *  score. One answer whether the fleet is one vehicle type or several. */
export function resolveFleetTiers(baseline: FleetComplexityBaseline, overrides: StoredProject['romTierOverrides']): FleetTiers {
  const tierFor = (axis: 'integration' | 'software'): TierResult =>
    ({ ...baseline[axis], tier: overrides?.[axis]?.tier ?? baseline[axis].tier })
  return { integration: tierFor('integration'), software: tierFor('software') }
}

/** Every engineer-assigned chassis with fleetSold > 0 that has pricing configured, as the fleet's
 *  groups and vehicles — the input both the tiers and the lines are resolved from. */
function pricedGroups(fleet: FleetSummary, vehicleById: Map<string, Vehicle>): Array<{ group: FleetGroup; vehicle: Vehicle }> {
  const out: Array<{ group: FleetGroup; vehicle: Vehicle }> = []
  for (const group of fleet.groups) {
    if (group.fleetSold <= 0) continue
    const vehicle = vehicleById.get(group.vehicleId)
    if (vehicle && getValidRomInputs(vehicle)) out.push({ group, vehicle })
  }
  return out
}

/** The fleet's tiers and its priced lines, together — the Pricing step, the Dashboard and the PPTX
 *  appendix all call this so the three can't drift. */
export function resolveFleetPricing(
  project: StoredProject, fleet: FleetSummary, vehicleById: Map<string, Vehicle>,
): { baseline: FleetComplexityBaseline; tiers: FleetTiers; lines: RomSellPriceLine[] } {
  const groups = pricedGroups(fleet, vehicleById)
  const baseline = resolveFleetComplexityBaseline(project, fleet.totalFleetSold)
  const tiers = resolveFleetTiers(baseline, project.romTierOverrides)
  const lines = groups.map(g => resolveRomSellPriceLine(g.vehicle, g.group, tiers)).filter((l): l is RomSellPriceLine => l !== null)
  return { baseline, tiers, lines }
}

/** Resolves every engineer-assigned chassis with fleetSold > 0 into a priced
 *  line, silently omitting any with no configured pricing. */
export function resolveAllRomSellPriceLines(
  project: StoredProject,
  fleet: FleetSummary,
  vehicleById: Map<string, Vehicle>
): RomSellPriceLine[] {
  return resolveFleetPricing(project, fleet, vehicleById).lines
}

/** The options this fleet can add, in menu order: the ROM option list, with a `perVehicle` option
 *  expanded to one entry per vehicle type (`<id>:<vehicleId>`, priced at that vehicle's unit
 *  hardware price), then every accessory the fleet's vehicles declare (Qty 1). */
export function romOptionCatalog(lines: RomSellPriceLine[]): RomOptionItem[] {
  const out: RomOptionItem[] = []
  for (const o of ROM_OPTIONS.options) {
    if (o.perVehicle) {
      for (const l of lines) {
        out.push({
          id: `${o.id}:${l.vehicleId}`, label: `${o.label} ${l.vehicleName}`, unit: o.unit, choices: o.choices,
          amount: l.qty > 0 ? l.pricing.hardwareSellTotal / l.qty : 0,
        })
      }
    } else {
      out.push({ id: o.id, label: o.label, unit: o.unit, amount: o.amount ?? 0, choices: o.choices })
    }
  }
  const seen = new Set(out.map(o => o.id))
  for (const l of lines) {
    for (const a of l.vehicle.accessories ?? []) {
      if (seen.has(a.id)) continue
      seen.add(a.id)
      out.push({ id: a.id, label: a.label, unit: 'each', amount: a.amount, choices: [1], note: a.note })
    }
  }
  return out
}

/** The fleet-wide total across every resolved line: Hardware/Integration/
 *  Software summed, the project's selected options added ONCE, and the ROM
 *  band applied to Software and Professional services. The Pricing step, the
 *  Dashboard and the PPTX appendix all call this — never sum `line.pricing` fields directly. */
export function resolveFleetSellPriceTotal(project: StoredProject, lines: RomSellPriceLine[]): FleetSellPriceTotal {
  const aggregatorLines = lines.map(l => ({
    vehicleId: l.vehicleId,
    pricing: l.pricing,
    qty: l.qty,
    // Fleet-manager platform key for the shared-integration rule (see
    // fleetSellPrice.ts) — vehicle.display.fleetSoftware, or a per-vehicle
    // fallback key when unset so an unconfigured vehicle never silently
    // groups with (and rides free on) a configured one.
    fleetManagerPlatform: l.vehicle.display.fleetSoftware ?? `unknown:${l.vehicleId}`,
    integrationTier: l.integrationResult.tier,
  }))
  // Unanswered pricing inputs widen the band's high side — see
  // pricingInputConfidence and aggregateFleetSellPrice's note.
  const { missing } = pricingInputConfidence(project)
  return aggregateFleetSellPrice(
    aggregatorLines, romOptionCatalog(lines), project.romOptions ?? {}, PRICING_ASSUMPTIONS, missing.length,
  )
}
