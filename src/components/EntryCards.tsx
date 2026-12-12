// Step 00's three ways in (spec: Step 00, *Three ways in*) and the opening page's two: peer cards, each
// with the path it takes to the ROM.
export const ROAD_AFTER = ['Chassis Evaluation & Fleet Library', 'Fleet Sizing', 'Pricing', 'ROM']
export const entrySvg = (paths: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {paths}
  </svg>
)

const chevron = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <polyline points="9 18 15 12 9 6" />
  </svg>
)

export interface EntryCardSpec {
  title: string
  detail: string
  /** The steps this way in takes to the ROM; the first is where the card opens (shown bold). */
  path: string[]
  cta: string
  onClick: () => void
  icon: React.ReactNode
  /** Outlined call to action — for the second of two choices. */
  secondary?: boolean
}

/** Peer cards, one per way in, each with its path to the ROM under it. Used by Step 00 (three ways in)
 *  and the opening page (new project / previous revision). */
export function EntryCardGrid({ cards }: { cards: EntryCardSpec[] }) {
  return (
    <div className="entry-grid" style={{ '--entry-cols': cards.length } as React.CSSProperties}>
      {cards.map(c => (
        <div key={c.title} className="entry-col">
          <button type="button" className="entry-card" onClick={c.onClick}>
            <span className="entry-card-icon" aria-hidden>{c.icon}</span>
            <h3>{c.title}</h3>
            <p>{c.detail}</p>
            <span className={c.secondary ? 'entry-card-cta secondary' : 'entry-card-cta'}>{c.cta}{chevron}</span>
          </button>
          <ol className="entry-path" aria-label={`${c.title}: steps`}>
            {c.path.map(s => <li key={s}>{s}</li>)}
          </ol>
        </div>
      ))}
    </div>
  )
}

export default function EntryCards({ onImport, onEvaluate, onSize }: {
  onImport: () => void; onEvaluate: () => void; onSize: () => void
}) {
  const cards: EntryCardSpec[] = [
    { title: 'Import intake form', detail: 'The customer’s answers are already in — .pdf questionnaire or saved .json.',
      path: ['Upload', ...ROAD_AFTER], cta: 'Choose a file', onClick: onImport,
      icon: entrySvg(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>) },
    { title: 'Check compatibility', detail: 'Answer the site and load questions, then see which vehicles fit.',
      path: ['User Input', ...ROAD_AFTER], cta: 'Answer site questions', onClick: onEvaluate,
      icon: entrySvg(<><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><path d="m9 14 2 2 4-4" /></>) },
    { title: 'Size a fleet', detail: 'You already know the vehicle — browse the library, then size.',
      path: ['Fleet Library', ...ROAD_AFTER.slice(1)], cta: 'Open the library', onClick: onSize,
      icon: entrySvg(<><rect x="3" y="12" width="4" height="9" rx="1" /><rect x="10" y="7" width="4" height="14" rx="1" /><rect x="17" y="3" width="4" height="18" rx="1" /></>) },
  ]
  return <EntryCardGrid cards={cards} />
}
