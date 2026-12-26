'use client'

import type { Flow, FleetGroup, FleetSummary } from '@/src/calc/types'
import { flowMissing } from '@/src/calc/flowMetrics'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { VehicleDot } from '@/src/components/step3/VehicleSelect'

/** Above this many vehicles in one type, the blocks become a proportional bar. */
const MAX_BLOCKS = 40

interface Props {
  fleet: FleetSummary
  flows: Flow[]
  vehicleById: Map<string, Vehicle>
}

/** The three stages that add up to a fleet: the block's fill ('' solid · c striped · h grey) and its name. */
export const STAGES = [['', 'Moving loads'], ['c', 'Covering charging'], ['h', 'Room to spare']] as const

const counts = (g: FleetGroup) => [g.baseFleet, g.chargingDelta, g.utilizationDelta]
const NEEDS = { vehicle: 'a vehicle', distance: 'a distance', moves: 'moves per hour' } as const

/** What the caption says while some flows can't be sized yet. */
function waiting(flows: Flow[]): string | null {
  const open = flows.map(flowMissing).filter(m => m.length > 0)
  if (open.length === 0) return null
  if (open.length === 1) return `1 flow is missing ${new Intl.ListFormat('en').format(open[0].map(k => NEEDS[k]))}`
  return `${open.length} flows are missing an answer`
}

/**
 * Sizing's answer (spec: Fleet Engine, *Total fleet*): the count, and one bar per vehicle type with a block per
 * vehicle. Black moves the loads, red stripes cover charging, grey is room to spare; they add up to the count.
 */
export default function FleetTotal({ fleet, flows, vehicleById }: Props) {
  const total = fleet.totalFleetSold
  const wait = waiting(flows)
  // A vehicle whose flows all wait for an answer has nothing to show yet.
  const groups = fleet.groups.filter(g => g.fleetSold > 0)
  const maxSold = Math.max(0, ...groups.map(g => g.fleetSold))
  const single = groups.length === 1
  const name = (g: FleetGroup) => vehicleById.get(g.vehicleId)?.name ?? g.vehicleId
  // Only flows that can be sized count toward the figure beside the total.
  const moves = Math.round(flows.reduce((s, f) => s + (flowMissing(f).length ? 0 : f.thruPerHr), 0))

  return (
    <section className="ft" aria-label="Total fleet" data-tour="fleet">
      {groups.length === 0 ? (
        <p className="ft-empty">{wait ?? 'Add a flow below to size the fleet.'}</p>
      ) : (<>
        <div className="ft-head">
          <p className="ft-num"><b>{total}</b> {total === 1 ? 'vehicle' : 'vehicles'}{wait && ' so far'}</p>
          {wait
            ? <p className="ft-wait">{wait}</p>
            : <p className="ft-for">{single && `${name(groups[0])}, `}{moves} moves/hr</p>}
        </div>
        <div className="ft-rows">
          {groups.map(g => (
            <div key={g.vehicleId} className={`ft-row${single ? ' is-single' : ''}`} role="group"
              aria-label={`${name(g)}: ${g.fleetSold} vehicles. ${counts(g).map((n, i) => `${STAGES[i][1]} ${n}`).join(', ')}`}>
              {!single && <span className="ft-veh"><VehicleDot vehicle={vehicleById.get(g.vehicleId)} size="sm" /><span>{name(g)}</span></span>}
              <span className="ft-track" aria-hidden="true">
                <span className="ft-bar" style={{ width: `${(g.fleetSold / maxSold) * 100}%` }}>
                  {counts(g).flatMap((n, s) => maxSold > MAX_BLOCKS
                    ? (n > 0 ? [<i key={s} className={`ft-u ${STAGES[s][0]}`} style={{ flexGrow: n }} />] : [])
                    : Array.from({ length: n }, (_, i) => <i key={`${s}-${i}`} className={`ft-u ${STAGES[s][0]}`} />))}
                </span>
              </span>
              {!single && <span className="ft-count">{g.fleetSold}</span>}
            </div>
          ))}
          <p className="ft-legend">
            {[fleet.totalBaseFleet, fleet.totalChargingDelta, fleet.totalUtilizationDelta].map((n, i) => (
              <span key={STAGES[i][1]}><i className={`ft-u ${STAGES[i][0]}`} />{STAGES[i][1]} <b>{i > 0 && '+'}{n}</b></span>
            ))}
          </p>
        </div>
      </>)}
    </section>
  )
}
