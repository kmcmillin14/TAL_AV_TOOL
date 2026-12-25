'use client'

import { useEffect, useRef } from 'react'
import Icon from '@/src/design-system/components/Icon'

/** ? → Watch the video: the silent walkthrough. Mounted only when opened, so the file isn't downloaded before that.
 *  A native <dialog>: Esc closes it even while one of the player's own buttons holds the focus. */
export default function WalkthroughVideo({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!, keep = (e: Event) => e.stopPropagation()
    el.showModal()
    // Keys are the video's alone: the page behind also listens for Esc (3D view) and the arrows (slides).
    const outside = (e: Event) => { if (!el.contains(e.target as Node)) keep(e) }
    el.addEventListener('keydown', keep); window.addEventListener('keydown', outside, true)
    return () => { el.removeEventListener('keydown', keep); window.removeEventListener('keydown', outside, true) }
  }, [])
  return (
    <dialog ref={ref} className="help-panel vid" aria-label="Walkthrough video" onClose={onClose}
      onMouseDown={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <header className="help-panel-head">
        <h2>Walkthrough</h2>
        <button type="button" className="help-close" onClick={() => ref.current?.close()} aria-label="Close"><Icon name="x" size={18} /></button>
      </header>
      <video src="/video/walkthrough.mp4" controls autoPlay muted playsInline aria-label="Walkthrough of the Fleet Calculator, start to finish. No sound." />
    </dialog>
  )
}
