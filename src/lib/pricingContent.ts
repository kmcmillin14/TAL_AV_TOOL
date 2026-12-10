// src/lib/pricingContent.ts — loads + Zod-validates the ROM sell-price content
// files (global assumptions, ROM options, complexity questions) once at module load. A malformed
// edit to either JSON file fails loudly here, naming the offending field,
// instead of silently mis-pricing a ROM downstream.
import type { ZodType } from 'zod'
import rawAssumptions from '@/src/content/pricing/global-assumptions.json'
import rawOptions from '@/src/content/pricing/rom-options.json'
import rawQuestions from '@/src/content/pricing/complexity-questions.json'
import { pricingAssumptionsSchema, romOptionsConfigSchema, complexityQuestionsSchema } from '@/src/lib/validations/pricingSchemas'

function loadPricingContent<T>(raw: unknown, schema: ZodType<T>, filename: string): T {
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

export const PRICING_ASSUMPTIONS = loadPricingContent(rawAssumptions, pricingAssumptionsSchema, 'global-assumptions.json')
export const ROM_OPTIONS = loadPricingContent(rawOptions, romOptionsConfigSchema, 'rom-options.json')
export const COMPLEXITY_QUESTIONS = loadPricingContent(rawQuestions, complexityQuestionsSchema, 'complexity-questions.json')
