import type { StoredProject } from './storage'

/** Shared export filename convention: "Rev# Opp# Customer Project.<ext>".
 *  Empty parts are skipped; only filesystem-illegal characters are stripped
 *  (spaces kept). Used by the PPTX, Excel, and JSON exports so every file from a
 *  project shares one name. */
export function projectFilename(p: Pick<StoredProject,
  'versionNumber' | 'opportunityNumber' | 'opportunityType' | 'customerName' | 'projectName'>,
  ext: string,
): string {
  const oppPrefix = p.opportunityType === 'lead' ? 'LEAD' : 'OPP'
  const opp = p.opportunityNumber?.trim() ? `${oppPrefix}${p.opportunityNumber.trim()}` : ''
  const parts = [p.versionNumber?.trim(), opp, p.customerName?.trim(), p.projectName?.trim()]
    .filter(Boolean) as string[]
  const base = parts.length ? parts.join(' ') : 'TAL ROM Proposal'
  return `${base.replace(/[/\\:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim()}.${ext}`
}

/** The revision after this one: its last number, or a lone letter, up by one (v1.0 → v1.1, B → C). Null when there is
 *  nothing to count. */
export function nextRevision(rev: string): string | null {
  const m = rev.trim().match(/^(.*?)(\d+)(\D*)$/)
  if (m) return `${m[1]}${Number(m[2]) + 1}${m[3]}`
  return /^[A-Ya-y]$/.test(rev.trim()) ? String.fromCharCode(rev.trim().charCodeAt(0) + 1) : null
}
