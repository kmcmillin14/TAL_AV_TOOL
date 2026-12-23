'use client'

import { useEffect, useRef, useState } from 'react'
import { STEP_LABEL } from '@/src/lib/features'

// The five beats, one per step: the strip's label, the line over the picture, and when it starts (seconds).
const BEATS = [
  { step: STEP_LABEL[1], line: 'Describe the site', at: 0 },
  { step: STEP_LABEL[2], line: 'See which vehicles fit', at: 3.2 },
  { step: STEP_LABEL[3], line: 'Size the fleet', at: 6.8 },
  { step: STEP_LABEL[5], line: 'Build the estimate', at: 13.4 },
  { step: STEP_LABEL[6], line: 'Present it to the customer', at: 16.8 },
]
const LOGO_AT = 19.8                              // the deck's own logo leaves the slide and fills the frame
const END = 21.2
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
    <rect x="371" y="140" width="60" height="140" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <path d="M371 210 h60" stroke="var(--border-strong)" stroke-dasharray="4 4"/>
    <g data-k="floor"></g>
    ${label(401, 132, 'Production', 'text-anchor="middle"')}${label(204, 132, 'Racking', 'text-anchor="middle"')}
    ${label(158, 372, 'Receiving')}${label(470, 372, 'Shipping', 'text-anchor="end"')}
        <g data-k="routes"></g><g data-k="rates"></g><g data-k="movers"></g>
  </g>
  <text data-k="moved" class="sa-num" x="610" y="36" text-anchor="end" font-size="24" font-weight="700" fill="var(--text-primary)"><tspan></tspan><tspan fill="var(--accent)"></tspan></text>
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
// CB18 motion, in drawing units (4.6 to the foot) and seconds: one cruising speed for every vehicle, slowing for
// curves so it never turns faster than TURN deg/s, with gentle acceleration.
const CRUISE = 95, CREEP = 45, ACCEL = 150, TURN = 100, LOOK = 18
// at a stop: seconds to turn 90 degrees on the spot, and to hold with the forks in
const PIVOT = 0.9, DWELL = 0.5
const FORKS = 18.4                                // from its centre back to the middle of the pallet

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
// One-way loops, each from its pick point round to its drop and back: receiving → racking, racking → production,
// production → shipping. At a stop the CB18 turns 90 degrees in the aisle and backs in: `pick` and `drop` are the way
// it backs and how far. `dropLeg` is the leg the drop is on. Rates and fleet size agree with the Sizing step's
// calculation (400 / 400 / 350 ft, medium layout, 14 ft lift at the racking).
interface Loop { rate: number; pts: number[][]; dropLeg: number; dropAt: number[]; pick: [number, number, number]; drop: [number, number, number] }
const LOOPS: Loop[] = [
  { rate: 28, pts: [[112, 322], [158, 322], [158, 118], [66, 118], [66, 322], [112, 322]], dropLeg: 1, dropAt: [158, 201], pick: [0, 1, 24], drop: [1, 0, 19] },
  { rate: 24, pts: [[250, 219], [250, 322], [342, 322], [342, 118], [250, 118], [250, 219]], dropLeg: 2, dropAt: [342, 175], pick: [-1, 0, 19], drop: [1, 0, 24] },
  { rate: 16, pts: [[460, 245], [460, 322], [574, 322], [574, 118], [460, 118], [460, 245]], dropLeg: 1, dropAt: [517, 322], pick: [-1, 0, 24], drop: [0, 1, 24] },
]
// the fleet: which loop each CB18 runs, and where in its cycle it joins
const FLEET: [number, number][] = [[0, 0.08], [0, 0.72], [1, 0.26], [1, 0.76], [2, 0.08]]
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

  // 3 Sizing: the site from above: racks, floor lanes, then the loops and the fleet on them
  const floor = $('floor')
  for (const x of [95, 187, 279]) {
    el('rect', { x, y: 140, width: 34, height: 140, fill: 'var(--bg-surface)', stroke: 'var(--border-strong)' }, floor)
    el('path', { d: `M${x + 17} 140 v140${[1, 2, 3, 4, 5, 6, 7].map(k => ` M${x} ${140 + k * 17.5} h34`).join('')}`, stroke: 'var(--border-strong)', 'stroke-width': 0.8 }, floor)
  }
  for (const x of [112, 517]) for (const dx of [-22, 0, 22]) {
    el('rect', { x: x + dx - 10, y: 354, width: 20, height: 21, rx: 2, fill: 'none', stroke: 'var(--border-strong)', 'stroke-dasharray': '3 3' }, floor)
    if (dx) el('rect', { x: x + dx - 8, y: 356.5, width: 16, height: 16, rx: 1.5, fill: WOOD }, floor)
  }
  const loops = LOOPS.map(l => {
    const path = el('path', { d: poly(l.pts), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5, 'stroke-linecap': 'round', opacity: 0.8, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, $('routes')) as SVGPathElement
    const cx = (l.pts[1][0] + l.pts[3][0]) / 2, rate = el('g', { opacity: 0 }, $('rates'))
    el('rect', { x: cx - 56, y: 72, width: 112, height: 28, rx: 14, fill: 'var(--bg-surface)', stroke: 'var(--accent)', 'stroke-width': 1.5 }, rate)
    el('text', { x: cx, y: 91, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: 'var(--text-primary)' }, rate).textContent = `${l.rate} pallets/hr`
    // pick → drop → pick: drive, turn on the spot, back in, hold, drive out, turn back
    const L = path.getTotalLength(), toDrop = document.createElementNS(NS, 'path')
    set(toDrop, 'd', poly([...l.pts.slice(0, l.dropLeg + 1), l.dropAt]))
    const D = toDrop.getTotalLength(), runs = [profile(path, L, 0, D, CRUISE), profile(path, L, D, L, CRUISE)]
    const stop = (way: number[]) => 2 * PIVOT + 2 * way[2] / CREEP + DWELL
    const halves = [{ run: runs[0], way: l.drop, T: runs[0].T + stop(l.drop) }, { run: runs[1], way: l.pick, T: runs[1].T + stop(l.pick) }]
    // the pallet waiting at the pick, and the one left at the drop
    const spot = ([x, y]: number[], [wx, wy, d]: number[]) => el('rect', { x: x + wx * (d + FORKS) - 8, y: y + wy * (d + FORKS) - 8, width: 16, height: 16, rx: 1.5, fill: WOOD }, floor)
    const dropped = spot(l.dropAt, l.drop), waiting = spot(l.pts[0], l.pick)
    // seconds into the cycle when the pallet comes off at the drop, and goes on at the pick
    const swap = (h: typeof halves[number]) => h.run.T + PIVOT + h.way[2] / CREEP + DWELL / 2
    return { path, rate, L, halves, period: halves[0].T + halves[1].T, dropped, waiting, dropSec: swap(halves[0]), pickSec: halves[0].T + swap(halves[1]) }
  })
  const cars = FLEET.map(([loop, off]) => {
    // the CB18 (forks at its local −x) and the pallet it carries on them
    const car = el('g', { opacity: 0 }, $('movers'))
    el('image', { href: TOP, x: -23, y: -9, width: 46, height: 18 }, car)
    const load = el('rect', { x: -FORKS - 8, y: -8, width: 16, height: 16, rx: 1.5, fill: WOOD, stroke: 'var(--bg-surface)', 'stroke-width': 0.8 }, car)
    return { car, load, loop: loops[loop], off }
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

    // 3 Sizing: each loop draws with its pallets per hour, the total adds up, then the CB18s that needs join. A CB18
    // drives body first; at a stop it turns 90 degrees on the spot, backs in, takes or leaves its pallet, and drives out.
    const s = BEATS[2].at, drawn = (i: number) => s + 0.3 + i * 0.5, joins = (i: number) => s + 2 + i * 0.25
    set($('fleet'), 'opacity', scene[2]); set($('moved'), 'opacity', scene[2] * seg(t, drawn(0), drawn(0) + 0.2))
    const [moved, fleet] = Array.from($('moved').children)
    moved.textContent = `${LOOPS.reduce((a, l, i) => a + (t >= drawn(i) ? l.rate : 0), 0)} pallets/hr`
    const joined = cars.filter((_, i) => t >= joins(i)).length
    fleet.textContent = joined ? `  →  ${joined} × CB18` : ''
    loops.forEach((l, i) => { set(l.path, 'stroke-dashoffset', 1 - seg(t, drawn(i), drawn(i) + 0.8, easeInOut)); set(l.rate, 'opacity', seg(t, drawn(i), drawn(i) + 0.3)) })
    const cycle = (i: number) => cars[i].off * cars[i].loop.period + M * Math.max(0, t - joins(i)) // seconds into its loop
    loops.forEach(l => {
      const passed = (sec: number) => cars.some((c, i) => c.loop === l && c.off * l.period < sec && cycle(i) >= sec)
      set(l.dropped, 'opacity', passed(l.dropSec) ? 1 : 0); set(l.waiting, 'opacity', passed(l.pickSec) ? 0 : 1)
    })
    if (scene[2] > 0) cars.forEach(({ car, load, loop }, i) => {
      set(car, 'opacity', seg(t, joins(i), joins(i) + 0.25))
      const at = cycle(i) % loop.period
      const out = at < loop.halves[0].T, { run, way } = loop.halves[out ? 0 : 1], tau = out ? at : at - loop.halves[0].T
      const d = run.at(tau), p = loop.path.getPointAtLength(d)
      const b = loop.path.getPointAtLength(Math.max(0, d - LOOK)), q = loop.path.getPointAtLength(Math.min(loop.L, d + LOOK))
      let rot = Math.atan2(q.y - b.y, q.x - b.x) * 180 / Math.PI, back = 0
      const u = tau - run.T, creep = way[2] / CREEP // seconds into the stop
      if (u > 0) {
        const whole = 2 * PIVOT + 2 * creep + DWELL
        const turned = seg(u, 0, PIVOT, easeInOutSine) - seg(u, whole - PIVOT, whole, easeInOutSine)
        back = way[2] * (seg(u, PIVOT, PIVOT + creep, easeInOutSine) - seg(u, PIVOT + creep + DWELL, whole - PIVOT, easeInOutSine))
        const away = Math.atan2(-way[1], -way[0]) * 180 / Math.PI // body away from the stop, forks toward it
        rot += (((away - rot + 540) % 360) - 180) * turned
      }
      set(car, 'transform', `translate(${p.x + way[0] * back} ${p.y + way[1] * back}) rotate(${rot})`)
      set(load, 'opacity', at < loop.dropSec || at >= loop.pickSec ? 1 : 0)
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

/** Opening-page explainer (spec: Opening page): what the tool does, one picture per step, in about 21 s: describe the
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
