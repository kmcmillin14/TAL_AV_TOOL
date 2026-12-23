// The complexity question list, Zod-validated at load. Apart from pricingContent.ts on purpose: the customer
// questionnaire reads these questions, and must not carry the price files with them.
import type { ZodType } from 'zod'
import rawQuestions from '@/src/content/pricing/complexity-questions.json'
import { complexityQuestionsSchema } from '@/src/lib/validations/pricingSchemas'

/** Parse a pricing content file, naming the field when an edit broke it. */
export function loadPricingContent<T>(raw: unknown, schema: ZodType<T>, filename: string): T {
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(
      `pricingContent: ${filename} failed validation: ${parsed.error.issues
        .map(i => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`
    )
  }
  return parsed.data
}

export const COMPLEXITY_QUESTIONS = loadPricingContent(rawQuestions, complexityQuestionsSchema, 'complexity-questions.json')
