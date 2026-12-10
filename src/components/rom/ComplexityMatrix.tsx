'use client'

// One complexity axis as a matrix (spec: Pricing gate, *Complexity matrix*): every driver with its tick
// and points. Rows read and write the project's own Step 1 fields (src/lib/complexityMatrix.ts), so
// answering here is answering Step 1.
import Link from 'next/link'
import type { TierResult } from '@/src/calc/scoreTier'
import { PRICING_ASSUMPTIONS } from '@/src/lib/pricingContent'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { complexityLabel } from '@/src/lib/romComplexityLabels'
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

export default function ComplexityMatrix({ axis, result, project, onPatch }: MatrixProps) {
  const table = axis === 'software' ? PRICING_ASSUMPTIONS.softwareScoring : PRICING_ASSUMPTIONS.integrationScoring
  const scored = new Map(result.reasons.map(r => [r.label, r.points]))
  const hit = (keys: string[]) => keys.find(k => scored.has(k))

  const row = (r: MatrixRow) => {
    if (r.kind === 'tick') {
      const answered = r.answered(project), on = r.on(project), pts = table.points[r.key as keyof typeof table.points]
      return (
        <li key={r.key} className={`cx-row${on ? ' is-on' : ''}${answered ? '' : ' is-unanswered'}`}>
          <label className="cx-row-name">
            <input type="checkbox" checked={on} onChange={e => onPatch(r.set(project, e.target.checked))} />
            {r.label}
          </label>
          {!answered && <span className="cx-row-state">not answered</span>}
          <span className="cx-row-pts mono">{on ? `+${pts}` : pts}</span>
        </li>
      )
    }
    const key = hit(r.keys)
    const pts = key ? `+${scored.get(key)}` : '0'
    if (r.kind === 'number') {
      const value = project[r.field]
      return (
        <li key={r.field} className={`cx-row${key ? ' is-on' : ''}${value == null ? ' is-unanswered' : ''}`}>
          <label className="cx-row-name">
            {r.label}
            <span className="cx-row-num">
              <input
                type="number" min={0} inputMode="numeric" key={value ?? ''} defaultValue={value ?? ''}
                aria-label={`${r.label}, ${r.unit}`}
                onBlur={e => {
                  const raw = e.target.value.trim(), n = raw === '' ? null : Math.max(0, Math.round(Number(raw)))
                  if (n !== (value ?? null) && (n === null || Number.isFinite(n))) onPatch({ [r.field]: n })
                }}
                onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
              />
              <span>{r.unit}</span>
            </span>
          </label>
          <span className="cx-row-state">{value == null ? 'not answered' : key ? bandOf(key) : 'below the first band'}</span>
          <span className="cx-row-pts mono">{pts}</span>
        </li>
      )
    }
    return (
      <li key={r.kind} className={`cx-row is-shown${key ? ' is-on' : ''}`}>
        <span className="cx-row-name">
          {r.kind === 'load'
            ? <Link href={`/projects/${project.id}/step1#section-01`}>{r.label}</Link>
            : r.label}
        </span>
        <span className="cx-row-state">{key ? (r.kind === 'load' ? 'yes' : bandOf(key)) : r.kind === 'load' ? 'no' : 'under 6 vehicles'}</span>
        <span className="cx-row-pts mono">{pts}</span>
      </li>
    )
  }

  return (
    <div className="cx-matrix">
      <ul>{MATRIX_ROWS[axis].map(row)}</ul>
      <div className="cx-matrix-foot">
        <span>Score <b className="mono">{result.score}</b></span>
        {hasUnanswered(axis, project) && (
          <button type="button" className="q-adjust-toggle" onClick={() => onPatch(answerRestAsShown(axis, project))}>
            Unticked = No
          </button>
        )}
      </div>
    </div>
  )
}
