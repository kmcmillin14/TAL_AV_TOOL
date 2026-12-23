// Draws a slide's shared content (slideContent.ts) into the template as native, editable shapes:
// facts · application groups · vehicle cards · fleet · route diagram · complexity panels ·
// investment · table · caption, in that order, through the layout frame. Pictures (vehicle photos, the route
// diagram, the payback chart) are passed in as PNG bytes — this module never fetches or draws a
// canvas. Pure data → XML.
import type PizZip from 'pizzip'
import {
  type TextRun,
  textBox, rect, pill, addImage, containRect, pngSize, nextShapeId, appendShapesToSlide, addLink, TAL_RED, BULLET_GAP_PT,
} from './ooxml'
import { frame, setTitle, wrapLines, BODY, GAP, GRAY, PT, type Frame } from './layout'
import {
  STATUS_COLOR, tierBands, scorePos, cxText,
  type SlideContent, type Fact, type InfoGroup, type VehicleCard, type FleetBlock, type WorkRow, type CxPanel,
  type InvestBlock, type FleetUnit, type Phase, type BulletList, type PillTone,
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

/** Estimated text height (EMU) for `chars` characters at `sz` (hundredths of a pt) in width `w`. */
function textH(text: string, sz: number, w: number, lineGap = 1.25): number {
  const lines = wrapLines(text, sz / 100, w)
  return Math.round(lines * (sz / 100) * PT * lineGap + 91440)
}

/** Draw one slide. `title` overrides the claim (the exporter numbers appendix titles A1, A2…). */
export function renderSlide(zip: PizZip, slide: number, c: SlideContent, media: SlideMedia = {}, title?: string): void {
  setTitle(zip, slide, title ?? c.claim, c.fallback)
  const f = frame(zip, slide)
  if (c.hero) drawHero(zip, slide, f, c.hero.units, media)
  if (c.facts) drawFacts(zip, slide, f, c.facts)
  if (c.groups?.length) drawGroups(zip, slide, f, c.groups)
  if (c.cards?.length) drawCards(zip, slide, f, c.cards, media.photos ?? {})
  if (c.fleet?.units.length) drawFleet(zip, slide, f, c.fleet, media.photos ?? {})
  if (c.map && media.map) f.image(media.map, 3600000)
  if (c.cx) drawComplexity(zip, slide, f, c.cx)
  if (c.invest) drawInvest(zip, slide, f, c.invest, media.chart ?? null)
  if (c.phases) drawPhases(zip, slide, f, c.phases)
  if (c.lists) drawLists(zip, slide, f, c.lists)
  if (c.link) drawLink(zip, slide, f, c.link)
  if (c.table) f.table(c.table.colW, c.table.rows, { rowH: c.table.rowH })
  if (c.caption) f.caption(c.caption)
}

const add = (zip: PizZip, slide: number, xml: string) => appendShapesToSlide(zip, slide, xml)
const id = (zip: PizZip, slide: number) => nextShapeId(zip, slide)

// ── Facts: a few large figures in a 3-column grid (four share one row) ───────────────────────────────

const FACT_VALUE_H = 700000
const FACT_LABEL_H = 420000

function drawFacts(zip: PizZip, slide: number, f: Frame, facts: Fact[]): void {
  if (facts.length === 0) return
  const cols = facts.length === 4 ? 4 : Math.min(3, facts.length)
  const w = Math.round((BODY.cx - (cols - 1) * GAP * 2) / cols)
  const valueH = cols === 4 ? 480000 : FACT_VALUE_H
  const rowH = PT + 80000 + valueH + FACT_LABEL_H
  const rowGap = 300000
  const sz = cols === 4 || facts.some(x => x.value.length > 14) ? 2600 : 3600   // one size across the grid
  facts.forEach((fact, i) => {
    const x = BODY.x + (i % cols) * (w + GAP * 2)
    const y = f.y + Math.floor(i / cols) * (rowH + rowGap)
    add(zip, slide, rect({ id: id(zip, slide), x, y, cx: w, cy: PT, color: HAIR }))
    add(zip, slide, textBox({
      id: id(zip, slide), x, y: y + PT + 80000, cx: w, cy: valueH,
      paras: [[{ t: fact.value, sz, bold: true, color: INK }]],
    }))
    add(zip, slide, textBox({
      id: id(zip, slide), x, y: y + PT + 80000 + valueH, cx: w, cy: FACT_LABEL_H,
      paras: [[{ t: fact.label, sz: cols === 4 ? 1100 : 1300, color: GRAY }]],
    }))
  })
  const rows = Math.ceil(facts.length / cols)
  f.skip(rows * rowH + (rows - 1) * rowGap)
}

// ── Application: three titled columns of label → value rows ─────────────────────

function drawGroups(zip: PizZip, slide: number, f: Frame, groups: InfoGroup[]): void {
  const w = Math.round((BODY.cx - (groups.length - 1) * GAP * 2) / groups.length)
  let used = 0
  groups.forEach((g, i) => {
    const x = BODY.x + i * (w + GAP * 2)
    let y = f.y
    add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: w, cy: 380000, paras: [[{ t: g.title, sz: 1600, bold: true, color: INK }]] }))
    y += 380000
    add(zip, slide, rect({ id: id(zip, slide), x: x + 91440, y, cx: w - 182880, cy: PT * 2, color: INK }))
    y += 100000
    for (const [label, value] of g.rows) {
      const vh = textH(value, 1400, w, 1.15) - 91440
      add(zip, slide, textBox({
        id: id(zip, slide), x, y, cx: w, cy: 260000 + vh, shrink: false,
        paras: [[{ t: label, sz: 1000, color: GRAY }], [{ t: value, sz: 1400, bold: true, color: INK }]],
      }))
      y += 260000 + vh
    }
    used = Math.max(used, y - f.y)
  })
  f.skip(used)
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
    add(zip, slide, rect({ id: id(zip, slide), x: tx, y, cx: trackW, cy: th, color: TRACK }))
    add(zip, slide, rect({ id: id(zip, slide), x: tx, y, cx: Math.round(bar.haveFrac * trackW), cy: th, color: INK }))
    if (bar.needFrac != null) {
      add(zip, slide, rect({
        id: id(zip, slide), x: tx + Math.round(bar.needFrac * trackW) - 19050, y: y - 60000, cx: 38100, cy: th + 120000, color: TAL_RED,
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

// ── Fleet: each chassis × count beside the bars of what the vehicles are doing ──

const WORK_COLOR: Record<WorkRow['kind'], string> = { route: INK, charging: '6B6B70', headroom: 'BDBDC2' }
const FLEET_LEFT_W = 3300000

/** One picture per chassis with its count, stacked from `y` in a column `w` wide; returns the y below. */
function drawUnits(zip: PizZip, slide: number, units: FleetUnit[], y: number, w: number, slotH: number, photos: Record<string, Uint8Array | null>): number {
  const picW = Math.round(w * 0.55)
  for (const u of units) {
    const png = photos[u.id]
    if (png) {
      const size = pngSize(png)
      addImage(zip, slide, png, containRect(size.w, size.h, { x: BODY.x, y, cx: picW, cy: slotH }))
    }
    add(zip, slide, textBox({
      id: id(zip, slide), x: BODY.x + (png ? picW : 0), y: y + slotH / 2 - 420000, cx: w - (png ? picW : 0), cy: 840000,
      paras: [[{ t: `× ${u.count}`, sz: 3200, bold: true, color: INK }], [{ t: u.name, sz: 1100, color: GRAY }]],
    }))
    y += slotH + 60000
  }
  return y
}

const HERO_H = 2700000, HERO_LEFT_W = 4300000

/** Executive summary: the vehicles on the left, the routes they run on the right. */
function drawHero(zip: PizZip, slide: number, f: Frame, units: FleetUnit[], media: SlideMedia): void {
  if (units.length) drawUnits(zip, slide, units, f.y, HERO_LEFT_W, Math.floor(HERO_H / units.length) - 60000, media.photos ?? {})
  if (media.map) {
    const { w, h } = pngSize(media.map)
    const x = BODY.x + HERO_LEFT_W + GAP
    addImage(zip, slide, media.map, containRect(w, h, { x, y: f.y, cx: BODY.x + BODY.cx - x, cy: HERO_H }))
  }
  f.skip(HERO_H)
}

function drawFleet(zip: PizZip, slide: number, f: Frame, fleet: FleetBlock, photos: Record<string, Uint8Array | null>): void {
  // Left: the vehicles, then the total.
  const { units } = fleet
  let y = drawUnits(zip, slide, units, f.y, FLEET_LEFT_W, units.length === 1 ? 1900000 : units.length === 2 ? 1250000 : 900000, photos)
  add(zip, slide, rect({ id: id(zip, slide), x: BODY.x + 91440, y, cx: FLEET_LEFT_W - 182880, cy: PT, color: HAIR }))
  y += PT + 40000
  add(zip, slide, textBox({
    id: id(zip, slide), x: BODY.x, y, cx: FLEET_LEFT_W, cy: 760000,
    paras: [[{ t: String(fleet.total), sz: 3600, bold: true, color: TAL_RED }], [{ t: 'Recommended fleet', sz: 1200, color: GRAY }]],
  }))
  y += 760000
  let used = y - f.y

  // Right: what the vehicles are doing, one bar per route, then charging and headroom.
  if (fleet.work.length) {
    const x = BODY.x + FLEET_LEFT_W + GAP * 2
    const w = BODY.x + BODY.cx - x
    let ry = f.y
    add(zip, slide, textBox({
      id: id(zip, slide), x, y: ry, cx: w, cy: 380000,
      paras: [[{ t: `What the ${fleet.total} vehicles are doing`, sz: 1600, bold: true, color: INK }]],
    }))
    ry += 420000
    const labelW = 2900000, valW = 700000
    const trackX = x + labelW, trackW = w - labelW - valW
    const rowH = Math.min(380000, Math.round(3000000 / fleet.work.length))
    for (const r of fleet.work) {
      add(zip, slide, textBox({
        id: id(zip, slide), x, y: ry, cx: labelW, cy: rowH,
        paras: [[{ t: r.label, sz: 1100, bold: r.kind !== 'route', color: INK }]],
      }))
      const barH = Math.round(rowH * 0.5)
      add(zip, slide, rect({
        id: id(zip, slide), x: trackX, y: ry + Math.round((rowH - barH) / 2),
        cx: Math.max(25400, Math.round(r.frac * trackW)), cy: barH, color: WORK_COLOR[r.kind],
      }))
      add(zip, slide, textBox({
        id: id(zip, slide), x: trackX + trackW, y: ry, cx: valW, cy: rowH, align: 'r',
        paras: [[{ t: r.vehicles.toFixed(1), sz: 1200, bold: true, color: INK }]],
      }))
      ry += rowH
    }
    add(zip, slide, rect({ id: id(zip, slide), x: x + 91440, y: ry + 30000, cx: w - 182880, cy: PT, color: HAIR }))
    add(zip, slide, textBox({
      id: id(zip, slide), x, y: ry + 60000, cx: w, cy: rowH,
      paras: [[{ t: `Together   ${fleet.total} vehicles`, sz: 1200, bold: true, color: INK }]], align: 'r',
    }))
    used = Math.max(used, ry + 60000 + rowH - f.y)
  }
  f.skip(used)
}

// ── Complexity: two panels, each a tier scale and its questions by outcome ──────

/** Draw the tier scale: three equal bands with their point ranges, the priced band filled, and the
 *  score marked within its band. Returns the height used. */
function drawTierScale(zip: PizZip, slide: number, p: CxPanel, x: number, y: number, w: number): number {
  const bands = tierBands(p)
  const tx = x + 91440, bw = Math.round((w - 182880) / 3)
  const barY = y + 300000, barH = 140000
  const sx = tx + Math.round(scorePos(p) * bw * 3)
  add(zip, slide, textBox({
    id: id(zip, slide), x: Math.max(x, Math.min(sx - 700000, x + w - 1400000)), y, cx: 1400000, cy: 280000, align: 'ctr',
    paras: [[{ t: cxText(p).score, sz: 1100, bold: true, color: INK }]],
  }))
  bands.forEach((b, i) => {
    const on = b.tier === p.tier
    add(zip, slide, rect({ id: id(zip, slide), x: tx + i * bw + 12700, y: barY, cx: bw - 25400, cy: barH, color: on ? TAL_RED : TRACK }))
    add(zip, slide, textBox({
      id: id(zip, slide), x: tx + i * bw, y: barY + barH + 20000, cx: bw, cy: 260000, align: 'ctr',
      paras: [[{ t: b.label, sz: 1000, bold: on, color: on ? INK : GRAY }]],
    }))
  })
  add(zip, slide, rect({ id: id(zip, slide), x: sx - 19050, y: barY - 70000, cx: 38100, cy: barH + 140000, color: INK }))
  return barY + barH + 300000 - y
}

function drawComplexity(zip: PizZip, slide: number, f: Frame, panels: CxPanel[]): void {
  const w = Math.round((BODY.cx - GAP * 2) / panels.length)
  const line = (sz: number) => (sz / 100) * PT * 1.4
  let used = 0
  panels.forEach((p, i) => {
    const x = BODY.x + i * (w + GAP * 2)
    const t = cxText(p)
    let y = f.y
    add(zip, slide, textBox({
      id: id(zip, slide), x, y, cx: w, cy: 460000,
      paras: [[{ t: `${p.title}   `, sz: 1300, bold: true, color: GRAY }, { t: `Tier ${p.tier} complexity`, sz: 2000, bold: true, color: INK }]],
    }))
    y += 480000
    y += drawTierScale(zip, slide, p, x, y, w)
    if (t.note) {
      add(zip, slide, textBox({ id: id(zip, slide), x, y, cx: w, cy: 260000, paras: [[{ t: t.note, sz: 1000, color: GRAY }]] }))
      y += 280000
    }

    // What adds, one row each with its points; then what's to confirm and what adds nothing.
    const paras: TextRun[][] = []
    let h = 91440
    const push = (runs: TextRun[], sz: number, text: string) => {
      paras.push(runs)
      h += line(sz) * wrapLines(text, sz / 100, w)
    }
    push([{ t: t.heading, sz: 1200, bold: true, color: TAL_RED }], 1200, 'x')
    for (const r of t.adds) {
      push([
        { t: `${r.points}   `, sz: 1100, bold: true, color: TAL_RED },
        { t: r.label, sz: 1100, color: INK }, { t: r.detail, sz: 1100, color: GRAY },
      ], 1100, `${r.points}   ${r.label}${r.detail}`)
    }
    if (t.confirm) {
      paras.push([]); h += line(600)
      push([{ t: t.confirm.head, sz: 1100, bold: true, color: STATUS_COLOR.YELLOW }], 1100, 'x')
      push([{ t: t.confirm.list, sz: 1000, color: INK }], 1000, t.confirm.list)
    }
    if (t.none) {
      paras.push([]); h += line(600)
      push([{ t: t.none.head, sz: 1000, bold: true, color: GRAY }], 1000, 'x')
      push([{ t: t.none.list, sz: 900, color: GRAY }], 900, t.none.list)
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

// ── Project timeline: numbered phases along one line ────────────────────────────

function drawPhases(zip: PizZip, slide: number, f: Frame, phases: Phase[]): void {
  const w = Math.round((BODY.cx - (phases.length - 1) * GAP) / phases.length)
  const y = f.y + 300000, dot = 420000
  add(zip, slide, rect({ id: id(zip, slide), x: BODY.x + 91440, y: y + dot / 2 - PT, cx: BODY.cx - 182880, cy: PT * 2, color: TAL_RED }))
  let used = 0
  phases.forEach((p, i) => {
    const x = BODY.x + i * (w + GAP)
    add(zip, slide, pill({ id: id(zip, slide), x: x + 91440, y, cx: dot, cy: dot, text: String(i + 1), fill: TAL_RED, line: TAL_RED, color: 'FFFFFF', sz: 1400, bold: true }))
    const nameH = textH(p.name, 1500, w, 1.15), detailH = textH(p.detail, 1200, w)
    const weeksH = p.weeks ? 320000 : 0
    // Names share one height, so the details start on one line.
    const top = Math.max(...phases.map(q => textH(q.name, 1500, w, 1.15)))
    const ty = y + dot + 120000
    add(zip, slide, textBox({ id: id(zip, slide), x, y: ty, cx: w, cy: nameH, paras: [[{ t: p.name, sz: 1500, bold: true, color: INK }]] }))
    if (p.weeks) add(zip, slide, textBox({ id: id(zip, slide), x, y: ty + top, cx: w, cy: weeksH, paras: [[{ t: `${p.weeks} weeks`, sz: 1300, bold: true, color: TAL_RED }]] }))
    add(zip, slide, textBox({ id: id(zip, slide), x, y: ty + top + weeksH, cx: w, cy: detailH, paras: [[{ t: p.detail, sz: 1200, color: GRAY }]] }))
    used = Math.max(used, 300000 + dot + 120000 + top + weeksH + detailH)
  })
  f.skip(used)
}

// ── Project assumptions: titled columns of bullets, then the terms link ─────────

function drawLists(zip: PizZip, slide: number, f: Frame, lists: BulletList[]): void {
  const w = Math.round((BODY.cx - (lists.length - 1) * GAP * 2) / lists.length)
  let used = 0
  lists.forEach((l, i) => {
    const x = BODY.x + i * (w + GAP * 2)
    add(zip, slide, textBox({ id: id(zip, slide), x, y: f.y, cx: w, cy: 380000, paras: [[{ t: l.title, sz: 1600, bold: true, color: INK }]] }))
    add(zip, slide, rect({ id: id(zip, slide), x: x + 91440, y: f.y + 380000, cx: w - 182880, cy: PT * 2, color: INK }))
    const h = l.points.reduce((s, t) => s + textH(t, 1500, w - 200000, 1.2) - 91440 + BULLET_GAP_PT * PT, 91440)
    add(zip, slide, textBox({
      id: id(zip, slide), x, y: f.y + 460000, cx: w, cy: h, shrink: false, bullets: true,
      paras: l.points.map(t => [{ t, sz: 1500, color: INK }]),
    }))
    used = Math.max(used, 460000 + h)
  })
  f.skip(used)
}

function drawLink(zip: PizZip, slide: number, f: Frame, link: { label: string; url: string }): void {
  add(zip, slide, textBox({
    id: id(zip, slide), x: BODY.x, y: f.y, cx: BODY.cx, cy: 300000,
    paras: [[{ t: link.label, sz: 1200, link: addLink(zip, slide, link.url) }]],
  }))
  f.skip(300000)
}
