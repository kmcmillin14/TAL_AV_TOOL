'use client'

import SectionRail from '@/src/components/SectionRail'
import { questionnaireProgress } from '@/src/lib/completeness'
import type { PartialProjectFormData, ProjectFormData } from '@/src/lib/validations/schemas'

export interface QSection {
  id: string                 // anchor id (e.g. 'q-sec-01')
  num: string                // '01'
  short: string              // nav label
  tier: string               // tier band label
  fields: readonly (keyof PartialProjectFormData | `pricingAnswers.${string}`)[]  // the fields it asks; the key ones count toward its %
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
      items={sections.map(({ fields, ...s }) => ({ ...s, progress: questionnaireProgress(fields, v), flagged: isRequiredUnmet({ ...s, fields }, values) }))}
    />
  )
}
