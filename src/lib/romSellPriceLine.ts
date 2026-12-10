// src/lib/romSellPriceLine.ts — resolves ONE engineer-assigned chassis into a
// priced ROM sell-price line (scoring + overrides + computeSellPriceRom), the
// project-wide list of them, the ROM option list for that fleet, and the fleet-wide total (options + ROM band,
// computed once — see src/calc/fleetSellPrice.ts). Single source of truth for
// this pipeline — both the ROM Configuration step UI
// (RomFleetSellPrice.tsx) and the PPTX appendix (src/lib/pptx/romSellPrice.ts)
// call this instead of each re-deriving it, so a missing-romInputs vehicle
// behaves identically in both places (dropped, not scored with a floor
// fallback — "pricing not configured" is a per-line exclusion, not a partial
// result).
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { StoredProject } from '@/src/lib/storage'
import type { FleetGroup, FleetSummary } from '@/src/calc/types'
import { getValidRomInputs } from './romPricingValidation'
import { pricingInputConfidence } from './romComplexityFromProject'
import { complexityAnswersFromProject, QUESTIONS, SCORING } from './complexityMatrix'
import { buildTriggers, type ComplexityAnswers } from '@/src/calc/complexityInputs'
import { scoreTier, clampToFloor, type TierResult } from '@/src/calc/scoreTier'
import { computeSellPriceRom, type RomPricingResult } from '@/src/calc/sellPriceRom'
import { aggregateFleetSellPrice, type FleetSellPriceTotal, type RomOptionItem } from '@/src/calc/fleetSellPrice'
import { PRICING_ASSUMPTIONS, ROM_OPTIONS } from './pricingContent'

export type RomSellPriceOverride = NonNullable<StoredProject['romSellPriceOverrides']>[string]

export interface RomSellPriceLine {
  vehicle: Vehicle
  vehicleId: string
  vehicleName: string
  qty: number
  integrationResult: TierResult
  softwareResult: TierResult
  pricing: RomPricingResult
}

/** Applies an engineer's tier override on top of the scored result, still
 *  clamped to the vehicle's floor — a floor is a minimum the engineer's
 *  judgment can raise above but never override below. */
function withOverride(scored: TierResult, overrideTier: 1 | 2 | 3 | undefined, floor: 1 | 2 | 3, floorLabel: string): TierResult {
  if (overrideTier === undefined) return scored
  const { tier, flooredBy } = clampToFloor(overrideTier, floor, floorLabel)
  return { ...scored, tier, flooredBy }
}

/** Resolves one vehicle group into a priced line, or null when the vehicle has
 *  no valid `romInputs`/`calc.priceRange` ("pricing not configured").
 *  `totalFleetSize` is the whole program's fleet size (FleetSummary.totalFleetSold)
 *  — the fleet-size integration-complexity band reflects total deployment
 *  scale, not this one chassis's own qty. */
export function resolveRomSellPriceLine(
  vehicle: Vehicle,
  group: FleetGroup,
  totalFleetSize: number,
  answers: ComplexityAnswers,
  override: RomSellPriceOverride | undefined
): RomSellPriceLine | null {
  const romInputs = getValidRomInputs(vehicle)
  if (!romInputs) return null

  const integrationScored = scoreTier(
    buildTriggers(QUESTIONS.integration, answers, totalFleetSize),
    SCORING.integration,
    romInputs.integrationFloor,
    'vehicle integration floor'
  )
  const softwareScored = scoreTier(
    buildTriggers(QUESTIONS.software, answers, totalFleetSize),
    SCORING.software,
    romInputs.softwareFloor,
    'vehicle software floor'
  )
  const integrationResult = withOverride(integrationScored, override?.integrationTierOverride, romInputs.integrationFloor, 'vehicle integration floor')
  const softwareResult = withOverride(softwareScored, override?.softwareTierOverride, romInputs.softwareFloor, 'vehicle software floor')

  const pricing = computeSellPriceRom({
    vehicle,
    romInputs,
    qty: group.fleetSold,
    integrationResult,
    softwareResult,
    assumptions: PRICING_ASSUMPTIONS,
  })

  return {
    vehicle,
    vehicleId: group.vehicleId,
    vehicleName: vehicle.name,
    qty: group.fleetSold,
    integrationResult,
    softwareResult,
    pricing,
  }
}

export interface FleetComplexityBaseline {
  integration: TierResult
  software: TierResult
}

/** The fleet-wide complexity scores, BEFORE any vehicle's own floor or an
 *  engineer's per-vehicle override.
 *
 *  Both axes score purely from project-level answers plus the program's total
 *  fleet size (`buildTriggers` — nothing
 *  vehicle-specific goes in), so this one result is the baseline every
 *  assigned vehicle starts from. A vehicle only diverges from it when its own
 *  `romInputs` floor raises it, or an engineer overrides that vehicle's tier.
 *  That's what makes a single fleet-level complexity summary honest for a
 *  mixed-chassis fleet instead of repeating the identical breakdown once per
 *  vehicle type. Floor is passed as 1 (no floor) so `flooredBy` is always
 *  null here — flooring is a per-vehicle concern, reported per line. */
export function resolveFleetComplexityBaseline(
  project: StoredProject,
  totalFleetSize: number
): FleetComplexityBaseline {
  const answers = complexityAnswersFromProject(project)
  return {
    integration: scoreTier(
      buildTriggers(QUESTIONS.integration, answers, totalFleetSize),
      SCORING.integration,
      1,
      'vehicle integration floor'
    ),
    software: scoreTier(
      buildTriggers(QUESTIONS.software, answers, totalFleetSize),
      SCORING.software,
      1,
      'vehicle software floor'
    ),
  }
}

/** Resolves every engineer-assigned chassis with fleetSold > 0 into a priced
 *  line, silently omitting any with no configured pricing. */
export function resolveAllRomSellPriceLines(
  project: StoredProject,
  fleet: FleetSummary,
  vehicleById: Map<string, Vehicle>
): RomSellPriceLine[] {
  const answers = complexityAnswersFromProject(project)
  const overrides = project.romSellPriceOverrides ?? {}

  const lines: RomSellPriceLine[] = []
  for (const g of fleet.groups) {
    if (g.fleetSold <= 0) continue
    const vehicle = vehicleById.get(g.vehicleId)
    if (!vehicle) continue
    const line = resolveRomSellPriceLine(vehicle, g, fleet.totalFleetSold, answers, overrides[g.vehicleId])
    if (line) lines.push(line)
  }
  return lines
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
