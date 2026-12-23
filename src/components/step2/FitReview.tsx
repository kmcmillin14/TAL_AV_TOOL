'use client'

// *Review this vehicle's fit* (spec: Step 02). Every check behind the verdict, in the same order on every
// vehicle: what the site asks, what the vehicle offers, and a link to the question. The desktop card opens it as a dialog; the phone
// sheet shows the same list.
import { Fragment, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import Icon from '@/src/design-system/components/Icon'
import TrafficLight from '@/src/design-system/components/TrafficLight'
import type { FitCheck } from '@/src/lib/fitChecks'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { QualificationResult } from '@/src/calc/types'

/** The count above the list, worst first. */
const TALLY: Array<{ tone: string; text: (n: number) => string; has: (c: FitCheck) => boolean }> = [
  { tone: 'fail', text: n => (n === 1 ? '1 rules it out' : `${n} rule it out`), has: c => c.state === 'fail' },
  { tone: 'soft', text: n => `${n} to review`, has: c => c.state === 'soft' && !c.unanswered },
  { tone: 'skip', text: n => `${n} not answered`, has: c => c.state === 'skip' || !!c.unanswered },
  { tone: 'pass', text: n => (n === 1 ? '1 passes' : `${n} pass`), has: c => c.state === 'pass' },
  { tone: 'off', text: n => `${n} N/A`, has: c => c.state === 'off' && !c.noData },
  { tone: 'off', text: n => `${n} no data`, has: c => !!c.noData },
]

export function FitList({ checks, vehicleName }: { checks: FitCheck[]; vehicleName: string }) {
  const { id } = useParams<{ id: string }>()
  return (
    <div className="fit-list">
      <div className="fit-tally">
        {TALLY.map(t => ({ ...t, n: checks.filter(t.has).length })).filter(t => t.n > 0).map(t => (
          <span key={t.text(t.n)}><span className={`vgt-dot ${t.tone}`} aria-hidden="true" />{t.text(t.n)}</span>
        ))}
      </div>
      <div className="fit-row fit-cols" aria-hidden="true"><span /><span /><span>This site</span><span>{vehicleName}</span><span /></div>
      {checks.map((c, i) => (
        <Fragment key={c.key}>
          {c.group !== checks[i - 1]?.group && <h3>{c.group}</h3>}
          <div className={`fit-row is-${c.state}`}>
            <span className={`vgt-dot ${c.unanswered ? 'skip' : c.state}`} role="img" aria-label={c.badge} title={c.badge} />
            <div>
              <b>{c.name}</b>
              {c.reason && <p>{c.reason}</p>}
            </div>
            <span className="fit-v" data-k="This site">{c.site}</span>
            <span className="fit-v" data-k={vehicleName}>{c.vehicle}</span>
            {c.section && <Link href={`/projects/${id}/step1#${c.section}`} aria-label={`Change ${c.name} in Intake`}>{c.state === 'skip' || c.unanswered ? 'Answer' : 'Change'}</Link>}
          </div>
        </Fragment>
      ))}
    </div>
  )
}

export default function FitReview({ vehicle, result, checks, inProcess, onClose }: {
  vehicle: Vehicle; result: QualificationResult; checks: FitCheck[]; inProcess: boolean; onClose: () => void
}) {
  // A native dialog: it traps focus, closes on Esc and gives focus back to the card.
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="fit-dialog" aria-label={`${vehicle.name} fit`} onClose={onClose}
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <div className="fit-dialog-in">
        <div className="fit-head">
          {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnail sized by CSS */}
          {vehicle.display.heroImage && <img src={vehicle.display.heroImage} alt="" />}
          <h2>{vehicle.name}</h2>
          {inProcess ? <span className="veh-eval-wip"><Icon name="warn" size={13} /> Eval in process</span> : <TrafficLight status={result.status} />}
          <button type="button" className="cmp-close" aria-label="Close" onClick={() => ref.current?.close()}><Icon name="x" size={16} /></button>
        </div>
        <div className="fit-body"><FitList checks={checks} vehicleName={vehicle.name} /></div>
      </div>
    </dialog>
  )
}
