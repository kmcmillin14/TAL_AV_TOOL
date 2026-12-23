'use client'

import type { Flow, FleetGroup, FleetSummary } from '@/src/calc/types'
import { fleetTotals } from '@/src/calc/fleet'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { VehicleDot } from '@/src/components/step3/VehicleSelect'

/** Above this many vehicles in one type, the blocks become a proportional bar. */
const MAX_BLOCKS = 40

interface Props {
  fleet: FleetSummary
  flows: Flow[]
  vehicleById: Map<string, Vehicle>
}

/** The three stages that add up to a fleet: block style ('' solid · c striped · h dashed) and label. */
const STAGES = [['', 'Base fleet'], ['c', 'Charging'], ['h', 'Buffer & Utilization']] as const
const segments = (...counts: [number, number, number]) =>
  STAGES.map(([cls, label], i) => ({ n: counts[i], cls, label })).filter(s => s.n > 0)
const ofGroup = (g: FleetGroup) => segments(g.baseFleet, g.chargingDelta, g.utilizationDelta)
const pct = (x: number) => `${Math.round(x * 100)}%`

/**
 * Step 3's *Total fleet* card (spec: Fleet Engine — Hero). One block per vehicle, per vehicle type:
 * solid = base fleet, striped = charging, dashed = buffer & utilization. Each row adds up to the
 * type's sold count and the rows to the headline (one type: the row doesn't repeat the headline).
 */
export default function FleetTotal({ fleet, flows, vehicleById }: Props) {
  const total = fleet.totalFleetSold
  const { raw, utilization } = fleetTotals(fleet)
  const maxSold = Math.max(0, ...fleet.groups.map(g => g.fleetSold))
  const asBar = maxSold > MAX_BLOCKS
  const single = fleet.groups.length === 1
  // Only flows with a vehicle are sized (fleetFromFlows skips the rest).
  const sized = flows.filter(f => f.vehicleId)
  const movesPerHr = Math.round(sized.reduce((s, f) => s + (f.thruPerHr || 0), 0))

  return (
    <section className="engine-result engine-result-sticky ft" aria-label="Total fleet" data-tour="fleet">
      {fleet.groups.length === 0 ? (
        <p className="ft-empty">Assign a vehicle to a material flow to size the fleet.</p>
      ) : (<>
        <div className="ft-head">
          <span className="ft-label">Total fleet</span>
          <div className="ft-num">{total}<small>{total === 1 ? 'vehicle' : 'vehicles'}</small></div>
          <p className="ft-input">
            Sized for <b>{movesPerHr} moves/hour</b> on <b>{sized.length} material flow{sized.length === 1 ? '' : 's'}</b>
          </p>
          <details className="ft-math">
            <summary>Show the math</summary>
            <dl>
              <dt>Raw demand</dt><dd>{raw.toFixed(2)}</dd>
              <dt>Rounded up</dt><dd>{fleet.totalBaseFleet}</dd>
              <dt>Utilization</dt><dd>{utilization == null ? '—' : pct(utilization)}</dd>
              <dt>Overhead</dt><dd>×{raw > 0 ? (total / raw).toFixed(2) : '—'}</dd>
            </dl>
          </details>
        </div>

        <div className="ft-rows">
          {fleet.groups.map(g => {
            const v = vehicleById.get(g.vehicleId)
            const name = v?.name ?? g.vehicleId
            return (
              <div key={g.vehicleId} className="ft-row" role="group"
                aria-label={`${name}: ${g.fleetSold} — ${g.baseFleet} base fleet, ${g.chargingDelta} charging, ${g.utilizationDelta} buffer`}>
                <span className="ft-veh"><VehicleDot vehicle={v} size="sm" /><span>{name}</span></span>
                {asBar ? (
                  <span className="ft-bar" aria-hidden="true" style={{ width: `${(g.fleetSold / maxSold) * 100}%` }}>
                    {ofGroup(g).map(({ n, cls }) => <i key={cls} className={`ft-u ${cls}`} style={{ flex: n }} />)}
                  </span>
                ) : (
                  <span className="ft-strip" aria-hidden="true">
                    {ofGroup(g).map(({ n, cls }) => (
                      <span key={cls}>{Array.from({ length: n }, (_, i) => <i key={i} className={`ft-u ${cls}`} />)}</span>
                    ))}
                  </span>
                )}
                {!single && <span className="ft-count">{g.fleetSold}</span>}
              </div>
            )
          })}
          <p className="ft-legend">
            {segments(fleet.totalBaseFleet, fleet.totalChargingDelta, fleet.totalUtilizationDelta).map(({ n, cls, label }) => (
              <span key={cls}>
                <i className={`ft-u ${cls}`} /><b>{cls ? '+' : ''}{n}</b> {label}{cls === 'h' && ` (${pct(fleet.targetUtilization)})`}
              </span>
            ))}
          </p>
        </div>
      </>)}
    </section>
  )
}
