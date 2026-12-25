import { useEffect, useRef } from 'react'

/** The open pop-ups, last on top: only that one answers the keyboard. */
const open: HTMLElement[] = []
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'

/** The pop-up on top, if any. The page's own keys (Esc, arrows, undo) wait while one is open over them. */
export const topPopup = (): Element | null => document.querySelector('dialog:modal') ?? open.at(-1) ?? null

/** Keyboard behavior of a pop-up: focus moves in, Tab stays in, Esc closes, and focus goes back where it was.
 *  Put the returned ref on the element with role="dialog". */
export function useDialog<T extends HTMLElement = HTMLDivElement>(onClose: () => void, isOpen = true) {
  const ref = useRef<T>(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    const el = ref.current
    if (!isOpen || !el) return
    const back = document.activeElement as HTMLElement | null
    open.push(el)
    el.tabIndex = -1
    el.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      // The 3D view, or a native <dialog> (fit review, video), on top handles its own keys.
      if (open.at(-1) !== el || (e.target as Element | null)?.closest?.('dialog, .v3d-overlay')) return
      if (e.key === 'Escape') { close.current(); return }
      if (e.key !== 'Tab') return
      const stops = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(s => s.getClientRects().length)
      const first = stops[0], last = stops.at(-1), at = document.activeElement
      if (!first || !last) { e.preventDefault(); return }
      if (e.shiftKey ? at === first || at === el || !el.contains(at) : at === last || !el.contains(at)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      open.splice(open.indexOf(el), 1)
      back?.focus?.({ preventScroll: true })
    }
  }, [isOpen])
  return ref
}
