import Link from 'next/link'

// What a project step shows before its project is ready: loading, or not found in this browser.

export default function ProjectLoadState({ loading, error, what }: { loading: boolean; error: string | null; what: string }) {
  if (loading) return <div className="app-shell"><div className="step2-loading">Loading {what}…</div></div>
  return (
    <div className="app-shell">
      <div className="step2-error">
        <div className="step2-error-tag">Not Found</div>
        <h1>Could not load project</h1>
        <p>{error ?? 'This project is not in this browser. Pick it under Recent projects on Home, or import its saved revision there.'}</p>
        <Link href="/" className="btn primary" style={{ marginTop: 20 }}>Go to Home</Link>
      </div>
    </div>
  )
}
