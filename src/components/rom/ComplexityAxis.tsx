'use client'

import { useEffect, type ReactNode } from 'react'
import Icon from '@/src/design-system/components/Icon'
import type { TierResult } from '@/src/calc/scoreTier'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { tierName } from '@/src/lib/romComplexityLabels'
import { flagsOf } from '@/src/calc/complexityInputs'
import { complexityAnswersFromProject, QUESTIONS } from '@/src/lib/complexityMatrix'
import ComplexityMatrix, { type MatrixProps } from './ComplexityMatrix'

/** Where a category landed on the three-step scale, as three segments.
 *
 *  It rides in the ledger's section header, inches from a dollar figure, so it
 *  is drawn in the type colour rather than tinted: a red or amber chip there
 *  reads as a warning about the money. Three filled-or-empty blocks say "2 of
 *  3" without spending a word or a numeral next to the amount column, and the
 *  reader gets the ceiling for free — a bare "2" does not say out of what. */
export function TierMeter({ tier }: { tier: number }) {
  return (
    <span
      className="cx-meter"
      role="img"
      aria-label={`Complexity tier ${tier} of 3`}
    >
      {[1, 2, 3].map(i => (
        <span key={i} className={i <= tier ? 'is-on' : undefined} />
      ))}
    </span>
  )
}

/** Section names, keyed on the axis id — the same strings the quotation's headings use. */
export const AXIS_NAME: Record<GateAxis, string> = { software: 'Software', integration: 'Professional services' }

/** What the answers flag instead of pricing (configure-to-order rule): an engineering review, or an
 *  option TAL doesn't currently offer. Never presented as priced custom work. */
const FLAG_NAME = { review: 'Engineering review', unavailable: 'Not currently available' } as const

/** Where a bucket landed: the three-step scale and its name ("▮▮▯ Standard complexity"), plus any
 *  flags its answers raised. The multiplier rides in the tooltip for anyone pricing by hand. */
export function AxisTier({ axis, result, multiplier, project, note }: {
  axis: GateAxis; result: TierResult; multiplier: number; project: MatrixProps['project']
  /** Why the priced tier differs from the score (set manually). */
  note?: string
}) {
  const flags = flagsOf(QUESTIONS[axis], complexityAnswersFromProject(project))
  return (
    <span className="inv-tier" title={`${tierName(result.tier)} — ${multiplier}× base rate, score ${result.score}`}>
      <TierMeter tier={result.tier} />
      <span><b>{tierName(result.tier)}</b> complexity</span>
      {note && <span className="cx-chip">{note}</span>}
      {result.needsReview && <span className="cx-chip is-warn">{FLAG_NAME.review}: score {result.score} at or above the review line</span>}
      {flags.map(f => (
        <span key={f.label} className={`cx-chip ${f.flag === 'unavailable' ? 'is-bad' : 'is-warn'}`}>{FLAG_NAME[f.flag]}: {f.label}</span>
      ))}
    </span>
  )
}

/** A bucket's configure card — the complexity questions in a dialog. Open state is owned by the
 *  page, so a bucket's Configure button and its Edit answers link open the same card.
 *
 *  Both axes score from project-level answers and the program's total fleet size — nothing
 *  vehicle-specific — so this is ONE fleet-wide result, never repeated per chassis. */
export default function ConfigureDialog({
  axis, result, multiplier, open, onOpenChange, project, onPatch, corner,
}: {
  axis: GateAxis; result: TierResult; multiplier?: number
  /** Sits in the header's top corner, beside Close — the priced-tier control. */
  corner?: ReactNode
  open: boolean; onOpenChange: (open: boolean) => void
} & Omit<MatrixProps, 'axis' | 'result' | 'multiplier'>) {
  const name = AXIS_NAME[axis]

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onOpenChange(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  if (!open) return null
  return (
    <div className="cmp-overlay" onClick={() => onOpenChange(false)} role="dialog" aria-modal="true" aria-label={`Configure ${name}`}>
      <div className="cmp-modal cx-modal" onClick={e => e.stopPropagation()}>
        <div className="cmp-head">
          <h2>Configure {name}</h2>
          {corner}
          <button type="button" className="cmp-close" aria-label="Close" onClick={() => onOpenChange(false)}>
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="cmp-scroll cx-modal-body">
          <ComplexityMatrix
            axis={axis} result={result} project={project} onPatch={onPatch}
            multiplier={multiplier} onDone={() => onOpenChange(false)}
          />
        </div>
      </div>
    </div>
  )
}
