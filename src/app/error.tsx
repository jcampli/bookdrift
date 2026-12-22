"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="app-shell">
      <main className="main" style={{ paddingTop: "calc(48px + env(safe-area-inset-top))" }}>
        <div className="brand">Bookdrift</div>
        <h1 className="serif page-title">The shelf needs a moment</h1>
        <p className="muted">Something went wrong while opening this page. Your books are still saved.</p>
        <button className="btn" onClick={reset}>Try again</button>
      </main>
    </div>
  );
}
