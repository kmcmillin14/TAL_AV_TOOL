'use client'

// 06 ROM Presentation (owner, 2026-12-10; was 06 Export). The apps engineer reviews what the customer
// will see, slide by slide, then exports it. The slide list (include box + Ready / Needs input) sits
// beside an on-screen preview of the selected slide. The preview draws the SAME content the PowerPoint
// fillers write (src/lib/pptx/slideContent.ts), so the two can't drift. PDF = the included previews
// through the browser's print dialog — no server. The Financials and ROI slides carry their inputs
// (operators, labor rate, operating days, maintenance, service life) beneath the preview.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from '@/src/design-system/components/Icon'
import { downloadProject, type StoredProject } from '@/src/lib/storage'
import { downloadXlsx } from '@/src/lib/downloadXlsx'
import { fetchVehiclesCached } from '@/src/lib/vehicleCache'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { computeFleetModel, type FleetModel } from '@/src/lib/fleetModel'
import { PPTX_SECTIONS, VEHICLE_SLIDE, APPENDIX_SLIDES, appendixOn, type AppendixKey } from '@/src/lib/pptx/sections'
import { exportBrandedRomPptx, fleetVehicleIds, defaultSelection } from '@/src/lib/pptxTemplateExport'
import { buildCoverTokens } from '@/src/lib/pptx/tokenMap'
import { renderPaybackChartPng } from '@/src/lib/pptx/romChart'
import type { TableCell } from '@/src/lib/pptx/ooxml'
import { verdictsSlide, gateGridSlide } from '@/src/lib/pptx/tables'
import AssumptionsPanel from './AssumptionsPanel'
import { RomFinanceDetail } from './RomView'
import {
  requirementsSlide, vehiclesSlide, fleetSizingSlide, materialFlowSlide, financialsSlide,
  investmentSlide, roiSlide, slideTitle, buildTierDerivations, derivationSlide, flowMathPages, flowMathSlide,
  methodologySlide, romSellPriceSlide, costDetailSlide,
  type SlideContent,
} from '@/src/lib/pptx/slideContent'

interface Item {
  key: string
  label: string
  /** An appendix slide — its include box is keyed by this (all cycle-math pages share one). */
  appKey?: AppendixKey
  vehicleId?: string
  /** TAL template slides used as is — shown as pictures rendered from the template (npm run render:template). */
  native?: number[]
}

/** What the engineer must fix before a slide reads right, and where. */
interface Fix { why: string; href: string; where: string }

/** Template sections the deck uses as is (with the cover's fields filled) — previewed as pictures. */
const NATIVE = new Set(['cover', 'company', 'services', 'whyTal', 'contact'])
const nativeSrc = (n: number) => `/templates/slides/${String(n).padStart(2, '0')}.jpg`

/** Slides whose numbers rest on the economic assumptions — their inputs sit on the slide (owner, 2026-12-10). */
const ROI_SLIDES = new Set(['kpis', 'roi'])

export default function PresentationReview({ project, onPatch, backHref }: {
  project: StoredProject; onPatch: (patch: Partial<StoredProject>) => void
  /** The step before — its link sits at the left of the one bottom bar. */
  backHref: string
}) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [sel, setSel] = useState(() => defaultSelection(project))
  const [current, setCurrent] = useState('cover')
  /** Which of a multi-slide template section's pictures is showing (Company & Approach has nine). */
  const [sub, setSub] = useState(0)
  const select = (key: string, at = 0) => { setCurrent(key); setSub(at) }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [detail, setDetail] = useState(false)

  // The step fits the window (owner, 2026-12-10): no page scroll to reach the slide, its inputs or
  // the exports. The layout fills the height below wherever it starts.
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const place = () => el.style.setProperty('--pres-top', `${Math.round(el.getBoundingClientRect().top + window.scrollY)}px`)
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [])

  useEffect(() => {
    if (!detail) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDetail(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [detail])

  useEffect(() => {
    fetchVehiclesCached().then(setVehicles).catch(() => { /* names fall back to ids */ })
  }, [])

  const model = useMemo(() => computeFleetModel(project, vehicles), [project, vehicles])
  const names = useMemo(() => Object.fromEntries(vehicles.map(v => [v.id, v.name])), [vehicles])
  const vehicleById = useMemo(() => new Map(vehicles.map(v => [v.id, v])), [vehicles])
  const base = `/projects/${project.id}`

  // The appendix, as the exporter builds it: each slide with its content when the preview can draw
  // it (the worked sizing with this project's numbers, methodology, cycle math, sell price).
  const appendix = useMemo(() => {
    const out: Array<{ key: string; appKey: AppendixKey; label: string; c?: SlideContent }> = []
    const add = (appKey: AppendixKey, c?: SlideContent, key: string = appKey) =>
      out.push({ key: `app:${key}`, appKey, label: c ? slideTitle(c) : APPENDIX_SLIDES.find(a => a.key === appKey)!.label, c })
    add('verdicts', verdictsSlide(project, vehicles))
    add('grid', gateGridSlide(project, vehicles))
    for (const tier of buildTierDerivations(model, vehicles, names)) if (tier.deriv) add(tier.name, derivationSlide(tier))
    add('method', methodologySlide())
    const pages = flowMathPages(model)
    pages.forEach((flows, i) => add('math', flowMathSlide(model, vehicles, names, flows, pages.length > 1 ? ` (${i + 1}/${pages.length})` : ''), `math${i}`))
    if (model.rom.pricing.totalMid > 0) add('cost', costDetailSlide(model, project.serviceLifeYears ?? 10))
    const sell = romSellPriceSlide(model.quote.lines, model.quote.total, model.gate)
    if (sell) add('sell', sell)
    return out
  }, [project, model, vehicles, names])
  const appendixContent = useMemo(() => new Map(appendix.flatMap(a => (a.c ? [[a.key, a.c] as const] : []))), [appendix])

  // Deck order: cover · company · product overviews (fleet only) · data sections · closing · appendix.
  // Every slide has a box (owner, 2026-12-10) — nothing is forced in.
  const items = useMemo<Item[]>(() => {
    const out: Item[] = []
    for (const s of PPTX_SECTIONS) {
      out.push({ key: s.key, label: s.label, native: NATIVE.has(s.key) ? s.slides : undefined })
      if (s.key === 'company') {
        for (const id of fleetVehicleIds(project)) {
          const n = VEHICLE_SLIDE[id]
          out.push({ key: `veh:${id}`, label: `Product overview — ${names[id] ?? id}`, vehicleId: id, native: n ? [n] : undefined })
        }
      }
    }
    for (const a of appendix) out.push({ key: a.key, label: `Appendix — ${a.label}`, appKey: a.appKey })
    return out
  }, [project, names, appendix])

  const content = useMemo(() => contentFor(project, model, vehicles, names), [project, model, vehicles, names])

  const fixFor = (key: string): Fix | null => {
    if (key === 'appReq' && content.appReq.empty) return { why: 'No requirements answered yet', href: `${base}/step1`, where: 'Intake' }
    if (key === 'matrix' && !content.matrix.cards?.length) return { why: 'No vehicles assigned — the slide is left out', href: `${base}/step3`, where: 'Sizing' }
    if ((key === 'fleetEngine' || key === 'materialFlow') && model.flows.length === 0) return { why: 'No material flows yet', href: `${base}/step3`, where: 'Sizing' }
    if ((key === 'kpis' || key === 'investment' || key === 'roi') && model.gate.blocked) {
      return { why: `Prices withheld: ${model.gate.missingAll.join(', ')}`, href: `${base}/step5`, where: 'Pricing' }
    }
    return null
  }

  const included = (it: Item) => it.appKey ? appendixOn(sel, it.appKey)
    : it.vehicleId ? !!sel.vehicles[it.vehicleId] : !!sel.sections[it.key]
  const toggle = (it: Item) => setSel(s => it.appKey
    ? { ...s, appendix: { ...s.appendix, [it.appKey]: !appendixOn(s, it.appKey) } }
    : it.vehicleId
      ? { ...s, vehicles: { ...s.vehicles, [it.vehicleId]: !s.vehicles[it.vehicleId] } }
      : { ...s, sections: { ...s.sections, [it.key]: !s.sections[it.key] } })
  /** Tick or clear every slide at once. */
  const setAll = (on: boolean) => setSel(s => ({
    sections: Object.fromEntries(PPTX_SECTIONS.map(x => [x.key, on])),
    vehicles: Object.fromEntries(Object.keys(s.vehicles).map(id => [id, on])),
    appendix: Object.fromEntries(APPENDIX_SLIDES.map(a => [a.key, on])),
  }))

  const shown = items.filter(included)
  const pending = shown.filter(it => fixFor(it.key)).length
  const index = Math.max(0, items.findIndex(i => i.key === current))
  const currentItem = items[index]
  const pics = currentItem.native?.length ?? 1
  /** One step: through a section's template pictures first, then to the next / previous section. */
  const go = (step: number) => {
    if (sub + step >= 0 && sub + step < pics) { setSub(sub + step); return }
    const next = items[index + step]
    if (next) select(next.key, step < 0 ? (next.native?.length ?? 1) - 1 : 0)
  }
  const atStart = index === 0 && sub === 0
  const atEnd = index === items.length - 1 && sub === pics - 1

  // The mouse wheel over the slide pages through the deck (owner, 2026-12-10): one slide per
  // gesture — a short pause between steps so a trackpad's stream of events doesn't skip ahead. A
  // slide whose table overflows scrolls itself first.
  const wheelAt = useRef(0)
  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 8 || window.matchMedia('(max-width: 900px)').matches) return
    const sheet = e.currentTarget.querySelector<HTMLElement>('.pres-sheet')
    if (sheet && sheet.scrollHeight > sheet.clientHeight + 1) {
      const atTop = sheet.scrollTop <= 0
      const atBottom = sheet.scrollTop + sheet.clientHeight >= sheet.scrollHeight - 1
      if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) return
    }
    const now = Date.now()
    if (now - wheelAt.current < 450) { wheelAt.current = now; return }
    wheelAt.current = now
    go(e.deltaY > 0 ? 1 : -1)
  }

  // Keep the current slide visible in the list as you page.
  useEffect(() => {
    root.current?.querySelector('.pres-item.is-current')?.scrollIntoView({ block: 'nearest' })
  }, [current])

  // Page through the slides with ← / → (not while typing in an input).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (detail || e.altKey || e.ctrlKey || e.metaKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName))) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(1) }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const downloadPptx = async () => {
    setBusy(true); setError(null)
    try { await exportBrandedRomPptx(project, sel) }
    catch (e) { setError(e instanceof Error ? e.message : 'Export failed') }
    finally { setBusy(false) }
  }

  const coverTokens = useMemo(() => buildCoverTokens(project), [project])
  const slide = (it: Item, at = 0) => <Slide item={it} at={at} model={model} content={content} appendix={appendixContent} names={names} />

  return (
    <div className="pres" ref={root}>
      <nav className="pres-list" aria-label="Slides">
        <div className="pres-list-head">
          <span>{shown.length} of {items.length} included · {pending === 0 ? 'all ready' : `${pending} need input`}</span>
          <span className="pres-list-all">
            <button type="button" className="inv-link" onClick={() => setAll(true)}>All</button>
            <button type="button" className="inv-link" onClick={() => setAll(false)}>None</button>
          </span>
        </div>
        <ol>
          {items.map(it => {
            const fix = fixFor(it.key)
            const on = included(it)
            return (
              <li key={it.key} className={`pres-item${it.key === current ? ' is-current' : ''}${on ? '' : ' is-off'}`}>
                <input
                  type="checkbox" checked={on} onChange={() => toggle(it)} aria-label={`Include ${it.label}`}
                />
                <button type="button" onClick={() => select(it.key)} aria-current={it.key === current ? 'true' : undefined}>
                  <span className="pres-item-name">{it.label}</span>
                  <span className={`pres-status ${fix ? 'is-warn' : 'is-ok'}`}>{fix ? 'Needs input' : 'Ready'}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <section className={`pres-stage${ROI_SLIDES.has(currentItem.key) ? ' has-inputs' : ''}`} aria-label="Slide preview">
        <div className="pres-notes">
          {(() => {
            const fix = fixFor(currentItem.key)
            return fix && (
              <p className="pres-fix">
                <Icon name="warn" size={14} />
                <span>{fix.why}.</span>
                <Link href={fix.href}>Fix on {fix.where}</Link>
              </p>
            )
          })()}
          {!included(currentItem) && <p className="pres-off-note">Not included in the export.</p>}
          {(currentItem.key === 'cover' || currentItem.key === 'contact') && (
            <p className="pres-off-note">
              {coverTokens.length
                ? <>Filled from the project: {coverTokens.map(([k, v]) => `${k.replace(/[[\]]/g, '')} — ${v}`).join(' · ')}</>
                : 'No project details yet (Start) — the template’s placeholders stay as shown.'}
            </p>
          )}
        </div>
        {/* The slide scales to the room it has — width or height, whichever runs out first. */}
        <div className="pres-fit" onWheel={onWheel}>{slide(currentItem, sub)}</div>
        <div className="pres-pager">
          <button type="button" className="btn sm ghost" onClick={() => go(-1)} disabled={atStart} aria-label="Previous slide">
            <Icon name="arrowL" size={13} /> Previous
          </button>
          <span className="pres-pager-count">
            {index + 1} / {items.length}
            {pics > 1 && <small> · slide {sub + 1} of {pics}</small>}
          </span>
          <button type="button" className="btn sm ghost" onClick={() => go(1)} disabled={atEnd} aria-label="Next slide">
            Next <Icon name="arrowR" size={13} />
          </button>
        </div>
        {ROI_SLIDES.has(currentItem.key) && (
          // Return on investment moved here from Pricing: edit what drives the slide, see it redraw.
          <aside className="pres-inputs" aria-label="Inputs on this slide">
            <h3>Inputs on this slide</h3>
            <AssumptionsPanel project={project} only="Economics" onPatch={onPatch} />
            <button type="button" className="inv-link pres-detail-btn" onClick={() => setDetail(true)} aria-haspopup="dialog">
              <Icon name="expand" size={13} /> Financial detail
            </button>
          </aside>
        )}
      </section>

      {detail && (
        <div className="cmp-overlay" onClick={() => setDetail(false)} role="dialog" aria-modal="true" aria-label="Financial detail">
          <div className="cmp-modal pres-detail-modal" onClick={e => e.stopPropagation()}>
            <div className="cmp-head">
              <h2>Financial detail</h2>
              <button type="button" className="cmp-close" aria-label="Close" onClick={() => setDetail(false)}>
                <Icon name="x" size={16} />
              </button>
            </div>
            <div className="cmp-scroll"><RomFinanceDetail project={project} vehicleById={vehicleById} /></div>
          </div>
        </div>
      )}

      <footer className="pres-bar">
        <Link href={backHref} className="btn ghost pres-back">
          <Icon name="arrowL" size={13} /> Back to Pricing
        </Link>
        {error ? <span className="pres-error">{error}</span>
          : <span className="pres-bar-note">Same slides in both · PDF for sending, PowerPoint for editing</span>}
        <button type="button" className="btn primary" onClick={downloadPptx} disabled={busy}>
          <Icon name="download" size={14} /> {busy ? 'Building…' : 'Presentation (.pptx)'}
        </button>
        <button type="button" className="btn ghost" onClick={() => window.print()} title="Opens the print dialog — choose Save as PDF">
          <Icon name="export" size={14} /> Presentation (PDF)
        </button>
        <button type="button" className="btn ghost" onClick={() => downloadXlsx(project)} title="Live-formula workbook for internal review">
          <Icon name="formula" size={14} /> Internal model (.xlsx)
        </button>
        <button type="button" className="btn ghost" onClick={() => downloadProject(project.id)} title="Re-import it from Step 00 → Import previous revision">
          <Icon name="save" size={14} /> Project file (.json)
        </button>
      </footer>

      {/* Print only: every included slide, one per page — the PDF. */}
      <div className="pres-print" aria-hidden="true">
        {shown.flatMap(it => Array.from({ length: it.native?.length ?? 1 }, (_, i) => (
          <div key={`${it.key}:${i}`} className="pres-print-page">{slide(it, i)}</div>
        )))}
      </div>
    </div>
  )
}

type DataKey = 'appReq' | 'matrix' | 'fleetEngine' | 'materialFlow' | 'kpis' | 'investment' | 'roi'
type Contents = Record<DataKey, SlideContent> & { appReq: SlideContent & { empty: boolean } }

function contentFor(project: StoredProject, model: FleetModel, vehicles: Vehicle[], names: Record<string, string>): Contents {
  return {
    appReq: requirementsSlide(project),
    matrix: vehiclesSlide(project, vehicles),
    fleetEngine: fleetSizingSlide(model, names),
    materialFlow: materialFlowSlide(model, names),
    kpis: financialsSlide(model),
    investment: investmentSlide(model),
    roi: roiSlide(model, project.serviceLifeYears ?? 10),
  }
}

/** One slide, drawn in the deck's anatomy on a 16:9 sheet — or, for a template slide used as is,
 *  the picture rendered from the template. `at` picks which of a section's pictures. */
function Slide({ item, at, model, content, appendix, names }: {
  item: Item; at: number; model: FleetModel; content: Contents; appendix: Map<string, SlideContent>; names: Record<string, string>
}) {
  if (item.key in content) return <DataSlide c={content[item.key as DataKey]} model={model} />
  const app = appendix.get(item.key)
  if (app) return <DataSlide c={app} model={model} />
  const n = item.native?.[at]
  if (n != null) {
    return (
      <div className="pres-sheet is-native">
        {/* eslint-disable-next-line @next/next/no-img-element -- a static picture of a template slide */}
        <img src={nativeSrc(n)} alt={`${item.label} — template slide ${n}`} />
      </div>
    )
  }
  const label = item.vehicleId ? (names[item.vehicleId] ?? item.vehicleId) : item.label
  return (
    <div className="pres-sheet pres-sheet-std">
      <h3>{label}</h3>
      <p className="pres-std-note">
        TAL template slide, used as is.
      </p>
    </div>
  )
}

function DataSlide({ c, model }: { c: SlideContent; model: FleetModel }) {
  const chartUrl = useMemo(() => {
    if (!c.chart) return null
    const png = renderPaybackChartPng(model.rom)
    return png ? URL.createObjectURL(new Blob([png as BlobPart], { type: 'image/png' })) : null
  }, [c.chart, model.rom])
  useEffect(() => () => { if (chartUrl) URL.revokeObjectURL(chartUrl) }, [chartUrl])

  return (
    <div className="pres-sheet">
      <h3 className="pres-title">{slideTitle(c)}</h3>
      <p className="pres-eyebrow">{c.eyebrow}</p>
      {c.rule !== false && <span className="pres-rule" />}
      {c.tiles && (
        <div className="pres-tiles" style={{ gridTemplateColumns: `repeat(${c.tiles.length}, minmax(0, 1fr))` }}>
          {c.tiles.map(t => (
            <div key={t.label} className={`pres-tile${t.accent ? ' is-accent' : ''}`}>
              <b>{t.value}{t.unit && <small> {t.unit}</small>}</b>
              <span>{t.label}</span>
              {t.desc && <p>{t.desc}</p>}
            </div>
          ))}
        </div>
      )}
      {c.cards && (
        <div className="pres-cards">
          {c.cards.length === 0 && <p className="pres-std-note">No vehicles assigned — this slide is left out of the deck.</p>}
          {c.cards.map(card => (
            <div key={card.id} className="pres-card">
              <b>{card.name}</b>
              <span className="pres-card-cat">{card.category}</span>
              <dl>{card.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              <span className="pres-card-cat">{card.served}</span>
            </div>
          ))}
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- a generated blob URL, nothing to optimise */}
      {chartUrl && <img className="pres-chart" src={chartUrl} alt="Payback curve" />}
      {c.table && <SlideTableView rows={c.table.rows} />}
      {c.caption && <p className="pres-caption">{[c.caption].flat().join(' · ')}</p>}
    </div>
  )
}

const ALIGN = { l: 'left', ctr: 'center', r: 'right' } as const

function SlideTableView({ rows }: { rows: TableCell[][] }) {
  const [head, ...body] = rows
  const cell = (c: TableCell, i: number, Tag: 'th' | 'td') => (
    <Tag key={i} className={c.bold ? 'is-bold' : undefined}
      style={{ textAlign: ALIGN[c.align ?? 'l'], background: c.fill && `#${c.fill}`, color: c.color && `#${c.color}` }}>{c.t}</Tag>
  )
  return (
    <div className="pres-table-wrap">
      <table className="pres-table">
        <thead><tr>{head.map((c, i) => cell(c, i, 'th'))}</tr></thead>
        <tbody>{body.map((r, ri) => <tr key={ri}>{r.map((c, i) => cell(c, i, 'td'))}</tr>)}</tbody>
      </table>
    </div>
  )
}
