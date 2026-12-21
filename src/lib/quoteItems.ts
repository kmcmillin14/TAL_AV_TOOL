// src/lib/quoteItems.ts — the line items under each bucket of the Pricing step's investment summary
// (spec: Step 05, *Investment summary*). Derived from the fleet and the project's answers; nothing
// here is priced except Hardware, whose lines carry their own set price.
import type { StoredProject } from './storage'
import type { RomSellPriceLine } from './romSellPriceLine'
import type { Vehicle } from './vehicleLibrary'
import { QUESTIONS, isOn } from './complexityMatrix'

export interface QuoteItem {
  label: string
  /** Grey sub-line, e.g. "MSRP $200,000 + Battery $28,000 + …". */
  detail?: string
  qty: number
  /** Set price for the line — Hardware only; Software and services carry one amount per bucket. */
  amount?: number
}

const usd = (n: number) => `$${n.toLocaleString('en-US')}`

/** How a vehicle's Total Hardware Price is built, MSRP first:
 *  "MSRP $50,000 (incl. Battery, Vehicle charging) + Charger $1,012". A part still to come reads
 *  "Charger: price to come". */
export function hardwareBreakdown(calc: Vehicle['calc']): string {
  const parts = calc.hardwareParts ?? []
  const inMsrp = parts.filter(p => p.inMsrp).map(p => p.label)
  return [
    `MSRP ${usd(calc.msrp ?? 0)}${inMsrp.length ? ` (incl. ${inMsrp.join(', ')})` : ''}`,
    ...parts.filter(p => !p.inMsrp).map(p => (p.usd == null ? `${p.label}: price to come` : `${p.label} ${usd(p.usd)}`)),
  ].join(' + ')
}

/** One line per vehicle type: units at the Total Hardware Price, with its MSRP and parts underneath. */
export function hardwareItems(lines: RomSellPriceLine[]): QuoteItem[] {
  return lines.map(l => ({
    label: l.vehicleName,
    detail: hardwareBreakdown(l.vehicle.calc),
    qty: l.qty,
    amount: l.pricing.hardwareSellTotal,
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
    { label: 'Integration and commissioning', detail: `All ${totalQty} vehicle${totalQty === 1 ? '' : 's'}`, qty: 1 },
    { label: 'Project management', qty: 1 },
    { label: 'Start-up support', qty: 1 },
    { label: 'Operator training', qty: 1 },
  ]
}
