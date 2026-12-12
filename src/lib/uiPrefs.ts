'use client'

import { useCallback, useEffect, useSyncExternalStore } from 'react'
import type { UnitSystem } from './utils/units'

const UNIT_KEY = 'tal:unitSystem'
const THEME_KEY = 'tal:theme'

export type Theme = 'dark' | 'light'

// Preferences are an external store (localStorage), read with useSyncExternalStore: the server and the
// first client render use the default, then React re-reads the saved value — no hydration mismatch and no
// set-state-in-effect. Writes notify every hook in this tab; the `storage` event covers other tabs. A
// write that storage refuses (quota / private mode) still holds for this session.
const listeners = new Set<() => void>()
const memory = new Map<string, string>()
function subscribe(onChange: () => void) {
  listeners.add(onChange); addEventListener('storage', onChange)
  return () => { listeners.delete(onChange); removeEventListener('storage', onChange) }
}
function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key)!
  try { return localStorage.getItem(key) } catch { return null }
}
function write(key: string, value: string) {
  memory.set(key, value)
  try { localStorage.setItem(key, value) } catch { /* quota / private mode */ }
  listeners.forEach(l => l())
}

const unitOf = (v: string | null): UnitSystem => (v === 'metric' ? 'metric' : 'imperial')

/** Unit system persisted across pages/sessions. Returns [value, toggle]. */
export function useUnitSystem(): readonly [UnitSystem, () => void] {
  const unitSystem = useSyncExternalStore(subscribe, () => unitOf(read(UNIT_KEY)), () => 'imperial' as const)
  const toggle = useCallback(() => write(UNIT_KEY, unitOf(read(UNIT_KEY)) === 'imperial' ? 'metric' : 'imperial'), [])
  return [unitSystem, toggle] as const
}

const themeOf = (v: string | null): Theme | null => (v === 'light' || v === 'dark' ? v : null)

/** Theme persisted across pages/sessions, kept in sync with the documentElement `data-theme` attribute
 *  that globals.css keys off: the saved choice, else whatever attribute the document already carries.
 *  Returns [value, set]; `set` writes the attribute synchronously, so a view transition (ThemeToggle's
 *  sweep) snapshots the new theme. */
export function useTheme(): readonly [Theme, (next: Theme) => void] {
  const theme = useSyncExternalStore(subscribe,
    () => themeOf(read(THEME_KEY)) ?? themeOf(document.documentElement.getAttribute('data-theme')) ?? 'light',
    () => 'light' as const)

  // Carry the saved choice onto the document (first load, and another tab's change).
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme) }, [theme])

  const set = useCallback((next: Theme) => {
    document.documentElement.setAttribute('data-theme', next)
    write(THEME_KEY, next)
  }, [])

  return [theme, set] as const
}

/** sessionStorage key: Clear stores the cleared project's id so the opening page can offer Undo. */
export const CLEARED_KEY = 'tal:cleared'
