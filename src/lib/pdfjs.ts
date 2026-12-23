import type { PDFDocumentProxy } from 'pdfjs-dist'

/**
 * pdf.js, loaded on first use — keeps pdfjs-dist (~700KB) out of the default bundle until a PDF is
 * actually opened. Used by project import (`pdfImport.ts`).
 *
 * pdf.js needs a worker in the browser. v5 dropped the old `disableWorker` option, and the default
 * workerSrc ("./pdf.worker.mjs") 404s under the app bundler — so point it at the version-matched
 * worker copied into public/ by scripts/copy-pdf-worker.mjs (predev/prebuild). Only in the browser:
 * in Node/tests there's no `window` and pdf.js uses an in-process worker.
 */
export async function loadPdfjs() {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
  }
  return pdfjsLib
}

/** The bytes of the file attached to a PDF under `name`, or null. pdf.js lists attachments first and loads each on its own. */
export async function attachmentOf(doc: PDFDocumentProxy, name: string): Promise<Uint8Array | null> {
  for (const [id, a] of (await doc.getAttachments()) ?? []) {
    if (id !== name && a.filename !== name) continue
    const content = await doc.getAttachmentContent(id)
    return content ? new Uint8Array(content) : null
  }
  return null
}

/** Reject oversized uploads before pdf.js loads the whole file into memory and parses it on the
 *  main thread (a giant/malformed PDF could freeze the tab). */
export const MAX_PDF_BYTES = 25 * 1024 * 1024
