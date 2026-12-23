'use client'

// Reading a project and the vehicle library into a page, without setting state inside an effect.
// The project lives in storage.ts's in-memory cache (stable object per version, `subscribeProjects`
// on every change), which is exactly what useSyncExternalStore wants: the server render and the
// hydration pass see `undefined` (loading), then React reads the browser's copy.

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { getProject, getStorageError, subscribeProjects, type StoredProject } from './storage'
import { fetchVehiclesCached } from './vehicleCache'
import { useHydrated } from './useHydrated'
import type { Vehicle } from './vehicleLibrary'

/** The stored project, live: every change (this tab, another tab, undo) re-renders.
 *  `undefined` until the browser has read storage; `null` if there is no such project. */
export function useStoredProject(id: string): StoredProject | null | undefined {
  return useSyncExternalStore(subscribeProjects, () => getProject(id), () => undefined)
}

/** What to warn about saving, if anything (storage.ts `getStorageError`). */
export const useStorageError = (): string | null => useSyncExternalStore(subscribeProjects, getStorageError, () => null)

/** A page's own working copy of a project: read from storage once the page is in the browser (and
 *  again if `id` changes), then edited with `setProject`. Pages that want storage's later changes
 *  pair it with useProjectSync. `loaded` turns true with the first read. */
export function useProjectState<P extends StoredProject = StoredProject>(id: string) {
  const hydrated = useHydrated()
  const [state, setState] = useState<{ id: string | null; project: P | null }>({ id: null, project: null })
  // Adjusting state while rendering (React's pattern for "reset when an input changes"): no effect,
  // no extra paint, and the server/hydration pass still renders the loading state.
  if (hydrated && state.id !== id) setState({ id, project: getProject(id) as P | null })
  const loaded = state.id === id
  const setProject = useCallback((next: P | null) => setState(s => ({ ...s, project: next })), [])
  return { project: loaded ? state.project : null, setProject, loaded }
}

/** The vehicle library (fetched once per session by vehicleCache). */
export function useVehicleLibrary(): { vehicles: Vehicle[]; loading: boolean; error: string | null } {
  const [state, setState] = useState<{ vehicles: Vehicle[]; loading: boolean; error: string | null }>({ vehicles: [], loading: true, error: null })
  useEffect(() => {
    let live = true
    fetchVehiclesCached()
      .then(vehicles => { if (live) setState({ vehicles, loading: false, error: null }) })
      .catch(() => { if (live) setState({ vehicles: [], loading: false, error: 'Failed to load vehicle library.' }) })
    return () => { live = false }
  }, [])
  return state
}

