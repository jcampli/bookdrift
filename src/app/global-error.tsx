"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#faf7f2", color: "#1f1a17", fontFamily: "Georgia, serif" }}>
        <main style={{ padding: "calc(48px + env(safe-area-inset-top)) 20px 32px" }}>
          <div style={{ fontSize: 26 }}>Bookdrift</div>
          <h1>The shelf needs a moment</h1>
          <p>Something went wrong while opening this page. Your books are still saved.</p>
          <button onClick={reset} style={{ minHeight: 44, padding: "0 16px", borderRadius: 999 }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
