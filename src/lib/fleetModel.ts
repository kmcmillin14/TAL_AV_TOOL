// Shared project → fleet/ROM computation for the PPTX exporter and Presentation — the
// same derivation chain useFleetData runs in React, as one pure call.
import type { StoredProject } from './storage'
import type { Vehicle } from './vehicleLibrary'
import { DEFAULT_TARGET_UTILIZATION, type FleetSettings, type Flow, type FlowDerived, type FleetSummary, type Traffic } from '../calc/types'
import { defaultChargeRegime, fleetFromFlows } from '../calc/fleet'
import { sizedFlows, waitingFlows } from '../calc/flowMetrics'
import { romPricing, romOpex, romPayback, type RomPricing, type RomSummary, type RomCostInputs } from '../calc/rom'
import { defaultOperatingDaysPerYear, consecutiveOperatingDays } from '../calc/romAnalytics'
import { resolveAllRomSellPriceLines, resolveFleetSellPriceTotal, type RomSellPriceLine } from './romSellPriceLine'
import type { FleetSellPriceTotal } from '../calc/fleetSellPrice'
import { pricingGate, type PricingGate } from './romComplexityFromProject'

export interface FleetModel {
  /** The flows the fleet is sized for; one still missing an answer is only counted in `waiting`. */
  flows: Flow[]
  waiting: number
  derivedByFlowId: Map<string, FlowDerived>
  settings: FleetSettings
  fleet: FleetSummary
  rom: RomSummary
  costs: RomCostInputs
  /** Whether the intake supports quoting. Carried on the model so EVERY
   *  consumer inherits it — the dashboard and the PPTX deck
   *  derive from computeFleetModel, and a surface that forgets to check would
   *  print a price the app is withholding everywhere else. */
  gate: PricingGate
  /** The Pricing step's investment summary — its per-vehicle sell-price lines and the fleet total
   *  (hardware, software, professional services, options). The Investment slide renders this, and
   *  `rom.pricing`'s totals are its band, so the deck, ROI and Pricing quote one number. */
  quote: { lines: RomSellPriceLine[]; total: FleetSellPriceTotal }
}

/** The site's traffic: chosen on Sizing, else read from what the customer said shares the route. */
export function siteTraffic(p: Pick<StoredProject, 'siteTraffic' | 'sharedTrafficTypes' | 'pricingAnswers'>): Traffic {
  if (p.siteTraffic) return p.siteTraffic
  if (p.pricingAnswers?.pedestrianLevel === 'constant') return 'busy'
  const types = p.sharedTrafficTypes ?? []
  return types.length > 0 && types.every(t => t === 'None') ? 'clear' : 'shared'
}

/** What the fleet is sized at until the schedule is filled in. Any screen using these says so. */
export const ASSUMED_SHIFTS = 1
export const ASSUMED_HOURS = 8

/**
 * The project's Fleet Engine settings — the one construction Sizing, Step 4, the Dashboard and the
 * exporters share. An unset charge regime derives from shift coverage (24 h/day → continuous); the
 * engine toggle writes the explicit choice, which always wins. (A simulated fleet a project may carry
 * from the Simulation branch is kept in the project but never applied here.)
 */
export function projectFleetSettings(project: Pick<StoredProject, 'shiftsPerDay' | 'hoursPerShift' | 'chargeRegime' | 'targetUtilization' | 'chargeMethods' | 'siteTraffic' | 'sharedTrafficTypes' | 'pricingAnswers'>): FleetSettings {
  const dailyOpHr = Math.min(24, (project.shiftsPerDay ?? ASSUMED_SHIFTS) * (project.hoursPerShift ?? ASSUMED_HOURS))
  return {
    regime: project.chargeRegime ?? defaultChargeRegime(dailyOpHr),
    targetUtilization: project.targetUtilization ?? DEFAULT_TARGET_UTILIZATION,
    dailyOpHr,
    siteTraffic: siteTraffic(project),
    chargeMethods: project.chargeMethods ?? {},
  }
}

export function computeFleetModel(project: StoredProject, vehicles: Vehicle[]): FleetModel {
  const vehicleById = new Map(vehicles.map(v => [v.id, v]))
  const flows = sizedFlows(project.flows ?? [])

  const settings = projectFleetSettings(project)
  const { derivedByFlowId, fleet } = fleetFromFlows(flows, vehicleById, settings)

  const costs: RomCostInputs = {
    numberOfOperators: project.numberOfOperators
      ?? ((project.operatorsPerShift ?? 0) * (project.shiftsPerDay ?? ASSUMED_SHIFTS)),
    fullyBurdenedRateUsdPerYear: project.fullyBurdenedRateUsdPerYear ?? 65000,
    annualMaintenancePctOfCapex: project.annualMaintenancePctOfCapex ?? 0.08,
    operatingDaysPerYear: project.operatingDaysPerYear
      ?? defaultOperatingDaysPerYear(project.operatingDaysPattern, project.operatingDaysCustom),
  }
  // Full sell-price CAPEX (2026-09-10 — owner correction): the Dashboard's
  // customer-facing ROM CAPEX used to be hardware-only (Σ vehicle price
  // range × qty), silently omitting Integration/Software/Adders that Step
  // 4's internal sell-price engine treats as part of the real total —
  // understating the true sell price. Reuses the SAME resolver Step 4/PPTX
  // call (resolveAllRomSellPriceLines/resolveFleetSellPriceTotal — see
  // src/lib/romSellPriceLine.ts) so the Dashboard can't drift from Step 4;
  // falls back to hardware-only when no assigned vehicle has a price range
  // (nothing beyond hardware to price).
  const hardwarePricing = romPricing(fleet, vehicleById)
  const sellLines = resolveAllRomSellPriceLines(project, fleet, vehicleById)
  const sellTotal = resolveFleetSellPriceTotal(project, sellLines)
  const pricing: RomPricing = sellLines.length > 0
    ? {
        lines: hardwarePricing.lines, // still hardware-only per-vehicle-type breakdown rows
        totalMin: sellTotal.band.lowTotal,
        totalMax: sellTotal.band.highTotal,
        totalMid: sellTotal.sellTotal,
      }
    : hardwarePricing

  const opex = romOpex(costs, pricing.totalMid)
  const payback = romPayback(costs, pricing.totalMid)
  const rom: RomSummary = { pricing, opex, payback }

  return { flows, waiting: waitingFlows(project.flows ?? []), derivedByFlowId, settings, fleet, rom, costs, gate: pricingGate(project), quote: { lines: sellLines, total: sellTotal } }
}
