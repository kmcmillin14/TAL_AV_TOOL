'use client'

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'

interface Props {
  anchorRef: RefObject<HTMLElement | null>
  open: boolean
  onClose: () => void
  align?: 'left' | 'right'
  className?: string
  children: ReactNode
}

const EST_WIDTH = 272

/** Where the panel goes for this anchor rect: open downward, but flip up when there isn't room below
 *  and there's more room above. Always clamped to the viewport, scrolling if the content is taller than
 *  the space (so a tall panel never runs off), and never wider than the viewport. */
function placement(rect: DOMRect, align: 'left' | 'right'): CSSProperties {
  const MARGIN = 8
  const GAP = 6
  const spaceBelow = window.innerHeight - rect.bottom - MARGIN
  const spaceAbove = rect.top - MARGIN
  const openUp = spaceBelow < 240 && spaceAbove > spaceBelow
  return {
    top: openUp ? '' : `${rect.bottom + GAP}px`,
    bottom: openUp ? `${window.innerHeight - rect.top + GAP}px` : '',
    maxHeight: `${(openUp ? spaceAbove : spaceBelow) - GAP}px`,
    left: align === 'right' ? '' : `${Math.max(MARGIN, Math.min(rect.left, window.innerWidth - EST_WIDTH))}px`,
    right: align === 'right' ? `${Math.max(MARGIN, window.innerWidth - rect.right)}px` : '',
    maxWidth: `${window.innerWidth - 2 * MARGIN}px`,
  }
}

/**
 * Small popover anchored to a trigger element. Uses `position: fixed` computed
 * from the anchor's rect so it is NOT clipped by the table cell's
 * `overflow: hidden` (fixed elements ignore overflow ancestors). Closes on
 * outside-click or Escape; follows its anchor on scroll and resize.
 */
export default function FloatingPanel({ anchorRef, open, onClose, align = 'left', className, children }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)

  // Placed from the anchor's rect before paint, and re-placed (not closed) on scroll/resize so the panel
  // tracks its anchor. Written to the element's style directly: the rect is DOM state, not React state.
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const rect = anchorRef.current?.getBoundingClientRect()
      if (rect && panelRef.current) Object.assign(panelRef.current.style, placement(rect, align))
    }
    place()
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (panelRef.current?.contains(t)) return
      if (anchorRef.current?.contains(t)) return
      onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, onClose, anchorRef, align])

  if (!open) return null
  return (
    <div
      ref={panelRef}
      className={`float-panel${className ? ' ' + className : ''}`}
      style={{ position: 'fixed', zIndex: 200, overflowY: 'auto' }}
      role="dialog"
    >
      {children}
    </div>
  )
}
