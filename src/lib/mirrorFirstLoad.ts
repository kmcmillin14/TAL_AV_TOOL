import type { ProjectFormData } from '@/src/lib/validations/schemas'
import { STACKABLE_UNIT_TYPES } from '@/src/lib/constants/enums'

/** Each single-load field and the load-row field it stands for. */
export const LOAD_FIELDS = {
  typicalUnitType: 'unitType', loadLengthIn: 'lengthIn', loadWidthIn: 'widthIn', loadHeightIn: 'heightIn', maxLoadWeightLbs: 'weightLbs',
  palletBottomBoard: 'palletSubtype', customPalletDescription: 'customDescription', otherUnitTypeDescription: 'otherDescription',
} as const

/** Mirror loads[0] into the legacy singular load fields so every consumer that still reads them keeps working: the PDF
 *  rows and old-app parsers of new exports. The gate engine and completeness read the loads array. */
export function mirrorFirstLoad(data: Partial<ProjectFormData>): Partial<ProjectFormData> {
  const l0 = data.loads?.[0]
  if (!l0) return data
  return {
    ...data,
    ...Object.fromEntries(Object.entries(LOAD_FIELDS).map(([field, key]) => [field, l0[key]])),
    typicalUnitType: l0.unitType || undefined,
    maxLoadWeightLbs: l0.weightLbs ?? undefined,
  }
}

/** The unit type of every load, or of the single-load fields on a project without rows. */
export const loadTypesOf = (p: Partial<ProjectFormData>): string[] =>
  (p.loads?.length ? p.loads.map(l => l.unitType) : [p.typicalUnitType]).filter((t): t is string => !!t)

const movedBy = (p: Partial<ProjectFormData>, types: string[]): boolean =>
  [p.transferType, ...(p.extraTransfers ?? []).map(t => t.transferType)].some(t => !!t && types.includes(t))

const FORKS = ['forklift', 'pallet_truck']

/** Stacking is asked for a load that can stack, moved by forklift (nothing else stacks: gates.ts), and while an answer
 *  still decides the fit or the price. */
export const asksStacking = (p: Partial<ProjectFormData>): boolean =>
  (movedBy(p, ['forklift']) && loadTypesOf(p).some(t => STACKABLE_UNIT_TYPES.has(t))) || p.palletStacking === 'yes' || p.palletStacking === 'not_sure'

/** Wrap over the fork pockets matters only to a vehicle with forks. A Yes still shows, as it counts in the fit and the price. */
export const asksStretchWrap = (p: Partial<ProjectFormData>): boolean =>
  movedBy(p, FORKS) || p.stretchWrapOverPockets === true

/** Boards across the bottom block forks only, going into a pallet; an answer that makes a review still shows. */
export const asksBottomBoards = (p: Partial<ProjectFormData>): boolean =>
  (movedBy(p, FORKS) && loadTypesOf(p).includes('Standard Pallet')) || p.bottomBoardsBlock === 'yes' || p.bottomBoardsBlock === 'not_sure'

/** The heaviest load given (whole lb): the first load's mirror alone misses a heavier second one. */
export const heaviestLoadLbs = (p: Partial<ProjectFormData>): number =>
  Math.round(Math.max(p.maxLoadWeightLbs ?? 0, ...(p.loads ?? []).map(l => l.weightLbs ?? 0)))

// Pallet dimension auto-fill (stored in inches). Shared by the intake and the questionnaire.
const PALLET_AUTOFILL: Record<string, { l: number; w: number; h: number }> = {
  GMA:  { l: 48, w: 40, h: 5.7 },
  Euro: { l: 47.2, w: 31.5, h: 5.7 },
  CHEP: { l: 45.9, w: 45.9, h: 5.9 },
}

/** Patch a load's dimensions from a pallet subtype, in raw IMPERIAL inches
 *  (storage is imperial-first — never convert here, or metric round-trips corrupt
 *  the value, e.g. 48 → 48/25.4). Returns a new array, or null when the subtype
 *  has no standard dims ("Custom") or the row is missing. Pure — unit-tested. */
export function palletLoadPatch<L extends { lengthIn?: number | null; widthIn?: number | null; heightIn?: number | null }>(
  loads: L[], i: number, subtype: string,
): L[] | null {
  const d = PALLET_AUTOFILL[subtype.split(' ')[0]]
  if (!d || !loads[i]) return null
  const next = loads.slice()
  next[i] = { ...next[i], lengthIn: d.l, widthIn: d.w, heightIn: d.h }
  return next
}
