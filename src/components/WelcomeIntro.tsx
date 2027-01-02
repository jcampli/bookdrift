"use client";

import { useEffect, useState } from "react";

export function WelcomeIntro({
  onCreate,
  onSignIn,
  onGuest,
  guestBusy,
}: {
  onCreate: () => void;
  onSignIn: () => void;
  onGuest: () => void;
  guestBusy?: boolean;
}) {
  const [settled, setSettled] = useState(false);
  const [heroReady, setHeroReady] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setSettled(true);
      return;
    }
    const timer = window.setTimeout(() => setSettled(true), 1400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setHeroReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      className={`welcome-intro${settled ? " is-settled" : " is-entering"}`}
      onPointerDown={(event) => {
        if (settled) return;
        if ((event.target as HTMLElement).closest("button")) return;
        setSettled(true);
      }}
    >
      <div className="welcome-sky" aria-hidden="true">
        {heroReady && <img src="/realistic/intro-library-hero.webp" alt="" decoding="async" />}
      </div>
      <div className="welcome-vignette" aria-hidden="true" />
      <div className="welcome-copy">
        <p className="welcome-kicker">Bookdrift</p>
        <h1 className="serif">Your cozy virtual bookshelf, lit for late-night reading.</h1>
        <p className="welcome-lead">Arrange the books you keep, dress a quiet room, and come back when the lights are low.</p>
      </div>
      <div className="welcome-actions">
        <button className="btn welcome-primary" onClick={onCreate}>Create Account</button>
        <button className="btn secondary welcome-secondary" onClick={onSignIn}>Sign In</button>
        <button className="welcome-guest" onClick={onGuest} disabled={guestBusy}>
          {guestBusy ? "Opening the guest shelf…" : "Explore as guest"}
        </button>
      </div>
    </div>
  );
}
