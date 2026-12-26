import { useEffect, type RefObject } from 'react'

/** Publishes the sticky header's height as `--header-h`, so whatever is scrolled to lands just below it (globals.css). */
export function useHeaderHeight(header: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (!header.current) return
    // The observer's size is in style pixels, before the page's zoom.
    const seen = new ResizeObserver(([e]) =>
      document.documentElement.style.setProperty('--header-h', `${Math.ceil(e.borderBoxSize[0].blockSize)}px`))
    seen.observe(header.current)
    return () => seen.disconnect()
  }, [header])
}
