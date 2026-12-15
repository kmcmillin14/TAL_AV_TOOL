'use client'

// One complexity section's questions (spec: Pricing, *Configure rows*; Step 1, Part B): every question
// with its answer and points, and under a Yes its follow-ups, joined to it by a rule. Questions and
// points come from content/pricing/complexity-questions.json; answers read and write the project's own
// fields (src/lib/complexityMatrix.ts). ComplexityQuestions is the ONE list both Pricing's card and the
// intake's Part B render, so their questions, options and points can't drift.
//
// Layout is one fixed grid — question · answer · note · points — so every control and number sits on
// one vertical line and nothing shifts as questions are answered. The gauge on top is one continuous
// track; its fill and knob glide to a new score instead of jumping.
import Link from 'next/link'
import { bandFor, maxScore, type CxFollowUp, type CxOption, type CxQuestion } from '@/src/calc/complexityInputs'
import type { TierResult } from '@/src/calc/scoreTier'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { tierName } from '@/src/lib/romComplexityLabels'
import {
  answerOf, answerRestAsShown, bindingFields, fixedPicks, hasUnanswered, isOn, picksOf, QUESTIONS, SCORING, setAnswer, setPicks, shownAnswer,
} from '@/src/lib/complexityMatrix'
import type { StoredProject } from '@/src/lib/storage'
import { questionSource, type AnswerSource } from '@/src/lib/answerSources'

export interface MatrixProps {
  axis: GateAxis
  result: TierResult
  project: StoredProject
  onPatch: (patch: Partial<StoredProject>) => void
  /** The section's rate multiplier for the tier, shown beside the tier name once priced. */
  multiplier?: number
  /** Closes the card the matrix sits in. */
  onDone?: () => void
}

const FLAG_NAME = { review: 'Engineering review', unavailable: 'Not currently available' } as const
const SOURCE_NAME: Record<AnswerSource, string> = { questionnaire: 'From questionnaire', intake: 'From intake', pricing: 'Answered here' }

const pct = (n: number, max: number) => `${max > 0 ? (Math.min(n, max) / max) * 100 : 0}%`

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
export function YesNo({ value, onChange, label, disabled }: { value: boolean | undefined; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <span className="seg-toggle cx-seg" role="group" aria-label={label}>
      {([true, false] as const).map(v => (
        <button
          key={String(v)} type="button" className={`seg-btn${value === v ? ' on' : ''}`}
          aria-pressed={value === v} disabled={disabled} onClick={() => onChange(v)}
        >
          {v ? 'Yes' : 'No'}
        </button>
      ))}
    </span>
  )
}


/** Points cell: a filled chip when the question scores, the points it would add otherwise. */
const Pts = ({ n, on }: { n: number; on: boolean }) =>
  <span className={`cx-pts mono${on ? ' is-on' : ''}`}>{on ? `+${n}` : n}</span>

/** One option chip: its label and what picking it does — points, or a flag. */
function Opt({ o, on, fixed, disabled, onToggle }: {
  o: CxOption; on: boolean; fixed?: boolean; disabled?: boolean; onToggle: () => void
}) {
  // A fixed pick is an answer the intake's Part A (or the questionnaire) holds in its own field.
  return (
    <button
      type="button" className={`cx-opt${on ? ' is-on' : ''}${o.flag ? ` is-${o.flag}` : ''}`}
      aria-pressed={on} disabled={disabled || fixed} onClick={onToggle}
      title={fixed ? 'Answered elsewhere on the project' : o.flag ? FLAG_NAME[o.flag] : undefined}
    >
      <span>{o.label}</span>
      {o.flag
        ? <span className="cx-opt-flag">{o.flag === 'review' ? 'Review' : 'Not available'}</span>
        : o.points != null && <span className="cx-opt-pts mono">{o.points ? `+${o.points}` : '0'}</span>}
    </button>
  )
}

/** A follow-up (or a choose-any question's own options) as a row of chips. */
function Options({ binding, options, pick, readonly, readonlyNote, project, onPatch, label }: {
  binding: CxFollowUp['answer']; options: CxOption[]; pick: 'one' | 'any'; readonly?: boolean
  /** Where a read-only answer is asked, e.g. a link to it. */
  readonlyNote?: React.ReactNode
  project: StoredProject; onPatch: (patch: Partial<StoredProject>) => void; label: string
}) {
  const picks = picksOf(binding, project, options)
  const fixed = new Set(fixedPicks(binding, project))
  const toggle = (v: string) => {
    const on = picks.includes(v)
    const next = pick === 'one' ? (on ? [] : [v]) : on ? picks.filter(x => x !== v) : [...picks, v]
    onPatch(setPicks(binding, project, options, pick, next))
  }
  return (
    <div className="cx-opts" role="group" aria-label={label}>
      {options.map(o => (
        <Opt key={o.value} o={o} on={picks.includes(o.value)} fixed={fixed.has(o.value)} disabled={readonly} onToggle={() => toggle(o.value)} />
      ))}
      {readonly && <span className="cx-opts-src">{readonlyNote ?? (picks.length ? 'from the project' : 'not answered')}</span>}
    </div>
  )
}

export interface QuestionsProps {
  axis: GateAxis
  result: TierResult
  project: StoredProject
  onPatch: (patch: Partial<StoredProject>) => void
  /** Pricing: say on each answered row where its answer came from. */
  showSource?: boolean
  /** Fields another part of the page asks (the intake's Part A): a question reading one shows its
   *  answer read-only, with `askedAt` (e.g. a link up to it) — one question, asked once. */
  askedElsewhere?: ReadonlySet<string>
  askedAt?: React.ReactNode
  /** The same, while that answer is still blank. */
  askFirst?: React.ReactNode
  /** Where the custom-load row's load types are answered. */
  loadTypesHref: string
}

/** The question rows of one axis — the list Pricing's card and the intake's Part B share. */
export function ComplexityQuestions({ axis, result, project, onPatch, showSource, askedElsewhere, askedAt, askFirst, loadTypesHref }: QuestionsProps) {
  const questions = QUESTIONS[axis]
  // Points a question scores now: its own key and every option key under it.
  const keysOf = (q: CxQuestion) => result.reasons
    .filter(r => r.label === q.id || r.label.startsWith(`${q.id}.`) || (q.bands ?? []).some(b => b.key === r.label))
  const scoredFor = (q: CxQuestion) => keysOf(q).reduce((s, r) => s + r.points, 0)
  const scores = (q: CxQuestion) => keysOf(q).length > 0
  const elsewhere = (q: CxQuestion) => !!askedElsewhere && bindingFields(q.answer).some(f => askedElsewhere.has(f))
  const source = (q: CxQuestion) => {
    const s = showSource ? questionSource(q, project) : undefined
    return s ? SOURCE_NAME[s] : ''
  }

  const followUps = (q: CxQuestion, locked: boolean) => (
    <div className="cx-follow">
      {(q.followUps ?? []).map(fu => (
        <div key={fu.id} className="cx-fu">
          <span className="cx-fu-label">{fu.label}{fu.pick === 'any' && <em> · choose any</em>}</span>
          <Options binding={fu.answer} options={fu.options} pick={fu.pick} readonly={fu.readonly || locked}
            readonlyNote={locked ? askedAt : undefined}
            project={project} onPatch={onPatch} label={`${q.label}: ${fu.label}`} />
        </div>
      ))}
    </div>
  )

  const row = (q: CxQuestion) => {
    const pts = <Pts n={scores(q) ? scoredFor(q) : q.points ?? 0} on={scores(q)} />
    if (q.kind === 'yesno') {
      const answer = answerOf(q, project), answered = answer !== undefined, on = isOn(q, project)
      const locked = elsewhere(q)
      const note = locked ? (answered ? askedAt : askFirst) : answered ? source(q) : shownAnswer(q, project) ? 'counted as Yes' : 'counted as No'
      return (
        <li key={q.id} className="cx-q">
          <div className={`cx-row${on ? ' is-on' : ''}${answered ? '' : ' is-unanswered'}`}>
            <span className="cx-name">{q.label}</span>
            <span className="cx-answer"><YesNo value={answer} label={q.label} disabled={locked} onChange={v => onPatch(setAnswer(q, project, v))} /></span>
            <span className="cx-note">{note}</span>
            {pts}
          </div>
          {answer && q.followUps?.length ? followUps(q, locked) : null}
        </li>
      )
    }
    if (q.kind === 'any') {
      const n = picksOf(q.answer ?? {}, project, q.options ?? []).length
      const src = n ? source(q) : ''
      return (
        <li key={q.id} className="cx-q">
          <div className={`cx-row${scores(q) ? ' is-on' : ''}`}>
            <span className="cx-name">{q.label}</span>
            <span className="cx-answer" />
            <span className="cx-note">{n ? `${n} chosen${src ? ` · ${src}` : ''}` : 'choose any'}</span>
            <Pts n={scoredFor(q)} on={scores(q)} />
          </div>
          <div className="cx-follow">
            <div className="cx-fu">
              <Options binding={q.answer ?? {}} options={q.options ?? []} pick="any" project={project} onPatch={onPatch} label={q.label} />
            </div>
          </div>
        </li>
      )
    }
    if (q.kind === 'number') {
      // Typed exactly, or picked as a band (a chip writes the band's lower bound) — the same field.
      const f = q.answer?.number as 'facilitySizeSqFt' | 'pickDropLocationCount'
      const value = project[f], band = bandFor(q.bands, value ?? null)
      return (
        <li key={q.id} className="cx-q">
          <div className={`cx-row${scores(q) ? ' is-on' : ''}${value == null ? ' is-unanswered' : ''}`}>
            <span className="cx-name">{q.label}</span>
            <span className="cx-answer cx-num">
              <input
                type="number" min={0} step={1} inputMode="numeric" aria-label={`${q.label}, exact`}
                value={value ?? ''} placeholder="exact"
                onChange={e => {
                  const n = e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value)))
                  if (n === null || Number.isFinite(n)) onPatch({ [f]: n })
                }}
              />
              {q.unit && <span className="cx-unit">{q.unit}</span>}
            </span>
            <span className="cx-note">{value == null ? 'not answered' : source(q)}</span>
            {pts}
          </div>
          <div className="cx-follow">
            <div className="cx-fu">
              <div className="cx-opts" role="group" aria-label={q.label}>
                {(q.bands ?? []).map(bd => (
                  <Opt key={bd.key} o={{ value: bd.key, label: bd.label, points: bd.points }} on={band?.key === bd.key}
                    onToggle={() => onPatch({ [f]: band?.key === bd.key ? null : bd.min })} />
                ))}
              </div>
            </div>
          </div>
        </li>
      )
    }
    // Decided elsewhere: the sized fleet, or the intake's load types.
    const load = q.kind === 'load', on = scores(q)
    const band = q.kind === 'fleet' ? result.reasons.map(r => q.bands?.find(b => b.key === r.label)).find(Boolean) : undefined
    return (
      <li key={q.id} className="cx-q">
        <div className={`cx-row is-shown${on ? ' is-on' : ''}${load && on ? ' is-review' : ''}`}>
          <span className="cx-name">{q.label}</span>
          <span className="cx-answer cx-source">
            {load ? <Link href={loadTypesHref}>Intake load types</Link> : 'Sizing result'}
          </span>
          <span className="cx-note">{load ? (on ? 'engineering review' : 'standard loads') : band ? band.label : 'under 6 vehicles'}</span>
          {pts}
        </div>
      </li>
    )
  }

  const asked = questions.filter(q => q.kind !== 'fleet' && q.kind !== 'load')
  const shown = questions.filter(q => q.kind === 'fleet' || q.kind === 'load')
  return <>
    <h3 className="cx-group">Questions</h3>
    <ul>{asked.map(row)}</ul>
    {shown.length > 0 && <>
      <h3 className="cx-group">From the project</h3>
      <ul>{shown.map(row)}</ul>
    </>}
  </>
}

/** The score and the tier it lands in, as one gauge — the card's header, and Part B's. */
export function ComplexityScore({ axis, result, multiplier }: { axis: GateAxis; result: TierResult; multiplier?: number }) {
  const { tier2: t2, tier3: t3 } = SCORING[axis].thresholds
  const max = maxScore(QUESTIONS[axis])
  return (
    <>
      <div className="cx-hero">
        <span className="cx-eyebrow">Scored tier</span>
        <span className="cx-eyebrow">Score</span>
        <div className="cx-hero-tier">
          <b>{tierName(result.tier)}</b>
          {multiplier != null && <span className="mono">{multiplier}× base rate</span>}
        </div>
        <div className="cx-hero-score">
          <b className="mono">{result.score}</b><span className="mono">/ {max}</span>
        </div>
      </div>
      <Gauge result={result} max={max} t2={t2} t3={t3} />
    </>
  )
}

export default function ComplexityMatrix({ axis, result, project, onPatch, multiplier, onDone }: MatrixProps) {
  const unanswered = hasUnanswered(axis, project)
  return (
    <div className="cx-matrix">
      <div className="cx-top"><ComplexityScore axis={axis} result={result} multiplier={multiplier} /></div>
      <ComplexityQuestions axis={axis} result={result} project={project} onPatch={onPatch} showSource
        loadTypesHref={`/projects/${project.id}/step1#section-01`} />

      {(onDone || unanswered) && (
        <div className="cx-foot">
          {unanswered && (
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
