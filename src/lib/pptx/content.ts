// S25 Financials — the money claim as the slide title, three headline tiles
// (investment · labor offset · payback), and an honesty footnote. Everything
// else the old KPI grid carried moves to the cost-detail appendix slide
// (costDetailSlide). One idea per slide; the deck is not a dashboard.
import type PizZip from 'pizzip'
import type { FleetModel } from '@/src/lib/fleetModel'
import { ROM_SLIDE } from './sections'
import { financialsSlide, costDetailSlide } from './slideContent'
import { frame, setTitle } from './layout'

/** S25 — ROM investment · labor offset/yr · simple payback, nothing else. */
export function fillFinancials(zip: PizZip, model: FleetModel): void {
  const c = financialsSlide(model)
  setTitle(zip, ROM_SLIDE.financials, c.claim, c.fallback)
  const f = frame(zip, ROM_SLIDE.financials)
  f.eyebrow(c.eyebrow)
  f.rule()
  f.tiles(c.tiles ?? [], { h: c.tilesH })
  if (c.caption) f.caption(c.caption)
}

/** Appendix — net benefit, OPEX, TCO at service life, cost per move (content: slideContent.costDetailSlide). */
export function fillCostDetail(
  zip: PizZip, slide: number, model: FleetModel, serviceLifeYears: number,
): void {
  const c = costDetailSlide(model, serviceLifeYears)
  setTitle(zip, slide, c.claim, c.fallback)
  const f = frame(zip, slide)
  f.eyebrow(c.eyebrow)
  if (c.table) f.table(c.table.colW, c.table.rows, { rowH: c.table.rowH })
  if (c.caption) f.caption(c.caption)
}
