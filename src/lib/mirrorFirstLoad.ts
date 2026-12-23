import type { ProjectFormData } from '@/src/lib/validations/schemas'

/** Mirror loads[0] into the legacy singular load fields so every consumer that
 *  still reads them keeps working: the Step 1 readiness meter and section
 *  badges, the PDF rows, and old-app parsers of new exports. The gate engine
 *  itself reads the loads array.
 *
 *  This lives outside the form because BOTH sides need it. It was previously
 *  applied only on the way to storage, so the live form state the badges and
 *  the "N of 8" meter read never carried these fields — the meter sat at 3 of 8
 *  and section 01 could not reach 'complete' however much of the load table was
 *  filled in (audit 2026-10-03). One mapping, used by both paths. */
export function mirrorFirstLoad(data: Partial<ProjectFormData>): Partial<ProjectFormData> {
  const l0 = data.loads?.[0]
  if (!l0) return data
  return {
    ...data,
    typicalUnitType: l0.unitType || undefined,
    loadLengthIn: l0.lengthIn,
    loadWidthIn: l0.widthIn,
    loadHeightIn: l0.heightIn,
    maxLoadWeightLbs: l0.weightLbs ?? undefined,
    palletBottomBoard: l0.palletSubtype,
    customPalletDescription: l0.customDescription,
    otherUnitTypeDescription: l0.otherDescription,
  }
}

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
