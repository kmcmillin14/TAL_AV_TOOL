// src/lib/validations/pricingSchemas.ts — Zod schemas for the ROM sell-price
// engine's content files and vehicle delta. Loaded/validated at read time so a
// malformed JSON edit fails loudly (named field) instead of silently mis-pricing.
import { z } from 'zod'

const tierPointTableSchema = z.object({
  _note: z.string().optional(),
  /** Derived from complexity-questions.json at load (src/lib/complexityMatrix.ts) — the content file
   *  carries only the cut-offs. Optional so a test can pass a bare table. */
  points: z.record(z.string(), z.number()).default({}),
  thresholds: z
    .object({ tier2: z.number(), tier3: z.number(), review: z.number().optional() })
    .refine(t => t.tier2 < t.tier3, { message: 'thresholds.tier2 must be < thresholds.tier3' })
    .refine(t => t.review == null || t.review > t.tier3, { message: 'thresholds.review must be > thresholds.tier3' }),
})

function strictlyIncreasingTierMap(label: string) {
  return z
    .object({ '1': z.number(), '2': z.number(), '3': z.number() })
    .refine(m => m['1'] < m['2'] && m['2'] < m['3'], {
      message: `${label} must be strictly increasing across tiers 1 < 2 < 3`,
    })
}

export const pricingAssumptionsSchema = z.object({
  schemaVersion: z.number().int().positive(),
  currency: z.string(),
  _placeholderWarning: z.string().optional(),
  integrationMultipliers: strictlyIncreasingTierMap('integrationMultipliers'),
  softwareMultipliers: strictlyIncreasingTierMap('softwareMultipliers'),
  integrationScoring: tierPointTableSchema,
  softwareScoring: tierPointTableSchema,
  _romBandNote: z.string().optional(),
  romBand: z
    .object({ low: z.number(), high: z.number() })
    .refine(b => b.low < 0 && b.high > 0, {
      message: 'romBand.low must be < 0 and romBand.high must be > 0',
    }),
  _unknownInputPenaltyNote: z.string().optional(),
  /** How much each unanswered pricing input widens the HIGH side of the ROM
   *  band. Asymmetric by design — an unknown can only mean MORE complexity
   *  than the zero-points default already assumed, so the low side never
   *  moves. `maxHighPct` caps the widening so a blank project doesn't quote
   *  an absurd ceiling; it's an absolute high-side value, not an addition. */
  unknownInputPenalty: z
    .object({ highPctPerUnknown: z.number().min(0), maxHighPct: z.number().positive() })
    .refine(p => p.maxHighPct > 0, { message: 'unknownInputPenalty.maxHighPct must be > 0' }),
  rounding: z.number().positive(),
  cutsheetRepresentativeQty: z.array(z.number().int().positive()).min(1),
})
export type PricingAssumptions = z.infer<typeof pricingAssumptionsSchema>

/** content/pricing/rom-options.json — the short option list a ROM can add. */
export const romOptionsConfigSchema = z.object({
  schemaVersion: z.number().int().positive(),
  _placeholderWarning: z.string().optional(),
  _note: z.string().optional(),
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        unit: z.enum(['year', 'each']),
        /** Per unit; absent only on a `perVehicle` option (priced from the vehicle). */
        amount: z.number().min(0).optional(),
        /** Offered once per vehicle type in the fleet, at that vehicle's unit hardware price. */
        perVehicle: z.boolean().optional(),
        choices: z.array(z.number().int().positive()).min(1),
      }).refine(o => o.perVehicle === true || o.amount != null, { message: 'amount is required unless perVehicle' })
    )
    .refine(options => new Set(options.map(o => o.id)).size === options.length, {
      message: 'option ids must be unique',
    }),
})
export type RomOptionsConfig = z.infer<typeof romOptionsConfigSchema>

/** Vehicle JSON delta for the sell-price ROM engine — all four fields required.
 *  A vehicle missing this block (or `calc.priceRange`) is excluded from the ROM
 *  UI with a "pricing not configured" state rather than crashing or silently
 *  pricing at 0 — see vehicleLibrary.loadVehicleLibrary.
 *  Commissioning and Integration are the same cost bucket (owner, 2026-09-09) —
 *  there is no separate `baseCommissioningPerUnit`; bring-up/install cost lives
 *  entirely in `baseIntegrationSellPrice`, scored by complexity tier like
 *  everything else Integration covers. Hardware is vehicle price × qty only. */
export const romInputsSchema = z.object({
  baseIntegrationSellPrice: z.number().min(0),
  baseSoftwareSellPrice: z.number().min(0),
})
export type RomInputs = z.infer<typeof romInputsSchema>

// ── Complexity question list (content/pricing/complexity-questions.json) ──
const cxFlag = z.enum(['review', 'unavailable'])
const cxOption = z.object({
  value: z.string().min(1), label: z.string().min(1),
  points: z.number().min(0).optional(), flag: cxFlag.optional(),
})
const cxBinding = z.record(z.string(), z.unknown())
const cxFollowUp = z.object({
  id: z.string().min(1), label: z.string().min(1),
  pick: z.enum(['one', 'any']), scores: z.enum(['replace', 'add']),
  readonly: z.boolean().optional(), answer: cxBinding, options: z.array(cxOption).min(1),
})
const cxQuestion = z.object({
  id: z.string().min(1), label: z.string().min(1),
  kind: z.enum(['yesno', 'any', 'number', 'fleet', 'load']),
  pick: z.enum(['one', 'any']).optional(),
  answer: cxBinding.optional(), points: z.number().min(0).optional(), flag: cxFlag.optional(),
  scoresWhen: z.enum(['yes', 'no']).optional(), unansweredCounts: z.boolean().optional(), unit: z.string().optional(),
  bands: z.array(z.object({ min: z.number(), key: z.string().min(1), label: z.string().min(1), points: z.number().min(0) })).optional(),
  options: z.array(cxOption).optional(),
  followUps: z.array(cxFollowUp).optional(),
})
export const complexityQuestionsSchema = z.object({
  schemaVersion: z.number().int().positive(),
  _note: z.string().optional(),
  software: z.array(cxQuestion),
  integration: z.array(cxQuestion),
}).refine(c => {
  const ids = [...c.software, ...c.integration].map(q => q.id)
  return new Set(ids).size === ids.length
}, { message: 'question ids must be unique across both sections' })
