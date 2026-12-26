'use client'

import type { Control, FieldValues, Path } from 'react-hook-form'
import { Controller } from '@/src/components/Controller'
import TypedInput from './TypedInput'

// Unit-aware number input. Displays in the user's chosen unit system; stores in
// imperial. toDisplay converts storage→display; toStorage converts display→storage.
// iDec/mDec: fixed decimal places for imperial/metric display (avoids floating-point drift on round-trips).
// commas: show thousands separators (uses text input so browser formatting is controlled).
export default function UnitInput<T extends FieldValues>({
  name, control, imperialUnit, metricUnit, toDisplay, toStorage,
  placeholder, step = '0.1', isMetric, iDec, mDec, commas, ariaLabel, empty, readOnly, min = -Infinity, max = Infinity,
}: {
  name: Path<T>
  control: Control<T>
  imperialUnit: string
  metricUnit: string
  toDisplay: (v: number) => number
  toStorage: (v: number) => number
  placeholder?: string
  step?: string
  isMetric: boolean
  iDec?: number
  mDec?: number
  commas?: boolean
  ariaLabel?: string
  /** What a cleared box stores. Pass null on a form with saved defaults: RHF reads undefined as "not set"
   *  and puts the default back. The field's schema must be nullable. */
  empty?: null
  readOnly?: boolean
  /** Limits in the stored unit: a number past one is kept as the limit, shown on leaving the box. */
  min?: number
  max?: number
}) {
  const stepDec = step.includes('.') ? step.split('.')[1].length : 0
  const imperialDec = iDec ?? stepDec
  const metricDec   = mDec ?? Math.max(stepDec + 1, 1)

  return (
    <Controller name={name} control={control} render={({ field }) => {
      const stored = field.value as number | undefined | null
      const numVal = stored != null
        ? (isMetric ? +toDisplay(stored).toFixed(metricDec) : +stored.toFixed(imperialDec))
        : null

      const onText = (raw: string) => {
        // A comma box is a text box: "2,000 lbs" is 2,000.
        const stripped = raw.replace(commas ? /[^0-9.-]/g : /,/g, '')
        const n = stripped === '' ? NaN : Number(stripped)
        field.onChange(!Number.isFinite(n) ? empty : Math.min(max, Math.max(min, isMetric ? toStorage(n) : n)))
      }
      const shown = numVal == null ? ''
        : commas ? numVal.toLocaleString('en-US', { maximumFractionDigits: isMetric ? metricDec : imperialDec }) : String(numVal)

      return (
        <div className="input-with-unit">
          <TypedInput
            type={commas ? 'text' : 'number'} step={step} inputMode="decimal" className="mono"
            placeholder={placeholder} aria-label={ariaLabel}
            shown={shown} onText={onText}
            ref={field.ref} readOnly={readOnly} onBlur={field.onBlur}
          />
          <div className="unit">{isMetric ? metricUnit : imperialUnit}</div>
        </div>
      )
    }} />
  )
}
