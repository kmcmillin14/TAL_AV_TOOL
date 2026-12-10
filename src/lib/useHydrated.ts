'use client'

import { useSyncExternalStore } from 'react'

const noSubscribe = () => () => {}

/** False on the server and while hydrating, true once the page runs in the browser — for values only
 *  the browser knows (today's date, storage), read without an effect and without a hydration mismatch. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false)
}
