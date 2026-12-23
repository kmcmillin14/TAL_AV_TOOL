'use client'

import { useEffect, useRef, useState } from 'react'
import { STEP_LABEL } from '@/src/lib/features'

// The five beats, one per step: the strip's label, the line over the picture, and when it starts (seconds).
const BEATS = [
  { step: STEP_LABEL[1], line: 'Describe the site', at: 0 },
  { step: STEP_LABEL[2], line: 'See which vehicles fit', at: 3.2 },
  { step: STEP_LABEL[3], line: 'Size the fleet', at: 6.8 },
  { step: STEP_LABEL[5], line: 'Build the estimate', at: 11.4 },
  { step: STEP_LABEL[6], line: 'Present it to the customer', at: 14.8 },
]
const LOGO_AT = 17.8                              // the deck's own logo leaves the slide and fills the frame
const END = 19.2
const IDLE_MS = 30_000                            // replay after this long on the logo with no activity
const FADE = 0.35                                 // a beat's entrance and exit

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
    <rect x="30" y="64" width="580" height="326" rx="6" fill="none" stroke="var(--border-strong)" stroke-width="1.5"/>
    <g data-k="planRacks"></g>
    <rect x="370" y="82" width="220" height="24" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    ${label(480, 99, 'Production line', 'text-anchor="middle"')}
    <circle cx="566" cy="178" r="16" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    ${label(566, 156, 'Wrap', 'text-anchor="middle"')}
    ${label(96, 374, 'Receiving')}${label(513, 374, 'Shipping', 'text-anchor="middle"')}
    <g data-k="routes"></g><g data-k="movers"></g>
  </g>
  <text data-k="count" class="sa-num" x="610" y="36" text-anchor="end" font-size="26" font-weight="700" fill="var(--accent)"></text>
  <g data-k="parts"></g>
  <g data-k="total">
    <line x1="60" y1="296" x2="580" y2="296" stroke="var(--border-strong)" stroke-width="1.5"/>
    <text data-k="price" class="sa-num" x="320" y="350" text-anchor="middle" font-size="42" font-weight="700" fill="var(--text-primary)"></text>
  </g>
  <g data-k="slide">
    <rect x="80" y="76" width="480" height="270" rx="6" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="1.5"/>
    <rect x="80" y="76" width="7" height="270" fill="var(--accent)"/>
    <image href="${'/images/anim/cb18.png'}" x="330" y="126" width="206" height="186"/>
    <text x="112" y="200" font-size="34" font-weight="700" fill="var(--text-primary)">5 × CB18</text>
    <text class="sa-num" x="112" y="238" font-size="22" font-weight="700" fill="var(--text-primary)">$1.4M – $1.7M</text>
    ${label(112, 262, 'Budgetary estimate')}
  </g>
  <image data-k="logo" href="/assets/TAL-Logo-Original.svg" x="110" y="131" width="420" height="138"/>
`

type Attrs = Record<string, string | number>
type Ease = (x: number) => number

const NS = 'http://www.w3.org/2000/svg'
const side = (v: string) => `/images/anim/${v}.png`
const TOP = side('cb18-top')
// the library; only the first, the CB18, lifts a pallet to 14 ft
const LIBRARY = ['cb18', '8hbc40a', '8tb50a', 'ml2', 'm10', 'ebase7']
// CB18 motion, in path units and seconds: one cruising speed for every vehicle, slowing for curves
// so it never turns faster than TURN deg/s, with gentle acceleration; it pivots and dwells at each end.
const CRUISE = 72, CREEP = 34, ACCEL = 150, TURN = 100, PIVOT = 1.7, DWELL = 0.5, LOOK = 18

/** A run along `path` from s0 to s1 at top speed v: returns its duration and s(τ). Speed is capped by the
 *  curve (heading change per unit, as drawn with the ±LOOK heading) and by ACCEL from rest to rest. */
function profile(path: SVGPathElement, L: number, s0: number, s1: number, v: number) {
  const n = Math.max(1, Math.ceil(Math.abs(s1 - s0))), ds = Math.abs(s1 - s0) / n, dir = Math.sign(s1 - s0) || 1
  const head = (x: number) => {
    const b = path.getPointAtLength(Math.max(0, x - LOOK)), q = path.getPointAtLength(Math.min(L, x + LOOK))
    return Math.atan2(q.y - b.y, q.x - b.x) * 180 / Math.PI
  }
  const cap: number[] = []
  let prev = head(s0)
  for (let i = 0; i <= n; i++) {
    const h = head(s0 + dir * i * ds), turn = Math.abs(((h - prev + 540) % 360) - 180) / (ds || 1)
    cap.push(Math.min(v, turn > 0 ? TURN / turn : v)); prev = h
  }
  const sp = cap.slice()
  sp[0] = 0
  for (let i = 1; i <= n; i++) sp[i] = Math.min(sp[i], Math.sqrt(sp[i - 1] ** 2 + 2 * ACCEL * ds))
  sp[n] = 0
  for (let i = n - 1; i >= 0; i--) sp[i] = Math.min(sp[i], Math.sqrt(sp[i + 1] ** 2 + 2 * ACCEL * ds))
  const time = [0]
  for (let i = 1; i <= n; i++) time.push(time[i - 1] + 2 * ds / Math.max(1e-6, sp[i - 1] + sp[i]))
  const T = time[n]
  const at = (tau: number) => {
    if (tau <= 0) return s0
    if (tau >= T) return s1
    let lo = 0, hi = n
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (time[mid] <= tau) lo = mid; else hi = mid }
    return s0 + dir * ds * (lo + (tau - time[lo]) / (time[hi] - time[lo]))
  }
  return { T, at }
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
const poly = (pts: number[][], r = 40) => {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1]
    const k = Math.min(r, (Math.abs(x1 - x0) + Math.abs(y1 - y0)) / 2, (Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 2)
    d += ` L${x1 - Math.sign(x1 - x0) * k} ${y1 - Math.sign(y1 - y0) * k} Q${x1} ${y1} ${x1 + Math.sign(x2 - x1) * k} ${y1 + Math.sign(y2 - y1) * k}`
  }
  const e = pts[pts.length - 1]
  return `${d} L${e[0]} ${e[1]}`
}
// corner radius poly() uses at pts[i]
const cornerK = (pts: number[][], i: number, r = 40) => {
  const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1]
  return Math.min(r, (Math.abs(x1 - x0) + Math.abs(y1 - y0)) / 2, (Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 2)
}
// receiving → racking, racking → line, line → wrap, wrap → shipping, racking → shipping. Every pick and
// drop leg is square to its station and has at least 30 units of straight track, so a CB18 backs in straight.
const ROUTES = [
  [[81, 360], [81, 290], [135, 290], [135, 140]],
  [[227, 140], [227, 244], [400, 244], [400, 126]],
  [[446, 126], [446, 284], [566, 284], [566, 216]],
  [[530, 178], [480, 178], [480, 324], [566, 324], [566, 362]],
  [[273, 140], [273, 302], [460, 302], [460, 364]],
]
const WOOD = '#b8925a'
// 24-unit line icons: a screen with routes on it, and a wrench
const SOFTWARE = 'M3 4h18v12H3z M8 20h8 M12 16v4 M6.5 12.5v-3h5v-2.5h6 M6.5 12.5h.01 M17.5 7h.01'
const SERVICES = 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'

/** Builds the drawing inside `svg` and returns frame(t), which poses it at second t. */
function build(svg: SVGSVGElement, stepEls: HTMLElement[], reduce: boolean) {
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
    el('image', { href: side(v), x: cx - 78, y: cy - 66, width: 156, height: 132, preserveAspectRatio: 'xMidYMid meet' }, g)
    return g
  })

  const fitMark = el('g', { opacity: 0 }, tiles[0])
  el('circle', { cx: 199, cy: 84, r: 13, fill: 'var(--good)' }, fitMark)
  el('path', { d: 'M193 84 l4.5 5 l8 -9.5', fill: 'none', stroke: 'var(--bg-surface)', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, fitMark)

  // 3 Sizing: the site from above, one CB18 joining per flow
  for (let x = 56; x < 300; x += 46) {
    el('rect', { x, y: 78, width: 20, height: 102, fill: 'var(--bg-surface)', stroke: 'var(--border-strong)', 'stroke-width': 1 }, $('planRacks'))
    for (let y = 95; y < 180; y += 17) el('line', { x1: x, y1: y, x2: x + 20, y2: y, stroke: 'var(--border-strong)', 'stroke-width': 0.8 }, $('planRacks'))
  }
  const movers = ROUTES.map((pts, i) => {
    const path = el('path', { d: poly(pts), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, $('routes')) as SVGPathElement
    // the CB18 (forks at its local −x) and the pallet it carries on them
    const car = el('g', { opacity: 0 }, $('movers'))
    el('image', { href: TOP, x: -20, y: -8, width: 40, height: 16 }, car)
    const load = el('rect', { x: -23, y: -7.5, width: 14, height: 15, rx: 1.5, fill: WOOD, stroke: 'var(--bg-surface)', 'stroke-width': 0.8, opacity: 0 }, car)
    const leg = (a: number[], b: number[]) => Math.hypot(b[0] - a[0], b[1] - a[1])
    // where it turns to reverse in: where the straight of the last leg starts outbound, where the straight of
    // the first leg ends coming back; it backs in along that leg's exact direction (dirIn / dirOut)
    const n = pts.length, L = path.getTotalLength()
    const inAt = L - (leg(pts[n - 2], pts[n - 1]) - cornerK(pts, n - 2)), outAt = leg(pts[0], pts[1]) - cornerK(pts, 1)
    const dir = (a: number[], b: number[]) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI
    const dirIn = dir(pts[n - 2], pts[n - 1]), dirOut = dir(pts[0], pts[1])
    // each half: dwell, drive body first to the turn point, pivot in place, creep in forks first, dwell
    const half = (from: number, turn: number, to: number) => {
      const drive = profile(path, L, from, turn, CRUISE), creep = profile(path, L, turn, to, CREEP)
      const t1 = DWELL, t2 = t1 + drive.T, t3 = t2 + PIVOT, t4 = t3 + creep.T
      return { t1, t2, t3, t4, end: t4 + DWELL, drive: drive.at, creep: creep.at }
    }
    const hOut = half(0, inAt, L), hRet = half(L, outAt, 0)
    const period = hOut.end + hRet.end
    return { path, car, load, L, inAt, outAt, dirIn, dirOut, hOut, hRet, period, off: [0.08, 0.62, 0.1, 0.55, 0.12][i] * period }
  })

  // 4 Pricing: the three parts of the price, as pictures
  const parts = ['Vehicles', 'Software', 'Services'].map((name, i) => {
    const cx = 120 + i * 200, g = el('g', { opacity: 0 }, $('parts'))
    if (i === 0) el('image', { href: side('cb18'), x: cx - 74, y: 88, width: 148, height: 134 }, g)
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
    bays.forEach((g, i) => show(g, seg(t, 0.15 + i * 0.05, 0.5 + i * 0.05), 10))
    facts.forEach((g, i) => {
      const a = 0.6 + i * 0.35
      set(g, 'opacity', seg(t, a, a + 0.3)); set(g.querySelector('[data-dim]')!, 'stroke-dashoffset', 1 - seg(t, a, a + 0.5, easeInOut))
    })

    // 2 Vehicles: all six in, the CB18 is ticked, then it comes forward as the rest leave
    const v0 = BEATS[1].at, pick = seg(t, v0 + 1.7, v0 + 2.4, easeInOut) * M
    set($('fit'), 'opacity', scene[1])
    tiles.forEach((g, i) => {
      const k = seg(t, v0 + 0.1 + i * 0.07, v0 + 0.5 + i * 0.07)
      show(g, k, 14)
      if (i) set(g, 'opacity', k * (1 - seg(t, v0 + 1.4, v0 + 1.8) * (M ? 1 : 0.75)))
    })
    set(fitMark, 'opacity', seg(t, v0 + 1.1, v0 + 1.35))
    if (pick > 0) set(tiles[0], 'transform', `translate(${125 + 195 * pick} ${138 + 82 * pick}) scale(${1 + pick}) translate(-125 -138)`)

    // 3 Sizing: routes draw, one CB18 joins on each, the count follows. A CB18 drives body first and enters every
    // pick and drop point forks first: outbound it swings round at the last corner and reverses in to drop; it drives
    // out, runs back body first, swings round at the first corner and reverses in to pick up the next pallet.
    const s = BEATS[2].at, joins = (i: number) => s + 0.5 + i * 0.4
    set($('fleet'), 'opacity', scene[2]); set($('count'), 'opacity', scene[2] * seg(t, joins(0), joins(0) + 0.2))
    $('count').textContent = `${ROUTES.filter((_, i) => t >= joins(i)).length} × CB18`
    const run = M * Math.max(0, t - s)
    if (scene[2] > 0) movers.forEach((m, i) => {
      set(m.path, 'stroke-dashoffset', 1 - seg(t, joins(i) - 0.35, joins(i) + 0.35, easeInOut))
      set(m.car, 'opacity', seg(t, joins(i), joins(i) + 0.25))
      // outbound runs start → end, the return end → start; same speeds both ways and for every vehicle
      const tau0 = (m.off + run) % m.period, out = tau0 < m.hOut.end, ph = out ? m.hOut : m.hRet, tau = out ? tau0 : tau0 - m.hOut.end
      const d = tau < ph.t3 ? ph.drive(tau - ph.t1) : ph.creep(tau - ph.t3)
      const pivot = seg(tau, ph.t2, ph.t3, easeInOutSine)
      // heading looks LOOK units either side, so corners turn gradually
      const p = m.path.getPointAtLength(d), b = m.path.getPointAtLength(Math.max(0, d - LOOK)), q = m.path.getPointAtLength(Math.min(m.L, d + LOOK))
      // forks toward the path's end (1) or its start (0): body first while driving, forks first after the pivot
      const fwd = out ? pivot : 1 - pivot
      const heading = Math.atan2(q.y - b.y, q.x - b.x) * 180 / Math.PI
      // driving: follow the path; from the pivot on: turn to the leg's exact direction, then back in square
      let rot = heading + 180 * fwd
      if (tau >= ph.t2) {
        const tp = m.path.getPointAtLength(Math.max(0, (out ? m.inAt : m.outAt) - LOOK)), tq = m.path.getPointAtLength(Math.min(m.L, (out ? m.inAt : m.outAt) + LOOK))
        const from = Math.atan2(tq.y - tp.y, tq.x - tp.x) * 180 / Math.PI + (out ? 0 : 180), to = out ? m.dirIn + 180 : m.dirOut
        rot = from + (((to - from + 540) % 360) - 180) * pivot
      }
      set(m.car, 'transform', `translate(${p.x} ${p.y}) rotate(${rot})`)
      // the pallet goes on mid-pick (end of the return) and comes off mid-drop (end of the outbound)
      const mid = ph.t4 + DWELL / 2
      set(m.load, 'opacity', (out ? tau < mid : tau > mid) ? 1 : 0)
    })

    // 4 Pricing: the parts add up to a range
    const p0 = BEATS[3].at
    set($('parts'), 'opacity', scene[3])
    parts.forEach((g, i) => show(g, seg(t, p0 + 0.1 + i * 0.35, p0 + 0.5 + i * 0.35), 12))
    set($('total'), 'opacity', scene[3] * seg(t, p0 + 1.1, p0 + 1.4))
    const up = seg(t, p0 + 1.1, p0 + 2.1)
    $('price').textContent = `$${(1.4 * up).toFixed(1)}M – $${(1.7 * up).toFixed(1)}M`

    // 5 ROM: the cover slide; its logo then grows out of it and stays
    show($('slide'), seg(t, BEATS[4].at, BEATS[4].at + FADE), 16); set($('slide'), 'opacity', scene[4])
    const grow = seg(t, LOGO_AT - 0.2, END - 0.1, easeInOut), k = 0.27 + 0.73 * (M ? grow : Number(t >= LOGO_AT))
    set($('logo'), 'opacity', M ? seg(t, BEATS[4].at, BEATS[4].at + FADE) : t < LOGO_AT ? scene[4] : seg(t, LOGO_AT, LOGO_AT + 0.5))
    // from the slide's top left corner (112, 104) to the middle of the frame
    set($('logo'), 'transform', `translate(${112 + (110 - 112) * (k - 0.27) / 0.73} ${104 + (131 - 104) * (k - 0.27) / 0.73}) scale(${k}) translate(-110 -131)`)

    const cur = BEATS.filter(b => t >= b.at).length - 1
    stepEls.forEach((e, i) => { e.className = i === cur ? 'is-on' : i < cur ? 'is-done' : '' })
    // the strip leaves with the slide, so the logo ends alone
    if (stepEls[0]?.parentElement) stepEls[0].parentElement.style.opacity = String(1 - seg(t, LOGO_AT - FADE, LOGO_AT))
  }
}

/** Opening-page explainer (spec: Opening page): what the tool does, one picture per step, in about 19 s: describe the
 *  site → see which vehicles fit → size the fleet → build the estimate → present it, ending on the TAL logo. Plays once
 *  on load and replays itself after 30 s idle. Reduced motion plays it as fades only and doesn't auto-replay. */
export default function StepsAnimation() {
  const svgRef = useRef<SVGSVGElement>(null)
  const stepsRef = useRef<HTMLDivElement>(null)
  const playRef = useRef<() => void>(() => {})
  const [done, setDone] = useState(false)

  useEffect(() => {
    const svg = svgRef.current, strip = stepsRef.current
    if (!svg || !strip) return
    const frame = build(svg, Array.from(strip.children) as HTMLElement[], matchMedia('(prefers-reduced-motion: reduce)').matches)
    let raf = 0, start: number | null = null
    const tick = (now: number) => {
      if (start === null) start = now
      const t = (now - start) / 1000
      frame(Math.min(t, END))
      if (t < END) raf = requestAnimationFrame(tick)
      else setDone(true)
    }
    playRef.current = () => { cancelAnimationFrame(raf); start = null; setDone(false); raf = requestAnimationFrame(tick) }
    playRef.current()
    return () => cancelAnimationFrame(raf)
  }, [])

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
      <svg ref={svgRef} viewBox="0 0 640 400" role="img"
        aria-label="How the tool works: describe the site, see which vehicles fit, size the fleet, build the estimate, and present it to the customer." />
      <div className="sa-steps" ref={stepsRef} aria-hidden>
        {BEATS.map(b => <span key={b.step}>{b.step}</span>)}
      </div>
    </figure>
  )
}
