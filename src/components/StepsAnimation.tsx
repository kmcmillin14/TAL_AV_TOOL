'use client'

import { useEffect, useRef, useState } from 'react'

// Static parts of the drawing; build() adds the repeated parts and frame() poses everything.
const MARKUP = `
  <g data-k="plan" opacity="0">
    <rect x="30" y="20" width="580" height="360" rx="6" fill="none" stroke="var(--border-strong)" stroke-width="1.5"/>
    <g data-k="racks"></g>
    <text x="56" y="34" font-size="10" fill="var(--text-tertiary)">Racking</text>
    <rect x="370" y="60" width="220" height="24" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="372" y="52" font-size="10" fill="var(--text-tertiary)">Production line</text>
    <circle cx="560" cy="160" r="16" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="560" y="136" font-size="10" fill="var(--text-tertiary)" text-anchor="middle">Wrap</text>
    <rect x="48" y="300" width="166" height="50" fill="var(--bg-base)" stroke="var(--border)" stroke-dasharray="4 4"/>
    <rect x="426" y="300" width="166" height="50" fill="var(--bg-base)" stroke="var(--border)" stroke-dasharray="4 4"/>
    <g data-k="docks"></g>
    <text x="56" y="364" font-size="10" fill="var(--text-tertiary)">Receiving</text>
    <text x="584" y="364" font-size="10" fill="var(--text-tertiary)" text-anchor="end">Shipping</text>
    <g data-k="routes"></g>
    <g data-k="movers"></g>
  </g>
  <g data-k="form">
    <rect x="170" y="40" width="300" height="320" rx="14" fill="var(--bg-surface)" stroke="var(--border)"/>
    <text x="196" y="78" font-size="16" font-weight="700" fill="var(--text-primary)">Site information</text>
    <g data-k="rows"></g>
  </g>
  <g data-k="fit"></g>
  <text data-k="fitNote" x="320" y="350" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text-primary)" opacity="0">4 of 6 qualify</text>
  <g data-k="flow" opacity="0">
    <rect x="120" y="40" width="400" height="320" rx="14" fill="var(--bg-surface)" stroke="var(--border)"/>
    <text x="144" y="78" font-size="16" font-weight="700" fill="var(--text-primary)">Flow calc</text>
    <text x="420" y="106" text-anchor="end" font-size="10" fill="var(--text-tertiary)">Moves/hr</text>
    <text x="496" y="106" text-anchor="end" font-size="10" fill="var(--text-tertiary)">Vehicles</text>
    <g data-k="flows"></g>
    <rect x="144" y="282" width="352" height="14" rx="4" fill="var(--bg-base)" stroke="var(--border)"/>
    <g data-k="stack"></g>
    <g data-k="flowSum" opacity="0">
      <text x="144" y="324" font-size="12" fill="var(--text-secondary)">4.6 vehicles of work</text>
      <text x="496" y="324" text-anchor="end" font-size="15" font-weight="700" fill="var(--text-primary)">Round up: 5</text>
    </g>
  </g>
  <g data-k="fleet" opacity="0">
    <text data-k="count" x="320" y="170" text-anchor="middle" font-size="64" font-weight="700" fill="var(--text-primary)">× 1</text>
    <text x="320" y="200" text-anchor="middle" font-size="14" fill="var(--text-secondary)">vehicles to meet the throughput</text>
    <g data-k="dots"></g>
  </g>
  <g data-k="po" opacity="0">
    <rect x="180" y="34" width="280" height="332" rx="6" fill="var(--bg-surface)" stroke="var(--border)"/>
    <text x="204" y="72" font-size="17" font-weight="700" fill="var(--text-primary)">Purchase order</text>
    <text x="436" y="72" text-anchor="end" font-size="11" fill="var(--text-tertiary)">PO 4500-1187</text>
    <text x="204" y="96" font-size="11" fill="var(--text-tertiary)">Against quote Rev 1.0</text>
    <g data-k="polines"></g>
    <line x1="204" y1="262" x2="436" y2="262" stroke="var(--text-primary)" stroke-width="1.2"/>
    <text x="204" y="288" font-size="12" fill="var(--text-secondary)">Order total</text>
    <text x="436" y="288" text-anchor="end" font-size="15" font-weight="700" fill="var(--text-primary)">$1,560,000</text>
    <line x1="204" y1="336" x2="310" y2="336" stroke="var(--border-strong)"/>
    <path data-k="sig" d="M208 330 c8 -14 14 -14 16 -2 s8 8 14 -6 s10 -6 12 4 s10 2 18 -8 s8 4 16 2" fill="none" stroke="var(--text-primary)" stroke-width="1.6" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
    <text x="204" y="352" font-size="10" fill="var(--text-tertiary)">Authorised signature</text>
    <g data-k="stamp" opacity="0" transform="translate(392 330) rotate(-12)">
      <rect x="-50" y="-18" width="100" height="36" rx="4" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
      <text x="0" y="6" text-anchor="middle" font-size="15" font-weight="700" fill="var(--accent)">Approved</text>
    </g>
  </g>
  <g data-k="endlogo" opacity="0">
    <image href="/assets/TAL-Logo-Original.svg" x="110" y="131" width="420" height="138"/>
  </g>
  <g data-k="check" opacity="0">
    <rect x="170" y="34" width="300" height="332" rx="14" fill="var(--bg-surface)" stroke="var(--border)"/>
    <circle cx="320" cy="92" r="28" fill="none" stroke="var(--good)" stroke-width="4"/>
    <path data-k="tick" d="M306 93 l10 10 l19 -21" fill="none" stroke="var(--good)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
    <text x="320" y="146" text-anchor="middle" font-size="18" font-weight="700" fill="var(--text-primary)">Fleet fits</text>
    <text x="320" y="166" text-anchor="middle" font-size="12" fill="var(--text-tertiary)">Simulated 8-hour shift</text>
    <g data-k="data"></g>
  </g>
  <g data-k="quote" opacity="0">
    <rect x="190" y="50" width="260" height="270" rx="14" fill="var(--bg-surface)" stroke="var(--border)"/>
    <text x="214" y="88" font-size="16" font-weight="700" fill="var(--text-primary)">Quote</text>
    <text x="426" y="88" text-anchor="end" font-size="11" fill="var(--text-tertiary)">Rev 1.0</text>
    <g data-k="lines"></g>
    <line x1="214" y1="246" x2="426" y2="246" stroke="var(--border)"/>
    <text x="214" y="274" font-size="12" fill="var(--text-secondary)">Investment range</text>
    <text data-k="price" class="sa-num" x="214" y="304" font-size="26" font-weight="700" fill="var(--text-primary)">$0.0M</text>
  </g>
`

type Attrs = Record<string, string | number>
type Ease = (x: number) => number

const NS = 'http://www.w3.org/2000/svg'
const SIDES = ['cb18', '8hbc40a', '8tb50a', 'ml2', 'm10', 'ebase7'].map(v => `/images/anim/${v}.png`)
const TOP = '/images/anim/cb18-top.png'
const STEPS = ['Qualification', 'Vehicle fit', 'Fleet size', 'Routes', 'Fleet check', 'Quote', 'Purchase order']
const MARKS = [0, 1.8, 3.7, 5.3, 8.1, 10.5, 12.8] // timeline second each step starts
const FLOW = 3.4                                  // timeline seconds the flow calc takes (its result holds ~1 s)
const SHOW = 1.0                                  // timeline seconds each finished scene holds before it moves on
// Pauses in the timeline, [timeline second, seconds held]: each finished scene holds, the flow calc plays in
// its own pause at 4.0 (clock c), and the routes hold longer. The CB18s keep running through every pause.
const PAUSES: [number, number][] = [[1.6, SHOW], [3.6, SHOW], [4.0, FLOW], [5.3, SHOW], [8.1, 2.0], [10.0, SHOW], [12.6, SHOW], [15.2, SHOW]]
/** Wall clock (in timeline seconds) of timeline second x, counting the pauses before it. */
const clockOf = (x: number) => x + PAUSES.reduce((a, [at, d]) => a + (at < x ? d : 0), 0)
/** Timeline second at clock: it stands still through each pause. */
const warp = (clock: number) => {
  let acc = 0
  for (const [at, d] of PAUSES) {
    if (clock < at + acc) return clock - acc
    if (clock < at + acc + d) return at
    acc += d
  }
  return clock - acc
}
const END = clockOf(17.2)                         // the logo has grown and stopped by timeline 17.0
// CB18 motion, in path units and timeline seconds: one cruising speed for every vehicle, slowing for curves
// so it never turns faster than TURN deg/s, with gentle acceleration; it pivots and dwells at each end.
const CRUISE = 86, CREEP = 36, ACCEL = 218, TURN = 110, PIVOT = 2.2, DWELL = 0.6, LOOK = 18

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

const SLOW = 1.98                                 // wall-clock seconds per timeline second
const IDLE_MS = 30_000                             // replay after this long on the logo with no activity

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
const linear: Ease = x => x                     // the pen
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
  [[70, 326], [70, 262], [136, 262], [136, 118]],
  [[228, 118], [228, 222], [400, 222], [400, 104]],
  [[440, 104], [440, 266], [560, 266], [560, 194]],
  [[531, 160], [471, 160], [471, 240], [520, 240], [520, 328]],
  [[274, 118], [274, 276], [460, 276], [460, 336]],
]

/** Builds the drawing inside `svg` and returns frame(t), which poses it at timeline second t. */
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
  const row = (parent: Element, x0: number, x1: number, y: number, label: string, value: string, size = 12) => {
    const g = el('g', { opacity: 0 }, parent)
    el('text', { x: x0, y, 'font-size': size, fill: 'var(--text-secondary)' }, g).textContent = label
    el('text', { x: x1, y, 'text-anchor': 'end', 'font-size': size, 'font-weight': 700, fill: 'var(--text-primary)' }, g).textContent = value
    return g
  }

  const rows = [0, 1, 2, 3].map(i => {
    const y = 112 + i * 58, g = el('g', {}, $('rows'))
    el('rect', { x: 196, y, width: 70 + i * 12, height: 7, rx: 3.5, fill: 'var(--border)' }, g)
    el('rect', { x: 196, y: y + 16, width: 220, height: 22, rx: 5, fill: 'var(--bg-base)', stroke: 'var(--border)' }, g)
    const fill = el('rect', { x: 200, y: y + 23, width: 120 + ((i * 53) % 90), height: 8, rx: 4, fill: 'var(--text-tertiary)', transform: 'scale(0 1)' }, g)
    const tick = el('path', { d: `M432 ${y + 27} l5 5 l9 -10`, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 }, g)
    return { fill, tick }
  })

  const LIGHTS = ['var(--good)', 'var(--good)', 'var(--warn)', 'var(--accent)', 'var(--good)', 'var(--accent)']
  const tiles = LIGHTS.map((c, i) => {
    const x = 110 + (i % 3) * 145, y = 70 + Math.floor(i / 3) * 130, g = el('g', { opacity: 0 }, $('fit'))
    el('rect', { x, y, width: 130, height: 110, rx: 12, fill: 'var(--bg-surface)', stroke: 'var(--border)' }, g)
    el('image', { href: SIDES[i], x: x + 22, y: y + 18, width: 86, height: 78, preserveAspectRatio: 'xMidYMid meet' }, g)
    const light = el('circle', { cx: x + 112, cy: y + 18, r: 7, fill: 'var(--border)' }, g)
    return { g, light, c, misfit: c === 'var(--accent)' }
  })

  // Flow calc: each flow's moves/hr and the vehicles it needs; they stack to 4.6 of 5 vehicle slots
  const FLOWS: [string, number, number][] = [['Receiving → Racking', 20, 1.4], ['Racking → Line', 16, 1.1], ['Line → Wrap', 10, 0.6], ['Wrap → Shipping', 12, 0.9], ['Racking → Shipping', 10, 0.6]]
  const SLOT = 352 / 5
  // vehicle-slot ticks first, so the bars sit over them and only their ends show
  for (let k = 1; k < 5; k++) el('line', { x1: 144 + k * SLOT, y1: 278, x2: 144 + k * SLOT, y2: 300, stroke: 'var(--border-strong)', 'stroke-width': 1 }, $('stack'))
  let at = 144
  const flows = FLOWS.map(([name, moves, veh], i) => {
    const y = 134 + i * 28, g = el('g', { opacity: 0 }, $('flows'))
    el('text', { x: 144, y, 'font-size': 12, fill: 'var(--text-secondary)' }, g).textContent = name
    el('text', { x: 420, y, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: 'var(--text-primary)' }, g).textContent = String(moves)
    el('text', { x: 496, y, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: 'var(--text-primary)' }, g).textContent = veh.toFixed(1)
    el('line', { x1: 144, y1: y + 11, x2: 496, y2: y + 11, stroke: 'var(--border)' }, g)
    const x = at, w = veh * SLOT
    at += w
    const bar = el('rect', { x: x + 1, y: 284, width: w - 2, height: 10, rx: 3, fill: 'var(--accent)', transform: 'scale(0 1)' }, $('stack'))
    return { g, bar, x: x + 1, from: x - 144, w }
  })
  const FILLED = at - 144 // 4.6 slots of bar

  const dots = [0, 1, 2, 3, 4].map(i => el('image', { href: TOP, x: 116 + i * 84, y: 234, width: 72, height: 28, opacity: 0 }, $('dots')))

  for (let x = 56; x < 300; x += 46) {
    el('rect', { x, y: 42, width: 22, height: 150, fill: 'var(--bg-surface)', stroke: 'var(--border-strong)', 'stroke-width': 1 }, $('racks'))
    for (let y = 57; y < 192; y += 15) el('line', { x1: x, y1: y, x2: x + 22, y2: y, stroke: 'var(--border)', 'stroke-width': 0.8 }, $('racks'))
  }
  for (const x of [80, 130, 180, 460, 510, 560]) el('rect', { x: x - 18, y: 370, width: 36, height: 9, fill: 'var(--bg-surface)', stroke: 'var(--border-strong)' }, $('docks'))
  const movers = ROUTES.map((pts, i) => {
    const path = el('path', { d: poly(pts), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, $('routes')) as SVGPathElement
    // the CB18 (forks at its local −x) and the pallet it carries on them
    const car = el('g', { opacity: 0 }, $('movers'))
    el('image', { href: TOP, x: -13, y: -5, width: 26, height: 10 }, car)
    const load = el('rect', { x: -14, y: -4.5, width: 8, height: 9, rx: 1, fill: '#b8925a', stroke: 'var(--bg-surface)', 'stroke-width': 0.8, opacity: 0 }, car)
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
    return { path, car, load, L, inAt, outAt, dirIn, dirOut, hOut, hRet, period, off: [0, 0.35, 0.7, 0.2, 0.55][i] * period }
  })

  const quoteLines = [['Vehicles', '5'], ['Software', 'Tier 2'], ['Services', 'Standard']].map(([a, b], i) => {
    const y = 126 + i * 40, g = row($('lines'), 214, 426, y, a, b, 13)
    el('line', { x1: 214, y1: y + 14, x2: 426, y2: y + 14, stroke: 'var(--border)' }, g)
    return g
  })
  const poLines = [['CB18 AGF', '5 ×'], ['Fleet software', 'Tier 2'], ['Install & services', 'Standard'], ['Training', 'Included']].map(([a, b], i) => {
    const y = 134 + i * 30, g = row($('polines'), 204, 436, y, a, b)
    el('line', { x1: 204, y1: y + 11, x2: 436, y2: y + 11, stroke: 'var(--border)' }, g)
    return g
  })
  const DATA: [string, string, number | null][] = [['Throughput', '72 / 68 moves/hr', 1], ['Utilization', '81%', 0.81], ['Peak queue', '1 vehicle', null], ['Vehicles', '5 × CB18', null]]
  const data = DATA.map(([a, b, bar], i) => {
    const y = 200 + i * 40, g = row($('data'), 196, 444, y, a, b)
    let fill: SVGElement | null = null
    if (bar !== null) {
      el('rect', { x: 196, y: y + 9, width: 248, height: 5, rx: 2.5, fill: 'var(--border)' }, g)
      fill = el('rect', { x: 196, y: y + 9, width: 248 * bar, height: 5, rx: 2.5, fill: 'var(--good)', transform: 'scale(0 1)' }, g)
    } else el('line', { x1: 196, y1: y + 12, x2: 444, y2: y + 12, stroke: 'var(--border)' }, g)
    return { g, fill }
  })
  const growX = (e: Element, x: number, k: number) => set(e, 'transform', `translate(${x} 0) scale(${k} 1) translate(${-x} 0)`)
  const around = (k: number) => `translate(320 200) scale(${k}) translate(-320 -200)`

  return function frame(clock: number) {
    // t stands still through each pause (PAUSES); the flow calc runs on its own clock c inside its pause
    const t = warp(clock), c = clock - clockOf(4.0)
    // 1 Qualification: fields fill, ticks land
    rows.forEach((r, i) => { growX(r.fill, 200, seg(t, 0.2 + i * 0.3, 0.6 + i * 0.3)); set(r.tick, 'opacity', seg(t, 0.5 + i * 0.3, 0.7 + i * 0.3)) })
    const fOut = seg(t, 1.6, 2.0)
    set($('form'), 'opacity', 1 - fOut); set($('form'), 'transform', around(1 - 0.04 * fOut * M))
    // 2 Vehicle fit: tiles in, lights on, misfits fade
    tiles.forEach((v, i) => {
      const kin = seg(t, 1.8 + i * 0.08, 2.2 + i * 0.08), lit = seg(t, 2.4 + i * 0.15, 2.55 + i * 0.15)
      const dim = v.misfit ? seg(t, 3.2, 3.5) : 0, out = seg(t, 3.7, 4.0)
      set(v.g, 'opacity', kin * (1 - 0.75 * dim) * (1 - out)); set(v.g, 'transform', `translate(0 ${12 * (1 - kin) * M})`)
      set(v.light, 'fill', lit > 0.5 ? v.c : 'var(--border)')
    })
    set($('fitNote'), 'opacity', seg(t, 3.2, 3.5) * (1 - seg(t, 3.7, 4.0)))
    // 3 Fleet size: the flow calc — flows list in, their vehicles stack into the 5 slots, it rounds up
    const fIn = seg(c, 0, 0.4)
    set($('flow'), 'opacity', fIn * (1 - seg(c, FLOW - 0.35, FLOW))); set($('flow'), 'transform', `translate(0 ${16 * (1 - fIn) * M})`)
    // one continuous sweep across the stack (each segment fills as the sweep passes it), not five starts and stops
    const sweep = seg(c, 0.85, 1.85, easeInOutSine) * FILLED
    flows.forEach((f, i) => { set(f.g, 'opacity', seg(c, 0.25 + i * 0.12, 0.5 + i * 0.12)); growX(f.bar, f.x, clamp((sweep - f.from) / f.w)) })
    set($('flowSum'), 'opacity', seg(c, 1.75, 2.0))
    // then the count climbs and the vehicles appear
    set($('fleet'), 'opacity', seg(t, 4.0, 4.3) * (1 - seg(t, 5.3, 5.6)))
    $('count').textContent = `× ${Math.max(1, Math.min(5, Math.ceil(clamp((t - 4.1) / 1.0) * 5)))}`
    dots.forEach((d, i) => { const k = seg(t, 4.1 + i * 0.2, 4.5 + i * 0.2); set(d, 'opacity', k); set(d, 'transform', `translate(0 ${8 * (1 - k) * M})`) })
    // 4 Routes: plan in, routes draw, vehicles run out and back; heading smoothed over ±7 units of path.
    // A CB18 drives body first and enters every pick and drop point forks first: outbound it swings round at
    // the last corner and reverses in to drop; it drives out, runs back body first, swings round at the first
    // corner and reverses in to pick up the next pallet.
    let plan = seg(t, 5.3, 5.8) * (1 - 0.8 * seg(t, 8.1, 8.6))
    const run = M * Math.max(0, clock - clockOf(6.4)) // the CB18s keep running through the pauses
    movers.forEach((m, i) => {
      set(m.path, 'stroke-dashoffset', 1 - seg(t, 5.6 + i * 0.15, 6.4 + i * 0.15, easeInOut))
      set(m.car, 'opacity', seg(t, 6.4 + i * 0.06, 6.7 + i * 0.06))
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
    // 5 Fleet check: card in, tick draws, the data reads out
    set($('check'), 'opacity', seg(t, 8.3, 8.8) * (1 - seg(t, 10.1, 10.5))); set($('check'), 'transform', `translate(0 ${16 * (1 - seg(t, 8.3, 8.8)) * M})`)
    set($('tick'), 'stroke-dashoffset', 1 - seg(t, 8.8, 9.2))
    data.forEach((r, i) => { set(r.g, 'opacity', seg(t, 9.0 + i * 0.15, 9.3 + i * 0.15)); if (r.fill) growX(r.fill, 196, seg(t, 9.1 + i * 0.15, 9.8 + i * 0.15)) })
    // 6 Quote and 7 Purchase order run 2.4 s later than their local times
    const s = t - 2.4
    const qIn = seg(s, 8.1, 8.6), qOut = seg(s, 10.4, 10.8)
    set($('quote'), 'opacity', qIn * (1 - qOut)); set($('quote'), 'transform', `translate(${-40 * qOut * M} ${16 * (1 - qIn) * M})`)
    quoteLines.forEach((g, i) => set(g, 'opacity', seg(s, 8.5 + i * 0.2, 8.8 + i * 0.2)))
    const pr = seg(s, 9.0, 10.0)
    $('price').textContent = `$${(1.4 * pr).toFixed(1)}M – $${(1.7 * pr).toFixed(1)}M`
    const poIn = seg(s, 10.6, 11.1), poOut = seg(s, 13.0, 13.6)
    set($('po'), 'opacity', poIn * (1 - poOut)); set($('po'), 'transform', `translate(${40 * (1 - poIn) * M} 0) ${around(1 - 0.03 * poOut * M)}`)
    poLines.forEach((g, i) => set(g, 'opacity', seg(s, 11.0 + i * 0.15, 11.3 + i * 0.15)))
    set($('sig'), 'stroke-dashoffset', 1 - seg(s, 11.8, 12.4, linear))
    const st = seg(s, 12.4, 12.6)
    set($('stamp'), 'opacity', st); set($('stamp'), 'transform', `translate(392 330) rotate(-12) scale(${1 + 0.25 * (1 - st) * M})`)
    plan *= 1 - seg(s, 13.0, 13.6)
    set($('plan'), 'opacity', plan)
    // the logo fades in while it grows, then stops
    set($('endlogo'), 'opacity', seg(s, 13.35, 13.9)); set($('endlogo'), 'transform', around(M ? 0.6 + 0.4 * seg(s, 13.35, 14.6) : 1))
    const cur = MARKS.filter(m => t >= m).length - 1
    stepEls.forEach((e, i) => { e.className = i === cur ? 'is-on' : i < cur ? 'is-done' : '' })
    // the strip leaves as the purchase order does, so the logo ends alone
    if (stepEls[0]?.parentElement) stepEls[0].parentElement.style.opacity = String(1 - seg(s, 13.0, 13.4))
  }
}

/** Opening-page explainer (spec: Opening page): site information → vehicle fit → fleet size (flow calc, then the count) → routes →
 *  fleet check → quote → purchase order, ending on the TAL logo, which grows and stops. Plays once on load;
 *  the step strip leaves with the purchase order so the logo ends alone, and it replays itself after 30 s idle. Reduced motion
 *  plays the same sequence as fades only and doesn't auto-replay. */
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
      const t = (now - start) / 1000 / SLOW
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
        aria-label="How the tool works: site information is entered, vehicles are checked for fit, a flow calc sizes the fleet at five vehicles, vehicles run routes between receiving, racking, the production line, wrap and shipping, the fleet check passes, a quote is produced and a purchase order is approved." />
      <div className="sa-steps" ref={stepsRef} aria-hidden>
        {STEPS.map(s => <span key={s}>{s}</span>)}
      </div>
    </figure>
  )
}
