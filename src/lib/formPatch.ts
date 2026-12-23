// What a form changed since it last loaded or saved, field by field. A form holds the whole project; saving only the
// changed fields keeps it from writing old values over edits made in the header or in another window.

/** Each field as last loaded or saved (JSON). */
export type Seen = Record<string, string | undefined>

export const seenOf = (values: object): Seen =>
  Object.fromEntries(Object.entries(values).map(([k, v]) => [k, JSON.stringify(v)]))

/** The fields of `values` that differ from `seen`, which is brought up to date. A cleared field is there as undefined. */
export function takeChanged<T extends object>(values: T, seen: Seen): Partial<T> {
  const patch: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(values)) {
    const now = JSON.stringify(v)
    if (now !== seen[k]) { patch[k] = v; seen[k] = now }
  }
  return patch as Partial<T>
}

/** Is someone typing in this window right now? Then nothing should replace the form under them. */
export function isTyping(): boolean {
  const el = document.activeElement
  return document.hasFocus() && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)
}
