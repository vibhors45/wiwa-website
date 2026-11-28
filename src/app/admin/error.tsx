'use client';

// Shown inside the admin (menu and footer stay) when a page below it fails, instead of a blank error screen.
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <>
    <span className="tag">Something went wrong</span><h1>This page could not load</h1>
    <p className="lead">Nothing was lost. Try again, or go back to the dashboard. If it keeps happening, send the code below to whoever manages the site.</p>
    <div className="quick">
      <button className="btn" onClick={() => reset()}>Try again</button>
      <a className="btn ghost" href="/admin">Dashboard</a>
      <a className="btn ghost" href="/login">Sign in again</a>
    </div>
    {error.digest && <p style={{ marginTop: 22 }}><small>Error code: <code>{error.digest}</code></small></p>}
  </>;
}
