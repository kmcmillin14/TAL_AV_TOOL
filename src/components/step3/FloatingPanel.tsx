'use client'

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { rootZoom } from '@/src/lib/rootZoom'

interface Props {
  anchorRef: RefObject<HTMLElement | null>
  open: boolean
  onClose: () => void
  align?: 'left' | 'right'
  className?: string
  label?: string
  children: ReactNode
}

/** Where the panel goes for this anchor rect: open downward, but flip up when there isn't room below
 *  and there's more room above. Always clamped to the viewport, scrolling if the content is taller than
 *  the space (so a tall panel never runs off), and never wider than the viewport. */
function placement(anchor: DOMRect, align: 'left' | 'right', panel: HTMLElement): CSSProperties {
  const MARGIN = 8
  const GAP = 6
  const scale = rootZoom()
  const [top, bottom, left, right, winW, winH] = [anchor.top, anchor.bottom, anchor.left, anchor.right, window.innerWidth, window.innerHeight].map(n => n / scale)
  const spaceBelow = winH - bottom - MARGIN
  const spaceAbove = top - MARGIN
  const openUp = spaceBelow < Math.max(240, panel.scrollHeight) && spaceAbove > spaceBelow
  return {
    top: openUp ? '' : `${bottom + GAP}px`,
    bottom: openUp ? `${winH - top + GAP}px` : '',
    maxHeight: `${(openUp ? spaceAbove : spaceBelow) - GAP}px`,
    left: align === 'right' ? '' : `${Math.max(MARGIN, Math.min(left, winW - panel.offsetWidth - MARGIN))}px`,
    right: align === 'right' ? `${Math.max(MARGIN, winW - right)}px` : '',
    maxWidth: `${winW - 2 * MARGIN}px`,
  }
}

/**
 * Small popover anchored to a trigger element. Uses `position: fixed` computed
 * from the anchor's rect, on the page itself, so the table neither clips, scales
 * nor styles it. Closes on outside-click or Escape; follows its anchor on scroll
 * and resize.
 */
export default function FloatingPanel({ anchorRef, open, onClose, align = 'left', className, label, children }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)

  // Placed from the anchor's rect before paint, and re-placed (not closed) on scroll/resize so the panel
  // tracks its anchor. Written to the element's style directly: the rect is DOM state, not React state.
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const rect = anchorRef.current?.getBoundingClientRect()
      if (rect && panelRef.current) Object.assign(panelRef.current.style, placement(rect, align, panelRef.current))
    }
    place()
    // Leaving the box first lets it correct what was typed (a number over its limit), as anywhere else.
    const close = () => {
      const box = document.activeElement
      if (box instanceof HTMLElement && panelRef.current?.contains(box)) box.blur()
      onClose()
    }
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (panelRef.current?.contains(t)) return
      if (anchorRef.current?.contains(t)) return
      close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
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
  return createPortal(
    <div
      ref={panelRef}
      className={`float-panel${className ? ' ' + className : ''}`}
      style={{ position: 'fixed', zIndex: 270, overflowY: 'auto' }}
      role="dialog"
      aria-label={label}
    >
      {children}
    </div>,
    document.body,
  )
}
