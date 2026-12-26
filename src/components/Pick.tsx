import type { Control, FieldValues, Path } from 'react-hook-form'
import { Controller } from '@/src/components/Controller'
import Seg from './Seg'

export type PickOption = { value: string | boolean; label: string }
/** Options shown as they are stored. */
export const asOptions = (list: readonly string[]): PickOption[] => list.map(v => ({ value: v, label: v }))
export const NO_YES: readonly PickOption[] = [{ value: false, label: 'No' }, { value: true, label: 'Yes' }]
export const INDOOR_OUTDOOR: readonly PickOption[] = [{ value: false, label: 'Indoor' }, { value: true, label: 'Outdoor' }]

/** A row of buttons bound to a form field, shared by the intake and the questionnaire. Pressing the chosen one clears
 *  it, unless `keep`. */
export default function Pick<T extends FieldValues>({ name, control, options, keep, onPicked, onSave }: {
  name: Path<T>
  control: Control<T>
  options: readonly PickOption[]
  keep?: boolean
  onPicked?: (value: string | boolean | undefined) => void
  onSave?: () => void
}) {
  return (
    <Controller name={name} control={control} render={({ field }) => (
      <Seg opts={options.map(o => [o.value, o.label] as const)} value={field.value as string | boolean | undefined} onPick={k => {
        const next = !keep && field.value === k ? undefined : k
        field.onChange(next)
        onPicked?.(next)
        onSave?.()
      }} />
    )} />
  )
}
