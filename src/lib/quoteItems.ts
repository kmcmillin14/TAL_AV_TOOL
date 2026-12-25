// src/lib/quoteItems.ts — the line items under each bucket of the Pricing step's investment summary
// (spec: Step 05, *Investment summary*). Derived from the fleet; nothing
// here is priced except Hardware, whose lines carry their own set price.
import type { RomSellPriceLine } from './romSellPriceLine'
import type { Vehicle } from './vehicleLibrary'
import type { PricedLine } from '@/src/calc/romOptions'

export interface QuoteItem {
  label: string
  /** Grey sub-line, e.g. "All 8 vehicles". */
  detail?: string
  qty: number
  /** Set price for the line — Hardware only; Software and services carry one amount per bucket. */
  amount?: number
  /** Hardware only: what the per-unit price covers, each on its own line under the vehicle. */
  parts?: string[]
}

/** What a vehicle's Total Hardware Price covers, chassis first (naming any parts its MSRP already includes:
 *  "Chassis, incl. battery and vehicle charging"), then each part added on top. By name only: the chassis isn't
 *  priced on its own either (owner, 2026-12-25). */
export function hardwareLines(calc: Vehicle['calc']): string[] {
  const parts = calc.hardwareParts ?? []
  const inMsrp = parts.filter(p => p.inMsrp).map(p => p.label.toLowerCase())
  const incl = inMsrp.length ? `, incl. ${inMsrp.length > 1 ? `${inMsrp.slice(0, -1).join(', ')} and ${inMsrp.at(-1)}` : inMsrp[0]}` : ''
  return [
    `Chassis${incl}`,
    ...parts.filter(p => !p.inMsrp).map(p => p.label),
  ]
}

/** One line per vehicle type: units at the Total Hardware Price, its parts listed underneath. */
export function hardwareItems(lines: RomSellPriceLine[]): QuoteItem[] {
  return lines.map(l => ({
    label: l.vehicleName,
    qty: l.qty,
    amount: l.pricing.hardwareSellTotal,
    parts: hardwareLines(l.vehicle.calc),
  }))
}

/** What Software covers (owner, 2026-12-25): the fleet's licenses and Configuration, by name only. The
 *  licenses are set prices and the rest is tiered, but the quote shows one Software amount. */
export function softwareItems(licenses: PricedLine[]): QuoteItem[] {
  return [...licenses.map(l => l.label), 'Configuration'].map(label => ({ label, qty: 1 }))
}

/** TAL's standard professional-services scope, each Qty 1. Training here is the base handover;
 *  the *Additional training* option is sessions on top of it. */
export function serviceItems(totalQty: number): QuoteItem[] {
  return [
    { label: 'Integration and commissioning', detail: totalQty > 0 ? `All ${totalQty} vehicle${totalQty === 1 ? '' : 's'}` : undefined, qty: 1 },
    { label: 'Project management', qty: 1 },
    { label: 'Start-up support', qty: 1 },
    { label: 'Operator training', qty: 1 },
  ]
}
