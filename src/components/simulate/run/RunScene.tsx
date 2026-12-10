'use client'

// What moves on the map in Run mode (proof-of-concept drawing), in feet:
//   wait heat — soft red halos where vehicles stood waiting
//   vehicles  — the true-scale footprint (overall length incl. forks × width), the load in its flow's
//               colour, a state dot, and "#n · SOC %" (labels on); a ring on the followed vehicle
//   flow      — the highlighted flow's route; vehicles on other work dim
//   gridlock  — a pulsing red ring where the run stopped

import { useMemo } from 'react'
import { flowPath, jobLegs, type SimState } from '@/src/calc/sim/engine'

type VehicleState = 'travel' | 'handle' | 'wait' | 'charge' | 'idle'
/** The vehicle states, in legend order — the one list for the map, its legend and the time split. */
export const STATES: [VehicleState, string][] = [['travel', 'Travelling'], ['handle', 'Pick / drop'], ['wait', 'Waiting'], ['charge', 'Charging'], ['idle', 'Idle']]

type V = SimState['veh'][number]
export function vehicleState(v: V): VehicleState {
  if (v.mode === 'pick' || v.mode === 'drop') return 'handle'
  if (v.mode === 'charging' || v.mode === 'toCharge') return 'charge'
  if (v.mode === 'toPick' || v.mode === 'toDrop') return v.moved > 0 ? 'travel' : 'wait'
  return 'idle'
}

/** Two-way aisles: a moving vehicle keeps to the right-hand side, eased so it does not jump. */
const LANE_OFFSET_FT = 2.6

/** Display-only easing per vehicle (heading and lane offset), kept out of the engine's state — one
 *  store per run, so a restart starts from the new run's headings. Advanced as each frame draws. */
const easing = new WeakMap<SimState, Map<number, { off: number; h: number }>>()
function easeOf(S: SimState) {
  let m = easing.get(S)
  if (!m) easing.set(S, m = new Map())
  return m
}

/** `colors`: flow id → its colour (the load); `hi`: the highlighted flow, if any. */
export function RunScene({ S, follow, labels, px, colors, hi }: {
  S: SimState; follow: number; labels: boolean; px: number; colors: Record<string, string>; hi: string | null
}) {
  const ease = easeOf(S)
  const pts = S.G.points
  // Heat changes slowly: rebuild the halos once per simulated minute, not every frame.
  const minute = Math.floor(S.t / 60)
  const halos = useMemo(() => {
    let max = 0
    for (const h of S.heat) max = Math.max(max, h)
    if (max <= 30) return []
    const out: { i: number; k: number }[] = []
    S.heat.forEach((h, i) => { if (h >= max * 0.08) out.push({ i, k: h / max }) })
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [S, minute])
  const gl = S.gridlock && pts.find(p => p.id === S.gridlock!.nodeId)
  // The highlighted flow's route, built once per pick (not per frame).
  const hiPath = useMemo(() => {
    const F = hi ? S.flows.find(f => f.f.id === hi) : undefined
    return F ? flowPath(S, F).map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('') : ''
  }, [S, hi])
  return (
    <g className="sim-scene">
      <defs>
        <radialGradient id="sim-heat"><stop offset="0" stopColor="var(--bad)" stopOpacity="0.55" /><stop offset="1" stopColor="var(--bad)" stopOpacity="0" /></radialGradient>
      </defs>
      {follow >= 0 && S.veh[follow] && <JobLegs S={S} v={S.veh[follow]} px={px} />}
      {hiPath && <path d={hiPath} className="sim-flow-route" style={{ stroke: colors[hi!] }} vectorEffect="non-scaling-stroke" />}
      {halos.map(({ i, k }) => <circle key={i} cx={pts[i].x} cy={pts[i].y} r={14 * (0.4 + k)} fill="url(#sim-heat)" opacity={0.25 + 0.75 * k} />)}
      {S.veh.map(v => {
        const e = ease.get(v.i) ?? { off: 0, h: v.h }
        const moving = (v.mode === 'toPick' || v.mode === 'toDrop' || v.mode === 'toHome' || v.mode === 'toCharge') && !v.atNode
        e.off += ((moving ? LANE_OFFSET_FT : 0) - e.off) * 0.2
        e.h += Math.atan2(Math.sin(v.h - e.h), Math.cos(v.h - e.h)) * 0.35
        ease.set(v.i, e)
        const L = v.prof.lengthFt, W = v.prof.vehicle.calc.widthFt, sprite = v.prof.vehicle.display.topImage
        const x = v.x - Math.sin(e.h) * e.off, y = v.y + Math.cos(e.h) * e.off
        const deg = (e.h * 180) / Math.PI
        // The pallet is drawn only from the Step 1 load size — no size is made up for the picture.
        const pay = v.loaded && v.payload && v.payload.length > 0 && v.payload.width > 0 ? v.payload : null
        const fid = v.job?.F.f.id, tint = fid ? colors[fid] : undefined
        const dim = hi != null && fid !== hi && follow !== v.i
        return (
          <g key={v.i} className={`sim-veh st-${vehicleState(v)}${follow === v.i ? ' is-followed' : ''}${dim ? ' is-dim' : ''}`}>
            <g transform={`translate(${x} ${y}) rotate(${deg})`}>
              {follow === v.i && <ellipse rx={L * 0.65} ry={W * 0.9} className="sim-veh-follow" />}
              {sprite
                // The vehicle's own top-down artwork (JSON `display.topImage`), at true length × width.
                ? <image href={sprite} x={-L / 2} y={-W / 2} width={L} height={W} preserveAspectRatio="none" className="sim-veh-sprite" />
                : <>
                    <rect x={-L / 2} y={-W / 2} width={L} height={W} rx={Math.min(0.6, W / 6)} className="sim-veh-body" />
                    {/* forks / load end at the rear */}
                    <path d={`M${-L / 2} ${-W * 0.28}H${-L / 2 + L * 0.38}M${-L / 2} ${W * 0.28}H${-L / 2 + L * 0.38}`} className="sim-veh-forks" />
                  </>}
              {pay && <rect x={-L / 2 - 0.1} y={-pay.width / 2} width={pay.length} height={pay.width} className="sim-veh-pallet" style={tint ? { fill: tint } : undefined} />}
              {/* Loaded with no Step 1 load size: the flow's colour as an outline, no pallet made up. */}
              {v.loaded && !pay && tint && <rect x={-L / 2} y={-W / 2} width={L} height={W} rx={Math.min(0.6, W / 6)} className="sim-veh-tint" style={{ stroke: tint }} />}
              <circle cx={L * 0.22} cy={0} r={Math.max(0.45, W * 0.16)} className="sim-veh-dot" />
            </g>
            {labels && <g transform={`translate(${x} ${y + W / 2}) scale(${px})`}><text y={14} className="sim-veh-label">{v.id} · {Math.round(v.soc)}%{v.loaded && !pay ? ' · loaded' : ''}</text></g>}
          </g>
        )
      })}
      {gl && <g transform={`translate(${gl.x} ${gl.y}) scale(${px})`}><circle r={16} className="sim-gridlock"><animate attributeName="r" values="16;22;16;10;16" dur="1.26s" repeatCount="indefinite" /></circle></g>}
    </g>
  )
}

/** The followed vehicle's job (acceptance 15): dashed empty leg to the pick, solid loaded leg to the
 *  drop, rings on both ends. */
function JobLegs({ S, v, px }: { S: SimState; v: SimState['veh'][number]; px: number }) {
  const { empty, loaded } = jobLegs(S, v)
  const d = (pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('')
  const pick = v.job && S.G.points[v.job.F.from], drop = v.job && S.G.points[v.job.F.to]
  return (
    <g className="sim-legs">
      {empty.length > 1 && <path d={d(empty)} className="sim-leg-empty" vectorEffect="non-scaling-stroke" />}
      {loaded.length > 1 && <path d={d(loaded)} className="sim-leg-loaded" vectorEffect="non-scaling-stroke" />}
      {pick && v.mode !== 'toDrop' && <circle cx={pick.x} cy={pick.y} r={11 * px} className="sim-leg-end pick" />}
      {drop && <circle cx={drop.x} cy={drop.y} r={11 * px} className="sim-leg-end drop" />}
    </g>
  )
}
