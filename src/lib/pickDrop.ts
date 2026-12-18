// Pick-off / drop-off — one list and one labelling rule for the intake and the
// customer questionnaire, so both forms ask the same question the same way.
import type { TransferType } from '@/src/calc/types'
import type { PartialProjectFormData } from '@/src/lib/validations/schemas'

type TransferFields = Pick<PartialProjectFormData, 'transferType' | 'pickContext' | 'pickContextCustom' | 'pickHeightFt' | 'dropContext' | 'dropContextCustom' | 'dropHeightFt'>
export type TransferSet = TransferFields & { id: string }

/** Every pick-up / drop-off set: the project's own fields (set 1), then `extraTransfers`. */
export function transferSets(p: TransferFields & { extraTransfers?: TransferSet[] }): TransferSet[] {
  const first: TransferSet = {
    id: 'main', transferType: p.transferType, pickContext: p.pickContext, pickContextCustom: p.pickContextCustom,
    pickHeightFt: p.pickHeightFt, dropContext: p.dropContext, dropContextCustom: p.dropContextCustom, dropHeightFt: p.dropHeightFt,
  }
  return [first, ...(p.extraTransfers ?? [])]
}

/** The pick-off and drop-off locations across every set. */
export function pickDropLocations(p: Parameters<typeof transferSets>[0]): { picks: string[]; drops: string[] } {
  const sets = transferSets(p)
  const has = (v?: string): v is string => !!v
  return { picks: sets.map(s => s.pickContext).filter(has), drops: sets.map(s => s.dropContext).filter(has) }
}

/** Where the vehicle picks a load off, or drops it off. */
export const PICK_DROP_LOCATIONS = [
  'Floor', 'Floor lane / deep storage', 'Stack', 'Selective racking', 'Gravity flow rack', 'Pushback rack', 'Drive-in rack',
  'Conveyor', 'Lift table', 'Trailer', 'Machine', 'Custom',
] as const

/** The locations that ARE racking — "picking from racking?" is derived from these, not asked. */
export const RACKING_LOCATIONS: ReadonlySet<string> = new Set(['Selective racking', 'Gravity flow rack', 'Pushback rack', 'Drive-in rack'])

/** A floor location is 0 ft — no height to ask. */
export const isFloorLocation = (location?: string | null) => location === 'Floor' || location === 'Floor lane / deep storage'

/** The height question for one side. On a conveyor (the location, or a conveyor
 *  transfer) the height asked is the top of roller. */
export function pickDropHeightLabel(side: 'pick' | 'drop', location?: string | null, transferType?: TransferType | null): string {
  if (location === 'Conveyor' || transferType === 'conveyor') return 'Top of roller (TOR)'
  return side === 'pick' ? 'Pick-off height' : 'Drop-off height'
}
