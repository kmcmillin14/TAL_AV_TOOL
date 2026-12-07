'use client'

// The run's flows, live (owner, 2026-12-07): each flow's colour (its loads on the map), its moves over
// the last simulated hour against its rate, and a tap to highlight it — its route drawn, other work dimmed.

import { flowPerHour, type SimState } from '@/src/calc/sim/engine'

export function FlowList({ S, colors, hi, onHi }: {
  S: SimState; colors: Record<string, string>; hi: string | null; onHi: (id: string | null) => void
}) {
  const name = (i: number) => S.G.points[i]?.name ?? '—'

  return (
    <div className="sim-flows">
      <div className="sim-flows-head">
        <span>Flows</span>
        <span className="num">moves / h{S.t < 3600 ? ' · warming' : ''}</span>
      </div>
      <ul>
        {S.flows.map(F => {
          const id = F.f.id
          const perHr = flowPerHour(S, F)
          const on = hi === id
          return (
            <li key={id}>
              <button type="button" className={`sim-flow${on ? ' is-on' : ''}${hi && !on ? ' is-off' : ''}`}
                aria-pressed={on} onClick={() => onHi(on ? null : id)} title={on ? 'Show all flows' : 'Highlight this flow'}>
                <i style={{ background: colors[id] }} />
                <span className="nm">{name(F.from)} → {name(F.to)}</span>
                <span className="num">{perHr == null ? '—' : perHr.toFixed(0)}<em> / {F.rate.toFixed(0)}</em></span>
                <span className="bar" aria-hidden><b style={{ width: `${Math.min(100, ((perHr ?? 0) / Math.max(F.rate, 1e-9)) * 100)}%`, background: colors[id] }} /></span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
