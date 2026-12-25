'use client'

// The former Dashboard's two halves (owner, 2026-11-18): the money behind the ROI slides on 06 Presentation, and how
// the fleet operates in Sizing's Operations section. One fleet model per page — so the two steps and the exports can
// never disagree.

import { useMemo } from 'react'
import { effDailyOpHr } from '@/src/calc/romAnalytics'
import { ASSUMED_HOURS, ASSUMED_SHIFTS, computeFleetModel } from '@/src/lib/fleetModel'
import type { StoredProject } from '@/src/lib/storage'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { FinanceBento, OperationsBento } from './RomTiles'
import RomKpis from './RomKpis'

function useRomModel(project: StoredProject, vehicleById: Map<string, Vehicle>) {
  const vehicles = useMemo(() => [...vehicleById.values()], [vehicleById])
  const model = useMemo(() => computeFleetModel(project, vehicles), [project, vehicles])
  const names = useMemo(() => Object.fromEntries([...vehicleById].map(([vid, v]) => [vid, v.name])), [vehicleById])
  return { model, names, serviceLifeYears: project.serviceLifeYears ?? 10 }
}

const Empty = ({ what }: { what: string }) => <p className="rom-empty">Assign a vehicle to a flow in Sizing to see {what}.</p>

/** The financial detail behind the Financials and ROI slides on 06 Presentation (moved from Pricing,
 *  owner 2026-12-10): the KPI row, the ROM pricing table and the CAPEX chart. Nothing while the quote is
 *  withheld — the slide already says why. */
export function RomFinanceDetail({ project, vehicleById }: { project: StoredProject; vehicleById: Map<string, Vehicle> }) {
  const { model, names, serviceLifeYears } = useRomModel(project, vehicleById)
  if (model.fleet.groups.length === 0) return <Empty what="the return on investment" />
  if (model.gate.blocked) return <p className="rom-empty">Payback, net benefit and cost of ownership follow once the quote is priced.</p>
  return (
    <div className="rom-view">
      <RomKpis fleet={model.fleet} rom={model.rom} flows={model.flows} settings={model.settings} costs={model.costs} serviceLifeYears={serviceLifeYears} names={names} view="finance" />
      <FinanceBento rom={model.rom} vehicleById={vehicleById} serviceLifeYears={serviceLifeYears} />
    </div>
  )
}

/** Sizing's Operations section: the fleet, its gauges and how it works all day, from the static model. */
export function RomOperations({ project, vehicleById }: { project: StoredProject; vehicleById: Map<string, Vehicle> }) {
  const { model, names, serviceLifeYears } = useRomModel(project, vehicleById)
  const opHr = useMemo(() => effDailyOpHr({
    shiftsPerDay: project.shiftsPerDay ?? ASSUMED_SHIFTS,
    hoursPerShift: project.hoursPerShift ?? ASSUMED_HOURS,
    breaksPerShift: project.breaksPerShift ?? 0,
    breakDurationMin: project.breakDurationMin ?? 0,
  }), [project.shiftsPerDay, project.hoursPerShift, project.breaksPerShift, project.breakDurationMin])
  if (model.fleet.groups.length === 0) return <Empty what="how the fleet operates" />
  return (
    <div className="rom-view">
      <RomKpis fleet={model.fleet} rom={model.rom} flows={model.flows} settings={model.settings} costs={model.costs} serviceLifeYears={serviceLifeYears} names={names} view="operations" />
      <OperationsBento project={project} flows={model.flows} derivedByFlowId={model.derivedByFlowId} fleet={model.fleet} vehicleById={vehicleById} effDailyOpHr={opHr} />
    </div>
  )
}
