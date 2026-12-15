'use client'

// The complexity questions as a questionnaire (spec: Step 1, Part B): one row per question — the
// question in a fixed label column, its answer (Yes/No, choice chips or a number) beside it — and its
// follow-ups as indented rows under the answer that reveals them. No points, scores or tiers:
// those belong to Pricing's configure card (rom/ComplexityMatrix). Questions, options and the fields
// they write come from the one list (content/pricing/complexity-questions.json via complexityMatrix),
// so the intake and Pricing ask the same thing into the same project field.
import { Fragment, type ReactNode } from 'react'
import Icon from '@/src/design-system/components/Icon'
import { FollowUpMarker } from './SubQuestions'
import type { CxBinding, CxOption } from '@/src/calc/complexityInputs'
import { answerOf, fixedPicks, picksOf, setAnswer, setPicks, type CxQuestion } from '@/src/lib/complexityMatrix'
import type { StoredProject } from '@/src/lib/storage'

type P = Partial<StoredProject>
type Patch = (patch: Partial<StoredProject>) => void

/** No / Yes, neither lit until answered — the order Part A uses. */
function YesNo({ value, onChange }: { value: boolean | undefined; onChange: (yes: boolean) => void }) {
  return (
    <div className="seg-toggle">
      {([false, true] as const).map(v => (
        <button key={String(v)} type="button" className={`seg-btn${value === v ? ' on' : ''}`} aria-pressed={value === v} onClick={() => onChange(v)}>
          {v ? 'Yes' : 'No'}
        </button>
      ))}
    </div>
  )
}

/** The options of a question or follow-up: a segmented control for a short pick-one list, else chips
 *  (round for pick-one, square for choose-any). Picks held by another answer (the pick-up and set-down
 *  locations) show ticked and fixed. */
function Choices({ binding, options, pick, project, onPatch, label }: {
  binding: CxBinding; options: CxOption[]; pick: 'one' | 'any'; project: P; onPatch: Patch; label: string
}) {
  const picks = picksOf(binding, project, options)
  const fixed = new Set(fixedPicks(binding, project))
  const toggle = (v: string) => {
    const on = picks.includes(v)
    const next = pick === 'one' ? (on ? [] : [v]) : on ? picks.filter(x => x !== v) : [...picks, v]
    onPatch(setPicks(binding, project, options, pick, next))
  }
  if (pick === 'one' && options.length <= 3) return (
    <div className="seg-toggle" role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" className={`seg-btn${picks.includes(o.value) ? ' on' : ''}`}
          aria-pressed={picks.includes(o.value)} onClick={() => toggle(o.value)}>{o.label}</button>
      ))}
    </div>
  )
  return (
    <div className={`cert-grid${pick === 'one' ? ' is-radio' : ''}`} role="group" aria-label={label}>
      {options.map(o => {
        const on = picks.includes(o.value), locked = fixed.has(o.value)
        return (
          <label key={o.value} className={`chk${on ? ' on' : ''}${locked ? ' is-fixed' : ''}`}>
            <input type="checkbox" checked={on} disabled={locked} onChange={() => toggle(o.value)} />
            <span className="box">{on && <Icon name="check" size={10} />}</span>
            <span>{o.label}</span>
          </label>
        )
      })}
    </div>
  )
}

/** One question as a row of an engineering form: the question in a fixed label column, its answer
 *  beside it, so every answer starts on the same vertical line. A follow-up row is indented under the
 *  answer that revealed it. Shared by the intake's Part B and the customer questionnaire. */
export function QRow({ label, hint, follow, htmlFor, children }: {
  label: ReactNode; hint?: string; follow?: boolean; htmlFor?: string; children: ReactNode
}) {
  return (
    <div className={`q-row${follow ? ' is-follow' : ''}`}>
      <label className="q-row-label" htmlFor={htmlFor}>
        <span>{label}</span>
        {hint && <span className="q-hint">{hint}</span>}
      </label>
      {/* .fld gives text boxes and dropdowns the form's field styling. */}
      <div className="q-row-answer fld">{children}</div>
    </div>
  )
}

/** A block of QRows. */
export const QRows = ({ children }: { children: ReactNode }) => <div className="q-rows">{children}</div>

export default function QuestionList({ questions, project, onPatch }: { questions: CxQuestion[]; project: P; onPatch: Patch }) {
  return (
    <QRows>
      {questions.map(q => {
        if (q.kind === 'number') {
          const f = q.answer?.number as 'facilitySizeSqFt' | 'pickDropLocationCount'
          return (
            <QRow key={q.id} label={q.label} htmlFor={`q-${q.id}`}>
              <div className="input-with-unit">
                <input
                  id={`q-${q.id}`} type="number" min={0} step={1} inputMode="numeric" className="mono" placeholder="0"
                  value={project[f] ?? ''}
                  onChange={e => onPatch({ [f]: e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))) })}
                />
                {q.unit && <div className="unit">{q.unit}</div>}
              </div>
            </QRow>
          )
        }
        if (q.kind === 'any') return (
          <QRow key={q.id} label={q.label} hint="Choose any">
            <Choices binding={q.answer ?? {}} options={q.options ?? []} pick="any" project={project} onPatch={onPatch} label={q.label} />
          </QRow>
        )
        // Yes / No, with its follow-ups as rows under a Yes. Read-only follow-ups show an answer asked
        // elsewhere (a number), so they aren't asked here.
        const answer = answerOf(q, project)
        const followUps = (q.followUps ?? []).filter(fu => !fu.readonly)
        return (
          <Fragment key={q.id}>
            <QRow label={<>{q.label}{followUps.length > 0 && <FollowUpMarker />}</>}>
              <YesNo value={answer} onChange={v => onPatch(setAnswer(q, project, v))} />
            </QRow>
            {answer === true && followUps.map(fu => (
              <QRow key={fu.id} label={fu.label} hint={fu.pick === 'any' ? 'Choose any' : undefined} follow>
                <Choices binding={fu.answer} options={fu.options} pick={fu.pick} project={project} onPatch={onPatch} label={`${q.label}: ${fu.label}`} />
              </QRow>
            ))}
          </Fragment>
        )
      })}
    </QRows>
  )
}
