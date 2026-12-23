// src/lib/pricingContent.ts — loads + Zod-validates the ROM sell-price content files (global assumptions,
// ROM options) once at module load. A malformed edit fails loudly here, naming the offending field,
// instead of silently mis-pricing a ROM downstream. Never import this from the customer questionnaire.
import rawAssumptions from '@/src/content/pricing/global-assumptions.json'
import rawOptions from '@/src/content/pricing/rom-options.json'
import { pricingAssumptionsSchema, romOptionsConfigSchema } from '@/src/lib/validations/pricingSchemas'
import { pointTable } from '@/src/calc/complexityInputs'
import type { TierPointTable } from '@/src/calc/scoreTier'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { loadPricingContent } from './complexityQuestions'
import { QUESTIONS } from './complexityMatrix'

export const PRICING_ASSUMPTIONS = loadPricingContent(rawAssumptions, pricingAssumptionsSchema, 'global-assumptions.json')
export const ROM_OPTIONS = loadPricingContent(rawOptions, romOptionsConfigSchema, 'rom-options.json')

/** What each section scores against: the question list's points, the assumptions file's cut-offs. */
export const SCORING: Record<GateAxis, TierPointTable> = {
  software: { points: pointTable(QUESTIONS.software), thresholds: PRICING_ASSUMPTIONS.softwareScoring.thresholds },
  integration: { points: pointTable(QUESTIONS.integration), thresholds: PRICING_ASSUMPTIONS.integrationScoring.thresholds },
}
