'use client'

// Facility address — shared by the intake and the customer questionnaire. A look-up box
// (Google Places when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set, else OpenStreetMap) fills
// Street · City · State · ZIP; every field stays editable and the look-up is optional.
// Stores `facilityAddress` (the parts) and `facilityLocation` (their one-line form, which
// the header, PDFs and deck print). A one-line location set elsewhere (the header, an older
// project) shows split into the fields until they're edited.
import { useEffect, useRef, useState } from 'react'
import type { Control, FieldValues, Path } from 'react-hook-form'
import { Controller } from '@/src/components/Controller'
import { US_STATES, formatAddress, parseAddress, stateCode, type AddressParts } from '@/src/lib/address'

const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

type Suggestion = { label: string; parts: AddressParts }

async function fetchGoogle(input: string, signal: AbortSignal): Promise<Suggestion[]> {
  const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GOOGLE_KEY as string },
    body: JSON.stringify({ input }),
  })
  if (!res.ok) throw new Error('google autocomplete failed')
  const data = await res.json() as { suggestions?: { placePrediction?: { text?: { text?: string } } }[] }
  return (data.suggestions ?? [])
    .map(s => s.placePrediction?.text?.text)
    .filter((t): t is string => !!t)
    .slice(0, 5)
    .map(label => ({ label, parts: parseAddress(label) }))
}

type OsmHit = { display_name: string; address?: Record<string, string> }
async function fetchOsm(input: string, signal: AbortSignal): Promise<Suggestion[]> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=5&addressdetails=1&q=${encodeURIComponent(input)}`,
    { signal, headers: { 'Accept-Language': 'en' } },
  )
  if (!res.ok) throw new Error('osm search failed')
  const data = await res.json() as OsmHit[]
  return (Array.isArray(data) ? data : []).slice(0, 5).map(d => {
    const a = d.address ?? {}
    return {
      label: d.display_name,
      parts: {
        street: [a.house_number, a.road].filter(Boolean).join(' '),
        city: a.city ?? a.town ?? a.village ?? a.hamlet ?? '',
        state: stateCode(a.state) || a.state || '',
        zip: a.postcode ?? '',
      },
    }
  })
}

export default function AddressFields<T extends FieldValues>({ control }: { control: Control<T> }) {
  return (
    <Controller control={control} name={'facilityAddress' as Path<T>} render={({ field: addr }) => (
      <Controller control={control} name={'facilityLocation' as Path<T>} render={({ field: loc }) => (
        <AddressBody stored={(addr.value ?? {}) as AddressParts} line={(loc.value ?? '') as string}
          onSet={next => { addr.onChange(next); loc.onChange(formatAddress(next)) }} />
      )} />
    )} />
  )
}

function AddressBody({ stored, line, onSet: set }: { stored: AddressParts; line: string; onSet: (next: AddressParts) => void }) {
  // The parts, unless the one-line location was set elsewhere — then that line, split.
  const parts = formatAddress(stored) === line ? stored : parseAddress(line)

  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<Suggestion[]>([])
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const shown = query.trim().length >= 4 ? hits : []

  useEffect(() => {
    const q = query.trim()
    if (q.length < 4) return
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      try {
        const found = GOOGLE_KEY
          ? await fetchGoogle(q, ctrl.signal).catch(() => fetchOsm(q, ctrl.signal))
          : await fetchOsm(q, ctrl.signal)
        setHits(found)
        setOpen(found.length > 0)
      } catch { /* offline / aborted — the fields below still take typing */ }
    }, 350)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [query])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const field = (key: keyof AddressParts) => ({
    value: parts[key] ?? '',
    onChange: (e: { target: { value: string } }) => set({ ...parts, [key]: e.target.value }),
  })

  return (
    <div className="addr">
      <div className="fld addr-finder" ref={boxRef}>
        <label htmlFor="addr-lookup">Look up the address</label>
        <input id="addr-lookup" type="search" value={query} autoComplete="off"
          placeholder="Start typing — fills the fields below"
          onChange={e => setQuery(e.target.value)} onFocus={() => { if (shown.length) setOpen(true) }} />
        {open && shown.length > 0 && (
          <ul className="addr-finder-list">
            {shown.map((s, i) => (
              <li key={i}>
                <button type="button" onClick={() => { set(s.parts); setQuery(''); setOpen(false) }}>{s.label}</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="addr-grid">
        <div className="fld addr-street">
          <label htmlFor="addr-street">Street</label>
          <input id="addr-street" autoComplete="address-line1" {...field('street')} />
        </div>
        <div className="fld">
          <label htmlFor="addr-city">City</label>
          <input id="addr-city" autoComplete="address-level2" {...field('city')} />
        </div>
        <div className="fld">
          <label htmlFor="addr-state">State</label>
          <select id="addr-state" autoComplete="address-level1" {...field('state')}>
            <option value="">Select…</option>
            {/* A non-US region from the look-up stays selectable as typed. */}
            {parts.state && !stateCode(parts.state) && <option value={parts.state}>{parts.state}</option>}
            {US_STATES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </div>
        <div className="fld">
          <label htmlFor="addr-zip">ZIP</label>
          <input id="addr-zip" inputMode="numeric" autoComplete="postal-code" maxLength={10} className="mono" {...field('zip')} />
        </div>
      </div>
    </div>
  )
}
