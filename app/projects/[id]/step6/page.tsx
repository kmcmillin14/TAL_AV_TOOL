'use client'

import { lastStepNumber, stepNumber } from '@/src/lib/features'
import { useParams } from 'next/navigation'
import PersistentHeader from '@/src/components/PersistentHeader'
import ProjectLoadState from '@/src/components/ProjectLoadState'
import { headerFromProject } from '@/src/lib/projectHeader'
import { useFleetData } from '@/src/lib/useFleetData'
import { useUnitSystem } from '@/src/lib/uiPrefs'
import { updateProject, type StoredProject } from '@/src/lib/storage'
import PresentationReview from '@/src/components/rom/PresentationReview'

export default function ExportPage() {
  const { id } = useParams<{ id: string }>()
  const { project, setProject, loading, error } = useFleetData(id)
  const [unitSystem, toggleUnitSystem] = useUnitSystem()

  if (loading || error || !project) return <ProjectLoadState loading={loading} error={error} what="presentation" />

  /** One writer for the page: save, then show the saved project. */
  const patch = (p: Partial<StoredProject>) => {
    const next = updateProject(id, p)
    if (next) setProject(next)
  }

  return (
    <div className="app-shell">
      <PersistentHeader project={headerFromProject(project)} currentStep={6} unitSystem={unitSystem} onUnitToggle={toggleUnitSystem} />
      <div className="workspace">
        <div className="engine-head">
          <span className="eh-eyebrow mono">Step {stepNumber(6)} / {lastStepNumber()}</span>
          <h1 className="eh-title">ROM Presentation</h1>
        </div>

        {/* Its bottom bar carries Back to Pricing and the exports — one bar, so the step fits the window. */}
        <PresentationReview project={project} onPatch={patch} backHref={`/projects/${id}/step5`} />

      </div>
    </div>
  )
}
