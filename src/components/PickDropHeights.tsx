'use client'

// Transfer type + pick-off + drop-off, shared by the intake (Step 1) and the
// customer questionnaire so both ask it identically. Each side is a location
// dropdown, then its height: a floor location is 0 ft (no box), a conveyor asks
// top of roller (TOR). Heights store in feet whatever the display unit.
// A site that moves loads more than one way adds more sets (up to 4): set 1 is
// the project's own fields, sets 2–4 are `extraTransfers[]` with the same names. A tow-cart move opens the
// cart train's questions under the sets.
import { useState } from 'react'
import { Controller, useFieldArray, useWatch, type ArrayPath, type Control, type FieldValues, type Path } from 'react-hook-form'
import Icon from '@/src/design-system/components/Icon'
import { newLoadId } from '@/src/lib/questionnaire/derivedAnswers'
import { TRANSFER_TYPE_OPTIONS } from '@/src/lib/constants/enums'
import { PICK_DROP_LOCATIONS, isFloorLocation, pickDropHeightLabel } from '@/src/lib/pickDrop'
import { loadLabel } from '@/src/lib/fitLabels'
import type { TransferType } from '@/src/calc/types'
import { QRow } from './QuestionList'
import UnitInput from './UnitInput'
import { MAX_LIFT_FT } from '@/src/lib/validations/schemas'
import { cmToIn, ftToM, inToCm, kgToLbs, lbsToKg, mToFt } from '@/src/lib/questionnaire/useQUnit'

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
    <CartTrain {...props} hasCartLoad={loads.some(l => l.unitType === 'Cart')} />
  </>)
}

const CART_FIELDS = [
  { name: 'trainWeightLbs', label: 'Total loaded weight', hint: 'The whole train: carts and loads', example: 6000 },
  { name: 'cartLengthIn', label: 'Cart length', hint: 'One cart', example: 60 },
  { name: 'cartWidthIn', label: 'Cart width', hint: 'One cart', example: 48 },
  { name: 'cartClearHeightIn', label: 'Clear height under the cart', hint: 'Floor to the lowest point', example: 10 },
  { name: 'cartClearWidthIn', label: 'Clear width under the cart', hint: 'Between the wheels', example: 24 },
] as const

/** The train a tow-cart move pulls. A *Cart* load already gives the cart's size, so it isn't asked twice. */
function CartTrain<T extends FieldValues>({ control, isMetric, rows, hasCartLoad }: Props<T> & { hasCartLoad: boolean }) {
  const main = useWatch({ control, name: 'transferType' as Path<T> })
  const extra = (useWatch({ control, name: 'extraTransfers' as Path<T> }) ?? []) as Array<{ transferType?: string | null }>
  if (![main, ...extra.map(t => t?.transferType)].includes('tow_cart')) return null
  const count = (
    <Controller control={control} name={'cartsPerTrain' as Path<T>} render={({ field }) => (
      <input type="number" min="1" max="20" step="1" inputMode="numeric" className="mono" placeholder="3" aria-label="Carts per train"
        value={field.value ?? ''} ref={field.ref} onBlur={field.onBlur}
        onChange={e => { const n = Math.round(Number(e.target.value)); field.onChange(e.target.value === '' || !(n >= 1) ? null : Math.min(n, 20)) }} />
    )} />
  )
  const asked = [
    { label: 'Carts per train', hint: 'The most pulled at once', input: count },
    ...CART_FIELDS.filter(f => !hasCartLoad || !(f.name === 'cartLengthIn' || f.name === 'cartWidthIn')).map(f => {
      const lbs = f.name === 'trainWeightLbs'
      return {
        label: f.label, hint: f.hint,
        input: <UnitInput empty={null} ariaLabel={f.label} name={f.name as Path<T>} control={control} isMetric={isMetric}
          imperialUnit={lbs ? 'lbs' : 'in'} metricUnit={lbs ? 'kg' : 'cm'} toDisplay={lbs ? lbsToKg : inToCm} toStorage={lbs ? kgToLbs : cmToIn}
          placeholder={String(isMetric ? Math.round(lbs ? lbsToKg(f.example) : inToCm(f.example)) : f.example)} step={lbs ? '1' : '0.1'} iDec={lbs ? 0 : 1} mDec={1} />,
      }
    }),
  ]
  if (rows) return <>{asked.map(a => <QRow key={a.label} follow label={a.label} hint={a.hint}>{a.input}</QRow>)}</>
  return (
    <div className="pd-train">
      <div className="fld-group-head"><span className="fld-group-title">Cart train</span></div>
      <div className="fld-grid-3">
        {asked.map(a => <div className="fld" key={a.label}><label>{a.label}</label>{a.input}<div className="help">{a.hint}</div></div>)}
      </div>
    </div>
  )
}

/** One set's questions; `prefix` is '' for the project's own fields or `extraTransfers.N.`. */
function PickDropSet<T extends FieldValues>({ control, isMetric, rows, prefix, loads }: Props<T> & { prefix: string; loads: LoadRow[] }) {
  const path = (n: string) => `${prefix}${n}` as Path<T>
  const transferType = (useWatch({ control, name: path(TRANSFER.name) }) ?? null) as TransferType | null

  /** The side whose height box was last used: emptying it to retype must not take it away. */
  const [editing, setEditing] = useState<string | null>(null)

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
        const asksHeight = !floor && (location !== '' || height.value != null || editing === s.side)
        const heightLabel = pickDropHeightLabel(s.side, location, transferType)

        const locationEl = (<>
          <select value={location} ref={loc.ref} onBlur={loc.onBlur} aria-label={s.label} onChange={e => {
            const next = e.target.value
            setEditing(null)
            loc.onChange(next)   // '' and not undefined, which would bring the saved location back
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
          <UnitInput empty={null} ariaLabel={heightLabel} name={path(s.height.name)} control={control} isMetric={isMetric}
            imperialUnit="ft" metricUnit="m" toDisplay={ftToM} toStorage={mToFt} placeholder="0" iDec={1} mDec={2} min={0} max={MAX_LIFT_FT} />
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
            {/* A height from an older project or a file stays on screen without its location. */}
            {asksHeight && <>
              <label className="fld-sublabel">{heightLabel}</label>
              <div onFocus={() => setEditing(s.side)}>{heightEl}</div>
            </>}
            {(floor || asksHeight) && <div className="help">{floor ? FLOOR_HINT : HEIGHT_HINT}</div>}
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
