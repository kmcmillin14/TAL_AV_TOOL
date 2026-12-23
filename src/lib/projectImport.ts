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
  const text = await file.text()
  try {
    return importProjectFromJson(text)
  } catch (err) {
    // Not JSON at all: any file can be dropped on the page, so say what to choose, not the parser's error.
    if (err instanceof SyntaxError) throw new Error(jsonOnly ? 'Choose a saved revision (.json).' : 'Choose a questionnaire (.pdf) or a saved revision (.json).')
    throw err
  }
}
