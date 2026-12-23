'use client'

import { useSyncExternalStore } from 'react'
import { firstStop } from '@/src/content/tour'
import example from '@/src/content/samples/company-a-project.json'
import { deleteProject, exampleCopies, importExampleCopy, setOpenExample } from './storage'

/** The open walkthrough. `back` is set on the full one: it runs in its own copy of the example project, and closing it
 *  returns there. The copy goes once any page outside it opens (`leaveExample`). */
export interface Tour { projectId: string; i: number; back?: string }

// The full walkthrough crosses pages, so it is kept for this tab: after a reload it carries on, and other tabs know
// nothing of it. One step's is not kept: it never opens on its own.
const KEY = 'tal.tour'
const listeners = new Set<() => void>()
let tour: Tour | null | undefined

export function currentTour(): Tour | null {
  if (tour === undefined) {
    try { tour = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Tour | null } catch { tour = null }
  }
  return tour ?? null
}

function write(next: Tour | null) {
  tour = next
  try {
    if (next?.back) sessionStorage.setItem(KEY, JSON.stringify(next))
    else sessionStorage.removeItem(KEY)
  } catch { /* storage blocked: the walkthrough still runs in this page */ }
  listeners.forEach(l => l())
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }

export function useTour(): Tour | null {
  return useSyncExternalStore(subscribe, currentTour, () => null)
}

export function goToStop(i: number) {
  const t = currentTour()
  if (t) write({ ...t, i })
}

// ---- The example copy. Every tab showing one holds a shared browser lock on it, so a tab can tell whether a copy is
// still in use before removing it. The browser drops a closed tab's lock, so its leftover copy goes the next time a
// page opens.

const locks = () => globalThis.navigator?.locks
const lockName = (id: string) => `tal.example.${id}`
/** The copy this tab has open: `release` lets it go, `released` settles once the browser has. */
let held: { id: string; release: () => void; released: Promise<unknown> } | null = null

function hold(id: string | null) {
  if (held?.id === id) return
  held?.release()
  held = null
  setOpenExample(id)
  if (!id) return
  let release = () => {}
  const until = new Promise<void>(r => { release = r })
  held = { id, release, released: Promise.resolve(locks()?.request(lockName(id), { mode: 'shared' }, () => until)).catch(() => {}) }
}

/** Called when a page opens on a project (Home: null). Ends a walkthrough of any other project, and removes every
 *  example copy no tab has open. */
export function leaveExample(openProjectId: string | null) {
  const t = currentTour()
  const mine = t?.back ? t.projectId : held?.id
  const released = held?.id === openProjectId ? null : held?.released
  if (t && t.projectId !== openProjectId) write(null)
  const copies = exampleCopies()
  hold(openProjectId && copies.includes(openProjectId) ? openProjectId : null)
  for (const id of copies) {
    if (id === openProjectId) continue
    // Without locks (an insecure address), a tab removes only its own copy.
    if (!locks()) { if (id === mine) deleteProject(id); continue }
    void Promise.resolve(released)
      .then(() => locks().request(lockName(id), { ifAvailable: true }, lock => { if (lock && held?.id !== id) deleteProject(id) }))
      .catch(() => { /* left for the next page that opens */ })
  }
}

/** Starts at a step's first stop; inside the full walkthrough it jumps there instead. */
export function startStepTour(projectId: string, step: number) {
  const t = currentTour()
  const i = firstStop(step)
  if (t?.back && t.projectId === projectId) return goToStop(i)
  leaveExample(projectId)
  write({ projectId, i })
}

/** Opens a fresh copy of the example project and returns the page to go to. */
export function startFullTour(projectId: string, back: string): string {
  const t = currentTour()
  if (t?.back && t.projectId === projectId) { goToStop(0); return `/projects/${projectId}/step0` }
  leaveExample(projectId)
  const copy = importExampleCopy(JSON.stringify(example))
  hold(copy.id)
  write({ projectId: copy.id, i: 0, back })
  return `/projects/${copy.id}/step0`
}

/** Closes one step's walkthrough. The full one closes by leaving its example. */
export function endStepTour() {
  if (!currentTour()?.back) write(null)
}
