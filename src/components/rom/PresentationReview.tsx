'use client'

// 06 Presentation (owner, 2026-12-10; was 06 Export). The apps engineer reviews what the customer
// will see, slide by slide, then exports it. The slide list (include box + Ready / Needs input) sits
// beside an on-screen preview of the selected slide. The preview draws the SAME content the PowerPoint
// fillers write (src/lib/pptx/slideContent.ts), so the two can't drift. PowerPoint is the one
// presentation export (owner, 2026-12-23). The Investment and payback slide carries its inputs
// (operators, labor rate, operating days, maintenance, service life) beside the preview.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from '@/src/design-system/components/Icon'
import { type StoredProject } from '@/src/lib/storage'
import SaveRevisionButton from '@/src/components/SaveRevisionButton'
import { downloadXlsx } from '@/src/lib/downloadXlsx'
import { fetchVehiclesCached } from '@/src/lib/vehicleCache'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { computeFleetModel, type FleetModel } from '@/src/lib/fleetModel'
import { PPTX_SECTIONS, VEHICLE_SLIDE, APPENDIX_SLIDES, appendixOn, type AppendixKey } from '@/src/lib/pptx/sections'
import { exportBrandedRomPptx, fleetVehicleIds, defaultSelection } from '@/src/lib/pptxTemplateExport'
import { buildCoverTokens } from '@/src/lib/pptx/tokenMap'
import { renderPaybackChartPng } from '@/src/lib/pptx/romChart'
import { renderFlowMapPng } from '@/src/lib/pptx/flowMap'
import type { TableCell } from '@/src/lib/pptx/ooxml'
import AssumptionsPanel from './AssumptionsPanel'
import { RomFinanceDetail } from './RomView'
import {
  requirementsSlide, vehiclesSlide, compatSlide, fleetSizingSlide, flowMapSlide,
  complexitySlide, investSlide, investmentDetailSlide, summarySlide, assumptionsSlide, timelineSlide, appendixSlides, appendixTitle, slideTitle,
  tierBands, scorePos, cxText, type SlideContent, type FleetUnit, type CxPanel,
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
const NATIVE = new Set(['cover', 'company', 'services', 'servicesMore', 'whyTal', 'contact'])
const nativeSrc = (n: number) => `/templates/slides/${String(n).padStart(2, '0')}.jpg`

/** Slides whose numbers rest on the economic assumptions — their inputs sit on the slide (owner, 2026-12-10). */
const INPUT_SLIDES = new Set(['investment'])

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
  const [sent, setSent] = useState(false)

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

  // The appendix, as the exporter builds it (one list, so the order and A-numbers match).
  const appendix = useMemo(
    () => appendixSlides(project, model, vehicles, names).map(a => ({ key: `app:${a.id}`, appKey: a.key, c: a.c })),
    [project, model, vehicles, names],
  )
  const appendixContent = useMemo(() => new Map(appendix.map(a => [a.key, a.c] as const)), [appendix])

  // Deck order: cover · summary · company · product overviews (fleet only) · data sections · closing · appendix.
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
    for (const a of appendix) out.push({ key: a.key, label: slideTitle(a.c), appKey: a.appKey })
    return out
  }, [project, names, appendix])

  const content = useMemo(() => contentFor(project, model, vehicles, names), [project, model, vehicles, names])

  const fixFor = (key: string): Fix | null => {
    if ((key === 'appReq' || key === 'compat') && content.appReq.empty) return { why: 'No requirements answered yet', href: `${base}/step1`, where: 'Intake' }
    if (key === 'matrix' && !content.matrix.cards?.length) return { why: 'No vehicles assigned — the slide is left out', href: `${base}/step3`, where: 'Sizing' }
    if ((key === 'summary' || key === 'fleetEngine' || key === 'flowMap') && model.flows.length === 0) return { why: 'No material flows yet', href: `${base}/step3`, where: 'Sizing' }
    if (key === 'complexity') {
      const n = content.complexity.cx?.reduce((s, p) => s + p.rows.filter(r => r.outcome === 'confirm').length, 0) ?? 0
      if (n > 0) return { why: `${n} answer${n === 1 ? '' : 's'} to confirm`, href: `${base}/step5`, where: 'ROM Pricing' }
    }
    if ((key === 'investment' || key === 'investDetail') && model.gate.blocked) {
      return { why: `Prices withheld: ${model.gate.missingAll.join(', ')}`, href: `${base}/step5`, where: 'ROM Pricing' }
    }
    // Title, email and phone have no project field — they stay as editable brackets in the deck.
    if ((key === 'cover' || key === 'contact') && !project.bastianRep?.trim()) {
      return { why: 'No TAL representative named', href: `${base}/step0`, where: 'Start' }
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
  /** Included appendix slides are numbered A1, A2… in deck order — exactly as the export titles them. */
  const appendixNo = new Map(shown.filter(it => it.appKey).map((it, i) => [it.key, i + 1] as const))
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
    try { await exportBrandedRomPptx(project, sel); setSent(true) }
    catch (e) { setError(e instanceof Error ? e.message : 'Export failed') }
    finally { setBusy(false) }
  }

  const coverTokens = useMemo(() => buildCoverTokens(project), [project])
  // The two drawn pictures, rendered once here — not per slide copy (the stage and the print set).
  const drawn = {
    chart: usePngUrl(useMemo(() => (content.investment.invest?.chart ? renderPaybackChartPng(model.rom) : null), [content.investment, model.rom])),
    heroMap: usePngUrl(useMemo(() => (content.summary.hero ? renderFlowMapPng(content.summary.hero.map, true) : null), [content.summary])),
    map: usePngUrl(useMemo(() => (content.flowMap.map ? renderFlowMapPng(content.flowMap.map) : null), [content.flowMap])),
  }
  const slide = (it: Item, at = 0) => <Slide item={it} at={at} pics={drawn} content={content} appendix={appendixContent} names={names} no={appendixNo.get(it.key)} />

  return (
    <div className="pres" ref={root}>
      <nav className="pres-list" aria-label="Slides">
        <div className="pres-list-head" data-tour="slides">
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
                  <span className="pres-item-name">
                    {appendixNo.has(it.key) ? `A${appendixNo.get(it.key)} ` : it.appKey ? 'Appendix: ' : ''}{it.label}
                  </span>
                  <span className={`pres-status ${fix ? 'is-warn' : 'is-ok'}`}>{fix ? 'Needs input' : 'Ready'}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <section className={`pres-stage${INPUT_SLIDES.has(currentItem.key) ? ' has-inputs' : ''}`} aria-label="Slide preview" data-tour="preview">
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
        {INPUT_SLIDES.has(currentItem.key) && (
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
          <Icon name="arrowL" size={13} /> Back to ROM Pricing
        </Link>
        {error ? <span className="pres-error">{error}</span>
          : sent ? <span className="pres-bar-note" role="status">Presentation downloaded. Save the revision too, to open it again later.</span>
          : <span className="pres-bar-note" />}
        <button type="button" className="btn primary" data-tour="download" onClick={downloadPptx} disabled={busy}>
          <Icon name="download" size={14} /> {busy ? 'Building…' : 'Presentation (.pptx)'}
        </button>
        <button type="button" className="btn ghost" onClick={() => downloadXlsx(project)} title="Live-formula workbook for internal review">
          <Icon name="formula" size={14} /> Internal model (.xlsx)
        </button>
        <SaveRevisionButton projectId={project.id} className="btn ghost" up />
      </footer>

    </div>
  )
}

type DataKey = 'summary' | 'assumptions' | 'timeline' | 'appReq' | 'matrix' | 'compat' | 'fleetEngine' | 'flowMap' | 'complexity' | 'investment' | 'investDetail'
type Contents = Record<DataKey, SlideContent> & { appReq: SlideContent & { empty: boolean } }

function contentFor(project: StoredProject, model: FleetModel, vehicles: Vehicle[], names: Record<string, string>): Contents {
  return {
    summary: summarySlide(project, model, names, vehicles),
    assumptions: assumptionsSlide(),
    timeline: timelineSlide(project),
    appReq: requirementsSlide(project, model),
    matrix: vehiclesSlide(project, vehicles),
    compat: compatSlide(project, vehicles),
    fleetEngine: fleetSizingSlide(model, names, vehicles),
    flowMap: flowMapSlide(model),
    complexity: complexitySlide(project, model),
    investment: investSlide(model),
    investDetail: investmentDetailSlide(model),
  }
}

/** One slide, drawn in the deck's anatomy on a 16:9 sheet — or, for a template slide used as is,
 *  the picture rendered from the template. `at` picks which of a section's pictures; `no` is an
 *  included appendix slide's A-number. */
function Slide({ item, at, pics, content, appendix, names, no }: {
  item: Item; at: number; pics: Pics; content: Contents; appendix: Map<string, SlideContent>
  names: Record<string, string>; no?: number
}) {
  if (item.key in content) return <DataSlide c={content[item.key as DataKey]} pics={pics} />
  const app = appendix.get(item.key)
  if (app) return <DataSlide c={app} title={no ? appendixTitle(no, app) : undefined} />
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

/** A PNG (or nothing) as an object URL for an <img>, revoked when it changes. */
function usePngUrl(png: Uint8Array | null): string | null {
  const url = useMemo(() => (png ? URL.createObjectURL(new Blob([png as BlobPart], { type: 'image/png' })) : null), [png])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  return url
}

/** Object URLs of the payback chart the route rows and the summary's narrow ones, when drawn. */
interface Pics { chart: string | null; map: string | null; heroMap: string | null }

/** Each chassis pictured with its count. */
const Units = ({ units }: { units: FleetUnit[] }) => units.map(u => (
  <span key={u.id} className="pres-unit-group">
    {/* eslint-disable-next-line @next/next/no-img-element -- the library photo */}
    {u.img && <img className="pres-unit" src={u.img} alt="" />}
    <b>× {u.count}<small>{u.name}</small></b>
  </span>
))

function DataSlide({ c, pics, title }: { c: SlideContent; pics?: Pics; title?: string }) {
  const chartUrl = c.invest?.chart ? pics?.chart : null
  const mapUrl = c.map ? pics?.map : null

  return (
    <div className="pres-sheet">
      <h3 className="pres-title">{title ?? slideTitle(c)}</h3>
      {c.groups && (
        <div className="pres-groups">
          {c.groups.map(g => (
            <dl key={g.title}>
              <h4>{g.title}</h4>
              {g.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          ))}
        </div>
      )}
      {c.hero && (
        <div className="pres-hero">
          <div className="pres-fleet-units"><Units units={c.hero.units} /></div>
          {/* eslint-disable-next-line @next/next/no-img-element -- a generated blob URL, nothing to optimise */}
          {pics?.heroMap && <img src={pics.heroMap} alt="Routes and loads an hour" />}
        </div>
      )}
      {c.facts && (
        <div className={`pres-facts${c.facts.length < 3 ? ' is-wide' : c.facts.length === 4 ? ' is-four' : ''}`}>
          {c.facts.map(f => <div key={f.label} className="pres-fact"><b>{f.value}</b><span>{f.label}</span></div>)}
        </div>
      )}
      {c.cards && (
        <div className={`pres-cards${c.cards.length === 1 ? ' is-one' : ''}`}>
          {c.cards.length === 0 && <p className="pres-std-note">No vehicles assigned — this slide is left out of the deck.</p>}
          {c.cards.map(card => (
            <div key={card.id} className="pres-card">
              {/* eslint-disable-next-line @next/next/no-img-element -- the library photo */}
              {card.img && <img className="pres-card-img" src={card.img} alt="" />}
              <div className="pres-card-body">
                <b>{card.name}</b>
                <span className="pres-card-cat">{card.category}. {card.served}.</span>
                {card.bars.map(bar => (
                  <div key={bar.label} className="pres-fitbar">
                    <span><strong>{bar.label}</strong> {bar.text}</span>
                    <i className="pres-fitbar-track">
                      <i className="pres-fitbar-have" style={{ width: `${bar.haveFrac * 100}%` }} />
                      {bar.needFrac != null && <i className="pres-fitbar-need" style={{ left: `${bar.needFrac * 100}%` }} />}
                    </i>
                  </div>
                ))}
                <dl>{card.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                <div className="pres-pills">{card.pills.map(p => <span key={p.t} className={`pres-pill is-${p.tone}`}>{p.t}</span>)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      {c.fleet && c.fleet.units.length > 0 && (
        <div className="pres-fleet">
          <div className="pres-fleet-units">
            <Units units={c.fleet.units} />
            <b className="pres-fleet-total">{c.fleet.total}<small>Recommended fleet</small></b>
          </div>
          {c.fleet.work.length > 0 && (
            <div className="pres-work">
              <h4>What the {c.fleet.total} vehicles are doing</h4>
              {c.fleet.work.map(r => (
                <div key={r.label} className={`pres-work-row is-${r.kind}`}>
                  <span>{r.label}</span>
                  <i><i style={{ width: `${r.frac * 100}%` }} /></i>
                  <b>{r.vehicles.toFixed(1)}</b>
                </div>
              ))}
              <p className="pres-work-total">Together <b>{c.fleet.total} vehicles</b></p>
            </div>
          )}
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- a generated blob URL, nothing to optimise */}
      {mapUrl && <img className="pres-map" src={mapUrl} alt="Route diagram" />}
      {c.cx && <div className="pres-cx">{c.cx.map(p => <CxView key={p.title} p={p} />)}</div>}
      {c.invest && (
        <div className="pres-invest">
          <div>
            <b className="pres-invest-total">{c.invest.total}</b>
            <span className="pres-invest-label">Total investment range</span>
            <span className="pres-invest-bar">
              {c.invest.parts.map((p, i) => <i key={p.label} className={`is-p${i}`} style={{ flexGrow: p.amount }} />)}
            </span>
            <ul className="pres-invest-legend">
              {c.invest.parts.map((p, i) => <li key={p.label}><i className={`is-p${i}`} />{p.label} <b>{p.text}</b></li>)}
            </ul>
            <b className="pres-invest-offset">{c.invest.offset}</b>
            <span className="pres-invest-label">Labor offset a year</span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- a generated blob URL, nothing to optimise */}
          {chartUrl && <img className="pres-chart" src={chartUrl} alt="Payback curve" />}
        </div>
      )}
      {c.phases && (
        <ol className="pres-phases">
          {c.phases.map((p, i) => <li key={p.name}><i>{i + 1}</i><b>{p.name}</b>{p.weeks && <em>{p.weeks} weeks</em>}<span>{p.detail}</span></li>)}
        </ol>
      )}
      {c.lists && (
        <div className="pres-lists">
          {c.lists.map(l => <div key={l.title}><h4>{l.title}</h4><ul>{l.points.map(t => <li key={t}>{t}</li>)}</ul></div>)}
        </div>
      )}
      {c.link && <a className="pres-link" href={c.link.url} target="_blank" rel="noopener noreferrer">{c.link.label}</a>}
      {c.table && <SlideTableView rows={c.table.rows} />}
      {c.caption && <p className="pres-caption">{[c.caption].flat().join(' ')}</p>}
    </div>
  )
}

/** One complexity section: its tier, the point scale with the score marked, and every question —
 *  what adds (with its points), what's still to confirm, what adds nothing. */
function CxView({ p }: { p: CxPanel }) {
  const t = cxText(p)
  return (
    <div>
      <p className="pres-cx-head"><span>{p.title}</span> <b>Tier {p.tier} complexity</b></p>
      <div className="pres-cx-scale">
        <span className="pres-cx-score" style={{ left: `${scorePos(p) * 100}%` }}>{t.score}</span>
        {tierBands(p).map(b => (
          <span key={b.tier} className={b.tier === p.tier ? 'is-on' : undefined}><i />{b.label}</span>
        ))}
      </div>
      {t.note && <p className="pres-cx-note">{t.note}</p>}
      <h5 className="is-adds">{t.heading}</h5>
      <ul className="pres-cx-adds">
        {t.adds.map(r => <li key={r.id}><b>{r.points}</b>{r.label}{r.detail && <small>{r.detail}</small>}</li>)}
      </ul>
      {t.confirm && <p className="pres-cx-group is-confirm"><strong>{t.confirm.head}</strong>{t.confirm.list}</p>}
      {t.none && <p className="pres-cx-group is-none"><strong>{t.none.head}</strong>{t.none.list}</p>}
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
