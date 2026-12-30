"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { api } from "./api";
import { FirstRoomOnboarding } from "./FirstRoomOnboarding";
import { readAuthCache, writeAuthCache } from "./shelf-cache";

const LINKS = [
  { href: "/", label: "Shelf", icon: "shelf" },
  { href: "/reading", label: "Now", icon: "now" },
  { href: "/tbr", label: "TBR", icon: "tbr" },
  { href: "/discover", label: "Explore", icon: "explore" },
  { href: "/you", label: "You", icon: "you" },
] as const;

function NavIcon({ name }: { name: (typeof LINKS)[number]["icon"] }) {
  if (name === "shelf") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M4 19 V7.5 L12 4 l8 3.5 V19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M8 19 V11 h8 v8" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 14 h8" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  if (name === "now") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M6 5.5 h9.5 a2 2 0 0 1 2 2 V19 l-6.2-3.2 L5 19 V7.5 a2 2 0 0 1 1-2 Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "tbr") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M7 4.5 h10 a1.5 1.5 0 0 1 1.5 1.5 V20 l-6.5-3.4 L5.5 20 V6 A1.5 1.5 0 0 1 7 4.5 Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M9 9 h6 M9 12.5 h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "explore") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M14.8 9.2 13 13 l-3.8 1.8 L11 11 Z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="12" cy="9" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5.5 19 c1.2-3.2 3.4-4.8 6.5-4.8 s5.3 1.6 6.5 4.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function AppChrome({ children, initialReady = false }: { children: React.ReactNode; initialReady?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(initialReady);
  const [onboarding, setOnboarding] = useState<{ displayName: string } | null>(null);

  useLayoutEffect(() => {
    if (readAuthCache()) setReady(true);
  }, []);

  useEffect(() => {
    api<{ user: { username: string; displayName: string; onboardingComplete?: boolean } | null }>("/api/auth/me")
      .then((data) => {
        if (!data.user) {
          writeAuthCache(false);
          router.replace("/login");
        } else {
          writeAuthCache(true);
          if (data.user.onboardingComplete === false) {
            setOnboarding({ displayName: data.user.displayName });
          } else {
            setOnboarding(null);
          }
          setReady(true);
        }
      })
      .catch(() => {
        writeAuthCache(false);
        router.replace("/login");
      });
  }, [router]);

  if (ready && onboarding) {
    return (
      <FirstRoomOnboarding
        displayName={onboarding.displayName}
        onDone={() => {
          window.location.assign("/");
        }}
      />
    );
  }

  if (!ready) {
    return (
      <div className="app-shell">
        <div className="main" style={{ paddingTop: "calc(48px + env(safe-area-inset-top))" }}>
          <div className="brand">Bookdrift</div>
          <p className="muted">Opening the shelf…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <nav className="bottom-nav" aria-label="Primary">
        {LINKS.map((link) => {
          const active = pathname === link.href || (link.href === "/tbr" && pathname === "/library");
          return (
            <Link key={link.href} href={link.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
              <NavIcon name={link.icon} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="app-body">
        <header className="topbar">
          <div className="brand">Bookdrift</div>
          <Link href="/you" className="topbar-account">Account</Link>
        </header>
        <main className="main">{children}</main>
      </div>
    </div>
  );
}
