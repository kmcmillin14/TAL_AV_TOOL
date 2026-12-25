/** A two-way switch in one box, cornered like the buttons beside it: units in the header, Summary / Detailed on ROM Pricing. */
export default function PillToggle<T extends string>({ label, options, value, onChange }: {
  label: string; options: Array<[T, string]>; value: T; onChange: (v: T) => void
}) {
  return (
    <div className="unit-pill" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v}
          className={`unit-pill-btn${value === v ? ' active' : ''}`} onClick={() => { if (value !== v) onChange(v) }}>{text}</button>
      ))}
    </div>
  )
}
