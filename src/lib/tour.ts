'use client'

import { useSyncExternalStore } from 'react'
import { TOUR_STOPS } from '@/src/content/tour'
import { deleteProject, importProjectFromJson } from './storage'

/** The open walkthrough. `back` is set on the full one: it runs in its own copy of the example project, and closing it
 *  returns there and removes the copy. */
export interface Tour { projectId: string; i: number; back?: string; ended?: boolean }

// The full walkthrough crosses pages, so it is kept in the browser: after a reload it carries on, and its copy of the
// example is still cleaned up. One step's is not: it never opens on its own.
const KEY = 'tal.tour'
const listeners = new Set<() => void>()
let tour: Tour | null | undefined

function read(): Tour | null {
  if (tour === undefined) {
    try { tour = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Tour | null } catch { tour = null }
  }
  return tour ?? null
}

function write(next: Tour | null) {
  tour = next
  try {
    if (next?.back) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch { /* storage blocked: the walkthrough still runs in this page */ }
  listeners.forEach(l => l())
}

export function useTour(): Tour | null {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => { listeners.delete(cb) } }, read, () => null)
}

export function goToStop(i: number) {
  const t = read()
  if (t) write({ ...t, i })
}

/** Starts at a step's first stop; inside the full walkthrough it jumps there instead. */
export function startStepTour(projectId: string, step: number) {
  const t = read()
  const i = TOUR_STOPS.findIndex(s => s.step === step)
  if (t?.back && t.projectId === projectId) return goToStop(i)
  removeExample()
  write({ projectId, i })
}

/** Opens a fresh copy of the example project and returns the page to go to. */
export async function startFullTour(projectId: string, back: string): Promise<string> {
  const t = read()
  if (t?.back && t.projectId === projectId) { goToStop(0); return `/projects/${projectId}/step0` }
  const { default: example } = await import('@/src/content/samples/company-a-project.json')
  removeExample()
  const copy = importProjectFromJson(JSON.stringify(example))
  write({ projectId: copy.id, i: 0, back })
  return `/projects/${copy.id}/step0`
}

/** Closes it. The full one is only marked: its page is still showing the copy, which goes once that page is left. */
export function endTour() {
  const t = read()
  write(t?.back ? { ...t, ended: true } : null)
}

/** Clears a closed full walkthrough, with its copy of the example. */
export function clearEndedTour() {
  if (!read()?.ended) return
  removeExample()
  write(null)
}

function removeExample() {
  const t = read()
  if (t?.back) deleteProject(t.projectId)
}
