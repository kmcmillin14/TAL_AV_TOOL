'use client'

import { useEffect } from 'react'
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
      title={`Complexity tier ${tier} of 3 — the multiplier applied to this section. Open the section to see how it scored.`}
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

/** One section's configure row (spec: Pricing, *Configure rows*): its state — *Not configured* until the
 *  gate's questions are answered, then the tier and multiplier — and the button that opens the section's
 *  complexity card. The card's open state is owned by the page, so the status line above the sections
 *  can open the same card.
 *
 *  Both axes score from project-level answers and the program's total fleet size — nothing
 *  vehicle-specific — so this is ONE fleet-wide result, never repeated per chassis. */
export default function ComplexityAxis({
  axis, result, multiplier, withheld = false, open, onOpenChange, project, onPatch,
}: {
  axis: GateAxis; result: TierResult; multiplier: number; withheld?: boolean
  open: boolean; onOpenChange: (open: boolean) => void
} & Omit<MatrixProps, 'axis' | 'result'>) {
  const name = AXIS_NAME[axis]
  const flags = flagsOf(QUESTIONS[axis], complexityAnswersFromProject(project))

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onOpenChange(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  return (
    <div className={`cx-config${withheld ? ' is-pending' : ''}`}>
      <span className="cx-config-state">
        {withheld
          ? <span className="cx-chip is-warn">Not configured</span>
          : <><b>{tierName(result.tier)} tier</b><span className="mono">{multiplier}× base rate</span></>}
        {flags.map(f => (
          <span key={f.label} className={`cx-chip ${f.flag === 'unavailable' ? 'is-bad' : 'is-warn'}`}>{FLAG_NAME[f.flag]}: {f.label}</span>
        ))}
      </span>
      <button
        type="button" className={`btn sm ${withheld ? 'primary' : 'ghost'}`}
        onClick={() => onOpenChange(true)} aria-haspopup="dialog"
      >
        {withheld ? `Configure ${name} to price` : 'Configure'}
      </button>

      {open && (
        <div className="cmp-overlay" onClick={() => onOpenChange(false)} role="dialog" aria-modal="true" aria-label={`Configure ${name}`}>
          <div className="cmp-modal cx-modal" onClick={e => e.stopPropagation()}>
            <div className="cmp-head">
              <h2>Configure {name}</h2>
              <button type="button" className="cmp-close" aria-label="Close" onClick={() => onOpenChange(false)}>
                <Icon name="x" size={16} />
              </button>
            </div>
            <div className="cmp-scroll cx-modal-body">
              <ComplexityMatrix
                axis={axis} result={result} project={project} onPatch={onPatch}
                multiplier={withheld ? undefined : multiplier} onDone={() => onOpenChange(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
