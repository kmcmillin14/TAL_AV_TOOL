'use client'

import { useEffect, useState } from 'react'
import Icon from '@/src/design-system/components/Icon'
import type { TierResult } from '@/src/calc/scoreTier'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { complexityDriverPhrase, tierName } from '@/src/lib/romComplexityLabels'
import ComplexityMatrix, { type MatrixProps } from './ComplexityMatrix'

/** "an 11–20 unit fleet, a 500K+ sq ft facility, and a customer new to AGVs" */
function driverSentence(result: TierResult): string {
  const phrases = result.reasons.map(r => complexityDriverPhrase(r.label))
  if (phrases.length === 0) return 'Nothing in this project pushes it above the base rate.'
  if (phrases.length === 1) return `Driven by ${phrases[0]}.`
  if (phrases.length === 2) return `Driven by ${phrases[0]} and ${phrases[1]}.`
  return `Driven by ${phrases.slice(0, -1).join(', ')}, and ${phrases[phrases.length - 1]}.`
}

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

/** The audit trail for one complexity axis: what drove it, the tier scale, and the matrix of every
 *  driver (tick it here to answer it — the same field as Step 1), in a pop-up card opened from one line
 *  in the section. While the section is withheld that line asks for the answers instead.
 *
 *  The score itself is NOT here — it rides in the section header as a
 *  `TierMeter`, visible without opening anything. What is here is only the
 *  arithmetic behind it, which matters to one reader in ten and cost four
 *  paragraphs of the page to everyone else — so it opens only on request.
 *
 *  Both axes score from project-level answers and the program's total fleet
 *  size — nothing vehicle-specific — so this is ONE fleet-wide result, never
 *  repeated per chassis. */
export default function ComplexityAxis({
  axis, result, multiplier, withheld = false, project, onPatch,
}: { axis: GateAxis; result: TierResult; multiplier: number; withheld?: boolean } & Omit<MatrixProps, 'axis' | 'result'>) {
  const [open, setOpen] = useState(false)
  const title = `${axis === 'software' ? 'Software' : 'Professional services'} complexity`

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="rom-cx-axis">
      <button type="button" className="rom-cx-toggle" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="rom-cx-toggle-name">
          {withheld ? 'Complexity — answer to price' : `${tierName(result.tier)} complexity`}
        </span>
        {!withheld && <span className="rom-cx-toggle-mult mono">{multiplier}× base rate</span>}
        <span className="rom-cx-toggle-more">{withheld ? 'Answer questions' : 'How this scored'}</span>
      </button>

      {open && (
        <div className="cmp-overlay" onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-label={title}>
          <div className="cmp-modal cx-modal" onClick={e => e.stopPropagation()}>
            <div className="cmp-head">
              <h2>{title}</h2>
              <button type="button" className="cmp-close" aria-label="Close" onClick={() => setOpen(false)}>
                <Icon name="x" size={16} />
              </button>
            </div>
            <div className="cmp-scroll cx-modal-body">
              <ComplexityMatrix
                axis={axis} result={result} project={project} onPatch={onPatch}
                multiplier={withheld ? undefined : multiplier} caption={driverSentence(result)} onDone={() => setOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
