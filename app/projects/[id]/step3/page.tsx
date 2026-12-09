'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import PersistentHeader from '@/src/components/PersistentHeader'
import ProjectLoadState from '@/src/components/ProjectLoadState'
import { headerFromProject } from '@/src/lib/projectHeader'
import Icon from '@/src/design-system/components/Icon'
import { getProject, updateProject, type StoredProject } from '@/src/lib/storage'
import { fetchVehiclesCached } from '@/src/lib/vehicleCache'
import { useProjectSync } from '@/src/lib/useProjectSync'
import { useUnitSystem } from '@/src/lib/uiPrefs'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { type FleetSettings, type Flow } from '@/src/calc/types'
import { fleetFromFlows, simulatedDelta, simulatedNote } from '@/src/calc/fleet'
import { consecutiveOperatingDays, defaultOperatingDaysPerYear } from '@/src/calc/romAnalytics'
import type { EnginePatch } from '@/src/components/engine/types'
import { VehicleDot } from '@/src/components/step3/VehicleSelect'
import ScrollSpyNav from '@/src/components/ScrollSpyNav'
import ScrollSection from '@/src/components/ScrollSection'
import FlowsTab from '@/src/components/engine/FlowsTab'
import ChargingPipeline from '@/src/components/engine/ChargingPipeline'
import BufferPipeline from '@/src/components/engine/BufferPipeline'
import { pricingGate } from '@/src/lib/romComplexityFromProject'
import { projectFleetSettings } from '@/src/lib/fleetModel'
import { FleetCheckBadge, useFleetChecks } from '@/src/components/FleetCheckBadge'
import { VerificationSection } from '@/src/components/step3/FleetVerification'
import { RomOperations } from '@/src/components/rom/RomView'
import { simulationEnabled } from '@/src/lib/features'

export default function FleetEnginePage() {
  const params = useParams()
  const id = params.id as string

  const [project, setProject] = useState<StoredProject | null>(null)
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [unitSystem, toggleUnitSystem] = useUnitSystem()

  useEffect(() => {
    const proj = getProject(id)
    if (!proj) {
      setError('Project not found.')
      setLoading(false)
      return
    }
    setProject(proj)
    fetchVehiclesCached()
      .then(vehs => { setVehicles(vehs); setLoading(false) })
      .catch(() => { setError('Failed to load vehicle library.'); setLoading(false) })
  }, [id])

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
  const verify = useFleetChecks(project, vehicleById, fleet)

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
  const totalThruPerHr = Math.round(flows.reduce((sum, f) => sum + (f.thruPerHr || 0), 0))

  // The "bogey": ideal raw demand vs the fleet actually provisioned. Effective
  // utilization (raw ÷ sold) and the overhead multiple make the total headroom
  // — charging + utilization + rounding — a visible, defensible number.
  const totalRaw = fleet.groups.reduce((s, g) => s + g.groupRaw, 0)
  const effUtilPct = fleet.totalFleetSold > 0 ? Math.round((totalRaw / fleet.totalFleetSold) * 100) : 0
  const overheadX = totalRaw > 0 ? fleet.totalFleetSold / totalRaw : 0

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
            <span className="eh-eyebrow mono">Step 03 / 06</span>
            <h1 className="eh-title">Fleet Engine</h1>
          </div>
        </div>

        <div className="form-with-nav engine-layout">
          <ScrollSpyNav
            ariaLabel="Fleet Engine sections"
            listLabel="Fleet Build-Up"
            sections={[
              { id: 'engine-raw', num: '01', label: 'Raw Fleet' },
              { id: 'engine-charging', num: '02', label: 'Charging' },
              { id: 'engine-buffer', num: '03', label: 'Utilization' },
              simulationEnabled() ? { id: 'engine-verify', num: '04', label: 'Verification' } : { id: 'engine-ops', num: '04', label: 'Operations' },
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
        <section className="engine-result engine-result-sticky" aria-label="Total fleet">
          {fleet.groups.length > 0 ? (
            <>
              <div className="er-headline">
                <span className="er-eyebrow">Total fleet</span>
                <div className="er-num-row">
                  <span className="er-num mono">{fleet.totalFleetSold}</span>
                  <span className="er-num-unit">vehicles</span>
                  {simulatedNote(fleet) && <span className="er-sim-note">{simulatedNote(fleet)}</span>}
                  {simulationEnabled() && <FleetCheckBadge checks={verify.checks} href="#engine-verify" />}
                </div>
                <div className="er-pipeline" aria-label="Fleet build-up">
                  <div className="ep-seg on">
                    <span className="ep-label">Raw</span>
                    <span className="ep-val mono">{fleet.totalBaseFleet}</span>
                  </div>
                  <span className="ep-op" aria-hidden="true">+</span>
                  <div className="ep-seg on">
                    <span className="ep-label">Charging</span>
                    <span className="ep-val mono">{fleet.totalChargingDelta > 0 ? `+${fleet.totalChargingDelta}` : '0'}</span>
                  </div>
                  <span className="ep-op" aria-hidden="true">×</span>
                  <div className="ep-seg on">
                    <span className="ep-label">Headroom</span>
                    <span className="ep-val mono">+{fleet.totalUtilizationDelta}</span>
                  </div>
                  {simulatedDelta(fleet) > 0 && (
                    <>
                      <span className="ep-op" aria-hidden="true">+</span>
                      <div className="ep-seg on">
                        <span className="ep-label">Simulated</span>
                        <span className="ep-val mono">+{simulatedDelta(fleet)}</span>
                      </div>
                    </>
                  )}
                  <span className="ep-op" aria-hidden="true">=</span>
                  <div className="ep-seg ep-total on">
                    <span className="ep-label">Total</span>
                    <span className="ep-val mono">{fleet.totalFleetSold}</span>
                  </div>
                </div>
                <div className="er-bogey" title="Ideal raw demand vs the fleet provisioned — the overhead is charging + utilization headroom + rounding">
                  <span className="mono">{totalRaw.toFixed(1)}</span> raw
                  <span className="er-bogey-arrow" aria-hidden="true"> → </span>
                  <span className="mono">{fleet.totalFleetSold}</span> sold ·
                  <span className="mono"> {effUtilPct}%</span> utilization ·
                  <span className="mono"> ×{overheadX.toFixed(2)}</span> overhead
                </div>
              </div>
              <div className="er-kpis">
                <div className="er-kpi">
                  <span className="er-kpi-num mono">{flowCount}</span>
                  <span className="er-kpi-lbl">{flowCount === 1 ? 'Material flow' : 'Material flows'}</span>
                </div>
                <div className="er-kpi">
                  <span className="er-kpi-num mono">{totalThruPerHr}</span>
                  <span className="er-kpi-lbl">moves / hour</span>
                </div>
              </div>
              <div className="er-mix">
                <span className="er-eyebrow">Fleet breakdown</span>
                <ul className="er-mix-list">
                  {fleet.groups.map(g => (
                    <li key={g.vehicleId} className="er-mix-row">
                      <span className="er-mix-veh">
                        <VehicleDot vehicle={vehicleById.get(g.vehicleId)} size="sm" />
                        <span className="er-mix-name">{vehicleById.get(g.vehicleId)?.name ?? g.vehicleId}</span>
                      </span>
                      <span className="er-mix-fig">
                        <span className="er-mix-raw mono">{g.groupRaw.toFixed(2)}</span>
                        <span className="er-mix-arrow" aria-hidden="true">→</span>
                        <span className="er-mix-count mono">{g.baseFleet}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <div className="er-empty">Assign a vehicle to a material flow to size the fleet.</div>
          )}
        </section>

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

            {project && !simulationEnabled() && (
              // Simulation switched off (the beta): its Overview — how the fleet operates — lives here.
              <ScrollSection id="engine-ops" num="04" title="Operations" sub="How this fleet works through the day: the operation map, utilization, battery and redundancy.">
                <RomOperations project={project} vehicleById={vehicleById} />
              </ScrollSection>
            )}

            {project && simulationEnabled() && (
              <ScrollSection
                id="engine-verify"
                num="04"
                title="Verification"
                sub="Simulation — does this fleet keep up with the stations’ calls on the site layout?"
              >
                <VerificationSection project={project} vehicleById={vehicleById} checks={verify.checks} inputsKey={verify.key} />
              </ScrollSection>
            )}
          </div>
        </div>

        <div className="step-nav">
          <Link href={`/projects/${id}/step2`} className="btn ghost">
            <Icon name="arrowL" size={13} /> Back to Vehicles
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
            <Link href={`/projects/${id}/${simulationEnabled() ? 'step4' : 'step5'}`} className="btn primary">
              Continue to {simulationEnabled() ? 'Simulation' : 'Pricing'} <Icon name="arrowR" size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
