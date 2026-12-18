// How a load and a pick-up / drop-off set are named — one rule for the forms
// (the load table's row labels) and Step 2's per-part fit, so the card says
// "Pallet 2 · Euro" for the row the form calls "Pallet 2".

type LoadLike = { unitType?: string; palletSubtype?: string }
type TransferLike = {
  transferType?: string | null
  pickContext?: string; pickContextCustom?: string
  dropContext?: string; dropContextCustom?: string
}

export const typeLabel = (t: string) => (t === 'Standard Pallet' ? 'Pallet' : t)

/** A load row's label: its type, numbered among rows of the same type when there are several. */
export function loadRowName(rows: ReadonlyArray<LoadLike>, i: number): string {
  const t = rows[i]?.unitType ?? ''
  const name = t ? typeLabel(t) : 'Load'
  if (rows.filter(r => (r.unitType ?? '') === t).length < 2) return name
  return `${name} ${rows.slice(0, i + 1).filter(r => (r.unitType ?? '') === t).length}`
}

/** The row label plus a standard pallet size's short name ("Pallet 2 · Euro"). */
export function loadLabel(rows: ReadonlyArray<LoadLike>, i: number): string {
  const name = loadRowName(rows, i)
  const size = rows[i]?.palletSubtype?.split(' (')[0]
  return size && size !== 'Custom' ? `${name} · ${size}` : name
}

const where = (loc?: string, custom?: string) => (loc === 'Custom' && custom ? custom : loc)

/** A pick-up / drop-off set's label: "Floor → Selective racking", else its number. */
export function transferLabel(t: TransferLike, i: number): string {
  const pick = where(t.pickContext, t.pickContextCustom)
  const drop = where(t.dropContext, t.dropContextCustom)
  if (pick || drop) return `${pick ?? '?'} → ${drop ?? '?'}`
  return `Pick-up and drop-off ${i + 1}`
}
