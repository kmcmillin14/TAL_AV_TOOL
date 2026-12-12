import { STEP_LABEL, stepNumber } from '@/src/lib/features'

// Step 00's three ways in (spec: Step 00, *Three ways in*): one question, answered by the user's situation.
// Each card names what the user has, says what happens next, and where it starts.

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
  /** The user's situation, in their words. */
  title: string
  detail: string
  /** The step this card opens (step id). */
  startStep: number
  cta: string
  onClick: () => void
  icon: React.ReactNode
}

export default function EntryCards({ onImport, onEvaluate, onSize }: {
  onImport: () => void; onEvaluate: () => void; onSize: () => void
}) {
  const cards: EntryCard[] = [
    { title: 'I don’t know which vehicle fits yet', detail: 'Answer the site and load questions; we show which vehicles qualify.',
      startStep: 1, cta: 'Answer questions', onClick: onEvaluate,
      icon: svg(<><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><path d="m9 14 2 2 4-4" /></>) },
    { title: 'The customer filled in the questionnaire', detail: 'Import their PDF or a saved .json; we show which vehicles qualify.',
      startStep: 2, cta: 'Import file', onClick: onImport,
      icon: svg(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>) },
    { title: 'I already know the vehicle', detail: 'Pick it from the library and go straight to fleet sizing.',
      startStep: 2, cta: 'Open library', onClick: onSize,
      icon: svg(<><rect x="3" y="12" width="4" height="9" rx="1" /><rect x="10" y="7" width="4" height="14" rx="1" /><rect x="17" y="3" width="4" height="18" rx="1" /></>) },
  ]
  return (
    <section aria-labelledby="entry-q">
      <h2 id="entry-q" className="entry-q">How do you want to start?</h2>
      <div className="entry-grid">
        {cards.map((c, i) => {
          const starts = `Starts at ${stepNumber(c.startStep)} ${STEP_LABEL[c.startStep]}`
          return (
            <button key={c.title} type="button" className={`entry-card${i === 0 ? ' is-primary' : ''}`} onClick={c.onClick}
              aria-label={`${c.title}. ${c.detail} ${starts}.`}>
              <span className="entry-card-body">
                <span className="entry-card-icon" aria-hidden>{c.icon}</span>
                <h3>{c.title}</h3>
                <p>{c.detail}</p>
                <span className="entry-card-cta">{c.cta}{chevron}</span>
              </span>
              <span className="entry-card-start" aria-hidden>{starts}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
