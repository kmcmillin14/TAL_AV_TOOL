'use client'

import type { FleetSummary } from '@/src/calc/types'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { VehicleDot } from '@/src/components/step3/VehicleSelect'

/** Above this many vehicles in one type, the blocks become a proportional bar. */
const MAX_BLOCKS = 40

interface Props {
  fleet: FleetSummary
  vehicleById: Map<string, Vehicle>
  flowCount: number
  movesPerHr: number
}

const blocks = (n: number, cls: string) => Array.from({ length: n }, (_, i) => <i key={i} className={`ft-u ${cls}`} />)

/**
 * Step 3's *Total fleet* card (spec: Fleet Engine — Hero). One block per vehicle, per vehicle type:
 * solid = base fleet, striped = charging, dashed = buffer & utilization.
 * The three add up to each type's sold count, and the rows to the headline.
 */
export default function FleetTotal({ fleet, vehicleById, flowCount, movesPerHr }: Props) {
  if (fleet.groups.length === 0) {
    return (
      <section className="engine-result engine-result-sticky" aria-label="Total fleet">
        <div className="er-empty">Assign a vehicle to a material flow to size the fleet.</div>
      </section>
    )
  }

  const total = fleet.totalFleetSold
  const raw = fleet.groups.reduce((s, g) => s + g.groupRaw, 0)
  const maxSold = Math.max(...fleet.groups.map(g => g.fleetSold))
  const asBar = maxSold > MAX_BLOCKS
  // One vehicle type: its count is the headline, so the row doesn't repeat it.
  const single = fleet.groups.length === 1
  const utilPct = Math.round(fleet.targetUtilization * 100)

  return (
    <section className="engine-result engine-result-sticky ft" aria-label="Total fleet">
      <div className="ft-head">
        <span className="ft-label">Total fleet</span>
        <div className="ft-num">{total}<small>{total === 1 ? 'vehicle' : 'vehicles'}</small></div>
        <p className="ft-input">
          Sized for <b>{Math.round(movesPerHr)} moves/hour</b> on <b>{flowCount} material flow{flowCount === 1 ? '' : 's'}</b>
        </p>
        <details className="ft-math">
          <summary>Show the math</summary>
          <dl>
            <dt>Raw demand</dt><dd>{raw.toFixed(2)}</dd>
            <dt>Rounded up</dt><dd>{fleet.totalBaseFleet}</dd>
            <dt>Raw ÷ sold</dt><dd>{total > 0 ? Math.round((raw / total) * 100) : 0}%</dd>
            <dt>Overhead</dt><dd>×{raw > 0 ? (total / raw).toFixed(2) : '—'}</dd>
          </dl>
        </details>
      </div>

      <div className={`ft-rows${single ? ' ft-single' : ''}`}>
        {fleet.groups.map(g => {
          const v = vehicleById.get(g.vehicleId)
          const name = v?.name ?? g.vehicleId
          return (
            <div key={g.vehicleId} className="ft-row"
              aria-label={`${name}: ${g.fleetSold} — ${g.baseFleet} base fleet, ${g.chargingDelta} charging, ${g.utilizationDelta} buffer`}>
              <span className="ft-veh"><VehicleDot vehicle={v} size="sm" /><span>{name}</span></span>
              {asBar ? (
                <span className="ft-bar" aria-hidden="true" style={{ width: `${(g.fleetSold / maxSold) * 100}%` }}>
                  <i className="ft-u" style={{ flex: g.baseFleet }} />
                  {g.chargingDelta > 0 && <i className="ft-u c" style={{ flex: g.chargingDelta }} />}
                  {g.utilizationDelta > 0 && <i className="ft-u h" style={{ flex: g.utilizationDelta }} />}
                </span>
              ) : (
                <span className="ft-strip" aria-hidden="true">
                  <span>{blocks(g.baseFleet, '')}</span>
                  {g.chargingDelta > 0 && <span>{blocks(g.chargingDelta, 'c')}</span>}
                  {g.utilizationDelta > 0 && <span>{blocks(g.utilizationDelta, 'h')}</span>}
                </span>
              )}
              {!single && <span className="ft-count">{g.fleetSold}</span>}
            </div>
          )
        })}
        <p className="ft-legend">
          <span><i className="ft-u" /><b>{fleet.totalBaseFleet}</b> Base fleet</span>
          {fleet.totalChargingDelta > 0 && <span><i className="ft-u c" /><b>+{fleet.totalChargingDelta}</b> Charging</span>}
          {fleet.totalUtilizationDelta > 0 && <span><i className="ft-u h" /><b>+{fleet.totalUtilizationDelta}</b> Buffer &amp; Utilization ({utilPct}%)</span>}
        </p>
      </div>
    </section>
  )
}
