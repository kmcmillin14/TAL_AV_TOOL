/** A row of pressable options, one chosen (or none yet). */
export default function Seg<K extends string | boolean>({ opts, value, onPick }: { opts: readonly (readonly [K, string])[]; value: K | undefined; onPick: (k: K) => void }) {
  return (
    <div className="seg-toggle">
      {opts.map(([k, l]) => (
        <button key={String(k)} type="button" className={`seg-btn${value === k ? ' on' : ''}`} aria-pressed={value === k} onClick={() => onPick(k)}>{l}</button>
      ))}
    </div>
  )
}
