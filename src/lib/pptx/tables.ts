// Draws a slide's shared content (slideContent.ts) into the template as native, editable shapes:
// facts · vehicle cards · fleet pictures · tiles · route diagram · complexity panels · investment ·
// table · caption, in that order, through the layout frame. Pictures (vehicle photos, the route
// diagram, the payback chart) are passed in as PNG bytes — this module never fetches or draws a
// canvas. Pure data → XML.
import type PizZip from 'pizzip'
import {
  type TextRun,
  textBox, rect, pill, addImage, containRect, pngSize, nextShapeId, appendShapesToSlide, TAL_RED,
} from './ooxml'
import { frame, setTitle, BODY, GAP, GRAY, type Frame } from './layout'
import {
  STATUS_COLOR, MAX_UNIT_PICTURES,
  type SlideContent, type Fact, type VehicleCard, type FleetUnit, type CxPanel, type InvestBlock, type PillTone,
} from './slideContent'

/** The pictures a slide may need, as PNG bytes (any may be missing — the slide degrades to text). */
export interface SlideMedia {
  photos?: Record<string, Uint8Array | null>
  map?: Uint8Array | null
  chart?: Uint8Array | null
}

const INK = '2B2B2B'
const HAIR = 'D4D4D8'
const TRACK = 'E4E4E7'
const PT = 12700

/** Estimated text height (EMU) for `chars` characters at `sz` (hundredths of a pt) in width `w`. */
function textH(text: string, sz: number, w: number, lineGap = 1.25): number {
  const lines = Math.max(1, Math.ceil((text.length * (sz / 100) * PT * 0.55) / Math.max(1, w - 182880)))
  return Math.round(lines * (sz / 100) * PT * lineGap + 91440)
}

/** Draw one slide. `title` overrides the claim (the exporter numbers appendix titles A1, A2…). */
export function renderSlide(zip: PizZip, slide: number, c: SlideContent, media: SlideMedia = {}, title?: string): void {
  if (title) setTitle(zip, slide, title, title)
  else setTitle(zip, slide, c.claim, c.fallback)
  const f = frame(zip, slide)
  if (c.facts) drawFacts(zip, slide, f, c.facts)
  if (c.cards?.length) drawCards(zip, slide, f, c.cards, media.photos ?? {})
  if (c.units?.length) drawUnits(zip, slide, f, c.units, media.photos ?? {})
  if (c.tiles) f.tiles(c.tiles, { h: c.tilesH })
  if (c.map && media.map) f.image(media.map, 3500000)
  if (c.cx) drawComplexity(zip, slide, f, c.cx)
  if (c.invest) drawInvest(zip, slide, f, c.invest, media.chart ?? null)
  if (c.table) f.table(c.table.colW, c.table.rows, { rowH: c.table.rowH })
  if (c.caption) f.caption(c.caption)
}

const add = (zip: PizZip, slide: number, xml: string) => appendShapesToSlide(zip, slide, xml)
const id = (zip: PizZip, slide: number) => nextShapeId(zip, slide)

// ── Facts: up to six large figures in a 3-column grid ───────────────────────────

const FACT_VALUE_H = 700000
const FACT_LABEL_H = 420000

function drawFacts(zip: PizZip, slide: number, f: Frame, facts: Fact[]): void {
  if (facts.length === 0) return
  const cols = Math.min(3, facts.length)
  const w = Math.round((BODY.cx - (cols - 1) * GAP * 2) / cols)
  const rowH = PT + 80000 + FACT_VALUE_H + FACT_LABEL_H
  const rowGap = 300000
  facts.forEach((fact, i) => {
    const x = BODY.x + (i % cols) * (w + GAP * 2)
    const y = f.y + Math.floor(i / cols) * (rowH + rowGap)
    add(zip, slide, rect({ id: id(zip, slide), x, y, cx: w, cy: PT, color: HAIR }))
    add(zip, slide, textBox({
      id: id(zip, slide), x, y: y + PT + 80000, cx: w, cy: FACT_VALUE_H,
      paras: [[{ t: fact.value, sz: fact.value.length > 14 ? 2600 : 3600, bold: true, color: INK }]],
    }))
    add(zip, slide, textBox({
      id: id(zip, slide), x, y: y + PT + 80000 + FACT_VALUE_H, cx: w, cy: FACT_LABEL_H,
      paras: [[{ t: fact.label, sz: 1300, color: GRAY }]],
    }))
  })
  const rows = Math.ceil(facts.length / cols)
  f.skip(rows * rowH + (rows - 1) * rowGap)
}

// ── Vehicle cards: photo + capability bars + check pills ────────────────────────

const PILL_TONE: Record<PillTone, { fill: string; line: string }> = {
  pass: { fill: 'EAF4EB', line: STATUS_COLOR.GREEN },
  review: { fill: 'FDF3E3', line: STATUS_COLOR.YELLOW },
  fail: { fill: 'FBEAEA', line: STATUS_COLOR.RED },
}

function drawCards(zip: PizZip, slide: number, f: Frame, cards: VehicleCard[], photos: Record<string, Uint8Array | null>): void {
  const yTop = f.y
  let used = 0
  if (cards.length === 1) {
    // One chassis: the photo on the left, everything it does for this site on the right.
    const photoW = 4000000, photoH = 3300000
    const png = photos[cards[0].id]
    if (png) {
      const { w, h } = pngSize(png)
      addImage(zip, slide, png, containRect(w, h, { x: BODY.x, y: yTop, cx: photoW, cy: photoH }))
    }
    const x = BODY.x + (png ? photoW + GAP * 2 : 0)
    used = Math.max(png ? photoH : 0, drawCardDetails(zip, slide, cards[0], x, yTop, BODY.x + BODY.cx - x))
  } else {
    const w = Math.round((BODY.cx - (cards.length - 1) * GAP * 2) / cards.length)
    const photoH = 1150000
    cards.forEach((card, i) => {
      const x = BODY.x + i * (w + GAP * 2)
      const png = photos[card.id]
      if (png) {
        const { w: nw, h: nh } = pngSize(png)
        addImage(zip, slide, png, containRect(nw, nh, { x, y: yTop, cx: w, cy: photoH }))
      }
      used = Math.max(used, photoH + GAP + drawCardDetails(zip, slide, card, x, yTop + photoH + GAP, w))
    })
  }
  f.skip(used)
}

/** Name · category · served · bars · specs · pills, top-down from `y`. Returns the height used. */
function drawCardDetails(zip: PizZip, slide: number, card: VehicleCard, x: number, y0: number, w: number): number {
  let y = y0
  const narrow = w < 4000000
  const nameH = textH(card.name, narrow ? 1600 : 2000, w)
  add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: w, cy: nameH, paras: [[{ t: card.name, sz: narrow ? 1600 : 2000, bold: true, color: INK }]] }))
  y += nameH
  const sub = `${card.category}. ${card.served}.`
  const subH = textH(sub, 1100, w)
  add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: w, cy: subH, paras: [[{ t: sub, sz: 1100, color: GRAY }]] }))
  y += subH + 80000

  for (const bar of card.bars) {
    const line = `${bar.label}   ${bar.text}`
    const lh = textH(line, 1050, w)
    add(zip, slide, textBox({
      id: id(zip, slide), x, y, cx: w, cy: lh,
      paras: [[{ t: `${bar.label}   `, sz: 1050, bold: true, color: INK }, { t: bar.text, sz: 1050, color: INK }]],
    }))
    y += lh
    // Track = the larger of the two plus a margin; black = what the vehicle does, red mark = the need.
    const trackW = w - 182880, tx = x + 91440, th = 76200
    const scale = Math.max(bar.have, bar.need ?? 0) * 1.12 || 1
    add(zip, slide, rect({ id: id(zip, slide), x: tx, y, cx: trackW, cy: th, color: TRACK }))
    add(zip, slide, rect({ id: id(zip, slide), x: tx, y, cx: Math.round((bar.have / scale) * trackW), cy: th, color: INK }))
    if (bar.need != null) {
      add(zip, slide, rect({
        id: id(zip, slide), x: tx + Math.round((bar.need / scale) * trackW) - 19050, y: y - 60000, cx: 38100, cy: th + 120000, color: TAL_RED,
      }))
    }
    y += th + 160000
  }

  if (card.specs.length) {
    const paras: TextRun[][] = card.specs.map(([k, v]) => [{ t: `${k}   `, sz: 1050, bold: true, color: INK }, { t: v, sz: 1050, color: INK }])
    const sh = card.specs.reduce((s, [k, v]) => s + textH(`${k}   ${v}`, 1050, w) - 91440, 91440)
    add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: w, cy: sh, paras }))
    y += sh + 60000
  }

  // One pill per check, wrapped to the card width.
  const ph = 240000, gapX = 60000, gapY = 70000
  let px = x + 91440, py = y
  for (const p of card.pills) {
    const pw = Math.round(p.t.length * 9 * 0.58 * PT + 200000)
    if (px + pw > x + w && px > x + 91440) { px = x + 91440; py += ph + gapY }
    const tone = PILL_TONE[p.tone]
    add(zip, slide, pill({ id: id(zip, slide), x: px, y: py, cx: pw, cy: ph, text: p.t, fill: tone.fill, line: tone.line, color: tone.line, sz: 900, bold: true }))
    px += pw + gapX
  }
  if (card.pills.length) y = py + ph
  return y - y0
}

// ── Fleet: one picture per unit ─────────────────────────────────────────────────

const UNITS_H = 1900000

function drawUnits(zip: PizZip, slide: number, f: Frame, units: FleetUnit[], photos: Record<string, Uint8Array | null>): void {
  const total = units.reduce((s, u) => s + u.count, 0)
  const each = total <= MAX_UNIT_PICTURES
  // Each box is one unit, or (a large fleet) one chassis with its count beside it.
  const boxes = each ? units.flatMap(u => Array.from({ length: u.count }, () => ({ u, n: 0 }))) : units.map(u => ({ u, n: u.count }))
  const rows = each && boxes.length > 6 ? 2 : 1
  const perRow = Math.ceil(boxes.length / rows)
  const slotW = Math.min(each ? 1500000 : 3400000, Math.round((BODY.cx - (perRow - 1) * GAP) / perRow))
  const slotH = Math.round((UNITS_H - (rows - 1) * GAP) / rows)
  boxes.forEach((b, i) => {
    const r = Math.floor(i / perRow), c = i % perRow
    const inRow = Math.min(perRow, boxes.length - r * perRow)
    const x0 = BODY.x + Math.round((BODY.cx - (inRow * slotW + (inRow - 1) * GAP)) / 2)
    const x = x0 + c * (slotW + GAP), y = f.y + r * (slotH + GAP)
    const picW = b.n ? Math.round(slotW * 0.6) : slotW
    const png = photos[b.u.id]
    if (png) {
      const { w, h } = pngSize(png)
      addImage(zip, slide, png, containRect(w, h, { x, y, cx: picW, cy: slotH }))
    } else {
      add(zip, slide, pill({ id: id(zip, slide), x, y: y + slotH / 2 - 200000, cx: picW, cy: 400000, text: b.u.name, line: HAIR, color: INK, sz: 1000 }))
    }
    if (b.n) {
      add(zip, slide, textBox({
        id: id(zip, slide), x: x + picW, y: y + slotH / 2 - 400000, cx: slotW - picW, cy: 800000,
        paras: [[{ t: `× ${b.n}`, sz: 3200, bold: true, color: INK }], [{ t: b.u.name, sz: 1000, color: GRAY }]],
      }))
    }
  })
  f.skip(UNITS_H)
}

// ── Complexity: two panels, each a tier scale and its questions by outcome ──────

const OUTCOME = [
  { key: 'adds', label: 'Adds work', color: TAL_RED },
  { key: 'confirm', label: 'To confirm', color: STATUS_COLOR.YELLOW },
  { key: 'none', label: 'Answered, no impact', color: GRAY },
] as const

function drawComplexity(zip: PizZip, slide: number, f: Frame, panels: CxPanel[]): void {
  const w = Math.round((BODY.cx - GAP * 2) / panels.length)
  let used = 0
  panels.forEach((p, i) => {
    const x = BODY.x + i * (w + GAP * 2)
    let y = f.y
    add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: w, cy: 300000, paras: [[{ t: p.title, sz: 1300, bold: true, color: GRAY }]] }))
    y += 300000
    add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: w, cy: 480000, paras: [[{ t: `Tier ${p.tier} complexity`, sz: 2400, bold: true, color: INK }]] }))
    y += 480000
    const stepW = 560000
    for (let s = 1; s <= 3; s++) {
      add(zip, slide, rect({ id: id(zip, slide), x: x + 91440 + (s - 1) * (stepW + 45720), y, cx: stepW, cy: 91440, color: s <= p.tier ? TAL_RED : TRACK }))
    }
    y += 91440 + 220000
    const paras: TextRun[][] = []
    let h = 91440
    const line = (1100 / 100) * PT * 1.45
    for (const o of OUTCOME) {
      const rows = p.rows.filter(r => r.outcome === o.key)
      if (rows.length === 0) continue
      const items = rows.map(r => (o.key === 'adds' && r.answer && r.answer !== 'Yes' && r.answer !== 'No' ? `${r.label} (${r.answer})` : r.label)).join(', ')
      if (paras.length) { paras.push([]); h += line }
      paras.push([{ t: `${o.label} · ${rows.length}`, sz: 1100, bold: true, color: o.color }])
      paras.push([{ t: items, sz: 1100, color: INK }])
      h += line * (1 + Math.ceil((items.length * 11 * 0.55 * PT) / (w - 182880)))
    }
    add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: w, cy: Math.round(h), paras, shrink: false }))
    used = Math.max(used, y + h - f.y)
  })
  f.skip(Math.round(used))
}

// ── Investment and payback ──────────────────────────────────────────────────────

const PART_COLOR = ['2B2B2B', '6B6B70', 'A1A1AA', 'D4D4D8']

function drawInvest(zip: PizZip, slide: number, f: Frame, inv: InvestBlock, chart: Uint8Array | null): void {
  const leftW = 4200000
  let y = f.y
  const x = BODY.x
  add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: leftW, cy: 640000, paras: [[{ t: inv.total, sz: 3400, bold: true, color: INK }]] }))
  y += 640000
  add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: leftW, cy: 300000, paras: [[{ t: 'Total investment range', sz: 1200, color: GRAY }]] }))
  y += 300000 + 120000
  const sum = inv.parts.reduce((s, p) => s + p.amount, 0) || 1
  const barW = leftW - 182880
  let bx = x + 91440
  inv.parts.forEach((p, i) => {
    const pw = Math.max(25400, Math.round((p.amount / sum) * barW) - 25400)
    add(zip, slide, rect({ id: id(zip, slide), x: bx, y, cx: pw, cy: 230000, color: PART_COLOR[i % PART_COLOR.length] }))
    bx += pw + 25400
  })
  y += 230000 + 100000
  const legend: TextRun[][] = inv.parts.map((p, i) => [
    { t: '■  ', sz: 1100, color: PART_COLOR[i % PART_COLOR.length] },
    { t: `${p.label}   `, sz: 1100, color: GRAY },
    { t: p.text, sz: 1100, bold: true, color: INK },
  ])
  const legendH = inv.parts.length * 270000 + 91440
  add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: leftW, cy: legendH, paras: legend, shrink: false }))
  y += legendH + 160000
  add(zip, slide, rect({ id: id(zip, slide), x: x + 91440, y, cx: leftW - 182880, cy: PT, color: HAIR }))
  y += PT + 60000
  add(zip, slide, textBox({
    id: id(zip, slide), x, y, cx: leftW, cy: 800000,
    paras: [[{ t: inv.offset, sz: 2800, bold: true, color: INK }], [{ t: 'Labor offset a year', sz: 1200, color: GRAY }]],
  }))
  y += 800000
  let used = y - f.y
  if (chart && inv.chart) {
    const cx0 = x + leftW + GAP * 2
    const { w, h } = pngSize(chart)
    const box = containRect(w, h, { x: cx0, y: f.y + 200000, cx: BODY.x + BODY.cx - cx0, cy: 3000000 })
    addImage(zip, slide, chart, box)
    used = Math.max(used, box.cy + 200000)
  }
  f.skip(used)
}
