"use client";

import { useEffect, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { CozyAudioEngine, type SoundId } from "@/lib/cozy-audio";
import { focusThemeAllowed, FREE_FOCUS_THEMES, PLUS_FOCUS_THEMES, type FocusTheme } from "@/lib/plus-extras";
import { endFocusActivity, startFocusActivity, updateFocusActivity } from "@/lib/focus-native";
import { api } from "./api";
import { shelfCoverSrc } from "@/lib/cover-url";

const SOUNDS: { id: SoundId; label: string }[] = [
  { id: "rain", label: "Rain on Window" },
  { id: "fire", label: "Crackling Fireplace" },
  { id: "cafe", label: "Cozy Café" },
  { id: "thunder", label: "Soft Thunder" },
];

const PRESETS = [15, 25, 45, 60];

const THEME_LABEL: Record<FocusTheme, string> = {
  lamplight: "Lamplight",
  rain: "Rain glass",
  library: "Night library",
  hearth: "Hearth",
  midnight: "Midnight",
};

function clock(total: number): string {
  const safe = Math.max(0, total);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function FocusTimer({
  book,
  plus: plusProp,
  onClose,
  onChanged,
  onUpgrade,
}: {
  book: BookView;
  plus?: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
  onUpgrade?: () => void;
}) {
  const [plusState, setPlusState] = useState(Boolean(plusProp));
  const plus = plusProp ?? plusState;
  const [theme, setTheme] = useState<FocusTheme>("lamplight");
  const [preset, setPreset] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [pages, setPages] = useState("");
  const [volumes, setVolumes] = useState<Record<SoundId, number>>({ rain: 0.55, fire: 0.48, cafe: 0.42, thunder: 0.38 });
  const [active, setActive] = useState<Record<SoundId, boolean>>({ rain: false, fire: false, cafe: false, thunder: false });
  const [done, setDone] = useState<{ minutes: number; pages: number; streak: number } | null>(null);
  const [nativeNote, setNativeNote] = useState("");
  const [message, setMessage] = useState("");
  const engine = useRef<CozyAudioEngine | null>(null);
  const endsAt = useRef<number | null>(null);
  const wake = useRef<WakeLockSentinel | null>(null);
  const elapsedBase = useRef(0);
  const runStarted = useRef<number | null>(null);

  useEffect(() => {
    if (plusProp !== undefined) return;
    api<{ billing: { plus: boolean } }>("/api/billing").then((data) => setPlusState(data.billing.plus)).catch(() => undefined);
  }, [plusProp]);

  useEffect(() => {
    engine.current = new CozyAudioEngine();
    return () => {
      engine.current?.stop();
      void endFocusActivity();
      void wake.current?.release();
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const end = endsAt.current;
      if (!end) return;
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      setRemaining(left);
      const started = runStarted.current;
      if (started) setElapsed(elapsedBase.current + Math.max(0, Math.round((Date.now() - started) / 1000)));
      if (left === 0) setRunning(false);
    }, 250);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (running || remaining !== 0 || !elapsed || done) return;
    setMessage("Time is up. Log the pages you read.");
    void endFocusActivity();
  }, [remaining, running, elapsed, done]);

  function unlock() {
    engine.current?.unlock();
  }

  async function holdScreen() {
    try {
      wake.current = await navigator.wakeLock?.request("screen") ?? null;
    } catch {
      wake.current = null;
    }
  }

  function activityPayload(paused: boolean) {
    return {
      title: book.title,
      author: book.authors.join(", "),
      itemId: book.itemId,
      endsAt: endsAt.current ?? Date.now() + remaining * 1000,
      remainingSeconds: remaining,
      paused,
    };
  }

  async function start() {
    unlock();
    if (!startedAt) setStartedAt(new Date().toISOString());
    endsAt.current = Date.now() + remaining * 1000;
    runStarted.current = Date.now();
    setRunning(true);
    await holdScreen();
    const supported = await startFocusActivity(activityPayload(false));
    setNativeNote(supported ? "Countdown is on the Lock Screen." : "");
  }

  async function pause() {
    setRunning(false);
    if (runStarted.current) elapsedBase.current += Math.max(0, Math.round((Date.now() - runStarted.current) / 1000));
    runStarted.current = null;
    endsAt.current = null;
    void wake.current?.release();
    await updateFocusActivity(activityPayload(true));
  }

  function choosePreset(minutes: number) {
    if (running || elapsed) return;
    setPreset(minutes);
    setRemaining(minutes * 60);
  }

  function chooseTheme(next: FocusTheme) {
    if (!focusThemeAllowed(next, plus)) {
      onUpgrade?.();
      return;
    }
    setTheme(next);
  }

  function toggleSound(id: SoundId) {
    unlock();
    setActive((current) => {
      const next = { ...current, [id]: !current[id] };
      engine.current?.setLayer(id, next[id], volumes[id]);
      return next;
    });
  }

  function changeVolume(id: SoundId, value: number) {
    unlock();
    setVolumes((current) => ({ ...current, [id]: value }));
    if (!active[id] && value > 0) {
      setActive((current) => ({ ...current, [id]: true }));
      engine.current?.setLayer(id, true, value);
      return;
    }
    engine.current?.setVolume(id, value);
  }

  async function finish() {
    if (done) return;
    setRunning(false);
    engine.current?.stop();
    void wake.current?.release();
    await endFocusActivity();
    const mins = Math.max(1, Math.round(elapsed / 60) || 1);
    const readPages = Math.max(0, Math.round(Number(pages) || 0));
    try {
      const result = await api<{ minutes: number; streak: number; pagesRead: number }>("/api/sessions", {
        method: "POST",
        body: JSON.stringify({ itemId: book.itemId, minutes: mins, startedAt, pagesRead: readPages }),
      });
      if (readPages > 0) {
        const nextPage = (book.currentPage ?? 0) + readPages;
        const capped = book.totalPages ? Math.min(book.totalPages, nextPage) : nextPage;
        await api(`/api/library/${book.itemId}`, {
          method: "PATCH",
          body: JSON.stringify({
            status: "reading",
            currentPage: capped,
            totalPages: book.totalPages ?? undefined,
          }),
        });
      }
      setDone({ minutes: result.minutes, pages: result.pagesRead, streak: result.streak });
      await onChanged();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save this session.");
    }
  }

  const progress = preset > 0 ? 1 - remaining / (preset * 60) : 0;

  return (
    <div className={`focus-read theme-${theme}`}>
      <div className="focus-card">
        <div className="sheet-head">
          <h2 className="serif">Focus</h2>
          <button className="chip" onClick={() => { engine.current?.stop(); void endFocusActivity(); onClose(); }}>Close</button>
        </div>
        <div className="focus-book">
          {book.coverUrl ? <img src={shelfCoverSrc(book.coverUrl)} alt="" decoding="async" /> : <span className="focus-fallback" style={{ background: book.palette[0] }} />}
          <div>
            <strong className="serif">{book.title}</strong>
            <p className="muted">{book.authors.join(", ")}</p>
            <p className="muted">{book.currentPage && book.totalPages ? `Page ${book.currentPage} of ${book.totalPages}` : "Currently reading"}</p>
          </div>
        </div>
        <div className="focus-ring" style={{ ["--focus-progress" as string]: String(Math.max(0, Math.min(1, progress))) }}>
          <div className="focus-clock serif">{clock(remaining)}</div>
        </div>
        <div className="chip-row" style={{ justifyContent: "center" }}>
          {PRESETS.map((minutes) => (
            <button key={minutes} className={`chip ${preset === minutes ? "on" : ""}`} disabled={running || elapsed > 0} onClick={() => choosePreset(minutes)}>{minutes} min</button>
          ))}
        </div>
        <div className="focus-actions">
          {!done && <button className="btn" onClick={() => { if (running) void pause(); else void start(); }}>{running ? "Pause" : elapsed ? "Resume" : "Start"}</button>}
          {!done && <button className="btn secondary" disabled={!elapsed && remaining === preset * 60} onClick={() => void finish()}>Log session</button>}
        </div>
        {!done && (
          <label className="focus-pages">
            Pages read
            <input className="field" inputMode="numeric" value={pages} onChange={(event) => setPages(event.target.value)} placeholder="0" />
          </label>
        )}
        <p className="muted">Focus themes</p>
        <div className="chip-row">
          {[...FREE_FOCUS_THEMES, ...PLUS_FOCUS_THEMES].map((id) => (
            <button key={id} className={`chip ${theme === id ? "on" : ""}`} onClick={() => chooseTheme(id)}>
              {THEME_LABEL[id]}{focusThemeAllowed(id, plus) ? "" : " · Plus"}
            </button>
          ))}
        </div>
        <div className="sound-stack">
          {SOUNDS.map(({ id, label }) => (
            <div key={id} className={`sound-layer ${active[id] ? "on" : ""}`}>
              <button className={`chip ${active[id] ? "on" : ""}`} onClick={() => toggleSound(id)}>
                <span className={`eq ${active[id] ? "on" : ""}`} aria-hidden="true"><i /><i /><i /><i /></span>
                {label}
              </button>
              <input type="range" min={0} max={1} step={0.01} value={volumes[id]} aria-label={`${label} volume`} onPointerDown={unlock} onChange={(event) => changeVolume(id, Number(event.target.value))} />
            </div>
          ))}
        </div>
        {nativeNote && <p className="muted">{nativeNote}</p>}
        {message && <p className="muted">{message}</p>}
        {done && (
          <div className="finish-callout" style={{ display: "grid" }}>
            <p>Saved {done.minutes} min{done.pages ? ` and ${done.pages} pages` : ""}. Streak: {done.streak} day{done.streak === 1 ? "" : "s"}.</p>
          </div>
        )}
      </div>
    </div>
  );
}
