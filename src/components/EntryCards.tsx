// Step 00's ways in (spec: Step 00, *Ways in*): one question, two answers. Finding which vehicles fit
// takes the site answers typed in (01 Intake) or imported from the customer's questionnaire (02 Vehicles,
// with verdicts); knowing the vehicle goes straight to the library.

const svg = (paths: React.ReactNode, w = 2) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {paths}
  </svg>
)
const chevron = svg(<polyline points="9 18 15 12 9 6" />, 2.4)
const download = svg(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>, 2.4)

export default function EntryCards({ onImport, onEvaluate, onSize }: {
  onImport: () => void; onEvaluate: () => void; onSize: () => void
}) {
  return (
    <section aria-labelledby="entry-q">
      <h2 id="entry-q" className="entry-q">How do you want to start?</h2>
      <div className="entry-grid">
        <div className="entry-card">
          <span className="entry-card-icon" aria-hidden>
            {svg(<><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><path d="m9 14 2 2 4-4" /></>)}
          </span>
          <h3>Find which vehicles fit</h3>
          <div className="entry-card-actions">
            <button type="button" className="entry-cta" onClick={onEvaluate}
              aria-label="Answer questions: the site and load questions, starting at 01 Intake">
              Answer questions{chevron}
            </button>
            <button type="button" className="entry-cta is-outline" onClick={onImport}
              aria-label="Import questionnaire: the customer's PDF or a saved .json fills the answers, then 02 Vehicles">
              {download}Import questionnaire
            </button>
          </div>
        </div>
        <div className="entry-card">
          <span className="entry-card-icon" aria-hidden>
            {svg(<><rect x="3" y="12" width="4" height="9" rx="1" /><rect x="10" y="7" width="4" height="14" rx="1" /><rect x="17" y="3" width="4" height="18" rx="1" /></>)}
          </span>
          <h3>I already know the vehicle</h3>
          <div className="entry-card-actions">
            <button type="button" className="entry-cta" onClick={onSize}
              aria-label="Open library: pick the vehicle and go to fleet sizing">
              Open library{chevron}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
