// Facility address: the split fields both forms ask, and the one-line `facilityLocation`
// derived from them. Pure — no React, no I/O.

export interface AddressParts { street?: string; city?: string; state?: string; zip?: string }

/** US states + DC, by postal code (the State dropdown). */
export const US_STATES: ReadonlyArray<readonly [code: string, name: string]> = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'],
  ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'],
  ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'],
  ['IN', 'Indiana'], ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'],
  ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
  ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'],
  ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'],
  ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'],
  ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'], ['SC', 'South Carolina'], ['SD', 'South Dakota'],
  ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'],
  ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
]

const CODE_BY_NAME = new Map(US_STATES.map(([c, n]) => [n.toLowerCase(), c]))
const CODES = new Set(US_STATES.map(([c]) => c))

/** A state's postal code from its code or full name; '' when not a US state. */
export function stateCode(s?: string | null): string {
  const t = (s ?? '').trim()
  if (CODES.has(t.toUpperCase())) return t.toUpperCase()
  return CODE_BY_NAME.get(t.toLowerCase()) ?? ''
}

/** "1200 Industrial Pkwy, Columbus, OH 43215" — blanks dropped. */
export function formatAddress(a?: AddressParts | null): string {
  if (!a) return ''
  const stateZip = [a.state, a.zip].map(v => v?.trim()).filter(Boolean).join(' ')
  return [a.street, a.city, stateZip].map(v => v?.trim()).filter(Boolean).join(', ')
}

/** Best-effort split of a one-line address ("street, city, ST 12345[, USA]"). What can't be
 *  placed stays in the street line, so nothing typed is lost. */
export function parseAddress(line: string): AddressParts {
  const parts = line.split(',').map(p => p.trim()).filter(Boolean)
  if (/^(usa|us|united states( of america)?)$/i.test(parts.at(-1) ?? '')) parts.pop()
  if (parts.length < 2) return { street: line.trim() }
  const m = parts.at(-1)!.match(/^(.*?)\s*(\d{5}(?:-\d{4})?)?$/)
  const state = stateCode(m?.[1])
  if (!state) return { street: line.trim() }
  parts.pop()
  const city = parts.pop()!
  return { street: parts.join(', '), city, state, zip: m?.[2] ?? '' }
}
