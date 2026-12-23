'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import type { FleetSellPriceTotal, PriceRange } from '@/src/calc/fleetSellPrice'
import { additionalVehicleId, type PricedLine } from '@/src/calc/romOptions'
import type { RomSellPriceLine, FleetComplexityBaseline, FleetTiers, RomOptionMenu } from '@/src/lib/romSellPriceLine'
import type { GateAxis, PricingInputConfidence, PricingGate } from '@/src/lib/romComplexityFromProject'
import { PRICING_ASSUMPTIONS } from '@/src/lib/pricingContent'
import { hardwareItems, softwareItems, serviceItems, type QuoteItem } from '@/src/lib/quoteItems'
import type { StoredProject } from '@/src/lib/storage'
import ConfigureDialog, { AXIS_NAME, AxisTier } from './ComplexityAxis'
import { TierScale } from './ComplexityMatrix'
import { fullUsd } from './RomSellPriceParts'
import { money } from '@/src/lib/vehicleDisplay'
import { maxScore } from '@/src/calc/complexityInputs'
import { QUESTIONS } from '@/src/lib/complexityMatrix'
import { complexityDrivers } from '@/src/lib/complexityDrivers'
import { tierName } from '@/src/lib/romComplexityLabels'
import type { TierResult } from '@/src/calc/scoreTier'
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

/** One table row. `amount` is the line's set price; a row without one is scope its bucket covers.
 *  A `part` row is what the vehicle row above it covers: indented; only the chassis shows a price. */
interface Row {
  key: string; label: string; detail?: string; qty: number; unit?: string; amount?: number; onRemove?: () => void
  part?: boolean
}

/** A line without its own amount is scope its bucket's total covers: it shows the item only — no
 *  qty, no amount (owner, 2026-12-21: the bucket's total says it, "Included" on every line did not).
 *  A vehicle's parts sit under it the same way, by name: they roll up into its one Unit price. */
function Rows({ rows }: { rows: Row[] }) {
  return rows.map(r => (
    <tr key={r.key} className={`inv-row${r.amount == null ? ' is-scope' : ''}${r.part ? ' is-part' : ''}`}>
      <td className="inv-c-item">{r.label}{r.detail && <span className="inv-item-detail">{r.detail}</span>}</td>
      <td className="inv-c-qty">{r.amount != null && r.qty}</td>
      <td className="inv-c-num inv-c-unit">{r.unit ?? ''}</td>
      <td className="inv-c-num">{r.amount != null && fullUsd(r.amount)}</td>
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
  items.flatMap(i => [
    { key: i.label, label: i.label, detail: i.detail, qty: i.qty, amount: i.amount, unit: unitOf?.(i) },
    ...(i.parts ?? []).map(p => ({
      key: `${i.label}:${p.label}`, label: p.label, qty: 0, part: true,
      unit: p.usd != null ? fullUsd(p.usd) : undefined,
    })),
  ])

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
          detail: `${pct(Math.min(...rates))}–${pct(Math.max(...rates))} of chassis price (MSRP) per vehicle, by term · parts only` })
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
          choices: o.choices, pill: n => `Qty ${n}`, detail: `${fullUsd(v.hardwarePrice)} each` })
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

/** Where the money goes: one bar, a segment per bucket sized by its midpoint. Software and
 *  Professional services are hatched — the only parts with a ± range. */
function CostBar({ fleetTotal: t }: { fleetTotal: FleetSellPriceTotal }) {
  const mid = (r: PriceRange) => (r.low + r.high) / 2
  const parts = [
    { key: 'hw', name: 'Hardware', size: t.hardwareTotal, value: money(t.hardwareTotal) },
    { key: 'sw', name: 'Software', size: mid(t.softwareRange), value: `${money(t.softwareRange.low)}–${money(t.softwareRange.high)}`, ranged: true },
    { key: 'ps', name: 'Professional services', size: mid(t.integrationRange), value: `${money(t.integrationRange.low)}–${money(t.integrationRange.high)}`, ranged: true },
    { key: 'li', name: 'Licenses', size: t.licensesTotal, value: money(t.licensesTotal) },
    { key: 'op', name: 'Options', size: t.optionsTotal, value: money(t.optionsTotal) },
  ].filter(p => p.size > 0)
  return (
    <figure className="inv-bar" aria-label="Where the investment goes">
      <div className="inv-bar-track" aria-hidden="true">
        {parts.map(p => <i key={p.key} className={`inv-bar-${p.key}${p.ranged ? ' is-ranged' : ''}`} style={{ flexGrow: p.size }} />)}
      </div>
      <figcaption className="inv-bar-legend">
        {parts.map(p => (
          <span key={p.key}><i className={`inv-bar-${p.key}${p.ranged ? ' is-ranged' : ''}`} />{p.name} <b>{p.value}</b></span>
        ))}
      </figcaption>
    </figure>
  )
}

/** How a score becomes a price, and the most each question can add: opt-in, under the tier scales. Read
 *  from the question list and the assumptions, so it can't drift from the scoring. */
function HowTiersWork() {
  const labels = [...new Set([...QUESTIONS.software, ...QUESTIONS.integration].map(q => q.label))]
  const most = (axis: GateAxis, label: string) => maxScore(QUESTIONS[axis].filter(q => q.label === label))
  const rows = labels.map(label => ({ label, software: most('software', label), integration: most('integration', label) }))
    .sort((a, b) => b.software + b.integration - (a.software + a.integration))
  const times = (axis: GateAxis) => [1, 2, 3].map(t => `${multiplierFor(axis, t)}×`).join(' · ')
  return (
    <details className="inv-how">
      <summary>How scores and tiers work</summary>
      <ol>
        <li><b>Answers add points.</b> The more work an answer means for TAL, the more points it adds.</li>
        <li><b>Points set the tier.</b> Software and Professional services are scored separately, each on its own scale above.</li>
        <li><b>The tier sets the price.</b> Each is a base price times its tier: Software {times('software')}, Professional services {times('integration')} for Tiers 1 · 2 · 3. The quote shows it as a range.</li>
        <li><b>Review</b> means the score is past the Tier 3 range: the quote flags it for TAL engineering to review.</li>
      </ol>
      <p>Hardware, licenses and options are set prices; the tier never changes them.</p>
      <table className="inv-table">
        <colgroup><col /><col className="inv-col-pts" /><col className="inv-col-pts" /></colgroup>
        <thead>
          <tr>
            <th scope="col">Most points a question can add</th>
            <th scope="col" className="inv-c-num">Software</th>
            <th scope="col" className="inv-c-num">Professional services</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.label} className="inv-row">
              <td className="inv-c-item">{r.label}</td>
              <td className="inv-c-num">{r.software || ''}</td>
              <td className="inv-c-num">{r.integration || ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

/** What drives complexity: the scored answers behind the two tiers, one row per question, with the
 *  points each adds to Software and to Professional services. */
function DriversTable({ results, ready }: { results: Record<GateAxis, TierResult>; ready: Record<GateAxis, boolean> }) {
  const rows = complexityDrivers(results)
  const pts = (n: number) => (n > 0 ? `+${n}` : '')
  const total = (axis: GateAxis) => ready[axis] ? `${results[axis].score} · ${tierName(results[axis].tier)}` : `${results[axis].score} so far`
  return (
    <section className="inv inv-drivers" aria-labelledby="inv-drivers-h">
      <h2 id="inv-drivers-h">What drives complexity</h2>
      {/* Where each score lands: the same tier scale as the configure dialog (tiers, point ranges,
          prices, the Review zone), one per section. */}
      <div className="inv-drivers-scales">
        {(['software', 'integration'] as const).map(axis => (
          <div key={axis}>
            <h3>{AXIS_NAME[axis]}</h3>
            <TierScale axis={axis} result={results[axis]} pending={!ready[axis]} />
          </div>
        ))}
      </div>
      <HowTiersWork />
      {rows.length > 0 && <table className="inv-table">
        <colgroup><col /><col className="inv-col-pts" /><col className="inv-col-pts" /></colgroup>
        <thead>
          <tr>
            <th scope="col">Driver</th>
            <th scope="col" className="inv-c-num">Software</th>
            <th scope="col" className="inv-c-num">Professional services</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.label} className="inv-row">
              <td className="inv-c-item">{r.label}{r.detail && <span className="inv-item-detail">{r.detail}</span>}</td>
              <td className="inv-c-num">{pts(r.software)}</td>
              <td className="inv-c-num">{pts(r.integration)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Score</th>
            <td className="inv-c-num">{total('software')}</td>
            <td className="inv-c-num">{total('integration')}</td>
          </tr>
        </tfoot>
      </table>}
    </section>
  )
}

/** Pricing (Step 05) as a quote's investment summary — spec: Step 05, *Investment summary*.
 *  Hardware, Licenses and Options are set prices; Software and Professional services carry the ROM range. */
export default function RomQuotation({
  project, lines, fleetTotal, menu, selections, onSelect, baseline, gate, confidence, onPatch, configuring, onConfigure, tierControl, tiers,
}: Props) {
  const [choosing, setChoosing] = useState(false)
  const ready: Record<GateAxis, boolean> = { software: gate.softwareReady, integration: gate.integrationReady }
  // No vehicle yet: the same sheet, not filled in. Adding one is the first step, so only its button is red.
  const blank = lines.length === 0
  const adder = `btn sm ${blank ? 'ghost' : 'primary'} inv-adder`
  const pending = (['software', 'integration'] as const).filter(a => !ready[a])
  const axisRange: Record<GateAxis, PriceRange> = { software: fleetTotal.softwareRange, integration: fleetTotal.integrationRange }
  const missing: Record<GateAxis, string[]> = { software: gate.missingSoftware, integration: gate.missingIntegration }
  const title = [project.projectName, project.customerName].filter(Boolean).join(' · ')

  /** A configured bucket's range; until then the *+ Inputs for pricing* button sits in the Amount
   *  column, where its price will appear (owner, 2026-12-10). */
  const axisAmount = (axis: GateAxis, r: PriceRange) => ready[axis] ? (blank ? '—' : range(r)) : (
    <button type="button" className={adder} data-tour="price-inputs"
      onClick={() => onConfigure(axis)} aria-haspopup="dialog">
      <Icon name="plus" size={13} /> Inputs for pricing
    </button>
  )
  const axisSub = (axis: GateAxis) => !ready[axis] ? (
    <span className="inv-group-sub inv-needs">Needs: {missing[axis].join(', ')}</span>
  ) : (
    <span className="inv-group-sub">
      <AxisTier axis={axis} result={tiers[axis]} multiplier={multiplierFor(axis, tiers[axis].tier)} project={project}
        note={tiers[axis].tier === baseline[axis].tier ? undefined : 'Set manually'} />
      <button type="button" className="inv-link" data-tour="price-inputs" onClick={() => onConfigure(axis)} aria-haspopup="dialog">
        <Icon name="edit" size={13} /> Edit answers
      </button>
    </span>
  )
  const pricedRows = (items: PricedLine[], removable: boolean): Row[] => items.map(o => ({
    key: o.id,
    label: o.label,
    qty: o.qty,
    unit: o.unitPrice != null ? `${fullUsd(o.unitPrice)}${o.unitSuffix ? ` ${o.unitSuffix}` : ''}` : undefined,
    amount: o.total,
    // T-One updates follow Remote support's years — removed by removing Remote support.
    onRemove: removable && o.id !== 'tOneUpdates' ? () => onSelect(o.id, 0) : undefined,
  }))
  const optionRows = pricedRows(fleetTotal.options, true)
  const licenseRows = pricedRows(fleetTotal.licenses, false)

  return (
    <>
    <article className="inv">
      <header className="inv-head">
        <div>
          <h2>Investment summary</h2>
          {title && <p className="inv-project">{title}</p>}
          <dl className="inv-meta">
            <dt>Prepared</dt><dd>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</dd>
            <dt>Fleet</dt><dd>{fleetTotal.totalQty} vehicle{fleetTotal.totalQty === 1 ? '' : 's'}</dd>
            <dt>Estimate</dt><dd>Budgetary</dd>
            <dt>Inputs</dt><dd>{confidence.answered} of {confidence.total} confirmed</dd>
          </dl>
        </div>
        <div className="inv-total" data-tour="total">
          <span className="inv-total-label">Total investment</span>
          {blank ? <span className="inv-total-wait">Add a vehicle to start</span> : pending.length > 0
            ? <span className="inv-total-wait">After {pending.map(a => AXIS_NAME[a]).join(' and ')} {pending.length > 1 ? 'are' : 'is'} configured</span>
            : <b>{money(fleetTotal.band.lowTotal)} – {money(fleetTotal.band.highTotal)}</b>}
        </div>
      </header>
      {!blank && pending.length === 0 && <CostBar fleetTotal={fleetTotal} />}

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

        <Bucket name="Hardware"
          amount={blank
            ? <Link href={`/projects/${project.id}/step3`} className="btn sm primary inv-adder"><Icon name="plus" size={13} /> Add a vehicle</Link>
            : fullUsd(fleetTotal.hardwareTotal)}
          sub={blank && <span className="inv-group-sub inv-needs">Needs: a vehicle on a flow, in Sizing</span>}>
          <Rows rows={asRows(hardwareItems(lines), i => i.amount != null && i.qty > 0 ? fullUsd(i.amount / i.qty) : undefined)} />
        </Bucket>

        <Bucket name="Software" amount={axisAmount('software', fleetTotal.softwareRange)} sub={axisSub('software')}>
          <Rows rows={asRows(softwareItems(lines, project))} />
        </Bucket>

        <Bucket name="Professional services" amount={axisAmount('integration', fleetTotal.integrationRange)} sub={axisSub('integration')}>
          <Rows rows={asRows(serviceItems(fleetTotal.totalQty))} />
        </Bucket>

        {(blank || licenseRows.length > 0) && (
          <Bucket name="Licenses" amount={blank ? '—' : fullUsd(fleetTotal.licensesTotal)}>
            <Rows rows={licenseRows} />
          </Bucket>
        )}

        {/* Same place as the other adders (owner, 2026-12-10): the button sits in the Amount column until an
            option is chosen; then the total takes that spot and Add option moves beside the header. */}
        <Bucket
          name="Options"
          amount={optionRows.length > 0 ? fullUsd(fleetTotal.optionsTotal) : (
            <button type="button" className={adder} data-tour="add-option" aria-haspopup="dialog" onClick={() => setChoosing(true)}>
              <Icon name="plus" size={13} /> Add option
            </button>
          )}
          sub={optionRows.length > 0 && (
            <span className="inv-group-sub">
              <button type="button" className="inv-link" data-tour="add-option" aria-haspopup="dialog" onClick={() => setChoosing(true)}>
                <Icon name="plus" size={13} /> Add option
              </button>
            </span>
          )}
        >
          <Rows rows={optionRows} />
        </Bucket>

      </table>
      {choosing && <OptionDialog menu={menu} selections={selections} onSelect={onSelect} onClose={() => setChoosing(false)} />}

      <p className="inv-note">
        Budgetary estimate built from TAL standard options; final pricing follows a site survey. Placeholder figures.
      </p>

      {(['software', 'integration'] as const).map(axis => (
        <ConfigureDialog key={axis} axis={axis} result={baseline[axis]} project={project} onPatch={onPatch}
          price={ready[axis] ? axisRange[axis] : undefined} missing={missing[axis]}
          open={configuring === axis} onOpenChange={o => onConfigure(o ? axis : null)}
          corner={tierControl(axis)} />
      ))}
    </article>
    {/* Its own section (owner, 2026-12-21): the quote is what is priced; this is why. */}
    <DriversTable results={tiers} ready={ready} />
    </>
  )
}
