'use client'

import Link from 'next/link'
import SectionRail from '@/src/components/SectionRail'
import { FORM_SECTIONS, TIER_LABELS } from '@/src/lib/constants/sections'
import { intakeProgress, ringProgress, sectionProgress } from '@/src/lib/completeness'
import type { ProjectFormData } from '@/src/lib/validations/schemas'
import type { StoredProject } from '@/src/lib/storage'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import { fitSummary } from '@/src/lib/roadStatus'

interface Props {
  values: Partial<ProjectFormData>
  vehicles: Vehicle[]
  /** Links the fit line to this project's library; omitted on an unsaved project. */
  projectId?: string
}

export default function SectionNav({ values, vehicles, projectId }: Props) {
  // The fit check's own counts, so this line can never disagree with the verdicts the library shows.
  const fit = fitSummary(values as StoredProject, vehicles)
  return (
    <SectionRail
      overall={intakeProgress(values)}
      items={FORM_SECTIONS.map(s => ({ ...s, tier: TIER_LABELS[s.tier], progress: ringProgress(sectionProgress(s, values), values, s.mainFields) }))}
    >
      {fit.answered && vehicles.length > 0 && (
        <div className="section-nav-fit">
          {fit.compatible} compatible · {fit.incompatible} incompatible
          {projectId && <Link href={`/projects/${projectId}/step2`} data-tour="see-library">See the library</Link>}
        </div>
      )}
    </SectionRail>
  )
}
