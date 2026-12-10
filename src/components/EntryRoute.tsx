'use client'

// The Start screen's three ways in, drawn as one route (spec: Step 00, *Three ways in*). Each entry
// joins the line at its own station and all three meet at the vehicle library, so the drawing — not a
// sentence — says that no path skips the library. The rest of the route (Sizing, Pricing, Export) is
// shown for orientation only; the ribbon is how you move between steps.

interface Entry {
  key: string
  title: string
  detail: string
  /** The station this entry's track passes before it joins, if any. */
  station?: string
  icon: React.ReactNode
  onClick: () => void
}

const svg = (paths: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {paths}
  </svg>
)

export default function EntryRoute(
  { onImport, onAnswer, onVehicles }: { onImport: () => void; onAnswer: () => void; onVehicles: () => void },
) {
  const entries: Entry[] = [
    {
      key: 'import', title: 'Import a questionnaire', station: 'Facts from file', onClick: onImport,
      detail: 'A completed customer questionnaire or a saved project, .pdf or .json.',
      icon: svg(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>),
    },
    {
      key: 'answer', title: 'Answer site questions', station: 'Site facts', onClick: onAnswer,
      detail: 'Load, transfer and site facts, so each vehicle’s fit is checked.',
      icon: svg(<><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><path d="M9 12h6" /><path d="M9 16h6" /></>),
    },
    {
      key: 'vehicles', title: 'Go to vehicles', onClick: onVehicles,
      detail: 'Browse the vehicle library now and add site facts later.',
      icon: svg(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>),
    },
  ]

  return (
    <nav className="route" aria-label="Ways to begin">
      <ol className="route-entries">
        {entries.map(e => (
          <li key={e.key} className="route-row">
            <button type="button" className="route-entry" onClick={e.onClick}>
              <span className="route-entry-icon">{e.icon}</span>
              <span className="route-entry-text">
                <b>{e.title}</b>
                <span>{e.detail}</span>
              </span>
            </button>
            <span className="route-track" aria-hidden>
              {e.station && <span className="route-station"><i /><span>{e.station}</span></span>}
            </span>
          </li>
        ))}
      </ol>
      <div className="route-hub" aria-hidden>
        <span className="route-bus" />
        <span className="route-lib"><i /><b>Vehicle library</b></span>
        <span className="route-line">
          {['Sizing', 'Pricing', 'Export'].map(s => <span key={s} className="route-stop"><i /><span>{s}</span></span>)}
        </span>
      </div>
    </nav>
  )
}
