/** A two-way switch in one box, cornered like the buttons beside it: units in the header, Summary / Detailed on ROM Pricing. */
export default function PillToggle<T extends string | number>({ label, options, value, onChange, children }: {
  label: string; options: ReadonlyArray<readonly [T, string]>; value: T | undefined; onChange: (v: T) => void
  /** A last choice that is more than a button, such as a number to type. */
  children?: React.ReactNode
}) {
  return (
    <div className="unit-pill" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v}
          className={`unit-pill-btn${value === v ? ' active' : ''}`} onClick={() => { if (value !== v) onChange(v) }}>{text}</button>
      ))}
      {children}
    </div>
  )
}
