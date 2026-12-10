'use client'

import { useEffect, useState, type ReactNode } from 'react'
import type { FleetSellPriceTotal, PriceRange, RomOptionItem, SelectedRomOption } from '@/src/calc/fleetSellPrice'
import type { RomSellPriceLine, FleetComplexityBaseline } from '@/src/lib/romSellPriceLine'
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
  /** Every option this fleet can add, and what is picked (option id → qty or years). */
  options: RomOptionItem[]
  selections: Record<string, number>
  onSelect: (id: string, qty: number) => void
  baseline: FleetComplexityBaseline
  gate: PricingGate
  confidence: PricingInputConfidence
  onPatch: (patch: Partial<StoredProject>) => void
  /** Which bucket's configure card is open — owned by the page. */
  configuring: GateAxis | null
  onConfigure: (axis: GateAxis | null) => void
}

const range = (r: PriceRange) => `${fullUsd(r.low)} – ${fullUsd(r.high)}`
const multiplierFor = (axis: GateAxis, tier: number) =>
  (axis === 'software' ? PRICING_ASSUMPTIONS.softwareMultipliers : PRICING_ASSUMPTIONS.integrationMultipliers)[String(tier) as '1' | '2' | '3']

function Items({ items }: { items: QuoteItem[] }) {
  return (
    <ul className="inv-items">
      {items.map(i => (
        <li key={i.label}>
          <span className="inv-item">{i.label}{i.detail && <span className="inv-item-detail">{i.detail}</span>}</span>
          <span className="inv-qty">Qty {i.qty}</span>
          <span className="inv-item-amt">{i.amount != null ? fullUsd(i.amount) : ''}</span>
        </li>
      ))}
    </ul>
  )
}

function Bucket({ name, amount, tier, children }: { name: string; amount: ReactNode; tier?: ReactNode; children: ReactNode }) {
  return (
    <section className="inv-bucket" aria-label={name}>
      <div className="inv-bucket-head">
        <h3>{name}</h3>
        <span className="inv-bucket-amt">{amount}</span>
        {tier}
      </div>
      {children}
    </section>
  )
}

/** An added option as a quote line: a years option is one item covering n years; anything else is
 *  n items at the unit price. */
function optionItem(o: SelectedRomOption): QuoteItem {
  return o.unit === 'year'
    ? { label: o.label, detail: `${o.qty} years`, qty: 1, amount: o.total }
    : { label: o.label, detail: o.qty > 1 ? `${fullUsd(o.total / o.qty)} each` : undefined, qty: o.qty, amount: o.total }
}

/** The Add option pop-up: each option with its price and the quantities (or years) it offers. */
function OptionDialog({ options, selections, onSelect, onClose }: Pick<Props, 'options' | 'selections' | 'onSelect'> & { onClose: () => void }) {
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
          {options.map(o => {
            const picked = selections[o.id] ?? 0
            const chip = (n: number, text: string) => (
              <button key={n} type="button" className={`cx-opt${picked === n ? ' is-on' : ''}`} aria-pressed={picked === n} onClick={() => onSelect(o.id, n)}>{text}</button>
            )
            return (
              <li key={o.id}>
                <span className="inv-item">
                  {o.label}
                  <span className="inv-item-detail">{fullUsd(o.amount)}{o.unit === 'year' ? ' per year' : o.choices.length > 1 ? ' each' : ''}</span>
                </span>
                <span className="inv-choose-opts" role="group" aria-label={o.unit === 'year' ? `${o.label} years` : `${o.label} quantity`}>
                  {chip(0, 'None')}
                  {o.choices.map(n => chip(n, o.unit === 'year' ? `${n} yr` : o.choices.length === 1 ? 'Add' : `Qty ${n}`))}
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
 *  Hardware and Options are set prices; Software and Professional services carry the ROM range. */
export default function RomQuotation({
  project, lines, fleetTotal, options, selections, onSelect, baseline, gate, confidence, onPatch, configuring, onConfigure,
}: Props) {
  const [choosing, setChoosing] = useState(false)
  const ready: Record<GateAxis, boolean> = { software: gate.softwareReady, integration: gate.integrationReady }
  const pending = (['software', 'integration'] as const).filter(a => !ready[a])
  const softwareAndServices: PriceRange = {
    low: fleetTotal.softwareRange.low + fleetTotal.integrationRange.low,
    high: fleetTotal.softwareRange.high + fleetTotal.integrationRange.high,
  }
  const title = [project.projectName, project.customerName].filter(Boolean).join(' · ')

  /** A configured bucket's range, or the button that configures it — the first pending one leads. */
  const axisAmount = (axis: GateAxis, r: PriceRange) => ready[axis]
    ? range(r)
    : (
      <button type="button" className={`btn sm ${axis === pending[0] ? 'primary' : 'ghost'}`}
        onClick={() => onConfigure(axis)} aria-haspopup="dialog">
        Answer questions to price
      </button>
    )
  // Until configured, the Configure button in the amount column is the bucket's one action.
  const axisTier = (axis: GateAxis) => ready[axis] && (
    <span className="inv-bucket-sub">
      <AxisTier axis={axis} result={baseline[axis]} multiplier={multiplierFor(axis, baseline[axis].tier)} project={project} />
      <button type="button" className="inv-link" onClick={() => onConfigure(axis)} aria-haspopup="dialog">
        <Icon name="edit" size={13} /> Edit answers
      </button>
    </span>
  )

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

      <Bucket name="Hardware" amount={fullUsd(fleetTotal.hardwareTotal)}>
        <Items items={hardwareItems(lines)} />
      </Bucket>

      <Bucket name="Software" amount={axisAmount('software', fleetTotal.softwareRange)} tier={axisTier('software')}>
        <Items items={softwareItems(lines, project)} />
      </Bucket>

      <Bucket name="Professional services" amount={axisAmount('integration', fleetTotal.integrationRange)} tier={axisTier('integration')}>
        <Items items={serviceItems(fleetTotal.totalQty)} />
      </Bucket>

      <Bucket name="Options" amount={fleetTotal.optionsTotal > 0 ? fullUsd(fleetTotal.optionsTotal) : ''}>
        {fleetTotal.selectedOptions.length > 0 && <Items items={fleetTotal.selectedOptions.map(optionItem)} />}
        <button type="button" className="inv-link inv-bucket-action" aria-haspopup="dialog" onClick={() => setChoosing(true)}>
          <Icon name="plus" size={13} /> Add option
        </button>
        {choosing && <OptionDialog options={options} selections={selections} onSelect={onSelect} onClose={() => setChoosing(false)} />}
      </Bucket>

      <div className="inv-totals">
        <div><span>Hardware</span><span>{fullUsd(fleetTotal.hardwareTotal)}</span></div>
        <div><span>Software and services</span><span>{pending.length > 0 ? 'Not priced' : range(softwareAndServices)}</span></div>
        {fleetTotal.optionsTotal > 0 && <div><span>Options</span><span>{fullUsd(fleetTotal.optionsTotal)}</span></div>}
        <div className="inv-grand">
          <span>Total investment</span>
          {pending.length > 0
            ? <span className="inv-grand-wait">After {pending.map(a => AXIS_NAME[a]).join(' and ')} {pending.length > 1 ? 'are' : 'is'} configured</span>
            : <b>{fullUsd(fleetTotal.band.lowTotal)} – {fullUsd(fleetTotal.band.highTotal)}</b>}
        </div>
      </div>

      <p className="inv-note">
        Budgetary estimate built from TAL standard options; final pricing follows a site survey. Placeholder figures.
      </p>

      {(['software', 'integration'] as const).map(axis => (
        <ConfigureDialog key={axis} axis={axis} result={baseline[axis]} project={project} onPatch={onPatch}
          multiplier={ready[axis] ? multiplierFor(axis, baseline[axis].tier) : undefined}
          open={configuring === axis} onOpenChange={o => onConfigure(o ? axis : null)} />
      ))}
    </article>
  )
}
