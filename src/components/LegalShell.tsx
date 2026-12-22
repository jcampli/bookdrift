import Link from "next/link";

export function LegalShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="app-shell">
      <main className="main legal-page">
        <div className="legal-top">
          <Link href="/" className="brand" style={{ textDecoration: "none" }}>Bookdrift</Link>
          <Link href="/login">Sign in</Link>
        </div>
        <h1 className="serif page-title">{title}</h1>
        <div className="legal-copy">{children}</div>
        <nav className="legal-links" aria-label="Legal">
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/support">Support</Link>
        </nav>
      </main>
    </div>
  );
}
