'use client'

// One complexity section's questions on Pricing's configure card (spec: Pricing, *Configure rows*):
// every question with its answer and points, and under a Yes its follow-ups, joined to it by a rule.
// Questions and points come from content/pricing/complexity-questions.json; answers read and write the
// project's own fields (src/lib/complexityMatrix.ts) — the same fields the intake's Part B asks as a
// plain questionnaire (src/components/QuestionList.tsx), so the two can't disagree.
//
// Layout is one fixed grid — question · answer · note · points — so every control and number sits on
// one vertical line and nothing shifts as questions are answered. On top: the priced range and the
// tier scale, each tier with its price, so an answer's effect on the money is visible.
import Link from 'next/link'
import TypedInput from '@/src/components/TypedInput'
import { bandFor, type CxFollowUp, type CxOption, type CxQuestion } from '@/src/calc/complexityInputs'
import type { TierResult } from '@/src/calc/scoreTier'
import type { PriceRange } from '@/src/calc/fleetSellPrice'
import { PRICING_ASSUMPTIONS, SCORING } from '@/src/lib/pricingContent'
import type { GateAxis } from '@/src/lib/romComplexityFromProject'
import { tierName } from '@/src/lib/romComplexityLabels'
import {
  answerOf, answerRestAsShown, fixedPicks, hasUnanswered, isOn, notStarted, picksOf, QUESTIONS, setAnswer, setPicks, shownAnswer, wholeCount,
} from '@/src/lib/complexityMatrix'
import type { StoredProject } from '@/src/lib/storage'
import { questionSource, type AnswerSource } from '@/src/lib/answerSources'

export interface MatrixProps {
  axis: GateAxis
  result: TierResult
  project: StoredProject
  onPatch: (patch: Partial<StoredProject>) => void
  /** The section's priced range (after the ± band); absent until the section can be priced. */
  price?: PriceRange
  /** What the price holds beyond the tier, e.g. *with licenses*. */
  priceNote?: string
  /** The answers still blocking the price (pricingGate's missing labels). */
  missing?: string[]
  /** Closes the card the matrix sits in. */
  onDone?: () => void
}

const FLAG_NAME = { review: 'Engineering review', unavailable: 'Not currently available' } as const
const SOURCE_NAME: Record<AnswerSource, string> = { questionnaire: 'From questionnaire', intake: 'From intake', pricing: 'Answered here' }

/** What a tier costs, compact: $90K, $162K, $6.8K. */
const kUsd = (n: number) => `$${+(n / 1000).toFixed(1)}K`

/** The tier scale: Tier 1 · 2 · 3 (and the review zone when the axis has one), each with what it
 *  costs and the points it spans; the score's step is outlined and carries the score. Equal widths:
 *  the scale reads as steps of price, not as a share of some maximum score. */
export function TierScale({ axis, result, pending }: {
  axis: GateAxis; result: TierResult
  /** Still missing answers: show the scale without a tier picked out. */
  pending?: boolean
}) {
  const { tier2: t2, tier3: t3, review } = SCORING[axis].thresholds
  const base = axis === 'software' ? PRICING_ASSUMPTIONS.softwareBasePrice : PRICING_ASSUMPTIONS.integrationBasePrice
  const mult = axis === 'software' ? PRICING_ASSUMPTIONS.softwareMultipliers : PRICING_ASSUMPTIONS.integrationMultipliers
  const tierStep = (t: 1 | 2 | 3, pts: string) =>
    ({ key: String(t), name: tierName(t), price: kUsd(base * mult[String(t) as '1' | '2' | '3']), pts, here: !pending && result.tier === t && !result.needsReview })
  const steps = [
    tierStep(1, `0–${t2 - 1} pts`),
    tierStep(2, `${t2}–${t3 - 1}`),
    tierStep(3, review != null ? `${t3}–${review - 1}` : `${t3}+`),
    ...(review != null ? [{ key: 'review', name: 'Review', price: 'TAL engineering', pts: `${review}+`, here: !pending && result.needsReview }] : []),
  ]
  return (
    <ol className="cx-scale" aria-label={pending ? 'Tiers: not scored yet' : `Score ${result.score}: ${tierName(result.tier)}${result.needsReview ? ', engineering review' : ''}`}>
      {steps.map(s => (
        <li key={s.key} className={[s.here && 'is-here', s.key === 'review' && 'is-review'].filter(Boolean).join(' ') || undefined}>
          {s.here && <span className="cx-scale-pin mono">{result.score}</span>}
          <b>{s.name}</b>
          <span>{s.price}</span>
          <span className="cx-scale-pts mono">{s.pts}</span>
        </li>
      ))}
    </ol>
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
function Options({ binding, options, pick, readonly, project, onPatch, label }: {
  binding: CxFollowUp['answer']; options: CxOption[]; pick: 'one' | 'any'; readonly?: boolean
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
      {readonly && <span className="cx-opts-src">{picks.length ? 'from Intake' : 'not answered on Intake'}</span>}
    </div>
  )
}

interface QuestionsProps {
  axis: GateAxis
  result: TierResult
  project: StoredProject
  onPatch: (patch: Partial<StoredProject>) => void
  /** Pricing: say on each answered row where its answer came from. */
  showSource?: boolean
  /** Where the custom-load row's load types are answered. */
  loadTypesHref: string
}

/** The question rows of one axis, with their points and sources. */
function ComplexityQuestions({ axis, result, project, onPatch, showSource, loadTypesHref }: QuestionsProps) {
  const questions = QUESTIONS[axis]
  // Points a question scores now: its own key and every option key under it.
  const keysOf = (q: CxQuestion) => result.reasons
    .filter(r => r.label === q.id || r.label.startsWith(`${q.id}.`) || (q.bands ?? []).some(b => b.key === r.label))
  const scoredFor = (q: CxQuestion) => keysOf(q).reduce((s, r) => s + r.points, 0)
  const scores = (q: CxQuestion) => keysOf(q).length > 0
  const source = (q: CxQuestion) => {
    const s = showSource ? questionSource(q, project) : undefined
    return s ? SOURCE_NAME[s] : ''
  }

  const followUps = (q: CxQuestion) => (
    <div className="cx-follow">
      {(q.followUps ?? []).map(fu => (
        <div key={fu.id} className="cx-fu">
          <span className="cx-fu-label">{fu.label}{fu.pick === 'any' && <em> · choose any</em>}</span>
          <Options binding={fu.answer} options={fu.options} pick={fu.pick} readonly={fu.readonly}
            project={project} onPatch={onPatch} label={`${q.label}: ${fu.label}`} />
        </div>
      ))}
    </div>
  )

  const row = (q: CxQuestion) => {
    const pts = <Pts n={scores(q) ? scoredFor(q) : q.points ?? 0} on={scores(q)} />
    if (q.kind === 'yesno') {
      const answer = answerOf(q, project), answered = answer !== undefined, on = isOn(q, project)
      const note = answered ? source(q) : shownAnswer(q, project) ? 'counted as Yes' : 'counted as No'
      return (
        <li key={q.id} className="cx-q">
          <div className={`cx-row${on ? ' is-on' : ''}${answered ? '' : ' is-unanswered'}`}>
            <span className="cx-name">{q.label}</span>
            <span className="cx-answer"><YesNo value={answer} label={q.label} onChange={v => onPatch(setAnswer(q, project, v))} /></span>
            <span className="cx-note">{note}</span>
            {pts}
          </div>
          {answer && q.followUps?.length ? followUps(q) : null}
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
            <span className="cx-note">{n ? `${n} chosen${src ? ` · ${src}` : ''}` : q.pick === 'one' ? 'choose one' : 'choose any'}</span>
            <Pts n={scoredFor(q)} on={scores(q)} />
          </div>
          <div className="cx-follow">
            <div className="cx-fu">
              <Options binding={q.answer ?? {}} options={q.options ?? []} pick={q.pick ?? 'any'} project={project} onPatch={onPatch} label={q.label} />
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
              <TypedInput
                type="number" min={0} step={1} inputMode="numeric" aria-label={`${q.label}, exact`}
                shown={String(value ?? '')} placeholder="exact" onText={raw => onPatch({ [f]: wholeCount(raw) })}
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

/** The card's header: the priced range (or what still blocks it) over the tier scale. */
function ComplexityScore({ axis, result, project, price, priceNote, missing }: Pick<MatrixProps, 'axis' | 'result' | 'project' | 'price' | 'priceNote' | 'missing'>) {
  const pending = notStarted(axis, project, result.score)
  return (
    <>
      <div className="cx-hero">
        <div className="cx-hero-tier">
          {pending ? <span>No tier yet</span> : <><b>{tierName(result.tier)}</b><span>Score {result.score}</span></>}
        </div>
        <div className="cx-hero-price">
          {price ? <><b>{kUsd(price.low)} – {kUsd(price.high)}</b>{priceNote && <span> {priceNote}</span>}</> : <span>Not priced yet</span>}
        </div>
      </div>
      <TierScale axis={axis} result={result} pending={pending} />
      {missing && missing.length > 0 && (
        <p className="cx-missing">
          <b>{missing.length === 1 ? '1 answer' : `${missing.length} answers`} left before this is priced:</b> {missing.join(', ')}.
        </p>
      )}
    </>
  )
}

export default function ComplexityMatrix({ axis, result, project, onPatch, price, priceNote, missing, onDone }: MatrixProps) {
  const unanswered = hasUnanswered(axis, project)
  return (
    <div className="cx-matrix">
      <div className="cx-top"><ComplexityScore axis={axis} result={result} project={project} price={price} priceNote={priceNote} missing={missing} /></div>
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
