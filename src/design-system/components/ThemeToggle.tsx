'use client'

/**
 * Light/dark toggle — adapted from Prestige UI's theme-toggle (prestigeui.com).
 * The icon is an eclipse: the sun's rays draw in or out while the moon's shadow
 * slides across the disc. The page changes like the sky: dark sweeps down (dusk),
 * light rises up (dawn), via a view transition where the browser has one.
 *
 * Adapted for this app: controlled by `useTheme` (the `data-theme` attribute, not a
 * `dark` class); CSS transitions instead of the motion library (no dependency);
 * styles live in globals.css (`.theme-eclipse`, `html[data-sky]`); no fonts added.
 */

import { useId, useState } from 'react'
import type { Theme } from '@/src/lib/uiPrefs'

const RAYS = Array.from({ length: 8 }, (_, i) => i * 45)

type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }

export default function ThemeToggle({ theme, onChange }: { theme: Theme; onChange: (next: Theme) => void }) {
  // Animate only after a click, so a saved dark theme doesn't play the eclipse on load.
  const [animate, setAnimate] = useState(false)
  const dark = theme === 'dark'
  const maskId = useId()

  const toggle = () => {
    const next: Theme = dark ? 'light' : 'dark'
    setAnimate(true)
    const apply = () => {
      // Many elements transition `all`; freeze them for the frame of the change so
      // colours don't fade through grey. The icon is left out so the eclipse plays.
      const freeze = document.createElement('style')
      freeze.textContent = ':not(.theme-eclipse,.theme-eclipse *),::before,::after{transition:none!important}'
      document.head.appendChild(freeze)
      onChange(next)
      document.documentElement.style.colorScheme = next
      void window.getComputedStyle(document.body).opacity
      requestAnimationFrame(() => requestAnimationFrame(() => freeze.remove()))
    }
    const doc = document as ViewTransitionDoc
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!doc.startViewTransition || reduce) { apply(); return }
    const root = document.documentElement
    root.dataset.sky = next === 'dark' ? 'dusk' : 'dawn'
    doc.startViewTransition(apply).finished.finally(() => { delete root.dataset.sky })
  }

  const label = dark ? 'Switch to light theme' : 'Switch to dark theme'
  return (
    <button type="button" className="tbtn-icon" onClick={toggle} aria-label={label} title={label}>
      <svg
        viewBox="0 0 24 24"
        className={`theme-eclipse${dark ? ' is-dark' : ''}${animate ? ' is-anim' : ''}`}
        fill="none"
        aria-hidden
      >
        <mask id={maskId}>
          <rect width="24" height="24" fill="#fff" />
          {/* The moon's shadow: off to the corner by day, over the disc at night. */}
          <circle className="te-moon" cx={16.5} cy={7.5} r={7.5} fill="#000" />
        </mask>
        <circle className="te-disc" cx={12} cy={12} r={8.5} fill="currentColor" mask={`url(#${maskId})`} />
        {RAYS.map((angle, i) => (
          <g key={angle} transform={`rotate(${angle} 12 12)`}>
            <line
              className="te-ray"
              style={{ ['--i' as string]: i }}
              x1={12} y1={2.25} x2={12} y2={4.25}
              stroke="currentColor" strokeWidth={2} strokeLinecap="round"
            />
          </g>
        ))}
      </svg>
    </button>
  )
}
