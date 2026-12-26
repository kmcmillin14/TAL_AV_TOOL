'use client'

interface Props {
  id: string
  num: string
  title: string
  /** Optional one-line framing shown beside the title. */
  sub?: string
  /** What can be done to the whole section, at the right of its header. */
  actions?: React.ReactNode
  children: React.ReactNode
}

/** An always-open section with a numbered header, the look of Intake's form sections. */
export default function ScrollSection({ id, num, title, sub, actions, children }: Props) {
  return (
    <section className="form-section engine-section" id={id} aria-label={title}>
      <div className="form-section-header">
        <h3>
          <span className="sec-num">{num}.</span> {title}
          {sub && <span className="engine-section-sub">{sub}</span>}
        </h3>
        {actions && <div className="engine-section-actions">{actions}</div>}
      </div>
      <div className="form-section-body">{children}</div>
    </section>
  )
}
