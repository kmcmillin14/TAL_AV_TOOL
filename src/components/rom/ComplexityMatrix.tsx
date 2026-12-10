'use client'

// One complexity axis as a matrix (spec: Pricing gate, *Complexity matrix*): every driver with its tick
// and points. Rows read and write the project's own Step 1 fields (src/lib/complexityMatrix.ts), so
// answering here is answering Step 1.
//
// Layout is one fixed grid — driver · answer · band · points — so every control, unit and number sits on
// one vertical line and nothing shifts as rows are answered. The gauge on top is one continuous track;
// its fill and knob glide to a new score instead of jumping.
import Link from 'next/link'
import type { ReactNode } from 'react'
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
  /** The section's rate multiplier for the tier, shown beside the tier name once priced. */
  multiplier?: number
  /** Closes the card the matrix sits in. */
  onDone?: () => void
  /** Further questions for this axis that don't score, shown above the footer. */
  children?: ReactNode
}

/** The band a scored value landed in, without its driver name: "(100K–250K sq ft)" → "100K–250K sq ft". */
const bandOf = (key: string) => complexityLabel(key).match(/\(([^)]+)\)/)?.[1] ?? complexityLabel(key)

const pct = (n: number, max: number) => `${max > 0 ? (Math.min(n, max) / max) * 100 : 0}%`
const fmt = (n: number) => n.toLocaleString('en-US')

/** The gauge: one track from 0 to the most the axis can score, notched at the two tier thresholds,
 *  filled to the score. Fill and knob move by transition, so a new answer slides the score along. */
function Gauge({ result, max, t2, t3 }: { result: TierResult; max: number; t2: number; t3: number }) {
  const bands = [
    { tier: 1 as const, from: 0, to: t2, range: `0–${t2 - 1}` },
    { tier: 2 as const, from: t2, to: t3, range: `${t2}–${t3 - 1}` },
    { tier: 3 as const, from: t3, to: max, range: `${t3}–${max}` },
  ]
  return (
    <div className="cx-gauge">
      <div
        className="cx-gauge-track" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={result.score}
        aria-valuetext={`Score ${result.score} of ${max}: ${tierName(result.tier)}`}
      >
        <i className="cx-gauge-fill" style={{ width: pct(result.score, max) }} />
        {[t2, t3].map(t => <i key={t} className="cx-gauge-notch" style={{ left: pct(t, max) }} />)}
        <i className="cx-gauge-knob" style={{ left: pct(result.score, max) }} />
      </div>
      <div className="cx-gauge-bands">
        {bands.map(b => (
          <span
            key={b.tier} className={b.tier === result.tier ? 'is-here' : undefined}
            style={{ width: pct(b.to - b.from, max) }}
          >
            <b>{tierName(b.tier)}</b>
            <span className="mono">{b.range}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/** Yes / No for a driver — neither lit until it is answered. */
export function YesNo({ value, onChange, label }: { value: boolean | undefined; onChange: (on: boolean) => void; label: string }) {
  return (
    <span className="seg-toggle cx-seg" role="group" aria-label={label}>
      {([true, false] as const).map(v => (
        <button
          key={String(v)} type="button" className={`seg-btn${value === v ? ' on' : ''}`}
          aria-pressed={value === v} onClick={() => onChange(v)}
        >
          {v ? 'Yes' : 'No'}
        </button>
      ))}
    </span>
  )
}

/** A whole number typed with thousands separators; commits on blur or Enter. */
function NumberAnswer({ id, value, unit, onCommit }: { id: string; value: number | null | undefined; unit: string; onCommit: (n: number | null) => void }) {
  return (
    <span className="cx-num">
      <input
        id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="—"
        key={value ?? ''} defaultValue={value == null ? '' : fmt(value)}
        onBlur={e => {
          const digits = e.target.value.replace(/[^0-9]/g, '')
          const n = digits === '' ? null : Number(digits)
          if (n !== (value ?? null)) onCommit(n)
          else e.target.value = n == null ? '' : fmt(n)
        }}
        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
      />
      <span className="cx-unit">{unit}</span>
    </span>
  )
}

export default function ComplexityMatrix({ axis, result, project, onPatch, multiplier, onDone, children }: MatrixProps) {
  const table = axis === 'software' ? PRICING_ASSUMPTIONS.softwareScoring : PRICING_ASSUMPTIONS.integrationScoring
  const points = (k: string) => table.points[k as keyof typeof table.points] ?? 0
  const scored = new Map(result.reasons.map(r => [r.label, r.points]))
  const hit = (keys: string[]) => keys.find(k => scored.has(k))
  const { tier2: t2, tier3: t3 } = table.thresholds

  // The gauge runs to the most the category can score: every driver at its top band.
  const rows = MATRIX_ROWS[axis]
  const max = rows.reduce((s, r) => s + (r.kind === 'tick' ? points(r.key) : Math.max(...r.keys.map(points))), 0)
  const asked = rows.filter(r => r.kind === 'tick' || r.kind === 'number')
  const shown = rows.filter(r => r.kind === 'fleet' || r.kind === 'load')

  /** Points cell: a filled chip when the driver scores, the points it would add otherwise. */
  const Pts = ({ n, on }: { n: number; on: boolean }) =>
    <span className={`cx-pts mono${on ? ' is-on' : ''}`}>{on ? `+${n}` : n}</span>

  const row = (r: MatrixRow) => {
    if (r.kind === 'tick') {
      const answered = r.answered(project), on = r.on(project)
      return (
        <li key={r.key} className={`cx-row${on ? ' is-on' : ''}${answered ? '' : ' is-unanswered'}`}>
          <span className="cx-name">{r.label}</span>
          <span className="cx-answer"><YesNo value={answered ? on : undefined} label={r.label} onChange={v => onPatch(r.set(project, v))} /></span>
          <span className="cx-note">{answered ? '' : on ? 'counted as Yes' : 'counted as No'}</span>
          <Pts n={on ? scored.get(r.key) ?? 0 : points(r.key)} on={on} />
        </li>
      )
    }
    const key = hit(r.keys)
    const pts = <Pts n={key ? scored.get(key) ?? 0 : 0} on={!!key} />
    if (r.kind === 'number') {
      const value = project[r.field], id = `cx-${axis}-${r.field}`
      return (
        <li key={r.field} className={`cx-row${key ? ' is-on' : ''}${value == null ? ' is-unanswered' : ''}`}>
          <label className="cx-name" htmlFor={id}>{r.label}</label>
          <span className="cx-answer"><NumberAnswer id={id} value={value} unit={r.unit} onCommit={n => onPatch({ [r.field]: n })} /></span>
          <span className="cx-note">{value == null ? 'not answered' : key ? bandOf(key) : 'below first band'}</span>
          {pts}
        </li>
      )
    }
    const load = r.kind === 'load'
    return (
      <li key={r.kind} className={`cx-row is-shown${key ? ' is-on' : ''}${load && key ? ' is-review' : ''}`}>
        <span className="cx-name">{r.label}</span>
        <span className="cx-answer cx-source">
          {load ? <Link href={`/projects/${project.id}/step1#section-01`}>Step 1 load types</Link> : 'Sizing result'}
        </span>
        <span className="cx-note">{key ? (load ? 'outside standard' : bandOf(key)) : load ? 'standard loads' : 'under 6 vehicles'}</span>
        {pts}
      </li>
    )
  }

  return (
    <div className="cx-matrix">
      <div className="cx-hero">
        <span className="cx-eyebrow">Tier</span>
        <span className="cx-eyebrow">Score</span>
        <div className="cx-hero-tier">
          <b>{tierName(result.tier)}</b>
          {multiplier != null && <span className="mono">{multiplier}× base rate</span>}
          {result.flooredBy ? <span>raised by vehicle minimum</span> : null}
        </div>
        <div className="cx-hero-score">
          <b className="mono">{result.score}</b><span className="mono">/ {max}</span>
        </div>
      </div>
      <Gauge result={result} max={max} t2={t2} t3={t3} />

      <h3 className="cx-group">Questions</h3>
      <ul>{asked.map(row)}</ul>
      {shown.length > 0 && <>
        <h3 className="cx-group">From the project</h3>
        <ul>{shown.map(row)}</ul>
      </>}
      {children}

      {(onDone || hasUnanswered(axis, project)) && (
        <div className="cx-foot">
          {hasUnanswered(axis, project) && (
            <button type="button" className="btn ghost sm" onClick={() => onPatch(answerRestAsShown(axis, project))}>
              Confirm the rest as counted
            </button>
          )}
          {onDone && <button type="button" className="btn primary sm" onClick={onDone}>Done</button>}
        </div>
      )}
    </div>
  )
}
