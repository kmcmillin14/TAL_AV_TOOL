'use client'

// Transfer type + pick-off + drop-off, shared by the intake (Step 1) and the
// customer questionnaire so both ask it identically. Each side is a location
// dropdown, then its height: a floor location is 0 ft (no box), a conveyor asks
// top of roller (TOR). Heights store in feet whatever the display unit.
import type { ReactNode } from 'react'
import { Controller, useWatch, type Control, type FieldValues, type Path } from 'react-hook-form'
import { TRANSFER_TYPE_OPTIONS } from '@/src/lib/constants/enums'
import { PICK_DROP_LOCATIONS, isFloorLocation, pickDropHeightLabel } from '@/src/lib/pickDrop'
import type { TransferType } from '@/src/calc/types'

const FT_PER_M = 1 / 0.3048

// Each side binds three fields: where (location), its free-text when Custom, and the height.
const SIDES = [
  { side: 'pick', label: 'Pick-off from', location: { name: 'pickContext' }, custom: { name: 'pickContextCustom' }, height: { name: 'pickHeightFt' } },
  { side: 'drop', label: 'Drop-off at', location: { name: 'dropContext' }, custom: { name: 'dropContextCustom' }, height: { name: 'dropHeightFt' } },
] as const

type Props<T extends FieldValues> = {
  control: Control<T>
  isMetric: boolean
  /** Optional marker after each label (the intake's fit-check asterisk). */
  mark?: ReactNode
}

export default function PickDropHeights<T extends FieldValues>({ control, isMetric, mark }: Props<T>) {
  const transferType = (useWatch({ control, name: 'transferType' as Path<T> }) ?? null) as TransferType | null
  const path = (n: string) => n as Path<T>

  return (
    <div className="fld-grid-3">
      <div className="fld">
        <label>Transfer type {mark}</label>
        <Controller control={control} name={path('transferType')} render={({ field }) => (
          <select value={field.value ?? ''} ref={field.ref} onBlur={field.onBlur}
            onChange={e => field.onChange(e.target.value === '' ? null : e.target.value)}>
            <option value="">Select…</option>
            {TRANSFER_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )} />
        <div className="help">How the vehicle takes and places the load</div>
      </div>

      {SIDES.map(s => (
        <Controller key={s.side} control={control} name={path(s.height.name)} render={({ field: height }) => (
          <Controller control={control} name={path(s.location.name)} render={({ field: loc }) => {
            const location = (loc.value ?? '') as string
            const floor = isFloorLocation(location)
            const stored = height.value as number | null | undefined
            const shown = stored == null ? '' : isMetric ? +(stored / FT_PER_M).toFixed(2) : +stored.toFixed(1)
            return (
              <div className="fld">
                <label>{s.label} {mark}</label>
                <select value={location} ref={loc.ref} onBlur={loc.onBlur} onChange={e => {
                  const next = e.target.value
                  loc.onChange(next === '' ? undefined : next)
                  // Floor is 0 ft; leaving Floor clears that 0 so the real height is asked.
                  if (isFloorLocation(next)) height.onChange(0)
                  else if (floor) height.onChange(null)
                }}>
                  <option value="">Select…</option>
                  {PICK_DROP_LOCATIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
                {location === 'Custom' && (
                  <Controller control={control} name={path(s.custom.name)} render={({ field }) => (
                    <input value={field.value ?? ''} ref={field.ref} onBlur={field.onBlur}
                      onChange={e => field.onChange(e.target.value)} placeholder="Describe the location…" />
                  )} />
                )}
                {!floor && (
                  <>
                    <label className="fld-sublabel">{pickDropHeightLabel(s.side, location, transferType)}</label>
                    <div className="input-with-unit">
                      <input type="number" step="0.1" min="0" inputMode="decimal" className="mono" placeholder="0"
                        value={shown} ref={height.ref} onBlur={height.onBlur}
                        onChange={e => {
                          const n = e.target.value === '' ? null : Number(e.target.value)
                          height.onChange(n == null || isNaN(n) ? null : isMetric ? n * FT_PER_M : n)
                        }} />
                      <div className="unit">{isMetric ? 'm' : 'ft'}</div>
                    </div>
                  </>
                )}
                <div className="help">{floor ? 'On the floor — 0 ft' : 'The highest one, not the average'}</div>
              </div>
            )
          }} />
        )} />
      ))}
    </div>
  )
}
