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
import PresentationReview from '@/src/components/rom/PresentationReview'

export default function ExportPage() {
  const { id } = useParams<{ id: string }>()
  const { project, loading, error } = useFleetData(id)
  const [unitSystem, toggleUnitSystem] = useUnitSystem()

  if (loading || error || !project) return <ProjectLoadState loading={loading} error={error} what="presentation" />

  return (
    <div className="app-shell">
      <PersistentHeader project={headerFromProject(project)} currentStep={6} unitSystem={unitSystem} onUnitToggle={toggleUnitSystem} />
      <div className="workspace">
        <div className="engine-head">
          <span className="eh-eyebrow mono">Step {stepNumber(6)} / {lastStepNumber()}</span>
          <h1 className="eh-title">ROM Presentation</h1>
        </div>

        <PresentationReview project={project} />

        <div className="step-nav">
          <Link href={`/projects/${id}/step5`} className="btn ghost">
            <Icon name="arrowL" size={13} /> Back to Pricing
          </Link>
        </div>
      </div>
    </div>
  )
}
