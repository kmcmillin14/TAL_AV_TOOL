'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { captureError } from '@/src/lib/notify'

/** A step that failed to draw: the rest of the app still works, and the work is saved. */
export default function StepError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { captureError('step-error', error) }, [error])
  return (
    <div className="app-shell">
      <div className="step2-error">
        <h1>This step could not be shown</h1>
        <p>Your work is saved in this browser. Try again, or open the project from Home.</p>
        <button type="button" className="btn primary" style={{ marginTop: 20 }} onClick={() => window.location.reload()}>Try again</button>
        <p style={{ marginTop: 16 }}><Link href="/">Go to Home</Link></p>
      </div>
    </div>
  )
}
