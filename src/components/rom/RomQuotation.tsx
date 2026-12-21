'use client'

import { useEffect, useState, type ReactNode } from 'react'
import type { FleetSellPriceTotal, PriceRange } from '@/src/calc/fleetSellPrice'
import { additionalVehicleId, type PricedLine } from '@/src/calc/romOptions'
import type { RomSellPriceLine, FleetComplexityBaseline, FleetTiers, RomOptionMenu } from '@/src/lib/romSellPriceLine'
import type { GateAxis, PricingInputConfidence, PricingGate } from '@/src/lib/romComplexityFromProject'
import { PRICING_ASSUMPTIONS } from '@/src/lib/pricingContent'
import { hardwareItems, softwareItems, serviceItems, type QuoteItem } from '@/src/lib/quoteItems'
import type { StoredProject } from '@/src/lib/storage'
import ConfigureDialog, { AXIS_NAME, AxisTier } from './ComplexityAxis'
import { fullUsd } from './RomSellPriceParts'
import Icon from '@/src/design-system/components/Icon'

interface Props {
  project: StoredProject
  lines: RomSellPriceLine[]
  fleetTotal: FleetSellPriceTotal
  /** What the Add option pop-up offers this fleet, and what is picked (option id → qty, years or days). */
  menu: RomOptionMenu
  selections: Record<string, number>
  onSelect: (id: string, qty: number) => void
  /** What the answers score — shown in the question pop-up. */
  baseline: FleetComplexityBaseline
  /** The tier each axis is priced at (score, raised to a vehicle minimum, or set by the engineer). */
  tiers: FleetTiers
  gate: PricingGate
  confidence: PricingInputConfidence
  onPatch: (patch: Partial<StoredProject>) => void
  /** Which bucket's configure card is open — owned by the page. */
  configuring: GateAxis | null
  onConfigure: (axis: GateAxis | null) => void
  /** The tier control in the top corner of an axis's question pop-up. */
  tierControl: (axis: GateAxis) => ReactNode
}

const range = (r: PriceRange) => `${fullUsd(r.low)} – ${fullUsd(r.high)}`
const multiplierFor = (axis: GateAxis, tier: number) =>
  (axis === 'software' ? PRICING_ASSUMPTIONS.softwareMultipliers : PRICING_ASSUMPTIONS.integrationMultipliers)[String(tier) as '1' | '2' | '3']

/** One table row. `amount` is the line's set price; a line covered by its bucket's amount reads Included. */
interface Row { key: string; label: string; detail?: string; qty: number; unit?: string; amount?: number; notPriced?: boolean; onRemove?: () => void }


function Rows({ rows }: { rows: Row[] }) {
  return rows.map(r => (
    <tr key={r.key} className="inv-row">
      <td className="inv-c-item">{r.label}{r.detail && <span className="inv-item-detail">{r.detail}</span>}</td>
      <td className="inv-c-qty"><span className="inv-qty">{r.qty}</span></td>
      <td className="inv-c-num inv-c-unit">{r.unit ?? ''}</td>
      <td className="inv-c-num">{r.notPriced ? <span className="inv-incl">Not priced</span> : r.amount != null ? fullUsd(r.amount) : <span className="inv-incl">Included</span>}</td>
      <td className="inv-c-act">
        {r.onRemove && (
          <button type="button" className="inv-remove" onClick={r.onRemove} aria-label={`Remove ${r.label}`} title="Remove">
            <Icon name="x" size={13} />
          </button>
        )}
      </td>
    </tr>
  ))
}

/** A bucket: a tinted header row spanning the table (name, tier, its action) with the subtotal in the
 *  Amount column, then its item rows. */
function Bucket({ name, amount, sub, children }: { name: string; amount: ReactNode; sub?: ReactNode; children: ReactNode }) {
  return (
    <tbody>
      <tr className="inv-group">
        <th scope="rowgroup" colSpan={3}>
          <span className="inv-group-name">{name}</span>
          {sub}
        </th>
        <td className="inv-c-num inv-group-amt">{amount}</td>
        <td />
      </tr>
      {children}
    </tbody>
  )
}

const asRows = (items: QuoteItem[], unitOf?: (i: QuoteItem) => string | undefined): Row[] =>
  items.map(i => ({ key: i.label, label: i.label, detail: i.detail, qty: i.qty, amount: i.amount, unit: unitOf?.(i) }))

/** One row of the Add option pop-up: what it is, how it prices, and its pills (None first). */
interface MenuRow { key: string; label: string; detail: string; choices: number[]; pill: (n: number) => string; readOnly?: string }

const pct = (r: number) => `${+(r * 100).toFixed(1)}%`

/** The pop-up's rows, in catalogue order — one *Additional <vehicle>* row per vehicle type, and the
 *  read-only T-One updates row only when the fleet carries the T-One license. */
function menuRows({ options, vehicles, tOne }: RomOptionMenu, selections: Record<string, number>): MenuRow[] {
  const remoteYears = selections[options.find(o => o.kind === 'remoteSupport')?.id ?? ''] ?? 0
  const rows: MenuRow[] = []
  for (const o of options) {
    switch (o.kind) {
      case 'warranty': {
        const rates = Object.values(o.termRate)
        rows.push({ key: o.id, label: o.label, choices: o.choices, pill: n => `${n} yr`,
          detail: `${pct(Math.min(...rates))}–${pct(Math.max(...rates))} of MSRP per vehicle, by term · parts only` })
        break
      }
      case 'remoteSupport':
        rows.push({ key: o.id, label: o.label, choices: o.choices, pill: n => `+${n} yr`,
          detail: `Year 1 included · ${fullUsd(o.perVehiclePerYear)} per vehicle a year, ${fullUsd(o.minPerYear)} minimum` })
        break
      case 'tOneUpdates':
        if (tOne) rows.push({ key: o.id, label: o.label, choices: [], pill: String,
          detail: `${pct(o.pctOfLicense)} of the T-One license a year · follows Remote support`,
          readOnly: remoteYears > 0 ? `+${remoteYears} yr` : 'None' })
        break
      case 'extraShift':
        rows.push({ key: o.id, label: o.label, choices: o.choices, pill: n => `${n} days`,
          detail: `One additional resource on site · ${fullUsd(o.dayRate)} a day + ${o.travelDays} travel days + ${fullUsd(o.flight)} flight` })
        break
      case 'additionalVehicle':
        for (const v of vehicles) rows.push({ key: additionalVehicleId(o.id, v.vehicleId), label: `${o.label} ${v.name}`,
          choices: o.choices, pill: n => `Qty ${n}`, detail: `${fullUsd(v.unitPrice)} each` })
        break
      case 'each':
        rows.push({ key: o.id, label: o.label, choices: o.choices, pill: n => `Qty ${n}`, detail: `${fullUsd(o.amount)} each` })
        break
    }
  }
  return rows
}

/** The Add option pop-up: each option with how it prices and the pills it offers (None by default). */
function OptionDialog({ menu, selections, onSelect, onClose }: Pick<Props, 'menu' | 'selections' | 'onSelect'> & { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="cmp-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Add option">
      <div className="cmp-modal cx-modal" onClick={e => e.stopPropagation()}>
        <div className="cmp-head">
          <h2>Add option</h2>
          <button type="button" className="cmp-close" aria-label="Close" onClick={onClose}><Icon name="x" size={16} /></button>
        </div>
        <ul className="cmp-scroll inv-choose">
          {menuRows(menu, selections).map(r => {
            const picked = selections[r.key] ?? 0
            const chip = (n: number, text: string) => (
              <button key={n} type="button" className={`cx-opt${picked === n ? ' is-on' : ''}`} aria-pressed={picked === n} onClick={() => onSelect(r.key, n)}>{text}</button>
            )
            return (
              <li key={r.key}>
                <span className="inv-item">
                  {r.label}
                  <span className="inv-item-detail">{r.detail}</span>
                </span>
                <span className="inv-choose-opts" role="group" aria-label={r.label}>
                  {r.readOnly != null
                    ? <span className="cx-opt is-on" aria-disabled="true">{r.readOnly}</span>
                    : <>{chip(0, 'None')}{r.choices.map(n => chip(n, r.pill(n)))}</>}
                </span>
              </li>
            )
          })}
        </ul>
        <div className="cmp-foot inv-choose-foot">
          <button type="button" className="btn primary sm" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  )
}

/** Pricing (Step 05) as a quote's investment summary — spec: Step 05, *Investment summary*.
 *  Hardware, Licenses and Options are set prices; Software and Professional services carry the ROM range. */
export default function RomQuotation({
  project, lines, fleetTotal, menu, selections, onSelect, baseline, gate, confidence, onPatch, configuring, onConfigure, tierControl, tiers,
}: Props) {
  const [choosing, setChoosing] = useState(false)
  const ready: Record<GateAxis, boolean> = { software: gate.softwareReady, integration: gate.integrationReady }
  const pending = (['software', 'integration'] as const).filter(a => !ready[a])
  const softwareAndServices: PriceRange = {
    low: fleetTotal.softwareRange.low + fleetTotal.integrationRange.low,
    high: fleetTotal.softwareRange.high + fleetTotal.integrationRange.high,
  }
  const title = [project.projectName, project.customerName].filter(Boolean).join(' · ')

  /** A configured bucket's range and line items; until then only its header shows, with the
   *  *+ Inputs for pricing* button in the Amount column, where its price will appear (owner, 2026-12-10). */
  const axisAmount = (axis: GateAxis, r: PriceRange) => ready[axis] ? range(r) : (
    <button type="button" className="btn sm primary inv-adder"
      onClick={() => onConfigure(axis)} aria-haspopup="dialog">
      <Icon name="plus" size={13} /> Inputs for pricing
    </button>
  )
  const axisSub = (axis: GateAxis) => ready[axis] && (
    <span className="inv-group-sub">
      <AxisTier axis={axis} result={tiers[axis]} multiplier={multiplierFor(axis, tiers[axis].tier)} project={project}
        note={tiers[axis].tier === baseline[axis].tier ? undefined : 'Set manually'} />
      <button type="button" className="inv-link" onClick={() => onConfigure(axis)} aria-haspopup="dialog">
        <Icon name="edit" size={13} /> Edit answers
      </button>
    </span>
  )
  const pricedRows = (items: PricedLine[], removable: boolean): Row[] => items.map(o => ({
    key: o.id,
    label: o.label,
    detail: o.notPriced ? `Not priced for ${o.notPriced.join(', ')} (no MSRP on file)` : undefined,
    qty: o.qty,
    unit: o.unitPrice != null ? `${fullUsd(o.unitPrice)}${o.unitSuffix ? ` ${o.unitSuffix}` : ''}` : undefined,
    amount: o.total,
    notPriced: o.total === 0 && !!o.notPriced,
    // T-One updates follow Remote support's years — removed by removing Remote support.
    onRemove: removable && o.id !== 'tOneUpdates' ? () => onSelect(o.id, 0) : undefined,
  }))
  const optionRows = pricedRows(fleetTotal.options, true)
  const licenseRows = pricedRows(fleetTotal.licenses, false)

  return (
    <article className="inv">
      <header className="inv-head">
        <div>
          <h2>Investment summary</h2>
          {title && <p className="inv-project">{title}</p>}
        </div>
        <dl className="inv-meta">
          <dt>Prepared</dt><dd>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</dd>
          <dt>Fleet</dt><dd>{fleetTotal.totalQty} vehicle{fleetTotal.totalQty === 1 ? '' : 's'}</dd>
          <dt>Estimate</dt><dd>Budgetary</dd>
          <dt>Inputs</dt><dd>{confidence.answered} of {confidence.total} confirmed</dd>
        </dl>
      </header>

      <table className="inv-table">
        <colgroup>
          <col /><col className="inv-col-qty" /><col className="inv-col-unit" /><col className="inv-col-amt" /><col className="inv-col-act" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col" className="inv-c-qty">Qty</th>
            <th scope="col" className="inv-c-num inv-c-unit">Unit price</th>
            <th scope="col" className="inv-c-num">Amount</th>
            <th scope="col" aria-label="Remove" />
          </tr>
        </thead>

        <Bucket name="Hardware" amount={fullUsd(fleetTotal.hardwareTotal)}>
          <Rows rows={asRows(hardwareItems(lines), i => i.amount != null && i.qty > 0 ? fullUsd(i.amount / i.qty) : undefined)} />
        </Bucket>

        <Bucket name="Software" amount={axisAmount('software', fleetTotal.softwareRange)} sub={axisSub('software')}>
          {ready.software && <Rows rows={asRows(softwareItems(lines, project))} />}
        </Bucket>

        <Bucket name="Professional services" amount={axisAmount('integration', fleetTotal.integrationRange)} sub={axisSub('integration')}>
          {ready.integration && <Rows rows={asRows(serviceItems(fleetTotal.totalQty))} />}
        </Bucket>

        {licenseRows.length > 0 && (
          <Bucket name="Licenses" amount={fullUsd(fleetTotal.licensesTotal)}>
            <Rows rows={licenseRows} />
          </Bucket>
        )}

        {/* Same place as the other adders (owner, 2026-12-10): the button sits in the Amount column until an
            option is chosen; then the total takes that spot and Add option moves beside the header. */}
        <Bucket
          name="Options"
          amount={optionRows.length > 0 ? fullUsd(fleetTotal.optionsTotal) : (
            <button type="button" className="btn sm primary inv-adder" aria-haspopup="dialog" onClick={() => setChoosing(true)}>
              <Icon name="plus" size={13} /> Add option
            </button>
          )}
          sub={optionRows.length > 0 && (
            <span className="inv-group-sub">
              <button type="button" className="inv-link" aria-haspopup="dialog" onClick={() => setChoosing(true)}>
                <Icon name="plus" size={13} /> Add option
              </button>
            </span>
          )}
        >
          <Rows rows={optionRows} />
        </Bucket>

        <tfoot>
          <tr><th scope="row" colSpan={3}>Hardware</th><td className="inv-c-num">{fullUsd(fleetTotal.hardwareTotal)}</td><td /></tr>
          <tr><th scope="row" colSpan={3}>Software and services</th><td className="inv-c-num">{pending.length > 0 ? 'Not priced' : range(softwareAndServices)}</td><td /></tr>
          {fleetTotal.licensesTotal > 0 && (
            <tr><th scope="row" colSpan={3}>Licenses</th><td className="inv-c-num">{fullUsd(fleetTotal.licensesTotal)}</td><td /></tr>
          )}
          {fleetTotal.optionsTotal > 0 && (
            <tr><th scope="row" colSpan={3}>Options</th><td className="inv-c-num">{fullUsd(fleetTotal.optionsTotal)}</td><td /></tr>
          )}
          <tr className="inv-grand">
            <th scope="row" colSpan={3}>Total investment</th>
            <td className="inv-c-num" colSpan={2}>
              {pending.length > 0
                ? <span className="inv-grand-wait">After {pending.map(a => AXIS_NAME[a]).join(' and ')} {pending.length > 1 ? 'are' : 'is'} configured</span>
                : <b>{fullUsd(fleetTotal.band.lowTotal)} – {fullUsd(fleetTotal.band.highTotal)}</b>}
            </td>
          </tr>
        </tfoot>
      </table>
      {choosing && <OptionDialog menu={menu} selections={selections} onSelect={onSelect} onClose={() => setChoosing(false)} />}

      <p className="inv-note">
        Budgetary estimate built from TAL standard options; final pricing follows a site survey. Placeholder figures.
      </p>

      {(['software', 'integration'] as const).map(axis => (
        <ConfigureDialog key={axis} axis={axis} result={baseline[axis]} project={project} onPatch={onPatch}
          multiplier={ready[axis] ? multiplierFor(axis, baseline[axis].tier) : undefined}
          open={configuring === axis} onOpenChange={o => onConfigure(o ? axis : null)}
          corner={tierControl(axis)} />
      ))}
    </article>
  )
}
