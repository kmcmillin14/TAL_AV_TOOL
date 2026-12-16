'use client'

import { useProjectState, useVehicleLibrary } from '@/src/lib/useProjectState'
import { useMemo } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import PersistentHeader from '@/src/components/PersistentHeader'
import ProjectLoadState from '@/src/components/ProjectLoadState'
import { headerFromProject } from '@/src/lib/projectHeader'
import Icon from '@/src/design-system/components/Icon'
import { updateProject } from '@/src/lib/storage'
import { useProjectSync } from '@/src/lib/useProjectSync'
import { useUnitSystem } from '@/src/lib/uiPrefs'
import { type FleetSettings, type Flow } from '@/src/calc/types'
import { fleetFromFlows } from '@/src/calc/fleet'
import { defaultOperatingDaysPerYear } from '@/src/calc/romAnalytics'
import type { EnginePatch } from '@/src/components/engine/types'
import FleetTotal from '@/src/components/engine/FleetTotal'
import ScrollSpyNav from '@/src/components/ScrollSpyNav'
import ScrollSection from '@/src/components/ScrollSection'
import FlowsTab from '@/src/components/engine/FlowsTab'
import ChargingPipeline from '@/src/components/engine/ChargingPipeline'
import BufferPipeline from '@/src/components/engine/BufferPipeline'
import { pricingGate } from '@/src/lib/romComplexityFromProject'
import { projectFleetSettings } from '@/src/lib/fleetModel'
import { RomOperations } from '@/src/components/rom/RomView'
import { lastStepNumber } from '@/src/lib/features'
import { roadStatus } from '@/src/lib/roadStatus'

export default function FleetEnginePage() {
  const params = useParams()
  const id = params.id as string

  const { project, setProject, loaded } = useProjectState(id)
  const library = useVehicleLibrary()
  const vehicles = library.vehicles
  const loading = !loaded || (!!project && library.loading)
  const error = loaded && !project ? 'Project not found.' : library.error
  const [unitSystem, toggleUnitSystem] = useUnitSystem()


  // Same-tab mutations (header Undo/Cmd+Z, meta edits), other tabs and focus return.
  useProjectSync(id, setProject)

  const vehicleById = useMemo(() => new Map(vehicles.map(v => [v.id, v])), [vehicles])

  const flows: Flow[] = useMemo(() => project?.flows ?? [], [project])
  const flowGroups: string[] = useMemo(() => project?.flowGroups ?? [], [project])
  const flowGroupColors: Record<string, string> = useMemo(() => project?.flowGroupColors ?? {}, [project])

  const settings: FleetSettings = useMemo(() => projectFleetSettings(project ?? {}), [project])
  const { derivedByFlowId, fleet } = useMemo(() => fleetFromFlows(flows, vehicleById, settings), [flows, vehicleById, settings])

  // Whether Step 4 will actually be able to price this project.
  const gate = useMemo(() => (project ? pricingGate(project) : null), [project])

  // The fit check on what Sizing uses (spec: Fleet Engine, *Fit note*) — read, never swapped.
  const road = useMemo(() => (project ? roadStatus(project, vehicles) : null), [project, vehicles])

  const persistPatch = (patch: EnginePatch) => {
    if (!project) return
    const updated = updateProject(project.id, patch)
    if (updated) setProject(updated)
  }

  if (loading || error || !project) return <ProjectLoadState loading={loading} error={error} what="fleet engine" />

  const headerData = headerFromProject(project)

  const groupByVehicle = new Map(fleet.groups.map(g => [g.vehicleId, g]))
  // Hero KPIs — the inputs that drive the fleet: how many flows, total demand.
  const flowCount = flows.length
  const totalThruPerHr = flows.reduce((sum, f) => sum + (f.thruPerHr || 0), 0)


  return (
    <div className="app-shell">
      <PersistentHeader
        project={headerData}
        currentStep={3}
        unitSystem={unitSystem}
        onUnitToggle={toggleUnitSystem}
      />

      <div className="workspace">
        <div className="engine-head">
          <div className="eh-text">
            <span className="eh-eyebrow mono">Step 03 / {lastStepNumber()}</span>
            <h1 className="eh-title">Fleet Engine</h1>
          </div>
        </div>

        {/* One note, however many flows: the first named, the rest one click away. */}
        {road && road.misfits.length > 0 && (
          <div className="road-note bad" role="status">
            {road.misfits.length === 1
              ? <span><b>{road.misfits[0].vehicleName}</b>, used on <b>{road.misfits[0].route}</b>, fails {road.misfits[0].gate} at this site. Change its vehicle below.</span>
              : <details>
                  <summary>{road.misfits.length} flows use a vehicle that doesn’t fit this site. Change their vehicles below.</summary>
                  <ul>{road.misfits.map(m => <li key={m.flowId}><b>{m.route}</b> — {m.vehicleName} fails {m.gate}</li>)}</ul>
                </details>}
            <Link href={`/projects/${id}/step2`}>See the fit in the library</Link>
          </div>
        )}
        {road && !road.answered && flows.some(f => f.vehicleId) && (
          <div className="road-note">
            <span>Vehicles were chosen without a site fit check.</span>
            <Link href={`/projects/${id}/step1`}>Run vehicle qualification</Link>
          </div>
        )}

        <div className="form-with-nav engine-layout">
          <ScrollSpyNav
            ariaLabel="Fleet Engine sections"
            listLabel="Fleet Build-Up"
            sections={[
              { id: 'engine-raw', num: '01', label: 'Raw Fleet' },
              { id: 'engine-charging', num: '02', label: 'Charging' },
              { id: 'engine-buffer', num: '03', label: 'Utilization' },
              { id: 'engine-ops', num: '04', label: 'Operations' },
            ]}
            topSlot={
              <div className="section-nav-progress">
                <div className="section-nav-progress-pct">{fleet.groups.length > 0 ? fleet.totalFleetSold : '—'}</div>
                <div className="section-nav-progress-stat">
                  {fleet.groups.length > 0 ? `vehicle${fleet.totalFleetSold === 1 ? '' : 's'} total` : 'assign vehicles to size'}
                </div>
              </div>
            }
          />

          <div className="form-stack">
        <FleetTotal fleet={fleet} vehicleById={vehicleById} flowCount={flowCount} movesPerHr={totalThruPerHr} />

            <ScrollSection
              id="engine-raw"
              num="01"
              title="Raw Fleet"
              sub="Engineering — material flows → cycle time → raw demand, no multipliers"
            >
              <FlowsTab
                flows={flows}
                flowGroups={flowGroups}
                flowGroupColors={flowGroupColors}
                vehicles={vehicles}
                derivedByFlowId={derivedByFlowId}
                unitSystem={unitSystem}
                onPatch={persistPatch}
              />
            </ScrollSection>

            <ScrollSection
              id="engine-charging"
              num="02"
              title="Charging"
              sub="Physics — battery runtime adds vehicles when charging steals operating time"
            >
              <ChargingPipeline
                flows={flows}
                vehicleById={vehicleById}
                groupByVehicle={groupByVehicle}
                dailyOpHr={settings.dailyOpHr}
                shiftsPerDay={project.shiftsPerDay ?? 1}
                hoursPerShift={project.hoursPerShift ?? 8}
                daysPerWeek={Math.round(defaultOperatingDaysPerYear(project.operatingDaysPattern, project.operatingDaysCustom) / 52)}
                onPatch={persistPatch}
              />
            </ScrollSection>

            <ScrollSection
              id="engine-buffer"
              num="03"
              title="Target Utilization"
              sub="Policy — size to a target utilization (80% standard) for demand & maintenance headroom"
            >
              <BufferPipeline
                flows={flows}
                vehicleById={vehicleById}
                groupByVehicle={groupByVehicle}
                targetUtilization={settings.targetUtilization}
                onPatch={persistPatch}
              />
            </ScrollSection>

            {project && (
              <ScrollSection id="engine-ops" num="04" title="Operations" sub="How this fleet works through the day: the operation map, utilization, battery and redundancy.">
                <RomOperations project={project} vehicleById={vehicleById} />
              </ScrollSection>
            )}
          </div>
        </div>

        <div className="step-nav">
          <Link href={`/projects/${id}/step2`} className="btn ghost">
            <Icon name="arrowL" size={13} /> Back to Vehicle library
          </Link>
          <div className="row">
            {/* Told here, before the click — arriving on a step that prices
                nothing is a worse way to learn the intake is short. */}
            {gate?.blocked && (
              // Count only. Spelling out six field names here wrapped to four
              // lines and shouted over the CTA; Step 4's banner already carries
              // the list, so this just has to say "there is something to fix".
              <span
                className="hint step-nav-warn"
                title={`Won't price until these are answered on Step 1: ${gate?.missingAll.join(', ')}`}
              >
                <Icon name="warn" size={13} />
                {gate.missingAll.length} answer{gate.missingAll.length === 1 ? '' : 's'} missing to price
              </span>
            )}
            <span className="hint">
              {fleet.groups.length === 0
                ? 'Assign a vehicle to a material flow to size the fleet'
                : `${fleet.totalFleetSold} ${fleet.totalFleetSold === 1 ? 'vehicle' : 'vehicles'} total`}
            </span>
            <Link href={`/projects/${id}/step5`} className="btn primary">
              Continue to Pricing <Icon name="arrowR" size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
