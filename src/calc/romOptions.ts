// src/calc/romOptions.ts — prices the ROM's options and licenses (calibration 2026-12-21). Options and
// licenses are set prices: never scored, never multiplied by tier, never banded. Each option prices by
// its `kind` from content/pricing/rom-options.json; licenses come from global-assumptions.json.
//
// vehicleQty = the sized fleet + any *Additional <vehicle>* picked here, and every per-vehicle option
// and license follows it.
//
// PURE. No React, no fetch, no localStorage, no fs.
import type { RomOptionConfig } from '@/src/lib/validations/pricingSchemas'

/** One vehicle type in the fleet, as the options see it. */
export interface OptionVehicle {
  vehicleId: string
  name: string
  /** Units sized for the fleet (before any *Additional* units). */
  qty: number
  /** Unit hardware sell price — what an *Additional* unit costs. */
  unitPrice: number
  /** List price (MSRP, not discounted) — the extended warranty's basis; null when not on file. */
  msrp: number | null
  /** Ships with T-One, so it carries the T-One license. */
  tOne: boolean
}

export interface LicensePrices { antServerPerSite: number; tOnePerVehicle: number }

/** A priced option or license line on the quote. */
export interface PricedLine {
  id: string
  label: string
  qty: number
  /** Price per unit as shown in the Unit price column (omitted when the line is a single amount). */
  unitPrice?: number
  /** Unit price suffix, e.g. "/ yr". */
  unitSuffix?: string
  total: number
  /** Vehicle types left out of the price (warranty: no MSRP on file). */
  notPriced?: string[]
}

/** The id an *Additional <vehicle>* pick is stored under. */
export const additionalVehicleId = (optionId: string, vehicleId: string) => `${optionId}:${vehicleId}`

/** A pick counts only when it is one of the option's choices — a stale value never prices something
 *  the menu cannot offer. */
function picked(o: { id: string; choices: number[] }, selections: Record<string, number>, id = o.id): number {
  const n = selections[id]
  return n != null && o.choices.includes(n) ? n : 0
}

/** Each vehicle type with its *Additional* units added. */
export function withAdditionalVehicles(
  options: RomOptionConfig[], selections: Record<string, number>, vehicles: OptionVehicle[],
): Array<OptionVehicle & { added: number; total: number }> {
  const add = options.find(o => o.kind === 'additionalVehicle')
  return vehicles.map(v => {
    const added = add && add.kind === 'additionalVehicle' ? picked(add, selections, additionalVehicleId(add.id, v.vehicleId)) : 0
    return { ...v, added, total: v.qty + added }
  })
}

/** Does the fleet carry the T-One license? (Any vehicle type that ships with T-One.) */
export const carriesTOne = (vehicles: OptionVehicle[]) => vehicles.some(v => v.tOne)

/** Licenses: ANT Server once per site (one project = one site) and T-One per T-One vehicle.
 *  `vehicleQty` includes *Additional* units. */
export function priceLicenses(
  prices: LicensePrices, vehicles: Array<OptionVehicle & { total: number }>, runsAnt: boolean,
): PricedLine[] {
  const out: PricedLine[] = []
  if (runsAnt) out.push({ id: 'antServer', label: 'ANT Server license', qty: 1, unitPrice: prices.antServerPerSite, total: prices.antServerPerSite })
  const tOneQty = vehicles.filter(v => v.tOne).reduce((s, v) => s + v.total, 0)
  if (tOneQty > 0) out.push({ id: 'tOne', label: 'T-One license', qty: tOneQty, unitPrice: prices.tOnePerVehicle, total: prices.tOnePerVehicle * tOneQty })
  return out
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** The selected options, priced, in catalogue order. */
export function priceOptions(
  options: RomOptionConfig[], selections: Record<string, number>, vehicles: OptionVehicle[], licenses: LicensePrices,
): PricedLine[] {
  const fleet = withAdditionalVehicles(options, selections, vehicles)
  const vehicleQty = fleet.reduce((s, v) => s + v.total, 0)
  const remote = options.find(o => o.kind === 'remoteSupport')
  const remoteYears = remote ? picked(remote, selections) : 0
  const out: PricedLine[] = []
  for (const o of options) {
    switch (o.kind) {
      case 'warranty': {
        const years = picked(o, selections)
        if (!years) break
        const rate = o.termRate[String(years)] ?? 0
        const priced = fleet.filter(v => v.msrp != null && v.total > 0)
        const total = priced.reduce((s, v) => s + v.msrp! * rate * v.total, 0)
        const missing = fleet.filter(v => v.msrp == null && v.total > 0).map(v => v.name)
        out.push({ id: o.id, label: `${o.label} (${plural(years, 'year')})`, qty: 1, total,
          ...(missing.length ? { notPriced: missing } : {}) })
        break
      }
      case 'remoteSupport': {
        if (!remoteYears) break
        const perYear = Math.max(o.perVehiclePerYear * vehicleQty, o.minPerYear)
        out.push({ id: o.id, label: `${o.label} (${plural(remoteYears, 'additional year')})`, qty: remoteYears,
          unitPrice: perYear, unitSuffix: '/ yr', total: perYear * remoteYears })
        break
      }
      case 'tOneUpdates': {
        const tOneQty = fleet.filter(v => v.tOne).reduce((s, v) => s + v.total, 0)
        if (!remoteYears || tOneQty === 0) break
        const perYear = o.pctOfLicense * licenses.tOnePerVehicle * tOneQty
        out.push({ id: o.id, label: `${o.label} (${plural(remoteYears, 'additional year')})`, qty: remoteYears,
          unitPrice: perYear, unitSuffix: '/ yr', total: perYear * remoteYears })
        break
      }
      case 'extraShift': {
        const days = picked(o, selections)
        if (!days) break
        const total = (days + o.travelDays) * o.dayRate + o.flight
        out.push({ id: o.id, label: `${o.label} – one additional resource on site (${days} days)`, qty: 1, total })
        break
      }
      case 'additionalVehicle':
        for (const v of fleet) {
          if (!v.added) continue
          out.push({ id: additionalVehicleId(o.id, v.vehicleId), label: `${o.label} ${v.name}`, qty: v.added,
            unitPrice: v.unitPrice, total: v.unitPrice * v.added })
        }
        break
      case 'each': {
        const n = picked(o, selections)
        if (!n) break
        out.push({ id: o.id, label: o.label, qty: n, unitPrice: o.amount, total: o.amount * n })
        break
      }
    }
  }
  return out
}
