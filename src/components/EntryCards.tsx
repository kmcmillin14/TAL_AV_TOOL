import { STEP_LABEL, stepNumber } from '@/src/lib/features'

// Step 00's ways in (spec: Step 00, *Ways in*): one question, two answers. Finding which vehicles fit
// takes the site answers typed in (01 Intake) or imported from the customer's questionnaire (02 Vehicles,
// with verdicts); knowing the vehicle goes straight to the library.

const svg = (paths: React.ReactNode, w = 2) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {paths}
  </svg>
)
const chevron = svg(<polyline points="9 18 15 12 9 6" />, 2.4)
// Forklift AGV, traced from the owner's icon (2026-12-12); filled in the accent red via currentColor.
const forklift = (
  <svg viewBox="34 34 124 124" fill="currentColor" aria-hidden>
    <path d="M36.3 149.7C35.8 149.2 35.9 144.6 36.4 144.3C36.6 144.1 38.0 144.0 40.8 144.0C43.1 144.1 45.1 144.0 45.2 143.9C45.7 143.6 45.5 143.3 44.3 142.9C43.7 142.7 42.9 142.3 42.6 142.1C41.8 141.4 40.0 139.0 40.0 138.6C40.0 138.4 39.4 137.5 38.6 136.7C35.9 133.8 36.1 136.4 36.1 110.6L36.1 88.1L36.7 86.5C37.5 84.4 38.8 82.5 40.4 81.1C41.1 80.5 41.8 80.0 41.9 80.0C42.0 80.0 42.3 79.8 42.5 79.7C43.0 79.2 46.1 78.3 47.8 78.1C49.2 78.0 53.1 77.3 57.4 76.5C58.8 76.2 60.3 76.0 60.8 76.0C61.2 76.0 62.3 75.8 63.2 75.6C64.1 75.4 65.6 75.1 66.5 75.0C67.4 74.9 69.1 74.6 70.2 74.4C74.7 73.6 78.0 73.2 79.2 73.3C81.6 73.6 83.9 74.3 85.6 75.1C86.5 75.6 87.4 76.0 87.6 76.0C88.0 76.0 91.5 72.4 91.5 72.0C91.5 71.8 86.3 66.4 80.0 60.1C73.7 53.8 68.5 48.5 68.5 48.4C68.5 48.3 70.3 48.2 72.4 48.2L76.4 48.2L85.9 57.7C91.1 63.0 95.5 67.2 95.7 67.2C95.9 67.2 96.0 67.1 96.0 66.8C96.0 66.6 96.0 63.6 96.0 60.1L96.0 53.9L93.0 50.9L90.0 47.8L90.0 45.2C90.0 43.5 90.1 42.5 90.3 42.3C90.7 41.9 113.3 41.9 113.7 42.3C113.9 42.5 114.0 48.9 114.0 69.3L114.0 96.0L117.0 96.0L120.0 96.0L120.1 78.4C120.1 63.0 120.2 60.9 120.5 60.9C120.7 60.9 122.0 62.1 123.4 63.5L126.0 66.2L126.0 93.2L126.0 120.1L131.9 126.1L137.9 132.0L143.8 132.0L149.8 132.0L152.5 134.6C153.9 136.0 155.1 137.3 155.1 137.5C155.1 137.8 153.0 137.9 137.9 137.9C125.3 138.0 120.6 137.9 120.3 137.7C120.1 137.5 120.0 135.4 120.0 126.2C120.0 120.0 120.0 114.7 120.0 114.4C120.0 114.0 119.7 114.0 117.0 114.0L114.0 114.0L113.9 123.7C113.9 133.3 113.9 133.4 113.3 134.5C112.2 136.5 110.7 137.5 108.4 137.9C107.4 138.0 107.2 138.2 106.8 139.1C106.0 140.7 104.1 142.4 102.7 142.9C101.5 143.3 101.2 143.6 101.7 143.9C101.9 144.0 114.0 144.0 128.6 144.0C148.2 144.0 155.4 144.1 155.7 144.3C156.1 144.7 156.1 149.3 155.7 149.7C155.3 150.1 36.7 150.1 36.3 149.7ZM96.2 143.9C96.8 143.6 96.5 143.3 95.3 142.9C93.8 142.4 92.0 140.7 91.2 139.1L90.7 138.0L73.5 138.0L56.3 138.0L55.8 139.1C55.0 140.7 53.2 142.4 51.7 142.9C50.4 143.3 50.2 143.8 51.4 144.0C52.3 144.2 95.8 144.1 96.2 143.9ZM108.0 129.0L108.0 126.0L75.0 126.0L42.0 126.0L42.0 129.0L42.0 132.0L75.0 132.0L108.0 132.0L108.0 129.0ZM129.0 131.6C129.0 131.2 126.8 129.0 126.4 129.0C126.1 129.0 126.0 129.3 126.0 130.5L126.0 132.0L127.5 132.0C128.7 132.0 129.0 131.9 129.0 131.6ZM103.6 119.8C104.4 119.6 103.9 119.0 102.8 119.0C101.9 119.0 99.6 117.6 98.2 116.2C95.7 113.7 95.2 112.6 93.5 105.6C93.2 104.5 92.7 102.8 92.5 101.9C92.2 100.9 92.0 99.9 92.0 99.7C92.0 99.5 91.8 98.6 91.5 97.7L91.0 96.0L68.5 96.0L46.1 96.0L44.9 96.8C44.2 97.3 43.3 98.2 42.8 98.9L42.0 100.1L42.0 110.1L42.0 120.0L71.7 120.1C100.4 120.1 102.6 120.1 103.6 119.8ZM108.0 81.0L108.0 48.0L103.5 48.0C99.7 48.0 99.0 48.1 99.0 48.4C99.0 48.6 99.7 49.4 100.5 50.2L102.0 51.6L102.0 78.4C102.0 93.1 101.9 105.2 101.8 105.4C101.7 105.5 101.3 105.8 100.9 106.0C99.8 106.5 99.7 107.9 100.6 109.8C101.7 112.3 104.1 114.0 106.6 114.0L108.0 114.0L108.0 81.0ZM120.0 105.0L120.0 102.0L117.0 102.0L114.0 102.0L114.0 105.0L114.0 108.0L117.0 108.0L120.0 108.0L120.0 105.0ZM43.1 91.3C43.2 91.2 43.8 90.9 44.6 90.6C45.8 90.1 46.3 90.1 67.5 90.1C81.9 90.0 89.2 89.9 89.3 89.7C89.6 89.1 88.4 85.7 87.2 83.9C86.5 82.8 84.7 81.0 84.3 81.0C84.2 81.0 83.8 80.8 83.5 80.6C81.8 79.4 78.5 78.8 76.2 79.2C75.5 79.4 74.1 79.6 73.2 79.8C70.4 80.2 65.7 81.0 63.1 81.5C61.7 81.8 60.2 82.0 59.8 82.0C59.2 82.0 56.9 82.4 52.2 83.3C51.5 83.4 49.9 83.7 48.6 83.9C45.4 84.3 43.9 85.2 42.5 87.5C42.0 88.4 41.8 90.9 42.2 91.3C42.4 91.5 42.9 91.5 43.1 91.3ZM95.9 89.2C96.0 88.8 96.1 82.5 96.0 77.1C96.0 76.4 95.2 76.8 93.6 78.4C92.1 80.0 91.7 80.8 92.2 81.1C92.9 81.5 94.6 85.7 94.9 87.8C95.2 89.8 95.5 90.3 95.9 89.2Z" />
  </svg>
)
const download = svg(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>, 2.4)

export default function EntryCards({ onImport, onEvaluate, onSize, aside }: {
  onImport: () => void; onEvaluate: () => void; onSize: () => void
  /** Shown at the right of the question (the example-project link). */
  aside?: React.ReactNode
}) {
  return (
    <section className="entry-section" aria-labelledby="entry-q">
      <div className="entry-head">
        <h2 id="entry-q" className="entry-q">Choose a starting path</h2>
        {aside}
      </div>
      <div className="entry-grid">
        <div className="entry-card">
          <span className="entry-card-icon" aria-hidden>
            {svg(<><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><path d="M10 11.5a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2v.5" /><path d="M12 18h.01" /></>)}
          </span>
          <h3>Qualify Vehicle Type</h3>
          <p>Based on the project&apos;s site and load information</p>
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
            {forklift}
          </span>
          <h3>Select Vehicle Type</h3>
          <p>You already know the right vehicle type</p>
          <div className="entry-card-actions">
            <button type="button" className="entry-cta" onClick={onSize}
              aria-label="Open library: pick the vehicle and go to fleet sizing">
              Open library{chevron}
            </button>
          </div>
        </div>
      </div>
      {/* both paths join here: the rest of the workflow is the same either way */}
      <div className="entry-then">
        <span className="entry-then-label">Then, either way</span>
        {[3, 5, 6].map((id, i) => (
          <span key={id} className="entry-then-step">
            {i > 0 && <span className="entry-then-arrow" aria-hidden>→</span>}
            <b>{stepNumber(id)}</b> {STEP_LABEL[id]}
          </span>
        ))}
      </div>
    </section>
  )
}
