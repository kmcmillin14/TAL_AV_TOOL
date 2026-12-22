'use client'

// Transfer type + pick-off + drop-off, shared by the intake (Step 1) and the
// customer questionnaire so both ask it identically. Each side is a location
// dropdown, then its height: a floor location is 0 ft (no box), a conveyor asks
// top of roller (TOR). Heights store in feet whatever the display unit.
// A site that moves loads more than one way adds more sets (up to 4): set 1 is
// the project's own fields, sets 2–4 are `extraTransfers[]` with the same names.
import { Controller, useFieldArray, useWatch, type ArrayPath, type Control, type FieldValues, type Path } from 'react-hook-form'
import Icon from '@/src/design-system/components/Icon'
import { newLoadId } from '@/src/lib/questionnaire/derivedAnswers'
import { TRANSFER_TYPE_OPTIONS } from '@/src/lib/constants/enums'
import { PICK_DROP_LOCATIONS, isFloorLocation, pickDropHeightLabel } from '@/src/lib/pickDrop'
import { loadLabel } from '@/src/lib/fitLabels'
import type { TransferType } from '@/src/calc/types'
import { QRow } from './QuestionList'

const FT_PER_M = 1 / 0.3048
const TRANSFER_HINT = 'How the vehicle takes and places the load'
const HEIGHT_HINT = 'The highest one, not the average'
const FLOOR_HINT = 'On the floor — 0 ft'

// The set's transfer type, then each side's three fields (names relative to the set's prefix).
const TRANSFER = { name: 'transferType' } as const
const LOAD = { name: 'transferLoadId' } as const
// Each side binds three fields: where (location), its free-text when Custom, and the height.
const SIDES = [
  { side: 'pick', label: 'Pick-off from', location: { name: 'pickContext' }, custom: { name: 'pickContextCustom' }, height: { name: 'pickHeightFt' } },
  { side: 'drop', label: 'Drop-off at', location: { name: 'dropContext' }, custom: { name: 'dropContextCustom' }, height: { name: 'dropHeightFt' } },
] as const

type Props<T extends FieldValues> = {
  control: Control<T>
  isMetric: boolean
  /** One question per row (the questionnaire's QRows) instead of the intake's three-column grid. */
  rows?: boolean
}

type LoadRow = { id: string; unitType?: string; palletSubtype?: string }

const MAX_SETS = 4

export default function PickDropHeights<T extends FieldValues>(props: Props<T>) {
  const { control, rows } = props
  const { fields, append, remove } = useFieldArray({ control, name: 'extraTransfers' as ArrayPath<T> })
  // Which load a move carries matters only when there is more than one of each.
  const loads = (useWatch({ control, name: 'loads' as Path<T> }) ?? []) as LoadRow[]
  const pick = fields.length > 0 && loads.length > 1 ? loads : []
  return (<>
    <PickDropSet {...props} prefix="" loads={pick} />
    {fields.map((f, i) => (
      <div key={f.id} className={`pd-set${rows ? ' is-rows' : ''}`}>
        <div className="pd-set-head">
          <span>Pick-up and drop-off {i + 2}</span>
          <button type="button" className="tbtn-icon load-remove" aria-label={`Remove pick-up and drop-off ${i + 2}`} onClick={() => remove(i)}>
            <Icon name="x" size={13} />
          </button>
        </div>
        <PickDropSet {...props} prefix={`extraTransfers.${i}.`} loads={pick} />
      </div>
    ))}
    {fields.length + 1 < MAX_SETS && (
      <div className={`pd-add${rows ? ' is-rows' : ''}`}>
        <button type="button" className="chip-add" onClick={() => append({ id: newLoadId() } as never)}>
          + Add another pick-up and drop-off
        </button>
      </div>
    )}
  </>)
}

/** One set's questions; `prefix` is '' for the project's own fields or `extraTransfers.N.`. */
function PickDropSet<T extends FieldValues>({ control, isMetric, rows, prefix, loads }: Props<T> & { prefix: string; loads: LoadRow[] }) {
  const path = (n: string) => `${prefix}${n}` as Path<T>
  const transferType = (useWatch({ control, name: path(TRANSFER.name) }) ?? null) as TransferType | null

  const transferSelect = (
    <Controller control={control} name={path(TRANSFER.name)} render={({ field }) => (
      <select value={field.value ?? ''} ref={field.ref} onBlur={field.onBlur}
        onChange={e => field.onChange(e.target.value === '' ? null : e.target.value)}>
        <option value="">Select…</option>
        {TRANSFER_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    )} />
  )

  const loadSelect = loads.length > 0 && (
    <Controller control={control} name={path(LOAD.name)} render={({ field }) => (
      <select aria-label="Load carried" ref={field.ref} onBlur={field.onBlur}
        value={loads.some(l => l.id === field.value) ? field.value : ''}
        onChange={e => field.onChange(e.target.value || null)}>
        <option value="">Any load</option>
        {loads.map((l, i) => <option key={l.id} value={l.id}>{loadLabel(loads, i)}</option>)}
      </select>
    )} />
  )

  const sides = SIDES.map(s => (
    <Controller key={s.side} control={control} name={path(s.height.name)} render={({ field: height }) => (
      <Controller control={control} name={path(s.location.name)} render={({ field: loc }) => {
        const location = (loc.value ?? '') as string
        const floor = isFloorLocation(location)
        const stored = height.value as number | null | undefined
        const shown = stored == null ? '' : isMetric ? +(stored / FT_PER_M).toFixed(2) : +stored.toFixed(1)
        const heightLabel = pickDropHeightLabel(s.side, location, transferType)

        const locationEl = (<>
          <select value={location} ref={loc.ref} onBlur={loc.onBlur} aria-label={s.label} onChange={e => {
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
        </>)
        const heightEl = (
          <div className="input-with-unit">
            <input type="number" step="0.1" min="0" inputMode="decimal" className="mono" placeholder="0" aria-label={heightLabel}
              value={shown} ref={height.ref} onBlur={height.onBlur}
              onChange={e => {
                const n = e.target.value === '' ? null : Number(e.target.value)
                height.onChange(n == null || isNaN(n) ? null : isMetric ? n * FT_PER_M : n)
              }} />
            <div className="unit">{isMetric ? 'm' : 'ft'}</div>
          </div>
        )

        // Rows: one line per side — where, then its height beside it once a location is chosen
        // (a floor location is 0 ft, so no box). No separate follow-up row to scan.
        if (rows) return (
          <QRow label={s.label} hint={!location ? undefined : floor ? FLOOR_HINT : `${heightLabel} — ${HEIGHT_HINT.toLowerCase()}`}>
            <div className="pd-loc">
              {locationEl}
              {location && !floor && <div className="pd-height">{heightEl}</div>}
            </div>
          </QRow>
        )
        return (
          <div className="fld">
            <label>{s.label}</label>
            {locationEl}
            {!floor && <>
              <label className="fld-sublabel">{heightLabel}</label>
              {heightEl}
            </>}
            <div className="help">{floor ? FLOOR_HINT : HEIGHT_HINT}</div>
          </div>
        )
      }} />
    )} />
  ))

  if (rows) return (<>
    <QRow label="Transfer type" hint={TRANSFER_HINT}>{transferSelect}</QRow>
    {loadSelect && <QRow label="Load carried">{loadSelect}</QRow>}
    {sides}
  </>)
  return (
    <div className="fld-grid-3">
      <div className="fld">
        <label>Transfer type</label>
        {transferSelect}
        {loadSelect && <>
          <label className="fld-sublabel">Load carried</label>
          {loadSelect}
        </>}
        <div className="help">{TRANSFER_HINT}</div>
      </div>
      {sides}
    </div>
  )
}
