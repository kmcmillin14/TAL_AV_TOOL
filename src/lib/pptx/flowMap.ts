// The route diagram for *How loads move* — one row per route: where it starts, an arrow whose weight
// is its loads an hour, where it ends, and the vehicles it keeps busy. Read across a row, compare
// down the arrows. Two halves: a pure layout (testable, no DOM) and a canvas render to PNG shared by
// the PowerPoint slide and the step 6 preview. The render returns null without a DOM, and the slide
// falls back to its caption.
import type { FleetModel } from '@/src/lib/fleetModel'
import { newCanvas, roundRect, toPngBytes } from './canvas'

/** Routes drawn (the busiest, in flow order); the rest are counted in the caption. */
export const MAX_MAP_ROUTES = 8

export interface MapRow { from: string; to: string; thru: number; label: string; vehicles: string }
export interface FlowMapLayout { rows: MapRow[]; more: number }

type Flow = FleetModel['flows'][number]
const stop = (s: string | undefined) => s?.trim() || '—'

/** "Receiving → Storage" — a route as the customer names it. */
export const routeName = (f: Flow): string => `${stop(f.origin)} → ${stop(f.destination)}`

/** One route's share of the fleet: its work (raw), its share of its chassis' charging (null when
 *  there's no work or no chassis group), and both ÷ target utilization. */
export interface FlowShare { raw: number | null; chg: number | null; total: number | null }

/** Each flow's share of the fleet, by flow id — one formula for the route rows and the route table. */
export function flowShares(model: FleetModel): Map<string, FlowShare> {
  const { flows, fleet, settings, derivedByFlowId } = model
  const groupByVeh = new Map(fleet.groups.map(g => [g.vehicleId, g]))
  return new Map(flows.map(flow => {
    const raw = derivedByFlowId.get(flow.id)?.rawVehicles ?? null
    const grp = flow.vehicleId ? groupByVeh.get(flow.vehicleId) : undefined
    const chg = raw != null && grp && grp.groupRaw > 0 ? grp.chargingDelta * (raw / grp.groupRaw) : null
    return [flow.id, { raw, chg, total: raw != null ? (raw + (chg ?? 0)) / settings.targetUtilization : null }]
  }))
}

/** The rows to draw. `vehicles` is each route's share of the fleet, by flow id. */
export function flowMapLayout(flows: FleetModel['flows'], vehicles: Map<string, FlowShare>, max = MAX_MAP_ROUTES): FlowMapLayout {
  const busiest = new Set([...flows].sort((a, b) => (b.thruPerHr || 0) - (a.thruPerHr || 0)).slice(0, max))
  const rows = flows.filter(f => busiest.has(f)).map(f => {
    const thru = Math.round(f.thruPerHr || 0)
    const v = vehicles.get(f.id)?.total
    return {
      from: stop(f.origin), to: stop(f.destination), thru,
      label: `${thru} loads/hr · ${Math.round(f.distanceFt).toLocaleString()} ft`,
      vehicles: v != null ? `${v.toFixed(1)} vehicles` : '',
    }
  })
  return { rows, more: flows.length - rows.length }
}

/** The full slide's rows, and the narrow ones beside the vehicles on the executive summary (no vehicle column;
 *  the arrow says only the loads an hour), so the text stays readable at half the width. */
const FULL = { W: 2600, ROW: 130, PAD: 30, BOX_W: 560, X_TO: 1700 }
const NARROW = { W: 1400, ROW: 108, PAD: 8, BOX_W: 440, X_TO: 940 }
const X_FROM = 20, BOX_H = 84
const INK = '#2B2B2B', LINE = '#3F3F46', GRAY = '#71717a', HAIR = '#D4D4D8', ZEBRA = '#F7F7F8'
const FONT = "'Toyota Type',-apple-system,sans-serif"

/** PNG of the route rows, or null (no DOM, or no routes). */
export function renderFlowMapPng(layout: FlowMapLayout, narrow = false): Uint8Array | null {
  const { W, ROW, PAD, BOX_W, X_TO } = narrow ? NARROW : FULL
  if (layout.rows.length === 0) return null
  const H = PAD * 2 + layout.rows.length * ROW
  const cv = newCanvas(W, H)
  if (!cv) return null
  const { canvas, ctx } = cv
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H)
  const maxThru = Math.max(1, ...layout.rows.map(r => r.thru))
  ctx.textBaseline = 'middle'

  layout.rows.forEach((r, i) => {
    const y = PAD + i * ROW + ROW / 2
    if (i % 2) { ctx.fillStyle = ZEBRA; ctx.fillRect(0, y - ROW / 2, W, ROW) }

    // The two stops.
    for (const [x, name] of [[X_FROM, r.from], [X_TO, r.to]] as const) {
      roundRect(ctx, x, y - BOX_H / 2, BOX_W, BOX_H, 12)
      ctx.fillStyle = '#FFFFFF'; ctx.fill()
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke()
      ctx.fillStyle = INK; ctx.font = `700 34px ${FONT}`; ctx.textAlign = 'center'
      ctx.fillText(fit(ctx, name, BOX_W - 30), x + BOX_W / 2, y + 1)
    }

    // The arrow: weight = loads an hour; its label sits above it.
    const x1 = X_FROM + BOX_W + 24, x2 = X_TO - 24
    const lw = 4 + 20 * (r.thru / maxThru)
    const head = Math.max(26, lw * 1.8)
    ctx.strokeStyle = LINE; ctx.fillStyle = LINE; ctx.lineWidth = lw; ctx.lineCap = 'butt'
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2 - head, y); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - head, y - head * 0.6); ctx.lineTo(x2 - head, y + head * 0.6); ctx.closePath(); ctx.fill()
    ctx.font = `500 30px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = GRAY
    ctx.fillText(narrow ? `${r.thru}/hr` : r.label, (x1 + x2) / 2, y - lw / 2 - 24)

    // The vehicles this route keeps busy.
    if (r.vehicles && !narrow) {
      ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = `700 34px ${FONT}`
      ctx.fillText(r.vehicles, X_TO + BOX_W + 40, y + 1)
    }
  })
  ctx.strokeStyle = HAIR; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(0, H - 1); ctx.lineTo(W, H - 1); ctx.stroke()
  return toPngBytes(canvas)
}

/** Shorten a stop name with an ellipsis to fit the box. */
function fit(ctx: CanvasRenderingContext2D, s: string, max: number): string {
  if (ctx.measureText(s).width <= max) return s
  let t = s
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1)
  return `${t}…`
}
