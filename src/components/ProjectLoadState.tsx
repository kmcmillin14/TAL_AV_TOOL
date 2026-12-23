import Link from 'next/link'

// What a project step shows before its project is ready: loading, the vehicle library not loading (`error`), or a project
// that is not in this browser.

export default function ProjectLoadState({ loading, error, what }: { loading: boolean; error: string | null; what: string }) {
  if (loading) return <div className="app-shell"><div className="step2-loading">Loading {what}…</div></div>
  return (
    <div className="app-shell">
      <div className="step2-error">
        {error ? <>
          <h1>The vehicles did not load</h1>
          <p>Check your connection and try again. Your project is safe in this browser.</p>
          <button type="button" className="btn primary" style={{ marginTop: 20 }} onClick={() => window.location.reload()}>Try again</button>
        </> : <>
          <h1>Project not found</h1>
          <p>This project is not in this browser. Pick it under Recent projects on Home, or import its saved revision there.</p>
          <Link href="/" className="btn primary" style={{ marginTop: 20 }}>Go to Home</Link>
        </>}
      </div>
    </div>
  )
}
