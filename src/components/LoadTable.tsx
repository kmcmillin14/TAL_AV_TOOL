'use client'

// The load list, shared by the intake (Step 1) and the customer questionnaire so both ask it the same
// way: one row per load, each with its own type (two pallet sizes are two Pallet rows). The type is
// set by the + button that added the row and shown as the row's label, numbered when there are several
// of one type. A pallet's standard size is its own column; choosing one fills length, width and height.
// Sizes store in inches and pounds whatever the display unit (UnitInput converts).
import type { ReactNode } from 'react'
import { Controller, useFieldArray, useWatch, type ArrayPath, type Control, type FieldValues, type Path } from 'react-hook-form'
import Icon from '@/src/design-system/components/Icon'
import UnitInput from './UnitInput'
import { UNIT_LOAD_TYPE_OPTIONS, PALLET_SUBTYPES } from '@/src/lib/constants/enums'
import { palletLoadPatch } from '@/src/lib/mirrorFirstLoad'
import { newLoadId } from '@/src/lib/questionnaire/derivedAnswers'
import { lbsToKg, kgToLbs, inToCm, cmToIn } from '@/src/lib/questionnaire/useQUnit'

type LoadRow = {
  id?: string; unitType?: string; palletSubtype?: string; customDescription?: string; otherDescription?: string
  lengthIn?: number | null; widthIn?: number | null; heightIn?: number | null; weightLbs?: number | null
}

const typeLabel = (t: string) => (t === 'Standard Pallet' ? 'Pallet' : t)

/** A row's label: its type, numbered among rows of the same type when there are several. */
function rowName(rows: ReadonlyArray<LoadRow>, i: number): string {
  const t = rows[i]?.unitType ?? ''
  const name = t ? typeLabel(t) : 'Load'
  if (rows.filter(r => (r.unitType ?? '') === t).length < 2) return name
  return `${name} ${rows.slice(0, i + 1).filter(r => (r.unitType ?? '') === t).length}`
}

const DIMS = [
  { key: 'lengthIn', label: 'Length', placeholder: ['48', '122'] },
  { key: 'widthIn', label: 'Width', placeholder: ['40', '102'] },
  { key: 'heightIn', label: 'Height', placeholder: ['60', '152'] },
] as const

export default function LoadTable<T extends FieldValues>({ control, isMetric, mark }: {
  control: Control<T>
  isMetric: boolean
  /** Beside the title — the intake's "used by the fit check" mark. */
  mark?: ReactNode
}) {
  const { fields, append, remove, update } = useFieldArray({ control, name: 'loads' as ArrayPath<T> })
  const rows = ((useWatch({ control, name: 'loads' as Path<T> }) ?? []) as LoadRow[])
  const path = (s: string) => s as Path<T>

  // The size column writes the subtype and, for a standard size, its dimensions — one row update.
  const setPalletSize = (i: number, sub: string) => {
    const withSub = rows.map((r, j) => (j === i ? { ...r, palletSubtype: sub || undefined } : r))
    const row = (palletLoadPatch(withSub, i, sub) ?? withSub)[i]
    update(i, row as never)
  }

  const text = (name: string, label: string, placeholder: string) => (
    <Controller control={control} name={path(name)} render={({ field }) => (
      <input aria-label={label} placeholder={placeholder} value={field.value ?? ''} ref={field.ref}
        onBlur={field.onBlur} onChange={e => field.onChange(e.target.value || undefined)} />
    )} />
  )

  return (
    <div className="load-list">
      <div className="fld-group-head">
        <span className="fld-group-title">Your loads {mark}</span>
        <span className="fld-group-hint">Outside size with the goods on it · weight of the heaviest</span>
      </div>
      <div className="load-table" role="group" aria-label="Your loads">
        <div className="load-head" aria-hidden="true"><span>Load</span><span>Pallet size</span><span>Length</span><span>Width</span><span>Height</span><span>Weight</span><span /></div>
        {fields.length === 0 && <div className="load-empty">No loads yet — add the first one below.</div>}
        {fields.map((f, i) => {
          const l = rows[i]
          const name = rowName(rows, i)
          const isPallet = l?.unitType === 'Standard Pallet'
          return (
            <div className="load-row" key={f.id}>
              <div className="fld load-type"><span className="load-name">{name}</span></div>
              <div className="fld load-size">
                {isPallet ? (
                  <>
                    <span className="load-lbl">Pallet size</span>
                    <select aria-label={`${name} pallet size`} value={l.palletSubtype ?? ''} onChange={e => setPalletSize(i, e.target.value)}>
                      <option value="">Choose…</option>
                      {PALLET_SUBTYPES.map(t => <option key={t} value={t}>{t.split(' ')[0]}</option>)}
                    </select>
                  </>
                ) : <span className="load-na" aria-hidden="true">—</span>}
              </div>
              {DIMS.map(d => (
                <div className="fld" key={d.key}>
                  <span className="load-lbl">{d.label}</span>
                  <UnitInput ariaLabel={`${name} ${d.label.toLowerCase()}`} name={path(`loads.${i}.${d.key}`)} control={control} isMetric={isMetric}
                    imperialUnit="in" metricUnit="cm" toDisplay={inToCm} toStorage={cmToIn} placeholder={d.placeholder[isMetric ? 1 : 0]} iDec={1} mDec={1} />
                </div>
              ))}
              <div className="fld">
                <span className="load-lbl">Weight</span>
                <UnitInput ariaLabel={`${name} weight`} name={path(`loads.${i}.weightLbs`)} control={control} isMetric={isMetric}
                  imperialUnit="lbs" metricUnit="kg" toDisplay={lbsToKg} toStorage={kgToLbs} placeholder={isMetric ? '900' : '2000'} step="1" iDec={0} mDec={1} />
              </div>
              <button type="button" className="tbtn-icon load-remove" aria-label={`Remove ${name}`} title="Remove this load" onClick={() => remove(i)}>
                <Icon name="x" size={13} />
              </button>
              {isPallet && l.palletSubtype === 'Custom' && (
                <div className="fld load-extra">{text(`loads.${i}.customDescription`, 'Describe the pallet', 'Describe the pallet')}</div>
              )}
              {l?.unitType === 'Other' && (
                <div className="fld load-extra">{text(`loads.${i}.otherDescription`, 'Describe the load', 'Describe it, e.g. steel coil on a skid')}</div>
              )}
            </div>
          )
        })}
        <div className="load-add">
          <span>{fields.length ? 'Add another' : 'Add a load'}</span>
          {UNIT_LOAD_TYPE_OPTIONS.map(t => (
            <button key={t} type="button" className="chip-add" onClick={() => append({ id: newLoadId(), unitType: t } as never)}>+ {typeLabel(t)}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
