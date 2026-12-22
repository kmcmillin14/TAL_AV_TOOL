// Shared slide grammar for the branded ROM deck. Every filled data slide
// composes the same anatomy — title(claim via setSlideTitle) → proof (drawn
// shapes / picture / table) → caption — through a y-cursor frame, so zone order
// and spacing are identical on every slide by construction. Pure zip/XML edits.
import type PizZip from 'pizzip'
import {
  appendShapesToSlide, removeBodyPlaceholder, removeStepLabel, nextShapeId,
  textBox,
  table as tableShape, addImage, containRect, pngSize,
  setSlideTitle, COMPACT_MARGIN_Y,
  type TableCell, type TableBand,
} from './ooxml'

// Body region below the template's title bar (EMU; slide is 12192000×6858000).
export const BODY = { x: 685800, y: 1828800, cx: 10820400, cy: 4114800 }
export const GAP = 200000        // shared inter-zone / inter-tile gap
export const ROW_H = 400000      // default table row height (PowerPoint grows rows to fit text)
export const GRAY = '8A8A8E'     // muted label / caption ink

const COMPACT_ROW_H = 200000
const CAPTION_LINE_H = 330000
const CAPTION_CHARS = 150   // ~characters per caption line at 13 pt across the body
// Content may run slightly past BODY.cy into the bottom margin (pre-existing
// behavior); warn only past the slide-safe limit above the footer.
const MAX_Y = BODY.y + 4800000

// Compact USD (mirrors RomKpis.usd): $1.02M / $367K / $42.
// Negatives format as -$500K (sign before the dollar sign).
export const usd = (n: number): string =>
  n < 0 ? `-${usd(-n)}`
  : n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M`
  : n >= 1_000 ? `$${Math.round(n / 1_000)}K`
  : `$${Math.round(n)}`
export const usdRange = (min: number, max: number) =>
  min === max ? usd(min) : `${usd(min)} – ${usd(max)}`
export const pct = (x: number) => `${Math.round(x * 100)}%`
/** "1 route" / "3 routes". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export const PT = 12700          // EMU per point
export const MARGIN_X = 182880   // a text box's left + right inset

/** Lines `text` wraps to at `pt` points in a box `w` EMU wide (insets included). Deliberately
 *  generous — an average glyph ≈ 0.55 em — the one wrap estimate every drawn box and table uses. */
export function wrapLines(text: string, pt: number, w: number): number {
  return Math.max(1, Math.ceil((text.length * pt * PT * 0.55) / Math.max(1, w - MARGIN_X)))
}

/** A table's drawn height: each row as tall as its most-wrapped cell. PowerPoint grows a row to fit
 *  its text, so a fixed `rows × rowH` under-counts and a caption placed by it lands on the table. The
 *  estimate is deliberately generous (average glyph ≈ 0.55 em). */
export function tableHeight(colW: number[], rows: TableCell[][], rowH = ROW_H, compact = false): number {
  const MARGIN_Y = compact ? 2 * COMPACT_MARGIN_Y : 91440
  return rows.reduce((sum, row, i) => {
    const sz = ((i === 0 ? 11 : 10) - (compact ? 1 : 0)) * PT
    const lines = Math.max(1, ...row.map((c, j) => wrapLines(c.t, sz / PT, colW[j] ?? colW[colW.length - 1])))
    return sum + Math.max(rowH, Math.round(lines * sz * 1.2 + MARGIN_Y))
  }, 0)
}

export interface Frame {
  readonly y: number
  /** Advance the cursor by h + GAP (same rhythm as every other zone). */
  skip(h: number): void
  image(png: Uint8Array, maxH: number): void
  table(colW: number[], rows: TableCell[][],
    opts?: { bands?: TableBand[]; center?: boolean; rowH?: number }): void
  caption(lines: string | string[]): void
}

/** A y-cursor over the slide body. Each method appends its zone at the cursor
 *  and advances by the zone height + GAP. All methods no-op when the slide was
 *  removed by the section picker (the append helpers already guard). */
export function frame(zip: PizZip, slide: number): Frame {
  removeBodyPlaceholder(zip, slide)
  removeStepLabel(zip, slide)
  let y = BODY.y
  const advance = (h: number): void => {
    y += h + GAP
    if (process.env.NODE_ENV !== 'production' && y - GAP > MAX_Y) {
      console.warn(`pptx frame: slide ${slide} content runs past the safe body bottom`)
    }
  }
  return {
    get y() { return y },
    skip(h) { advance(h) },
    image(png, maxH) {
      const { w, h } = pngSize(png)
      const box = containRect(w, h, { x: BODY.x, y, cx: BODY.cx, cy: maxH })
      if (addImage(zip, slide, png, box)) advance(box.cy)
    },
    table(colW, rows, opts = {}) {
      let rowH = opts.rowH ?? ROW_H
      const height = (h: number, small?: boolean) => tableHeight(colW, rows, h, small) + (opts.bands ? h : 0)
      // A table too tall for the slide (with a caption under it) is set a size smaller, in tight rows.
      const compact = y + height(rowH) + GAP + CAPTION_LINE_H > MAX_Y
      if (compact) rowH = COMPACT_ROW_H
      const cy = height(rowH, compact)
      // `center` balances a sole table in the space remaining below the cursor.
      const ty = opts.center ? y + Math.max(0, (BODY.y + BODY.cy - y - cy) / 2) : y
      const ok = appendShapesToSlide(zip, slide, tableShape({
        id: nextShapeId(zip, slide), x: BODY.x, y: ty, cx: BODY.cx, cy,
        colW, rows, rowH, bands: opts.bands, compact,
      }))
      if (ok) { y = ty + cy; advance(0) }
    },
    caption(lines) {
      const arr = typeof lines === 'string' ? [lines] : lines
      const cy = arr.reduce((n, l) => n + Math.max(1, Math.ceil(l.length / CAPTION_CHARS)), 0) * CAPTION_LINE_H
      appendShapesToSlide(zip, slide, textBox({
        id: nextShapeId(zip, slide), x: BODY.x, y, cx: BODY.cx, cy,
        paras: arr.map(l => [{ t: l, sz: 1300, color: GRAY }]),
      }))
      advance(cy)
    },
  }
}

/** Claim → native title placeholder; descriptive fallback when not computable. */
export function setTitle(zip: PizZip, slide: number, claim: string | null, fallback: string): void {
  setSlideTitle(zip, slide, claim ?? fallback)
}

/** What a CAPEX-derived figure prints when the intake can't support a quote.
 *  Matches Step 4 and the Dashboard exactly — the deck must not be the one
 *  surface that states a number the app is withholding everywhere else. */
export const NOT_PRICED = 'Not priced'

/** `value` unless the gate is blocking, in which case NOT_PRICED. */
export const priced = (blocked: boolean, value: string): string => (blocked ? NOT_PRICED : value)
