// src/calc/fleetSellPrice.ts — aggregates per-vehicle sell-price lines
// (src/calc/sellPriceRom.ts) into ONE fleet-wide total. Options (the ROM option
// list plus vehicle accessories) are added here, exactly once, regardless of
// fleet size — see the module note in sellPriceRom.ts.
//
// Set prices vs ranges (2026-12-10, owner rule): Hardware and Options are SET
// prices. Only Software and Professional services carry the ROM band — each
// banded and rounded on its own, on the fleet aggregate (never summed from
// per-line bands, which would compound rounding error).
//
// Integration (2026-09-10 — shared-fleet-manager rule, owner decision):
// stand-up/bring-up integration work is done ONCE per distinct fleet-manager
// platform, not once per vehicle TYPE. Lines are grouped by
// `fleetManagerPlatform` (the vehicle's fleet-management software, e.g.
// "BlueBotics ANT" — see Vehicle.display.fleetSoftware); each group is
// charged exactly once, using its highest-`integrationSellTotal` (dollar
// amount) line — ties broken by the higher complexity tier — matching the
// goal of reflecting TOTAL PROJECT COST rather than a complexity proxy;
// cheaper same-platform vehicles ride along for free rather than each paying
// their own integration. A fleet on ONE platform end-to-end (the common case
// today — every vehicle in the library ships "BlueBotics ANT") is charged
// integration once, fleet-wide, regardless of how many vehicle types are
// assigned. A fleet mixing platforms pays once PER platform group — never
// summed per vehicle type within a shared group. Software stays summed per
// vehicle type (unchanged) — software integration can differ by vehicle
// role even on a shared fleet-manager platform.
//
// PURE. No React, no fetch, no localStorage, no fs.
import type { PricingAssumptions } from '@/src/lib/validations/pricingSchemas'
import { roundTo, type RomPricingBand, type RomPricingResult } from './sellPriceRom'

export interface FleetSellPriceTotal {
  /** Σ every vehicle type's hardware — a set price, no band. */
  hardwareTotal: number
  integrationTotal: number
  softwareTotal: number
  /** Σ selected options — a set price, no band. */
  optionsTotal: number
  /** The options actually selected, in catalogue order, each with its quantity and extended amount. */
  selectedOptions: SelectedRomOption[]
  /** hardwareTotal + integrationTotal + softwareTotal + optionsTotal. */
  sellTotal: number
  totalQty: number
  /** Total range: the set prices plus the banded Software and Professional services. */
  band: RomPricingBand
  /** Software alone, banded and rounded. */
  softwareRange: PriceRange
  /** Professional services alone, banded and rounded. */
  integrationRange: PriceRange
  /** Per-platform-group integration billing detail — which platform, which
   *  vehicle's line is the one actually charged, and its dollar amount. One
   *  entry per distinct `fleetManagerPlatform` among the input lines. */
  integrationByPlatform: IntegrationPlatformCharge[]
  /** The high-side band percentage actually used, AFTER widening for
   *  unanswered pricing inputs (equals `assumptions.romBand.high` when
   *  nothing is unknown). The low side is always flat `assumptions.romBand.low`. */
  bandHighPct: number
  /** How many unanswered pricing inputs widened the band. */
  unknownInputCount: number
}

export interface PriceRange { low: number; high: number }

/** One option a ROM can add: a per-unit amount and the quantities (or years) that may be chosen. */
export interface RomOptionItem {
  id: string
  label: string
  /** What a quantity counts: years of cover, or units/sessions. */
  unit: 'year' | 'each'
  /** Price per unit (per year, per vehicle, per session). */
  amount: number
  /** The quantities that may be picked; a single [1] is a yes/no option. */
  choices: number[]
  note?: string
}

export interface SelectedRomOption {
  id: string
  label: string
  unit: 'year' | 'each'
  qty: number
  /** amount × qty. */
  total: number
}

export interface IntegrationPlatformCharge {
  platform: string
  /** vehicleIds sharing this platform in this fleet, in input order. */
  vehicleIds: string[]
  /** vehicleId of the line whose integrationSellTotal is actually charged
   *  (highest integration tier in the group; ties broken by higher amount). */
  billedVehicleId: string
  amount: number
}

/** One line's inputs to the fleet aggregator: its own priced result, qty, and
 *  the two fields needed for the shared-integration grouping rule. */
export interface FleetSellPriceLineInput {
  vehicleId: string
  pricing: RomPricingResult
  qty: number
  fleetManagerPlatform: string
  integrationTier: number
}

/** The selected options, in catalogue order. A quantity counts only when it is one of the option's
 *  `choices` — a stale or hand-edited value never prices something the menu cannot offer. */
export function selectRomOptions(options: RomOptionItem[], selections: Record<string, number>): SelectedRomOption[] {
  const out: SelectedRomOption[] = []
  for (const o of options) {
    const qty = selections[o.id]
    if (qty == null || !o.choices.includes(qty)) continue
    out.push({ id: o.id, label: o.label, unit: o.unit, qty, total: o.amount * qty })
  }
  return out
}

/** Sums Hardware/Software across every line's own components, charges
 *  Integration once per shared fleet-manager-platform group (see module
 *  note), adds the selected options ONCE, then bands Software and
 *  Professional services.
 *
 *  `unknownInputCount` is how many pricing-relevant intake inputs are still
 *  unanswered (see `pricingInputConfidence` in
 *  src/lib/romComplexityFromProject.ts). Each one widens the HIGH side of the
 *  band per `assumptions.unknownInputPenalty`, because an unanswered input
 *  scores zero complexity points — indistinguishable from "this site is
 *  simple". The widening is one-sided on purpose: an unknown can only mean
 *  MORE complexity than that default assumed, never less. */
export function aggregateFleetSellPrice(
  lines: FleetSellPriceLineInput[],
  options: RomOptionItem[],
  selections: Record<string, number>,
  assumptions: PricingAssumptions,
  unknownInputCount = 0,
): FleetSellPriceTotal {
  const totalQty = lines.reduce((s, l) => s + l.qty, 0)
  const hardwareTotal = lines.reduce((s, l) => s + l.pricing.hardwareSellTotal, 0)
  const softwareTotal = lines.reduce((s, l) => s + l.pricing.softwareSellTotal, 0)
  const selectedOptions = selectRomOptions(options, selections)
  const optionsTotal = selectedOptions.reduce((s, o) => s + o.total, 0)

  const platformGroups = new Map<string, FleetSellPriceLineInput[]>()
  for (const line of lines) {
    const group = platformGroups.get(line.fleetManagerPlatform)
    if (group) group.push(line)
    else platformGroups.set(line.fleetManagerPlatform, [line])
  }
  const integrationByPlatform: IntegrationPlatformCharge[] = Array.from(platformGroups.entries()).map(
    ([platform, group]) => {
      const billed = group.reduce((best, l) =>
        l.pricing.integrationSellTotal > best.pricing.integrationSellTotal
        || (l.pricing.integrationSellTotal === best.pricing.integrationSellTotal && l.integrationTier > best.integrationTier)
          ? l : best
      )
      return {
        platform,
        vehicleIds: group.map(l => l.vehicleId),
        billedVehicleId: billed.vehicleId,
        amount: billed.pricing.integrationSellTotal,
      }
    }
  )
  const integrationTotal = integrationByPlatform.reduce((s, g) => s + g.amount, 0)

  const sellTotal = hardwareTotal + integrationTotal + softwareTotal + optionsTotal

  const { low } = assumptions.romBand
  const { highPctPerUnknown, maxHighPct } = assumptions.unknownInputPenalty
  // One-sided: unknowns push the ceiling up, never the floor down.
  const bandHighPct = Math.min(assumptions.romBand.high + unknownInputCount * highPctPerUnknown, maxHighPct)
  const banded = (amount: number): PriceRange => totalQty > 0
    ? { low: roundTo(amount * (1 + low), assumptions.rounding), high: roundTo(amount * (1 + bandHighPct), assumptions.rounding) }
    : { low: 0, high: 0 }
  const softwareRange = banded(softwareTotal)
  const integrationRange = banded(integrationTotal)
  const setPrices = totalQty > 0 ? hardwareTotal + optionsTotal : 0
  const lowTotal = setPrices + softwareRange.low + integrationRange.low
  const highTotal = setPrices + softwareRange.high + integrationRange.high
  const lowPerUnit = totalQty > 0 ? roundTo(lowTotal / totalQty, assumptions.rounding) : 0
  const highPerUnit = totalQty > 0 ? roundTo(highTotal / totalQty, assumptions.rounding) : 0

  return {
    hardwareTotal,
    integrationTotal,
    softwareTotal,
    optionsTotal,
    selectedOptions,
    sellTotal,
    totalQty,
    band: { lowTotal, highTotal, lowPerUnit, highPerUnit },
    softwareRange,
    integrationRange,
    integrationByPlatform,
    bandHighPct,
    unknownInputCount,
  }
}
