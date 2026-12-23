'use client'

import { useDialog } from '@/src/lib/useDialog'
import Icon from '@/src/design-system/components/Icon'
import { QUESTIONS } from '@/src/content/help'

/** ? → Common questions: short answers, one open at a time, with the full guide one click further. */
export default function CommonQuestions({ onClose, onGuide }: { onClose: () => void; onGuide: () => void }) {
  const dialog = useDialog<HTMLElement>(onClose)
  return (
    <div className="help-overlay" onMouseDown={onClose}>
      <section ref={dialog} className="help-panel faq" role="dialog" aria-modal="true" aria-label="Common questions" onMouseDown={e => e.stopPropagation()}>
        <header className="help-panel-head">
          <h2>Common questions</h2>
          <button type="button" className="help-close" onClick={onClose} aria-label="Close"><Icon name="x" size={18} /></button>
        </header>
        <div className="faq-list">
          {QUESTIONS.map(({ q, a }, i) => (
            <details key={q} name="faq" open={i === 0}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
        <footer className="faq-foot">
          <button type="button" className="inv-link" onClick={onGuide}>Open the full guide</button>
        </footer>
      </section>
    </div>
  )
}
