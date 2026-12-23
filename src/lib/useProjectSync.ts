'use client'

import { useEffect } from 'react'
import { getProject, subscribeProjects, type StoredProject } from './storage'

/**
 * Keep a page's copy of a project in step with storage: same-tab writes (undo, header edits),
 * and other tabs (storage.ts merges their writes and notifies, also when the window regains focus).
 * `onChange` receives the stored project; a missing project is left to the page's own load.
 */
export function useProjectSync(id: string, onChange: (project: StoredProject) => void): void {
  useEffect(() => {
    return subscribeProjects(() => { const p = getProject(id); if (p) onChange(p) })
  }, [id, onChange])
}
