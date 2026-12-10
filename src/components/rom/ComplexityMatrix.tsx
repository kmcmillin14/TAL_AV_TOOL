'use client'

// One complexity axis as a matrix (spec: Pricing gate, *Complexity matrix*): every driver with its tick
// and points. Rows read and write the project's own Step 1 fields (src/lib/complexityMatrix.ts), so
// answering here is answering Step 1.
//
// A scale on top shows the three tier bands on a 0–max axis and where the score lands; the rows below
// carry each driver's points as text.
import Link from 'next/link'
import type { TierResult } from '@/src/calc/scoreTier'
import { PRICING_ASSUMPTIONS } from '@/src/lib/pricingContent'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { complexityLabel, tierName } from '@/src/lib/romComplexityLabels'
import { answerRestAsShown, hasUnanswered, MATRIX_ROWS, type MatrixRow } from '@/src/lib/complexityMatrix'
import type { StoredProject } from '@/src/lib/storage'

export interface MatrixProps {
  axis: GateAxis
  result: TierResult
  project: StoredProject
  onPatch: (patch: Partial<StoredProject>) => void
}

/** The band a scored value landed in, without its driver name: "(100K–250K sq ft)" → "100K–250K sq ft". */
const bandOf = (key: string) => complexityLabel(key).match(/\(([^)]+)\)/)?.[1] ?? complexityLabel(key)

const pct = (n: number, max: number) => `${max > 0 ? (n / max) * 100 : 0}%`

/** The three tier bands on the shared axis, with the score marked. */
function Scale({ result, max, t2, t3 }: { result: TierResult; max: number; t2: number; t3: number }) {
  const bands = [
    { tier: 1 as const, from: 0, to: t2, range: `0–${t2 - 1}` },
    { tier: 2 as const, from: t2, to: t3, range: `${t2}–${t3 - 1}` },
    { tier: 3 as const, from: t3, to: max, range: `${t3}+` },
  ]
  const summary = bands.map(b => `${tierName(b.tier)} ${b.range}`).join(', ')
  return (
    <span className="cx-scale" role="img" aria-label={`Score ${result.score} of ${max}. ${summary}.`}>
      {bands.map(b => (
        <i
          key={b.tier}
          className={`cx-scale-band t${b.tier}${b.tier === result.tier ? ' is-here' : ''}`}
          style={{ left: pct(b.from, max), width: pct(b.to - b.from, max) }}
          title={`${tierName(b.tier)}: ${b.range} points`}
        />
      ))}
      <i className="cx-scale-mark" style={{ left: pct(result.score, max) }} />
      {[0, t2, t3, max].map(n => (
        <span key={n} className="cx-scale-tick mono" style={{ left: pct(n, max) }}>{n}</span>
      ))}
    </span>
  )
}

export default function ComplexityMatrix({ axis, result, project, onPatch }: MatrixProps) {
  const table = axis === 'software' ? PRICING_ASSUMPTIONS.softwareScoring : PRICING_ASSUMPTIONS.integrationScoring
  const points = (k: string) => table.points[k as keyof typeof table.points] ?? 0
  const scored = new Map(result.reasons.map(r => [r.label, r.points]))
  const hit = (keys: string[]) => keys.find(k => scored.has(k))
  const { tier2: t2, tier3: t3 } = table.thresholds

  // The axis runs to the most the category can score: every driver at its top band.
  const rows = MATRIX_ROWS[axis]
  const max = rows.reduce((s, r) => s + (r.kind === 'tick' ? points(r.key) : Math.max(...r.keys.map(points))), 0)

  // Every row fills the same five cells — control · driver · answer · band · points — so checkboxes,
  // inputs, units and points each sit on one vertical line down the matrix.
  const row = (r: MatrixRow) => {
    if (r.kind === 'tick') {
      const answered = r.answered(project), on = r.on(project)
      return (
        <li key={r.key} className={`cx-row${on ? ' is-on' : ''}${answered ? '' : ' is-unanswered'}`}>
          <label className="cx-pair">
            <span className="cx-ctrl">
              <input type="checkbox" checked={on} onChange={e => onPatch(r.set(project, e.target.checked))} />
            </span>
            <span className="cx-name">{r.label}</span>
          </label>
          <span className="cx-answer" />
          <span className="cx-note">{answered ? '' : 'not answered'}</span>
          <span className="cx-pts mono">{on ? `+${scored.get(r.key) ?? 0}` : points(r.key)}</span>
        </li>
      )
    }
    const key = hit(r.keys)
    const pts = <span className="cx-pts mono">{key ? `+${scored.get(key)}` : '0'}</span>
    if (r.kind === 'number') {
      const value = project[r.field], id = `cx-${axis}-${r.field}`
      return (
        <li key={r.field} className={`cx-row${key ? ' is-on' : ''}${value == null ? ' is-unanswered' : ''}`}>
          <span className="cx-ctrl" />
          <label className="cx-name" htmlFor={id}>{r.label}</label>
          <span className="cx-answer">
            <input
              id={id} type="number" min={0} inputMode="numeric" key={value ?? ''} defaultValue={value ?? ''}
              onBlur={e => {
                const raw = e.target.value.trim(), n = raw === '' ? null : Math.max(0, Math.round(Number(raw)))
                if (n !== (value ?? null) && (n === null || Number.isFinite(n))) onPatch({ [r.field]: n })
              }}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
            />
            <span className="cx-unit">{r.unit}</span>
          </span>
          <span className="cx-note">{value == null ? 'not answered' : key ? bandOf(key) : 'below first band'}</span>
          {pts}
        </li>
      )
    }
    const load = r.kind === 'load'
    return (
      <li key={r.kind} className={`cx-row is-shown${key ? ' is-on' : ''}`}>
        <span className="cx-ctrl" />
        <span className="cx-name">{r.label}</span>
        <span className="cx-answer cx-source">
          {load ? <Link href={`/projects/${project.id}/step1#section-01`}>From Step 1</Link> : 'From Sizing'}
        </span>
        <span className="cx-note">{key ? (load ? 'yes' : bandOf(key)) : load ? 'no' : 'under 6 vehicles'}</span>
        {pts}
      </li>
    )
  }

  return (
    <div className="cx-matrix">
      <div className="cx-scale-head">
        <span>
          <b>{tierName(result.tier)}</b>
          {result.flooredBy ? ' · raised by vehicle minimum' : ''}
        </span>
        <span className="mono"><b>{result.score}</b> / {max}</span>
      </div>
      <Scale result={result} max={max} t2={t2} t3={t3} />
      <ul>
        <li className="cx-row cx-head" aria-hidden>
          <span /><span>Driver</span><span>Answer</span><span>Band</span><span className="cx-pts">Pts</span>
        </li>
        {rows.map(row)}
      </ul>
      {hasUnanswered(axis, project) && (
        <div className="cx-matrix-foot">
          <button type="button" className="q-adjust-toggle" onClick={() => onPatch(answerRestAsShown(axis, project))}>
            Unticked = No
          </button>
        </div>
      )}
    </div>
  )
}
