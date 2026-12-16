// The route diagram for *How loads move* — stops left to right in flow order, one line per route,
// line weight = loads per hour. Schematic, not to scale. Two halves: a pure layout (testable, no DOM)
// and a canvas render to PNG shared by the PowerPoint slide and the step 6 preview. The render
// returns null without a DOM, and the slide falls back to its caption.
import type { FleetModel } from '@/src/lib/fleetModel'
import { newCanvas, roundRect, toPngBytes } from './canvas'

/** Routes drawn; the rest are counted in the footer (the busiest are kept). */
export const MAX_MAP_ROUTES = 10

export interface MapNode { name: string; col: number; row: number }
export interface MapEdge { from: number; to: number; thru: number; label: string }
export interface FlowMapLayout { nodes: MapNode[]; edges: MapEdge[]; cols: number; rowsPerCol: number[]; more: number }

const stop = (s: string | undefined) => s?.trim() || '—'
const fmtFt = (n: number) => `${Math.round(n).toLocaleString()} ft`

/** Stops, columns and route labels. `vehicles` is each route's share of the fleet, by flow id. */
export function flowMapLayout(
  flows: FleetModel['flows'], vehicles: Map<string, number | null>,
): FlowMapLayout {
  const busiest = [...flows].sort((a, b) => (b.thruPerHr || 0) - (a.thruPerHr || 0)).slice(0, MAX_MAP_ROUTES)
  const kept = flows.filter(f => busiest.includes(f))   // back in flow order
  const names: string[] = []
  const idx = (n: string) => { const i = names.indexOf(n); if (i >= 0) return i; names.push(n); return names.length - 1 }
  const pairs = kept.map(f => [idx(stop(f.origin)), idx(stop(f.destination))] as const)

  // Columns by longest path from a first stop; a loop can't push a stop past the last column.
  const col = names.map(() => 0)
  for (let pass = 0; pass < names.length; pass++) {
    let moved = false
    for (const [a, b] of pairs) {
      if (a !== b && col[b] < col[a] + 1 && col[a] + 1 < names.length) { col[b] = col[a] + 1; moved = true }
    }
    if (!moved) break
  }
  // Close the gaps a loop may leave, so columns run 0..cols-1.
  const used = [...new Set(col)].sort((a, b) => a - b)
  const nodes: MapNode[] = []
  const rowsPerCol = used.map(() => 0)
  names.forEach((name, i) => {
    const c = used.indexOf(col[i])
    nodes.push({ name, col: c, row: rowsPerCol[c]++ })
  })

  const edges: MapEdge[] = kept.map((f, i) => {
    const v = vehicles.get(f.id)
    const thru = Math.round(f.thruPerHr || 0)
    return {
      from: pairs[i][0], to: pairs[i][1], thru,
      label: `${thru} /hr · ${fmtFt(f.distanceFt)}${v != null ? ` · ${v.toFixed(1)} veh` : ''}`,
    }
  })
  return { nodes, edges, cols: used.length, rowsPerCol, more: flows.length - kept.length }
}

const W = 2600, H = 1000, PAD_X = 40, PAD_Y = 70
const NODE_W = 380, NODE_H = 96
const INK = '#2B2B2B', LINE = '#3F3F46', GRAY = '#71717a', HAIR = '#D4D4D8'
const FONT = "'Toyota Type',-apple-system,sans-serif"

/** PNG of the route diagram, or null (no DOM, or no routes). */
export function renderFlowMapPng(layout: FlowMapLayout): Uint8Array | null {
  if (layout.edges.length === 0) return null
  const cv = newCanvas(W, H)
  if (!cv) return null
  const { canvas, ctx } = cv
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H)

  const span = W - 2 * PAD_X - NODE_W
  const cx = (c: number) => PAD_X + NODE_W / 2 + (layout.cols > 1 ? (c / (layout.cols - 1)) * span : span / 2)
  const cy = (c: number, r: number) => {
    const n = layout.rowsPerCol[c]
    return PAD_Y + ((r + 0.5) / n) * (H - 2 * PAD_Y)
  }
  const pos = layout.nodes.map(n => ({ x: cx(n.col), y: cy(n.col, n.row) }))
  const maxThru = Math.max(1, ...layout.edges.map(e => e.thru))
  const width = (t: number) => 4 + 22 * (t / maxThru)

  // Routes between the same two stops fan out so neither hides the other.
  const seen = new Map<string, number>()
  const labels: Array<{ x: number; y: number; text: string }> = []
  ctx.lineCap = 'round'
  for (const e of layout.edges) {
    const a = pos[e.from], b = pos[e.to]
    const key = [e.from, e.to].sort().join('-')
    const k = seen.get(key) ?? 0
    seen.set(key, k + 1)
    const bend = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 70
    ctx.strokeStyle = LINE; ctx.globalAlpha = 0.85; ctx.lineWidth = width(e.thru)
    ctx.beginPath()
    let mx: number, my: number
    if (e.from === e.to) {
      // A stop to itself: a loop above the node.
      ctx.moveTo(a.x - 60, a.y - NODE_H / 2)
      ctx.bezierCurveTo(a.x - 120, a.y - 220, a.x + 120, a.y - 220, a.x + 60, a.y - NODE_H / 2)
      mx = a.x; my = a.y - 175
    } else if (b.x > a.x) {
      const x1 = a.x + NODE_W / 2, x2 = b.x - NODE_W / 2, dx = (x2 - x1) / 2
      ctx.moveTo(x1, a.y)
      ctx.bezierCurveTo(x1 + dx, a.y + bend, x2 - dx, b.y + bend, x2, b.y)
      mx = (x1 + x2) / 2; my = (a.y + b.y) / 2 + bend * 0.75
    } else {
      // Backwards or within a column: arc below both stops.
      const drop = Math.max(a.y, b.y) + NODE_H / 2 + 120 + Math.abs(bend)
      ctx.moveTo(a.x, a.y + NODE_H / 2)
      ctx.bezierCurveTo(a.x, drop, b.x, drop, b.x, b.y + NODE_H / 2)
      mx = (a.x + b.x) / 2; my = drop - 30
    }
    ctx.stroke()
    ctx.globalAlpha = 1
    // The label rides just above its line, clear of the stops at either end.
    labels.push({ x: mx, y: my - width(e.thru) / 2 - 30, text: e.label })
  }

  // Stops on top of the lines.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  layout.nodes.forEach((n, i) => {
    const { x, y } = pos[i]
    roundRect(ctx, x - NODE_W / 2, y - NODE_H / 2, NODE_W, NODE_H, 14)
    ctx.fillStyle = '#FFFFFF'; ctx.fill()
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke()
    ctx.fillStyle = INK; ctx.font = `700 36px ${FONT}`
    ctx.fillText(fit(ctx, n.name, NODE_W - 28), x, y)
  })

  // Labels last, on a white chip, so lines never run through the text.
  ctx.font = `500 32px ${FONT}`
  for (const l of labels) {
    const w = ctx.measureText(l.text).width + 24
    roundRect(ctx, l.x - w / 2, l.y - 24, w, 48, 24)
    ctx.fillStyle = '#FFFFFF'; ctx.fill()
    ctx.lineWidth = 1.5; ctx.strokeStyle = HAIR; ctx.stroke()
    ctx.fillStyle = GRAY
    ctx.fillText(l.text, l.x, l.y + 1)
  }
  return toPngBytes(canvas)
}

/** Shorten a stop name with an ellipsis to fit the box. */
function fit(ctx: CanvasRenderingContext2D, s: string, max: number): string {
  if (ctx.measureText(s).width <= max) return s
  let t = s
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1)
  return `${t}…`
}
