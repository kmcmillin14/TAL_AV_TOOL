'use client'

import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'

// Unit-aware number input. Displays in the user's chosen unit system; stores in
// imperial. toDisplay converts storage→display; toStorage converts display→storage.
// iDec/mDec: fixed decimal places for imperial/metric display (avoids floating-point drift on round-trips).
// commas: show thousands separators (uses text input so browser formatting is controlled).
export default function UnitInput<T extends FieldValues>({
  name, control, imperialUnit, metricUnit, toDisplay, toStorage,
  placeholder, step = '0.1', isMetric, iDec, mDec, commas, ariaLabel,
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

      const onChange = (raw: string) => {
        const stripped = raw.replace(/,/g, '')
        const n = stripped === '' ? undefined : Number(stripped)
        field.onChange(n == null || isNaN(n) ? undefined : (isMetric ? toStorage(n) : n))
      }

      if (commas) {
        const displayStr = numVal != null
          ? numVal.toLocaleString('en-US', { maximumFractionDigits: isMetric ? metricDec : imperialDec })
          : ''
        return (
          <div className="input-with-unit">
            <input
              type="text" inputMode="numeric" className="mono"
              placeholder={placeholder} aria-label={ariaLabel}
              value={displayStr}
              ref={field.ref}
              onChange={(e) => onChange(e.target.value)}
              onBlur={field.onBlur}
            />
            <div className="unit">{isMetric ? metricUnit : imperialUnit}</div>
          </div>
        )
      }

      return (
        <div className="input-with-unit">
          <input
            type="number" step={step} inputMode="decimal" className="mono"
            placeholder={placeholder} aria-label={ariaLabel}
            value={numVal ?? ''}
            ref={field.ref}
            onChange={(e) => {
              const raw = e.target.value === '' ? undefined : Number(e.target.value)
              field.onChange(raw == null || isNaN(raw) ? undefined : (isMetric ? toStorage(raw) : raw))
            }}
            onBlur={field.onBlur}
          />
          <div className="unit">{isMetric ? metricUnit : imperialUnit}</div>
        </div>
      )
    }} />
  )
}
