// Pure spreadsheet-paste parser for Step 3 flow import. No React, no storage.
// Input: raw clipboard/CSV text. Output: typed rows + per-line skip reasons —
// never guesses on unparseable data (spec 2026-07-18-workflow-friction-fixes).

import { units } from './utils/units'
import { FLOW_LIMITS } from './validations/schemas'

export interface ParsedFlowRow {
  origin: string
  destination: string
  distanceFt: number
  thruPerHr: number
  liftHeightFt: number
  /** From a column headed Group, Area or Zone. */
  group?: string
}

export interface FlowImportResult {
  rows: ParsedFlowRow[]
  skipped: { line: number; reason: string }[]
  headerDetected: boolean
}

type Col = 'origin' | 'destination' | 'distance' | 'thru' | 'lift' | 'group'

const SYNONYMS: Record<Col, RegExp> = {
  origin: /^(origin|from|start)\b/i,
  destination: /^(dest\w*|to|end)\b/i,
  distance: /\b(distances?|dist|length)\b/i,
  thru: /\b(moves?|thru|throughput|rate|trips?|cycles?)\b/i,
  lift: /\b(lift|height)\b/i,
  group: /^(group|area|zone)\b/i,
}
const FT_PER_M = units.distance.toImperial(1)
/** Feet per unit, by how a heading names it. Feet are first: "Distance in ft" isn't inches. */
const LENGTH_UNITS: [RegExp, number][] = [
  [/\b(ft|feet|foot)\b/i, 1],
  [/\b(km|kilomet(er|re)s?)\b/i, FT_PER_M * 1000],
  [/\b(cm|centimet(er|re)s?)\b/i, FT_PER_M / 100],
  [/\b(mm|millimet(er|re)s?)\b/i, FT_PER_M / 1000],
  [/\b(m|met(er|re)s?)\b/i, FT_PER_M],
  [/\b(yds?|yards?)\b/i, 3],
  [/\b(mi|miles?)\b/i, 5280],
  [/\binch(es)?\b|\bin\W*$/i, 1 / 12],
]
const feetPer = (heading: string) => LENGTH_UNITS.find(([re]) => re.test(heading))?.[1]
/** A column of times, not of moves: "Cycle time (minutes)", "Cycle (sec)". */
const isTime = (heading: string) => /\b(time|duration)\b/i.test(heading) || /\bcycle[^\w/]+(s|secs?|seconds?|mins?|minutes?)\b/i.test(heading)
/** Moves an hour per unit of the heading. "Min moves" and "Moves (min)" are a minimum, not a rate. */
const HOURLY = /\b(h|hrs?|hours?|hourly)\b/i
const perHour = (heading: string) => HOURLY.test(heading) ? 1
  : /(\/|\bper|\ba)\s*min(ute)?s?\b|\bminutes?\W*$/i.test(heading) ? 60
  : /(\/|\bper|\ba)\s*s(ec(ond)?s?)?\b|\bsec(ond)?s?\W*$/i.test(heading) ? 3600 : 1
const NOT_HOURLY = /\b(day|daily|shift|week|weekly|month|year)\b/i
/** A heading as words: exports write `distance_m` and `DistanceFt`. */
const words = (cell: string) => cell.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2')
const DEFAULT_ORDER: Col[] = ['origin', 'destination', 'distance', 'thru', 'lift']
/** How a skipped row names a figure past its limit. */
const OVER = { distanceFt: ['distance is', ' ft'], thruPerHr: ['moves are', ' an hour'], liftHeightFt: ['lift height is', ' ft'] } as const
/** Converted figures to the tenth, except a small one that would lose its value. */
const scaled = (n: number, by: number) => (by === 1 ? n : +(n * by).toFixed(1) || n * by)

/** Split one line on the delimiter, honoring double-quoted cells ("a, b"). */
function splitLine(line: string, delim: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') { inQuotes = !inQuotes; continue }
    if (ch === delim && !inQuotes) { out.push(cur); cur = '' } else cur += ch
  }
  out.push(cur)
  return out.map(s => s.trim())
}

function toNum(cell: string): number | null {
  if (cell === '') return 0
  // A comma may only group thousands: "12,5" is 12.5 or a typo, never 125.
  if (cell.includes(',') && !/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cell)) return null
  const n = Number(cell.replace(/,/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function parseFlowImport(text: string): FlowImportResult {
  const allLines = text.split(/\r?\n/)
  const first = allLines.find(l => l.trim()) ?? ''
  const delim = text.includes('\t') ? '\t' : first.split(';').length > first.split(',').length ? ';' : ','

  // Header detect on the first non-empty line: ≥2 synonym hits AND no
  // identified numeric column (distance or thru) parses as a number — else
  // it is a data row that happens to start with From/To location names.
  let colMap: Partial<Record<Col, number>> = {}
  let headerDetected = false
  let distanceBy = 1, liftBy = 1, thruBy = 1, notHourly = false
  let headerLineIdx = -1
  for (let i = 0; i < allLines.length; i++) {
    if (allLines[i].trim() === '') continue
    const cells = splitLine(allLines[i], delim)
    const found: Partial<Record<Col, number>> = {}
    for (const [col, re] of Object.entries(SYNONYMS) as [Col, RegExp][]) {
      const named = (c: string) => re.test(words(c))
      const real = col === 'thru' ? cells.findIndex(c => named(c) && !isTime(words(c))) : -1   // moves before a cycle time
      const idx = real !== -1 ? real : cells.findIndex(named)
      if (idx !== -1 && found[col] === undefined) found[col] = idx
    }
    if (Object.keys(found).length >= 2) {
      // Guard: a true header names ≥1 numeric column (distance, thru or lift) and holds no
      // number — else it is a data row whose location names read like one ("From", "Lift 1").
      const hasNumericCol = (['distance', 'thru', 'lift'] as const).some(c => found[c] !== undefined)
      const looksLikeData = cells.some(cell => cell !== '' && toNum(cell) !== null)
      if (hasNumericCol && !looksLikeData) {
        headerDetected = true
        colMap = found
        headerLineIdx = i
        // Each column by its own heading: distance may be in meters beside a lift in feet.
        const heading = (c: Col) => (found[c] !== undefined ? words(cells[found[c]!]) : '')
        distanceBy = feetPer(heading('distance')) ?? 1
        // A lift with no unit is in the distance's when that is meters; kilometers or yards say nothing about a lift.
        liftBy = feetPer(heading('lift')) ?? (distanceBy === FT_PER_M ? distanceBy : 1)
        thruBy = perHour(heading('thru'))
        notHourly = NOT_HOURLY.test(heading('thru')) || isTime(heading('thru'))
      }
    }
    break // only the first non-empty line is a header candidate
  }
  if (!headerDetected) DEFAULT_ORDER.forEach((c, i) => { colMap[c] = i })

  const rows: ParsedFlowRow[] = []
  const skipped: { line: number; reason: string }[] = []
  for (let i = 0; i < allLines.length; i++) {
    if (i === headerLineIdx || allLines[i].trim() === '') continue
    const lineNo = i + 1
    const cells = splitLine(allLines[i], delim)
    const cell = (c: Col) => (colMap[c] !== undefined ? (cells[colMap[c]!] ?? '') : '')
    const origin = cell('origin')
    const destination = cell('destination')
    if (!origin && !destination) { skipped.push({ line: lineNo, reason: 'no origin or destination' }); continue }
    const dist = toNum(cell('distance'))
    if (dist === null) { skipped.push({ line: lineNo, reason: 'distance is not a number' }); continue }
    if (notHourly) { skipped.push({ line: lineNo, reason: 'moves must be per hour' }); continue }
    const thru = toNum(cell('thru'))
    if (thru === null) { skipped.push({ line: lineNo, reason: 'throughput is not a number' }); continue }
    const lift = toNum(cell('lift'))
    if (lift === null) { skipped.push({ line: lineNo, reason: 'lift height is not a number' }); continue }
    const row = { origin, destination, distanceFt: scaled(dist, distanceBy), thruPerHr: scaled(thru, thruBy), liftHeightFt: scaled(lift, liftBy), ...(cell('group') && { group: cell('group') }) }
    const over = (Object.keys(OVER) as (keyof typeof OVER)[]).find(k => row[k] > FLOW_LIMITS[k])
    if (over) { skipped.push({ line: lineNo, reason: `${OVER[over][0]} over ${FLOW_LIMITS[over].toLocaleString('en-US')}${OVER[over][1]}` }); continue }
    rows.push(row)
  }
  return { rows, skipped, headerDetected }
}
