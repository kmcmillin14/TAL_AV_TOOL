import { importProjectFromJson, type ImportOptions, type SaveDrop, type StoredProject } from './storage'

/** Rejected before parsing — a huge PDF/JSON would freeze the tab. */
const MAX_IMPORT_BYTES = 25 * 1024 * 1024

const isPdfFile = (file: File) =>
  file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')

/** Read a saved revision (`.json`) or, unless `jsonOnly`, a questionnaire `.pdf` into a new stored
 *  project. Throws an Error whose message is shown to the user as-is. */
export async function importProjectFile(file: File, { jsonOnly = false, ...options }: ImportOptions & { jsonOnly?: boolean } = {}): Promise<StoredProject> {
  if (file.size > MAX_IMPORT_BYTES) throw new Error('File is too large to import (max 25 MB).')
  if (isPdfFile(file)) {
    if (jsonOnly) throw new Error('Choose a saved revision (.json). Questionnaire PDFs import from Project Setup.')
    const { parseProjectPdf } = await import('./pdfImport')
    return parseProjectPdf(file, options)
  }
  const text = await file.text()
  await options.ready?.()
  try {
    return importProjectFromJson(text, options)
  } catch (err) {
    // Not JSON inside: say so of a .json file; of any other kind dropped on the page, say what to choose.
    if (err instanceof SyntaxError && file.name.toLowerCase().endsWith('.json')) throw new Error('This file is damaged or isn’t a saved revision.')
    if (err instanceof SyntaxError) throw new Error(jsonOnly ? 'Choose a saved revision (.json).' : 'Choose a questionnaire (.pdf) or a saved revision (.json).')
    throw err
  }
}

const ROWS: Record<string, [one: string, all: string, firstNumber: number]> = {
  flows: ['Route', 'Routes', 1], loads: ['Load', 'Loads', 1], extraTransfers: ['Move', 'Added moves', 2],
}
const NAMES: Record<string, string> = { thruPerHr: 'moves per hour', bastianRep: 'TAL engineer' }
const inWords = (field: string) =>
  NAMES[field] ?? field.replace(/(Ft|In|Lbs|Sec|Min)$/, '').replace(/[A-Z]/g, c => ` ${c.toLowerCase()}`)

/** A value left out of an import, as the user knows it: `flows.0.distanceFt` → "Route 1 distance". */
export function skippedLabel({ key }: SaveDrop): string {
  const [list, row, field] = key.split('.')
  const rows = ROWS[list]
  if (rows) return row === undefined ? rows[1] : `${rows[0]} ${Number(row) + rows[2]}${field ? ` ${inWords(field)}` : ''}`
  const words = inWords(list)
  return words[0].toUpperCase() + words.slice(1)
}
