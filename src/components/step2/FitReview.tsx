'use client'

// *Review this vehicle's fit* (spec: Step 02). Every check behind the verdict, problems first: what the site
// asks, what the vehicle offers, and a link to the question. The desktop card opens it as a dialog; the phone
// sheet shows the same list.
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import Icon from '@/src/design-system/components/Icon'
import TrafficLight from '@/src/design-system/components/TrafficLight'
import type { FitCheck } from '@/src/lib/fitChecks'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { QualificationResult } from '@/src/calc/types'

const GROUPS: Array<{ title: string; tone: string; has: (c: FitCheck) => boolean }> = [
  { title: 'Rules it out', tone: 'fail', has: c => c.state === 'fail' },
  { title: 'Needs a review', tone: 'soft', has: c => c.state === 'soft' && !c.unanswered },
  { title: 'Not answered', tone: 'skip', has: c => c.state === 'skip' || !!c.unanswered },
  { title: 'Left to another vehicle', tone: 'off', has: c => c.state === 'off' },
  { title: 'Passes', tone: 'pass', has: c => c.state === 'pass' },
]

export function FitList({ checks, vehicleName }: { checks: FitCheck[]; vehicleName: string }) {
  const { id } = useParams<{ id: string }>()
  return (
    <div className="fit-list">
      {GROUPS.map(({ title, tone, has }) => {
        const rows = checks.filter(has)
        if (!rows.length) return null
        const head = <>{title} <span>{rows.length}</span></>
        const body = (
          <div className="fit-rows">
            <div className="fit-row fit-cols" aria-hidden="true"><span /><span /><span>This site</span><span>{vehicleName}</span><span /></div>
            {rows.map(c => (
              <div key={c.key} className="fit-row">
                <span className={`vgt-dot ${c.unanswered ? 'skip' : c.state}`} aria-hidden="true" />
                <div className="fit-what">
                  <b>{c.name}</b>
                  {c.state !== 'pass' && c.state !== 'skip' && c.reason && <p>{c.reason}</p>}
                </div>
                <span className="fit-v" data-k="This site">{c.site ?? c.group}</span>
                <span className="fit-v" data-k={vehicleName}>{c.vehicle ?? c.badge}</span>
                <Link href={`/projects/${id}/step1#${c.section}`} aria-label={`Change ${c.name} in Intake`}>{c.state === 'skip' || c.unanswered ? 'Answer' : 'Change'}</Link>
              </div>
            ))}
          </div>
        )
        return tone === 'pass'
          ? <details key={title} className="fit-group is-pass"><summary>{head}</summary>{body}</details>
          : <section key={title} className={`fit-group is-${tone}`}><h3>{head}</h3>{body}</section>
      })}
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
