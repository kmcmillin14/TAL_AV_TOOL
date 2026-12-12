import { STEP_LABEL, stepNumber, visibleSteps } from '@/src/lib/features'

// Step 00's three ways in (spec: Step 00, *Three ways in*): peer cards in order of the step they start at,
// each with a strip of the steps it takes to the ROM.

const svg = (paths: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {paths}
  </svg>
)

const chevron = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <polyline points="9 18 15 12 9 6" />
  </svg>
)

interface EntryCard {
  title: string
  detail: string
  /** The step this card opens (step id); earlier steps show as skipped in the strip. */
  startStep: number
  /** A lead-in before the first step, e.g. "Upload". */
  via?: string
  /** Whether step 02 shows fit verdicts on this path ("Vehicle fit") or plain cards ("Vehicle library"). */
  fit: boolean
  cta: string
  onClick: () => void
  icon: React.ReactNode
}

/** Short step names for the strips (the ribbon shows the long ones). Step 02 names its mode. */
const stripLabel = (id: number, fit: boolean): string =>
  id === 2 ? (fit ? 'Vehicle fit' : 'Vehicle library')
    : ({ 1: 'Intake', 3: 'Sizing', 5: 'Pricing', 6: 'ROM' } as Record<number, string>)[id]

/** The workflow in miniature, one segment per step: the step the card opens in red, steps it skips
 *  greyed. Inside the card's button, so it is plain spans and hidden from screen readers; the button's
 *  label names the starting step instead. */
function StepStrip({ startStep, via, fit }: Pick<EntryCard, 'startStep' | 'via' | 'fit'>) {
  return (
    <span className="entry-road" aria-hidden>
      {via && <span className="entry-road-seg entry-road-via">{via}</span>}
      {visibleSteps().filter(id => id !== 0).map(id => (
        <span key={id} className={`entry-road-seg${id === startStep ? ' is-start' : id < startStep ? ' is-skipped' : ''}`}>
          <span className="entry-road-n">{stepNumber(id)}</span>
          {stripLabel(id, fit)}
        </span>
      ))}
    </span>
  )
}

export default function EntryCards({ onImport, onEvaluate, onSize }: {
  onImport: () => void; onEvaluate: () => void; onSize: () => void
}) {
  const cards: EntryCard[] = [
    { title: 'Vehicle Qualification', detail: 'Answer the site and load questions, then see which vehicles fit.',
      startStep: 1, fit: true, cta: 'Answer site questions', onClick: onEvaluate,
      icon: svg(<><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><path d="m9 14 2 2 4-4" /></>) },
    { title: 'Import intake form', detail: 'The customer’s answers are already in — .pdf questionnaire or saved .json.',
      startStep: 2, via: 'Upload', fit: true, cta: 'Choose a file', onClick: onImport,
      icon: svg(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></>) },
    { title: 'Size a fleet', detail: 'You already know the vehicle — browse the library, then size.',
      startStep: 2, fit: false, cta: 'Open the library', onClick: onSize,
      icon: svg(<><rect x="3" y="12" width="4" height="9" rx="1" /><rect x="10" y="7" width="4" height="14" rx="1" /><rect x="17" y="3" width="4" height="18" rx="1" /></>) },
  ]
  return (
    <div className="entry-grid">
      {cards.map(c => (
        <button key={c.title} type="button" className="entry-card" onClick={c.onClick}
          aria-label={`${c.title}. ${c.detail} Starts at ${stepNumber(c.startStep)} ${c.startStep === 2 ? stripLabel(2, c.fit) : STEP_LABEL[c.startStep]}.`}>
          <span className="entry-card-body">
            <span className="entry-card-icon" aria-hidden>{c.icon}</span>
            <h3>{c.title}</h3>
            <p>{c.detail}</p>
            <span className="entry-card-cta">{c.cta}{chevron}</span>
          </span>
          <StepStrip startStep={c.startStep} via={c.via} fit={c.fit} />
        </button>
      ))}
    </div>
  )
}
