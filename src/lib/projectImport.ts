import { importProjectFromJson, type StoredProject } from './storage'

/** Rejected before parsing — a huge PDF/JSON would freeze the tab. */
const MAX_IMPORT_BYTES = 25 * 1024 * 1024

const isPdfFile = (file: File) =>
  file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')

/** Read a saved revision (`.json`) or, unless `jsonOnly`, a questionnaire `.pdf` into a new stored
 *  project. Throws an Error whose message is shown to the user as-is. */
export async function importProjectFile(file: File, { jsonOnly = false } = {}): Promise<StoredProject> {
  if (file.size > MAX_IMPORT_BYTES) throw new Error('File is too large to import (max 25 MB).')
  if (isPdfFile(file)) {
    if (jsonOnly) throw new Error('Choose a saved revision (.json). Questionnaire PDFs import from Project Setup.')
    const { parseProjectPdf } = await import('./pdfImport')
    return parseProjectPdf(file)
  }
  return importProjectFromJson(await file.text())
}
