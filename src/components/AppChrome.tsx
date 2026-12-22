"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "./api";

const LINKS = [
  { href: "/reading", label: "Now" },
  { href: "/tbr", label: "TBR" },
  { href: "/", label: "Shelf" },
  { href: "/discover", label: "Discover" },
  { href: "/you", label: "You" },
];

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api<{ user: { username: string } | null }>("/api/auth/me")
      .then((data) => {
        if (!data.user) router.replace("/login");
        else setReady(true);
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  if (!ready) {
    return (
      <div className="app-shell">
        <div className="main" style={{ paddingTop: 48 }}>
          <div className="brand">Bookdrift</div>
          <p className="muted">Opening the shelf…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <nav className="bottom-nav" aria-label="Primary">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className={pathname === link.href || (link.href === "/tbr" && pathname === "/library") ? "active" : ""}>
            <span>{link.label}</span>
          </Link>
        ))}
      </nav>
      <div style={{ flex: 1, minWidth: 0 }}>
        <header className="topbar">
          <div className="brand">Bookdrift</div>
          <Link href="/you" className="muted" style={{ textDecoration: "none", fontSize: 14 }}>Account</Link>
        </header>
        <main className="main">{children}</main>
      </div>
    </div>
  );
}
