'use client'

import SectionRail from '@/src/components/SectionRail'
import { questionnaireProgress, ringProgress } from '@/src/lib/completeness'
import type { MainFields } from '@/src/lib/constants/sections'
import type { PartialProjectFormData, ProjectFormData } from '@/src/lib/validations/schemas'

export interface QSection {
  id: string                 // anchor id (e.g. 'q-sec-01')
  num: string                // '01'
  short: string              // nav label
  tier: string               // tier band label
  fields: readonly (keyof PartialProjectFormData | `pricingAnswers.${string}`)[]  // the fields it asks; the key ones count toward its %
  mainFields?: MainFields    // fill the ring of a section without key questions
}

interface Props {
  sections: readonly QSection[]
  values: Partial<PartialProjectFormData>
}

/** True when a section carries the flagged `submissionType` answer but it's unset.
 *  Drives the nav's red asterisk (export lists it, but never blocks). */
export function isRequiredUnmet(s: QSection, values: Partial<PartialProjectFormData>): boolean {
  return s.fields.includes('submissionType') && !values.submissionType
}

export default function QuestionnaireNav({ sections, values }: Props) {
  const v = values as Partial<ProjectFormData>
  return (
    <SectionRail
      overall={questionnaireProgress(sections.flatMap(s => s.fields), v)}
      items={sections.map(s => ({ ...s, progress: ringProgress(questionnaireProgress(s.fields, v), v, s.mainFields), flagged: isRequiredUnmet(s, values) }))}
    />
  )
}
