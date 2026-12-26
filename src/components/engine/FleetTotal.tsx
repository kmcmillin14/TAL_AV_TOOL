'use client'

import type { Flow, FleetGroup, FleetSummary } from '@/src/calc/types'
import { flowMissing, sizedMovesPerHr } from '@/src/calc/flowMetrics'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { VehicleDot } from '@/src/components/step3/VehicleSelect'

/** Above this many vehicles in one type, the blocks become a proportional bar. */
const MAX_BLOCKS = 40

interface Props {
  fleet: FleetSummary
  flows: Flow[]
  vehicleById: Map<string, Vehicle>
}

/** The three stages that add up to a fleet: name, block fill ('' solid · c striped · h grey) and where the figure is. */
export const STAGES = {
  base: { label: 'Moving loads', fill: '', of: (g: FleetGroup) => g.baseFleet, total: (f: FleetSummary) => f.totalBaseFleet },
  charging: { label: 'Covering charging', fill: 'c', of: (g: FleetGroup) => g.chargingDelta, total: (f: FleetSummary) => f.totalChargingDelta },
  spare: { label: 'Room to spare', fill: 'h', of: (g: FleetGroup) => g.utilizationDelta, total: (f: FleetSummary) => f.totalUtilizationDelta },
}
const STAGE_LIST = Object.values(STAGES)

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
  const { groups } = fleet
  const maxSold = Math.max(0, ...groups.map(g => g.fleetSold))
  const single = groups.length === 1
  const name = (g: FleetGroup) => vehicleById.get(g.vehicleId)?.name ?? g.vehicleId

  return (
    <section className="ft" aria-label="Total fleet" data-tour="fleet">
      {groups.length === 0 ? (
        <p className="ft-empty">{wait ?? 'Add a flow below to size the fleet.'}</p>
      ) : (<>
        <div className="ft-head">
          <p className="ft-num"><b>{total}</b> {total === 1 ? 'vehicle' : 'vehicles'}{wait && ' so far'}</p>
          {wait
            ? <p className="ft-wait">{wait}</p>
            : <p className="ft-for">{single && `${name(groups[0])}, `}{Math.round(sizedMovesPerHr(flows))} moves/hr</p>}
        </div>
        <div className="ft-rows">
          {groups.map(g => (
            <div key={g.vehicleId} className={`ft-row${single ? ' is-single' : ''}`} role="group"
              aria-label={`${name(g)}: ${g.fleetSold} vehicles. ${STAGE_LIST.map(s => `${s.label} ${s.of(g)}`).join(', ')}`}>
              {!single && <span className="ft-veh"><VehicleDot vehicle={vehicleById.get(g.vehicleId)} /><span>{name(g)}</span></span>}
              <span className="ft-track" aria-hidden="true">
                <span className="ft-bar" style={{ width: `${(g.fleetSold / maxSold) * 100}%` }}>
                  {STAGE_LIST.flatMap(s => maxSold > MAX_BLOCKS
                    ? (s.of(g) > 0 ? [<i key={s.label} className={`ft-u ${s.fill}`} style={{ flexGrow: s.of(g) }} />] : [])
                    : Array.from({ length: s.of(g) }, (_, i) => <i key={`${s.label}${i}`} className={`ft-u ${s.fill}`} />))}
                </span>
              </span>
              {!single && <span className="ft-count">{g.fleetSold}</span>}
            </div>
          ))}
          <p className="ft-legend">
            {STAGE_LIST.map(s => (
              <span key={s.label}><i className={`ft-u ${s.fill}`} />{s.label} <b>{s.fill && '+'}{s.total(fleet)}</b></span>
            ))}
          </p>
        </div>
      </>)}
    </section>
  )
}
