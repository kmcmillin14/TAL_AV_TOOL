'use client'

import { lastStepNumber, stepNumber } from '@/src/lib/features'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import PersistentHeader from '@/src/components/PersistentHeader'
import ProjectLoadState from '@/src/components/ProjectLoadState'
import { headerFromProject } from '@/src/lib/projectHeader'
import Icon from '@/src/design-system/components/Icon'
import { useFleetData } from '@/src/lib/useFleetData'
import { useUnitSystem } from '@/src/lib/uiPrefs'
import ExportMenu from '@/src/components/ExportMenu'
import RomFleetSellPrice from '@/src/components/rom/RomFleetSellPrice'
import { updateProject, type StoredProject } from '@/src/lib/storage'
import { withSource } from '@/src/lib/answerSources'

export default function RomConfigurationPage() {
  const params = useParams()
  const id = params.id as string
  const { project, setProject, vehicleById, fleet, loading, error } = useFleetData(id)
  const [unitSystem, toggleUnitSystem] = useUnitSystem()

  if (loading || error || !project) return <ProjectLoadState loading={loading} error={error} what="pricing" />
  /** One writer for the page: save, then show the saved project. Answers given here are marked
   *  *Answered here* (answerSources). */
  const patch = (p: Partial<StoredProject>) => {
    const next = updateProject(id, withSource(project, p, 'pricing'))
    if (next) setProject(next)
  }

  return (
    <div className="app-shell">
      <PersistentHeader
        project={headerFromProject(project)}
        currentStep={5}
        unitSystem={unitSystem}
        onUnitToggle={toggleUnitSystem}
      />

      <div className="workspace">
        <div className="engine-head">
          <span className="eh-eyebrow mono">Step {stepNumber(5)} / {lastStepNumber()}</span>
          <h1 className="eh-title">ROM Pricing</h1>
        </div>

        <RomFleetSellPrice project={project} fleet={fleet} vehicleById={vehicleById} onPatch={patch} />

        <div className="step-nav">
          <Link href={`/projects/${id}/step3`} className="btn ghost">
            <Icon name="arrowL" size={13} /> Back to Sizing
          </Link>
          <div className="row">
            <span className="hint">
              {fleet.groups.length === 0
                ? 'Assign a vehicle in Sizing to price this project'
                : `${fleet.groups.length} vehicle ${fleet.groups.length === 1 ? 'type' : 'types'} configured`}
            </span>
            <ExportMenu project={project} className="btn ghost" />
            <Link href={`/projects/${id}/step6`} className="btn primary">
              Continue to Presentation <Icon name="arrowR" size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
