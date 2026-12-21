// src/lib/romSellPriceLine.ts — resolves ONE engineer-assigned chassis into a
// priced ROM sell-price line (scoring + overrides + computeSellPriceRom), the
// project-wide list of them, the ROM option menu for that fleet, and the fleet-wide total (licenses +
// options + ROM band, computed once — see src/calc/fleetSellPrice.ts and src/calc/romOptions.ts). Single source of truth for
// this pipeline — both the ROM Configuration step UI
// (RomFleetSellPrice.tsx) and the PPTX appendix (romSellPriceSlide in src/lib/pptx/slideContent.ts)
// call this instead of each re-deriving it, so a vehicle with no price range
// behaves identically in both places (dropped — "pricing not configured" is a
// per-line exclusion, not a partial result).
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { StoredProject } from '@/src/lib/storage'
import type { FleetGroup, FleetSummary } from '@/src/calc/types'
import { pricingInputConfidence } from './romComplexityFromProject'
import { complexityAnswersFromProject, QUESTIONS, SCORING } from './complexityMatrix'
import { buildTriggers, type ComplexityAnswers } from '@/src/calc/complexityInputs'
import { scoreTier, type TierResult } from '@/src/calc/scoreTier'
import { computeSellPriceRom, type RomPricingResult } from '@/src/calc/sellPriceRom'
import { aggregateFleetSellPrice, type FleetSellPriceTotal } from '@/src/calc/fleetSellPrice'
import { carriesTOne, priceLicenses, priceOptions, withAdditionalVehicles, type OptionVehicle } from '@/src/calc/romOptions'
import type { RomOptionConfig } from '@/src/lib/validations/pricingSchemas'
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

/** A vehicle is priceable when it has a valid `calc.priceRange` (a positive range, min ≤ max). */
export function hasPricing(vehicle: Vehicle): boolean {
  const r = vehicle.calc.priceRange
  return !!r && r.minUsd > 0 && r.maxUsd >= r.minUsd
}

/** Resolves one vehicle group into a priced line at the fleet's tiers, or null when the vehicle has
 *  no valid `calc.priceRange` ("pricing not configured"). */
export function resolveRomSellPriceLine(vehicle: Vehicle, group: FleetGroup, tiers: FleetTiers): RomSellPriceLine | null {
  if (!hasPricing(vehicle)) return null
  const pricing = computeSellPriceRom({
    vehicle,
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
    if (vehicle && hasPricing(vehicle)) out.push({ group, vehicle })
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

/** The fleet's vehicle types as the options and licenses see them. */
export function optionVehicles(lines: RomSellPriceLine[]): OptionVehicle[] {
  return lines.map(l => ({
    vehicleId: l.vehicleId,
    name: l.vehicleName,
    qty: l.qty,
    unitPrice: l.qty > 0 ? l.pricing.hardwareSellTotal / l.qty : 0,
    msrp: l.vehicle.calc.msrp ?? null,
    tOne: !!l.vehicle.display.tOne,
  }))
}

/** What the Add option pop-up offers this fleet: the option list, the vehicle types (one
 *  *Additional <vehicle>* row each), and whether the T-One rows apply. */
export interface RomOptionMenu {
  options: RomOptionConfig[]
  vehicles: OptionVehicle[]
  tOne: boolean
}

export function romOptionMenu(lines: RomSellPriceLine[]): RomOptionMenu {
  const vehicles = optionVehicles(lines)
  return { options: ROM_OPTIONS.options, vehicles, tOne: carriesTOne(vehicles) }
}

/** ANT Server is licensed once per site when any vehicle in the fleet runs BlueBotics ANT. */
const ANT = 'BlueBotics ANT'

/** The fleet-wide total across every resolved line: Hardware/Integration/
 *  Software summed, the licenses and the project's selected options added ONCE, and the ROM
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
  const selections = project.romOptions ?? {}
  const vehicles = optionVehicles(lines)
  const { licenses: prices } = PRICING_ASSUMPTIONS
  const licenses = priceLicenses(prices, withAdditionalVehicles(ROM_OPTIONS.options, selections, vehicles),
    lines.some(l => l.vehicle.display.fleetSoftware === ANT))
  const options = priceOptions(ROM_OPTIONS.options, selections, vehicles, prices)
  return aggregateFleetSellPrice(aggregatorLines, { licenses, options }, PRICING_ASSUMPTIONS, missing.length)
}
