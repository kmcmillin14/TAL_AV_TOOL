// src/lib/quoteItems.ts — the line items under each bucket of the Pricing step's investment summary
// (spec: Step 05, *Investment summary*). Derived from the fleet and the project's answers; nothing
// here is priced except Hardware, whose lines carry their own set price.
import type { StoredProject } from './storage'
import type { RomSellPriceLine } from './romSellPriceLine'
import type { Vehicle } from './vehicleLibrary'
import { QUESTIONS, isOn } from './complexityMatrix'

/** One line of what a vehicle's hardware price covers. Only the chassis carries a price (its MSRP);
 *  the parts are listed, never priced one by one (owner, 2026-12-21) — they roll up into the vehicle's
 *  one Total Hardware Price. */
export interface HardwareLine { label: string; usd?: number }

export interface QuoteItem {
  label: string
  /** Grey sub-line, e.g. "All 8 vehicles". */
  detail?: string
  qty: number
  /** Set price for the line — Hardware only; Software and services carry one amount per bucket. */
  amount?: number
  /** Hardware only: what the per-unit price is built from, each on its own line under the vehicle. */
  parts?: HardwareLine[]
}

/** What a vehicle's Total Hardware Price covers, chassis first: "Chassis (MSRP)" with its price —
 *  naming any parts the MSRP already covers, "Chassis, incl. battery and vehicle charging (MSRP)" —
 *  then each part added on top, by name only. */
export function hardwareLines(calc: Vehicle['calc']): HardwareLine[] {
  const parts = calc.hardwareParts ?? []
  const inMsrp = parts.filter(p => p.inMsrp).map(p => p.label.toLowerCase())
  const incl = inMsrp.length ? `, incl. ${inMsrp.length > 1 ? `${inMsrp.slice(0, -1).join(', ')} and ${inMsrp.at(-1)}` : inMsrp[0]}` : ''
  return [
    { label: `Chassis${incl} (MSRP)`, usd: calc.msrp ?? 0 },
    ...parts.filter(p => !p.inMsrp).map(p => ({ label: p.label })),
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

/** The fleet-management platform(s) the fleet runs and the WMS connection when the WMS question is
 *  Yes. Each Qty 1. (The ANT Server and T-One licenses are priced in their own Licenses bucket.) */
export function softwareItems(lines: RomSellPriceLine[], project: StoredProject): QuoteItem[] {
  const items: QuoteItem[] = []
  for (const platform of new Set(lines.map(l => l.vehicle.display.fleetSoftware).filter(Boolean))) {
    items.push({ label: `${platform} fleet manager`, detail: 'Traffic control and mission management', qty: 1 })
  }
  const wms = QUESTIONS.software.find(q => q.id === 'wmsIntegration')
  if (wms && isOn(wms, project)) {
    const how = wms.followUps?.[0]?.options.find(o => o.value === project.wmsInterfaceType)?.label
    items.push({ label: 'WMS connection', detail: how ? `By ${how}` : undefined, qty: 1 })
  }
  return items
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
