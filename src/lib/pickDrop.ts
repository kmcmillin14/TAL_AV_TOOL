// Pick-off / drop-off — one list and one labelling rule for the intake and the
// customer questionnaire, so both forms ask the same question the same way.
import { loadLabel } from './fitLabels'
import { RACKING_LOCATIONS } from './constants/enums'
import type { TransferType } from '@/src/calc/types'
import type { PartialProjectFormData } from '@/src/lib/validations/schemas'

type TransferFields = Pick<PartialProjectFormData, 'transferType' | 'pickContext' | 'pickContextCustom' | 'pickHeightFt' | 'dropContext' | 'dropContextCustom' | 'dropHeightFt' | 'transferLoadId'>
export type TransferSet = TransferFields & { id: string }

/** Every pick-up / drop-off set: the project's own fields (set 1), then `extraTransfers`. */
export function transferSets(p: TransferFields & { extraTransfers?: TransferSet[] }): TransferSet[] {
  const first: TransferSet = {
    id: 'main', transferType: p.transferType, pickContext: p.pickContext, pickContextCustom: p.pickContextCustom,
    pickHeightFt: p.pickHeightFt, dropContext: p.dropContext, dropContextCustom: p.dropContextCustom, dropHeightFt: p.dropHeightFt,
    transferLoadId: p.transferLoadId,
  }
  return [first, ...(p.extraTransfers ?? [])]
}

/** The name of the load a move is tied to; null when it carries any of them (or there is one move). */
export function loadCarried(p: Pick<PartialProjectFormData, 'loads' | 'extraTransfers'>, t: TransferSet): string | null {
  const rows = p.loads ?? []
  const i = p.extraTransfers?.length ? rows.findIndex(l => l.id === t.transferLoadId) : -1
  return i < 0 ? null : loadLabel(rows, i)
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

/** A floor location is 0 ft — no height to ask. */
export const isFloorLocation = (location?: string | null) => location === 'Floor' || location === 'Floor lane / deep storage'

/** The height question for one side. On a conveyor (the location, or a conveyor
 *  transfer) the height asked is the top of roller. */
export function pickDropHeightLabel(side: 'pick' | 'drop', location?: string | null, transferType?: TransferType | null): string {
  if (location === 'Conveyor' || transferType === 'conveyor') return 'Top of roller (TOR)'
  return side === 'pick' ? 'Pick-off height' : 'Drop-off height'
}

/** Any stop, in any set, is racking. */
export const hasRackingStop = (p: Parameters<typeof pickDropLocations>[0]): boolean => {
  const { picks, drops } = pickDropLocations(p)
  return [...picks, ...drops].some(l => RACKING_LOCATIONS.has(l))
}

/** The narrowest aisle on the route: the drive aisle, or the rack aisle while a stop is racking. */
export function narrowestAisleFt(p: Parameters<typeof pickDropLocations>[0] & { driveAisleWidthFt?: number | null; rackingAisleWidthFt?: number | null }): number | null {
  const widths = [p.driveAisleWidthFt, hasRackingStop(p) ? p.rackingAisleWidthFt : null].filter((n): n is number => !!n)
  return widths.length ? Math.min(...widths) : null
}
