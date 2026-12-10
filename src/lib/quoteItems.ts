// src/lib/quoteItems.ts — the line items under each bucket of the Pricing step's investment summary
// (spec: Step 05, *Investment summary*). Derived from the fleet and the project's answers; nothing
// here is priced except Hardware, whose lines carry their own set price.
import type { StoredProject } from './storage'
import type { RomSellPriceLine } from './romSellPriceLine'
import { QUESTIONS, isOn } from './complexityMatrix'

export interface QuoteItem {
  label: string
  /** Grey sub-line, e.g. "Includes forks, battery, charger". */
  detail?: string
  qty: number
  /** Set price for the line — Hardware only; Software and services carry one amount per bucket. */
  amount?: number
}

/** One line per vehicle type: units and set price, with what ships with each unit. */
export function hardwareItems(lines: RomSellPriceLine[]): QuoteItem[] {
  return lines.map(l => {
    const includes = l.vehicle.display.includes ?? []
    return {
      label: l.vehicleName,
      detail: includes.length > 0 ? `Includes ${includes.join(', ')}` : undefined,
      qty: l.qty,
      amount: l.pricing.hardwareSellTotal,
    }
  })
}

/** The fleet-management platform(s) the fleet runs, T-One when it ships with them, and the WMS
 *  connection when the WMS question is Yes. Each Qty 1. */
export function softwareItems(lines: RomSellPriceLine[], project: StoredProject): QuoteItem[] {
  const items: QuoteItem[] = []
  for (const platform of new Set(lines.map(l => l.vehicle.display.fleetSoftware).filter(Boolean))) {
    items.push({ label: `${platform} fleet manager`, detail: 'Traffic control and mission management', qty: 1 })
  }
  if (lines.some(l => l.vehicle.display.tOne)) items.push({ label: 'T-One', detail: 'Fleet-wide', qty: 1 })
  const wms = QUESTIONS.software.find(q => q.id === 'wmsIntegration')
  if (wms && isOn(wms, project)) {
    const how = wms.followUps?.[0]?.options.find(o => o.value === project.wmsInterfaceType)?.label
    items.push({ label: 'WMS connection', detail: how ? `By ${how.toLowerCase()}` : undefined, qty: 1 })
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
