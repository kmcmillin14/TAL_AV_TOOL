'use client'

import { useEffect, useRef, useState } from 'react'

// The five beats, one per step: the ribbon tab it lights, the line over the picture, and when it starts (seconds).
const BEATS = [
  { step: 1, line: 'Describe the site', at: 0 },
  { step: 2, line: 'See which vehicles fit', at: 5.5 },
  { step: 3, line: 'Size the fleet', at: 11.5 },
  { step: 5, line: 'Build the estimate', at: 32 },
  { step: 6, line: 'Present it to the customer', at: 37.5 },
]
const LOGO_AT = 42                                // the deck's own logo leaves the slide and fills the frame
const END = 44
const IDLE_MS = 30_000                            // replay after this long on the logo with no activity
const FADE = 0.5                                  // a beat's entrance and exit

/** Where the cover slide sits, in line with the headline. Drawn 480 wide from (80, 76). */
const SLIDE = { x: 30, y: 60, k: 580 / 480 }
/** Its logo's scale and corner on the slide. */
const LOGO = { k: 0.27 * SLIDE.k, x: SLIDE.x + 32 * SLIDE.k, y: SLIDE.y + 28 * SLIDE.k }

/** The vehicle library's own pictures, sharp at any size the drawing shows them. */
const photo = (v: string) => `/images/vehicles/${v}.png`

// Static parts of the drawing; build() adds the repeated parts and frame() poses everything.
const label = (x: number, y: number, text: string, more = '') => `<text x="${x}" y="${y}" font-size="13" fill="var(--text-secondary)" ${more}>${text}</text>`
const fact = (x: number, y: number, text: string, more = '') => `<text x="${x}" y="${y}" font-size="20" font-weight="700" fill="var(--text-primary)" ${more}>${text}</text>`
const dim = (d: string) => `<path data-dim d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`
const MARKUP = `
  <g data-k="lines"></g>
  <g data-k="site" transform="translate(0 -16)">
    <line x1="30" y1="360" x2="610" y2="360" stroke="var(--border-strong)" stroke-width="2"/>
    <g data-k="racks"></g>
    <g data-k="siteDims">
      <g>${dim('M294 318 V308 H346 V318')}${fact(320, 296, '2,400 lb load', 'text-anchor="middle"')}</g>
      <g>${dim('M222 372 V382 H418 V372')}${fact(320, 406, '12 ft aisle', 'text-anchor="middle"')}</g>
      <g>${dim('M422 358 H412 V165 H422')}${fact(400, 200, '14 ft lift', 'text-anchor="end"')}</g>
    </g>
  </g>
  <g data-k="fit"></g>
  <g data-k="fleet">
    <g data-k="cards"></g>
    <g transform="translate(0 18)">
    <rect x="30" y="114" width="580" height="278" rx="6" fill="none" stroke="var(--border-strong)" stroke-width="1.5"/>
    <g data-k="floor"></g>
    ${label(188, 134, 'Racking', 'text-anchor="middle"')}${label(470, 134, 'Production', 'text-anchor="middle"')}
    ${label(182, 372, 'Receiving')}${label(526, 372, 'Shipping')}
    <g data-k="routes" opacity="0.55"></g><g data-k="movers"></g>
    </g>
  </g>
  <text data-k="moved" class="sa-num" x="610" y="36" text-anchor="end" font-size="21" font-weight="700" fill="var(--text-primary)"><tspan></tspan><tspan fill="var(--accent)"></tspan></text>
  <g data-k="parts"></g>
  <g data-k="total">
    <line x1="60" y1="296" x2="580" y2="296" stroke="var(--border-strong)" stroke-width="1.5"/>
    <text data-k="price" class="sa-num" x="320" y="350" text-anchor="middle" font-size="42" font-weight="700" fill="var(--text-primary)"></text>
  </g>
  <g data-k="slide"><g transform="translate(${SLIDE.x} ${SLIDE.y}) scale(${SLIDE.k}) translate(-80 -76)">
    <rect x="80" y="76" width="480" height="270" rx="6" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="1.5"/>
    <rect x="80" y="76" width="7" height="270" fill="var(--accent)"/>
    <image href="${photo('cb18')}" x="330" y="126" width="206" height="186"/>
    <text x="112" y="200" font-size="34" font-weight="700" fill="var(--text-primary)">5 × CB18</text>
    <text class="sa-num" x="112" y="238" font-size="22" font-weight="700" fill="var(--text-primary)">$1.4M – $1.7M</text>
    ${label(112, 262, 'Budgetary estimate')}
  </g></g>
  <image data-k="logo" href="/assets/TAL-Logo-Original.svg" x="110" y="131" width="420" height="138"/>
`

type Attrs = Record<string, string | number>
type Ease = (x: number) => number

const NS = 'http://www.w3.org/2000/svg'
const TOP = '/images/sprites/cb18.png'
// the library; only the first, the CB18, lifts a pallet to 14 ft
const LIBRARY = ['cb18', '8hbc40a', '8tb50a', 'ml2', 'm10', 'ebase7']
// CB18 motion, in drawing units (4.6 to the foot) and seconds: one cruising speed, slowing for curves so it never turns
// faster than TURN deg/s, with gentle acceleration. PIVOT: 90 degrees on the spot. DWELL: held with the forks in.
const CRUISE = 58, CREEP = 26, ACCEL = 70, TURN = 80, LOOK = 16, PIVOT = 1.3, DWELL = 0.9
const FORKS = 18.4                                // from its centre back to the middle of the pallet

/** A run along `path` from rest to rest: its duration and how far along it is at τ. Speed is capped by the curve (heading
 *  change per unit, as drawn with the ±LOOK heading) and by ACCEL. */
function profile(L: number, head: (d: number) => number) {
  const n = Math.max(1, Math.ceil(L)), ds = L / n, sp: number[] = []
  for (let i = 0, prev = head(0); i <= n; i++) {
    const h = head(i * ds), turn = Math.abs(((h - prev + 540) % 360) - 180) / ds
    sp.push(Math.min(CRUISE, turn > 0 ? TURN / turn : CRUISE)); prev = h
  }
  sp[0] = sp[n] = 0
  for (let i = 1; i <= n; i++) sp[i] = Math.min(sp[i], Math.sqrt(sp[i - 1] ** 2 + 2 * ACCEL * ds))
  for (let i = n - 1; i >= 0; i--) sp[i] = Math.min(sp[i], Math.sqrt(sp[i + 1] ** 2 + 2 * ACCEL * ds))
  const time = [0]
  for (let i = 1; i <= n; i++) time.push(time[i - 1] + 2 * ds / Math.max(1e-6, sp[i - 1] + sp[i]))
  const at = (tau: number) => {
    let lo = 0, hi = n
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (time[mid] <= tau) lo = mid; else hi = mid }
    return ds * (lo + clamp((tau - time[lo]) / (time[hi] - time[lo])))
  }
  return { T: time[n], at }
}

const clamp = (x: number) => Math.max(0, Math.min(1, x))
// cubic-bezier(x1,y1,x2,y2), solved by bisection on x
const bez = (x1: number, y1: number, x2: number, y2: number): Ease => {
  const f = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  return x => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let lo = 0, hi = 1, t = x
    for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (f(t, x1, x2) < x) lo = t; else hi = t }
    return f(t, y1, y2)
  }
}
const easeOut = bez(0.23, 1, 0.32, 1)           // entrances and exits
const easeInOut = bez(0.77, 0, 0.175, 1)        // routes drawing on
const easeInOutSine = bez(0.37, 0, 0.63, 1)     // vehicles travelling
const seg = (t: number, a: number, b: number, e: Ease = easeOut) => e(clamp((t - a) / (b - a)))

// orthogonal route with rounded corners
const poly = (pts: number[][], r = 26) => {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1]
    const k = Math.min(r, (Math.abs(x1 - x0) + Math.abs(y1 - y0)) / 2, (Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 2)
    d += ` L${x1 - Math.sign(x1 - x0) * k} ${y1 - Math.sign(y1 - y0) * k} Q${x1} ${y1} ${x1 + Math.sign(x2 - x1) * k} ${y1 + Math.sign(y2 - y1) * k}`
  }
  const e = pts[pts.length - 1]
  return `${d} L${e[0]} ${e[1]}`
}
// The site from above. CB18s keep right on a two-way main aisle and go in and out of dead-end aisles, as on a real site:
// and back empty for the next pallet.
const EAST = 308, WEST = 282                      // the main aisle's two lanes
const DOCK_Y = 366                                // pallets staged at the docks
const REACH = 42                                  // from the middle of a rack aisle to the pallets on either side
const slot = (k: number) => 140 + (k + 0.5) * 110 / 6   // a rack's six bays
type Spot = { x: number; y: number }
/** One pallet moved: from a spot to a spot. A dock spot has only its lane; one in an aisle has the aisle's middle too. */
type Stop = Spot & { aisle?: number }
const dock = (x: number): Stop => ({ x, y: DOCK_Y })
const rack = (aisle: number, side: 1 | -1, k: number): Stop => ({ aisle, x: aisle + side * REACH, y: slot(k) })
const feed = (k: number): Stop => ({ aisle: 400, x: 450, y: slot(k) }), pull = (k: number): Stop => ({ aisle: 540, x: 490, y: slot(k) })
// The flows: what the customer needs moved, how far, and the vehicles that takes: the Sizing step's own figures (CB18,
// medium layout, 14 ft lift at the racking, 16 h/day at 85%). `cars`: each CB18's one route, and how far into it it starts
// (chosen so no two CB18s meet while the scene shows).
const FLOWS: { name: string; rate: number; feet: number; needs: number; /** Its stretch of the main aisle: they join up end to end. */ along: [number, number]; cars: { from: Stop; to: Stop; start: number }[] }[] = [
  { name: 'Receiving → Racking', rate: 28, feet: 400, needs: 1.7, along: [70, 188], cars: [
    { from: dock(70), to: rack(104, 1, 2), start: 0 }, { from: dock(154), to: rack(188, 1, 1), start: 0.5 },
  ] },
  { name: 'Racking → Production', rate: 24, feet: 400, needs: 1.5, along: [188, 400], cars: [
    { from: rack(272, 1, 1), to: feed(1), start: 0 }, { from: rack(272, -1, 4), to: feed(4), start: 0.45 },
  ] },
  { name: 'Production → Shipping', rate: 16, feet: 350, needs: 0.8, along: [400, 520], cars: [{ from: pull(2), to: dock(460), start: 0 }] },
]
const RATE = FLOWS.reduce((a, f) => a + f.rate, 0), MOVING = FLOWS.reduce((a, f) => a + f.needs, 0)
const FLEET = FLOWS.reduce((a, f) => a + f.cars.length, 0)      // MOVING, plus charging and buffer

type Pose = { x: number; y: number; rot: number; load: boolean }
/** One CB18's route, as a timeline that repeats: drive body first, turn 90 degrees on the spot, back the forks in, take or
 *  leave the pallet, and drive out. `runs`: the paths it drives, to draw. `swaps`: when each pallet goes on or comes off. */
function program(from: Stop, to: Stop) {
  const legs: { T: number; pose: (tau: number) => Pose }[] = [], runs: string[] = [], swaps: { at: number; spot: Spot; on: boolean }[] = []
  let load = false, x = 0, y = 0, rot = 0
  const total = () => legs.reduce((a, l) => a + l.T, 0)
  const drive = (pts: number[][]) => {
    const path = document.createElementNS(NS, 'path'), d = poly(pts, 20)
    path.setAttribute('d', d); runs.push(d)
    const L = path.getTotalLength(), p = (at: number) => path.getPointAtLength(Math.max(0, Math.min(L, at)))
    const head = (at: number) => { const b = p(at - LOOK), q = p(at + LOOK); return Math.atan2(q.y - b.y, q.x - b.x) * 180 / Math.PI }
    const run = profile(L, head), was = load
    legs.push({ T: run.T, pose: tau => { const at = run.at(tau), q = p(at); return { x: q.x, y: q.y, rot: head(at), load: was } } })
    x = pts[pts.length - 1][0]; y = pts[pts.length - 1][1]; rot = head(L)
  }
  const pivot = (to: number) => {
    const start = rot, by = ((to - start + 540) % 360) - 180, was = load, px = x, py = y
    legs.push({ T: PIVOT, pose: tau => ({ x: px, y: py, rot: start + by * seg(tau, 0, PIVOT, easeInOutSine), load: was }) }); rot = to
  }
  const creep = (tx: number, ty: number) => {
    const fx = x, fy = y, T = Math.hypot(tx - x, ty - y) / CREEP + 0.4, was = load, r = rot
    legs.push({ T, pose: tau => { const k = seg(tau, 0, T, easeInOutSine); return { x: fx + (tx - fx) * k, y: fy + (ty - fy) * k, rot: r, load: was } } })
    x = tx; y = ty
  }
  /** Turn its back to the spot, back in and take or leave the pallet; from an aisle, come out again facing the way back. */
  const visit = (s: Stop, on: boolean) => {
    const away = s.aisle ? Math.sign(s.aisle - s.x) : 0
    pivot(s.aisle ? (away > 0 ? 0 : 180) : -90)
    runs.push(`M${x} ${y} L${s.x} ${s.y}`)                // the way in, right up to the pallet
    creep(s.x + away * FORKS, s.y - (s.aisle ? 0 : FORKS))
    const px = x, py = y, r = rot
    swaps.push({ at: total() + DWELL / 2, spot: s, on })
    legs.push({ T: DWELL, pose: tau => ({ x: px, y: py, rot: r, load: tau < DWELL / 2 ? !on : on }) }); load = on
    if (s.aisle) { creep(s.aisle, y); pivot(90) }
  }
  // Out to the main aisle, along its right-hand lane, and up the next aisle or to the next dock.
  const go = (to: Stop) => {
    const tx = to.aisle ?? to.x, lane = tx > x ? EAST : WEST
    drive([[x, y], [x, lane], [tx, lane], ...(to.aisle ? [[tx, to.y]] : [])])
  }
  // The last pallet is just on as the timeline starts.
  x = from.aisle ?? from.x; y = from.aisle ? from.y : DOCK_Y - FORKS; rot = from.aisle ? 90 : -90; load = true
  go(to); visit(to, false); go(from); visit(from, true)
  const T = total()
  return { T, runs, swaps, pose: (t: number) => { let u = t % T, i = 0; while (i < legs.length - 1 && u >= legs[i].T) u -= legs[i++].T; return legs[i].pose(u) } }
}
const WOOD = '#b8925a'
// 24-unit line icons: a screen with routes on it, and a wrench
const SOFTWARE = 'M3 4h18v12H3z M8 20h8 M12 16v4 M6.5 12.5v-3h5v-2.5h6 M6.5 12.5h.01 M17.5 7h.01'
const SERVICES = 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'

/** Builds the drawing inside `svg` and returns frame(t), which poses it at second t and says which step it is on. */
function build(svg: SVGSVGElement, reduce: boolean) {
  svg.innerHTML = MARKUP
  const M = reduce ? 0 : 1 // reduced motion keeps the fades, drops the movement
  const $ = (k: string) => svg.querySelector(`[data-k="${k}"]`) as SVGElement
  const set = (e: Element, k: string, v: string | number) => e.setAttribute(k, String(v))
  const el = (tag: string, attrs: Attrs, parent: Element) => {
    const e = document.createElementNS(NS, tag)
    for (const k in attrs) set(e, k, attrs[k])
    parent.appendChild(e)
    return e
  }
  const pallet = (x: number, y: number, parent: Element) => {
    const g = el('g', {}, parent)
    el('rect', { x, y: y - 34, width: 52, height: 28, rx: 2, fill: WOOD }, g)
    el('path', { d: `M${x} ${y - 5} h52 M${x + 3} ${y - 1} h46`, stroke: 'var(--text-tertiary)', 'stroke-width': 2.5 }, g)
    return g
  }

  const lines = BEATS.map(b => {
    const e = el('text', { x: 30, y: 36, 'font-size': 28, 'font-weight': 700, fill: 'var(--text-primary)', opacity: 0 }, $('lines'))
    e.textContent = b.line
    return e
  })

  // 1 Intake: a rack aisle seen end on, its loads landing bay by bay
  const bays: Element[] = []
  for (const x0 of [90, 430]) {
    for (const x of [x0, x0 + 120]) el('rect', { x, y: 80, width: 6, height: 280, fill: 'var(--text-tertiary)' }, $('racks'))
    for (const y of [165, 262, 360]) {
      if (y < 360) el('rect', { x: x0, y, width: 126, height: 6, fill: 'var(--accent)', opacity: 0.85 }, $('racks'))
      for (const dx of [9, 65]) if (!(x0 === 430 && y === 165 && dx === 9)) bays.push(pallet(x0 + dx, y, $('racks')))
    }
  }
  pallet(294, 360, $('site'))
  const facts = Array.from($('siteDims').children)

  // 2 Vehicles: the library, then the CB18 comes forward as the rest leave
  const tiles = LIBRARY.map((v, i) => {
    const cx = 125 + (i % 3) * 195, cy = 138 + Math.floor(i / 3) * 166
    const g = el('g', { opacity: 0 }, $('fit'))
    el('image', { href: photo(v), x: cx - 78, y: cy - 66, width: 156, height: 132, preserveAspectRatio: 'xMidYMid meet' }, g)
    return g
  })

  const fitMark = el('g', { opacity: 0 }, tiles[0])
  el('circle', { cx: 199, cy: 84, r: 13, fill: 'var(--good)' }, fitMark)
  el('path', { d: 'M193 84 l4.5 5 l8 -9.5', fill: 'none', stroke: 'var(--bg-surface)', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, fitMark)

  // 3 Sizing: a card per flow (what to move, how far, the vehicles that takes) over the site from above
  const cards = FLOWS.map((f, i) => {
    const x = 30 + i * 197, g = el('g', { opacity: 0 }, $('cards'))
    const text = (dx: number, y: number, size: number, str: string, more: Attrs = {}, parent: Element = g) => { el('text', { x: x + dx, y, 'font-size': size, 'font-weight': 700, fill: 'var(--text-primary)', ...more }, parent).textContent = str }
    el('rect', { x, y: 52, width: 186, height: 72, rx: 6, fill: 'var(--bg-surface)', stroke: 'var(--border-strong)', 'stroke-width': 1.5 }, g)
    text(10, 70, 13, f.name, { 'font-weight': 400, fill: 'var(--text-secondary)' })
    const feet = el('g', { opacity: 0 }, g), needs = el('g', { opacity: 0 }, g)
    text(10, 91, 15, `${f.rate} pallets/hr`); text(176, 91, 15, `× ${f.feet} ft`, { 'text-anchor': 'end' }, feet)
    text(10, 114, 17, `= ${f.needs} vehicles`, { fill: 'var(--accent)' }, needs)
    return { g, feet, needs }
  })
  const floor = $('floor')
  const wood = ({ x, y }: Spot, parent: Element) => el('rect', { x: x - 7, y: y - 7, width: 14, height: 14, rx: 1.5, fill: WOOD }, parent)
  const used = new Set(FLOWS.flatMap(f => f.cars.flatMap(c => [c.from, c.to].map(s => `${s.x} ${s.y}`))))
  for (const x of [62, 146, 230, 314]) {
    el('rect', { x: x - 14, y: 140, width: 28, height: 110, fill: 'var(--bg-surface)', stroke: 'var(--border-strong)' }, floor)
    el('path', { d: [1, 2, 3, 4, 5].map(k => `M${x - 14} ${140 + k * 110 / 6} h28`).join(''), stroke: 'var(--border-strong)', 'stroke-width': 0.8 }, floor)
    for (let k = 0; k < 6; k++) if (!used.has(`${x} ${slot(k)}`) && (x + k) % 3) wood({ x, y: slot(k) }, floor)
  }
  el('rect', { x: 438, y: 140, width: 64, height: 110, rx: 3, fill: 'var(--bg-surface)', stroke: 'var(--border-strong)' }, floor)
  el('path', { d: 'M470 140 v110', stroke: 'var(--border-strong)', 'stroke-dasharray': '4 4' }, floor)
  for (const x of [70, 112, 154, 426, 460, 494]) el('rect', { x: x - 11, y: DOCK_Y - 11, width: 22, height: 26, rx: 2, fill: 'none', stroke: 'var(--border-strong)', 'stroke-dasharray': '3 3' }, floor)
  el('path', { d: `M42 ${(EAST + WEST) / 2} H598`, stroke: 'var(--border-strong)', 'stroke-dasharray': '10 8' }, floor)
  const line = (d: string) => el('path', { d, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, $('routes'))
  const lanes = FLOWS.map(({ along: [a, b] }) => [line(`M${a} ${EAST} H${b}`), line(`M${b} ${WEST} H${a}`)])
  const crews = FLOWS.map(f => f.cars.map(c => {
    const prog = program(c.from, c.to), pallets = prog.swaps.map(w => ({ ...w, e: wood(w.spot, floor) }))
    const paths = prog.runs.map(line)
    // the CB18 (forks at its local −x) and the pallet it carries on them
    const car = el('g', { opacity: 0 }, $('movers'))
    el('image', { href: TOP, x: -23, y: -9, width: 46, height: 18 }, car)
    const load = el('rect', { x: -FORKS - 7, y: -7, width: 14, height: 14, rx: 1.5, fill: WOOD, stroke: 'var(--bg-surface)', 'stroke-width': 0.8 }, car)
    return { prog, pallets, paths, car, load, from: c.start * prog.T }
  }))

  // 4 Pricing: the three parts of the price, as pictures
  const parts = ['Vehicles', 'Software', 'Prof. Services'].map((name, i) => {
    const cx = 120 + i * 200, g = el('g', { opacity: 0 }, $('parts'))
    if (i === 0) el('image', { href: photo('cb18'), x: cx - 74, y: 88, width: 148, height: 134 }, g)
    else el('path', { d: i === 1 ? SOFTWARE : SERVICES, transform: `translate(${cx - 60} 96) scale(5)`, fill: 'none', stroke: 'var(--text-primary)', 'stroke-width': 1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g)
    if (i) el('path', { d: `M${cx - 109} 156 h18 M${cx - 100} 147 v18`, stroke: 'var(--accent)', 'stroke-width': 4, 'stroke-linecap': 'round' }, g)
    el('text', { x: cx, y: 260, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: 'var(--text-primary)' }, g).textContent = name
    return g
  })

  const show = (e: Element, k: number, rise: number) => {
    set(e, 'opacity', k); set(e, 'transform', `translate(0 ${rise * (1 - k) * M})`)
  }

  return function frame(t: number) {
    // each beat's scene is in from its start to the next beat's
    const scene = BEATS.map((b, i) => seg(t, b.at, b.at + FADE) * (1 - seg(t, (BEATS[i + 1]?.at ?? LOGO_AT) - FADE, BEATS[i + 1]?.at ?? LOGO_AT)))
    lines.forEach((e, i) => { show(e, seg(t, BEATS[i].at, BEATS[i].at + FADE), 8); set(e, 'opacity', scene[i]) })

    // 1 Intake: loads land, then the load, aisle and lift are measured
    set($('site'), 'opacity', scene[0])
    bays.forEach((g, i) => show(g, seg(t, 0.3 + i * 0.09, 0.9 + i * 0.09), 10))
    facts.forEach((g, i) => {
      const a = 1.3 + i * 0.9
      set(g, 'opacity', seg(t, a, a + 0.5)); set(g.querySelector('[data-dim]')!, 'stroke-dashoffset', 1 - seg(t, a, a + 0.9, easeInOut))
    })

    // 2 Vehicles: all six in, the CB18 is ticked, then it comes forward as the rest leave
    const v0 = BEATS[1].at, pick = seg(t, v0 + 3.1, v0 + 4.2, easeInOut) * M
    set($('fit'), 'opacity', scene[1])
    tiles.forEach((g, i) => {
      const k = seg(t, v0 + 0.2 + i * 0.14, v0 + 0.8 + i * 0.14)
      show(g, k, 14)
      if (i) set(g, 'opacity', k * (1 - seg(t, v0 + 2.7, v0 + 3.3) * (M ? 1 : 0.75)))
    })
    set(fitMark, 'opacity', seg(t, v0 + 2, v0 + 2.4))
    if (pick > 0) set(tiles[0], 'transform', `translate(${125 + 195 * pick} ${138 + 82 * pick}) scale(${1 + pick}) translate(-125 -138)`)

    // 3 Sizing: flow by flow, what the customer needs moved, then how far as its routes draw; then the vehicles each takes,
    // as its CB18s start work; then the fleet.
    const s = BEATS[2].at, asks = (i: number) => s + 0.6 + i * 1.7, joins = (i: number) => s + 6.6 + i * 1.3, sums = s + 11
    set($('fleet'), 'opacity', scene[2]); set($('moved'), 'opacity', scene[2] * seg(t, asks(2) + 1, asks(2) + 1.5) * (1 - seg(t, sums - 0.4, sums) + seg(t, sums, sums + 0.5)))
    const [need, fleet] = Array.from($('moved').children)
    need.textContent = t < sums ? `${RATE} pallets/hr to move` : `${MOVING.toFixed(1)} + charging & buffer`
    fleet.textContent = t < sums ? '' : ` = ${FLEET} × CB18`
    cards.forEach(({ g, feet, needs }, i) => {
      show(g, seg(t, asks(i), asks(i) + FADE), 8); set(feet, 'opacity', seg(t, asks(i) + 0.8, asks(i) + 1.2)); set(needs, 'opacity', seg(t, joins(i), joins(i) + FADE))
    })
    crews.forEach((crew, i) => [...lanes[i], ...crew.flatMap(c => c.paths)].forEach(p => set(p, 'stroke-dashoffset', 1 - seg(t, asks(i) + 0.8, asks(i) + 2.2, easeInOut))))
    if (scene[2] > 0) crews.forEach((crew, i) => crew.forEach(({ prog, pallets, car, load, from }) => {
      const at = from + M * Math.max(0, t - joins(i)), now = prog.pose(at)
      set(car, 'opacity', seg(t, joins(i), joins(i) + FADE)); set(load, 'opacity', now.load ? 1 : 0)
      set(car, 'transform', `translate(${now.x} ${now.y}) rotate(${now.rot})`)
      pallets.forEach(p => set(p.e, 'opacity', (at >= p.at) === p.on ? 0 : 1))
    }))

    // 4 Pricing: the parts add up to a range
    const p0 = BEATS[3].at
    set($('parts'), 'opacity', scene[3])
    parts.forEach((g, i) => show(g, seg(t, p0 + 0.2 + i * 0.7, p0 + 0.8 + i * 0.7), 12))
    set($('total'), 'opacity', scene[3] * seg(t, p0 + 2.2, p0 + 2.7))
    const up = seg(t, p0 + 2.2, p0 + 3.8)
    $('price').textContent = `$${(1.4 * up).toFixed(1)}M – $${(1.7 * up).toFixed(1)}M`

    // 5 ROM: the cover slide; its logo then grows out of it and stays
    show($('slide'), seg(t, BEATS[4].at, BEATS[4].at + FADE), 16); set($('slide'), 'opacity', scene[4])
    const grow = M ? seg(t, LOGO_AT - 0.3, END - 0.1, easeInOut) : Number(t >= LOGO_AT), to = (from: number, end: number) => from + (end - from) * grow
    set($('logo'), 'opacity', M ? seg(t, BEATS[4].at, BEATS[4].at + FADE) : t < LOGO_AT ? scene[4] : seg(t, LOGO_AT, LOGO_AT + 0.5))
    // from the slide's top left corner to the middle of the frame
    set($('logo'), 'transform', `translate(${to(LOGO.x, 110)} ${to(LOGO.y, 131)}) scale(${to(LOGO.k, 1)}) translate(-110 -131)`)

    return t < LOGO_AT ? BEATS.filter(b => t >= b.at).at(-1)!.step : null
  }
}

/** Opening-page explainer (spec: Opening page): what the tool does, one picture per step, in about 44 s: describe the
 *  site → see which vehicles fit → size the fleet → build the estimate → present it, ending on the TAL logo. `onStep`
 *  hears which step it is on (null: none), for the ribbon to light. Plays once on load and replays itself after 30 s
 *  idle. Reduced motion plays it as fades only and doesn't auto-replay. */
export default function StepsAnimation({ onStep }: { onStep: (step: number | null) => void }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const playRef = useRef<() => void>(() => {})
  const [done, setDone] = useState(false)

  useEffect(() => {
    const svg = svgRef.current
    // Hidden on a phone: nothing to play.
    if (!svg || !svg.getClientRects().length) return
    const frame = build(svg, matchMedia('(prefers-reduced-motion: reduce)').matches)
    let raf = 0, start: number | null = null, on: number | null = null
    const tick = (now: number) => {
      if (start === null) start = now
      const t = (now - start) / 1000, step = frame(Math.min(t, END))
      if (step !== on) onStep(on = step)
      if (t < END) raf = requestAnimationFrame(tick)
      else setDone(true)
    }
    playRef.current = () => { cancelAnimationFrame(raf); start = null; setDone(false); raf = requestAnimationFrame(tick) }
    playRef.current()
    return () => cancelAnimationFrame(raf)
  }, [onStep])

  // Kiosk-style: once finished, replay after IDLE_MS with no mouse, key, touch or scroll; any activity
  // restarts the wait. Not with reduced motion.
  useEffect(() => {
    if (!done || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer = window.setTimeout(() => playRef.current(), IDLE_MS)
    const reset = () => { window.clearTimeout(timer); timer = window.setTimeout(() => playRef.current(), IDLE_MS) }
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    events.forEach(e => window.addEventListener(e, reset, { passive: true }))
    return () => { window.clearTimeout(timer); events.forEach(e => window.removeEventListener(e, reset)) }
  }, [done])

  return (
    <figure className="steps-anim">
      <svg ref={svgRef} viewBox="0 0 640 412" role="img"
        aria-label="How the tool works: describe the site, see which vehicles fit, size the fleet, build the estimate, and present it to the customer." />
    </figure>
  )
}
