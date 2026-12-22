"use client";

import { useEffect, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { CozyAudioEngine, type SoundId } from "@/lib/cozy-audio";
import { api } from "./api";
import { ProgressEditor } from "./ProgressEditor";
import { ReadingPlaylists } from "./ReadingPlaylists";

const SOUNDS: { id: SoundId; label: string }[] = [
  { id: "rain", label: "Rain on Window" },
  { id: "fire", label: "Crackling Fireplace" },
  { id: "cafe", label: "Cozy Café" },
  { id: "thunder", label: "Soft Thunder" },
];

export function CozyRead({ book, onClose, onChanged }: { book: BookView; onClose: () => void; onChanged: () => Promise<void> }) {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [volumes, setVolumes] = useState<Record<SoundId, number>>({ rain: 0.55, fire: 0.48, cafe: 0.42, thunder: 0.38 });
  const [active, setActive] = useState<Record<SoundId, boolean>>({ rain: false, fire: false, cafe: false, thunder: false });
  const [done, setDone] = useState<{ minutes: number; streak: number } | null>(null);
  const [live, setLive] = useState(book);
  const engine = useRef<CozyAudioEngine | null>(null);

  useEffect(() => {
    engine.current = new CozyAudioEngine();
    engine.current.preload();
    return () => engine.current?.stop();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;

  function unlock() {
    engine.current?.unlock();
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
    setRunning(false);
    engine.current?.stop();
    const mins = Math.max(1, Math.round(elapsed / 60) || 1);
    const result = await api<{ minutes: number; streak: number }>(`/api/sessions`, {
      method: "POST",
      body: JSON.stringify({ itemId: book.itemId, minutes: mins, startedAt }),
    });
    setDone({ minutes: result.minutes, streak: result.streak });
    await onChanged();
  }

  return (
    <div className="cozy-read">
      <div className="cozy-card">
        <div className="sheet-head">
          <h2 className="serif">Cozy Read</h2>
          <button className="chip" onClick={() => { engine.current?.stop(); onClose(); }}>Close</button>
        </div>
        <p className="muted">{book.title}</p>
        <div className="cozy-timer serif">{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
          <button className="btn" onClick={() => {
            unlock();
            if (!startedAt) setStartedAt(new Date().toISOString());
            setRunning((value) => !value);
          }}>{running ? "Pause" : elapsed ? "Resume" : "Play"}</button>
          <button className="btn secondary" disabled={!elapsed} onClick={finish}>Finish session</button>
        </div>
        <div className="sound-stack">
          {SOUNDS.map(({ id, label }) => (
            <div key={id} className={`sound-layer ${active[id] ? "on" : ""}`}>
              <button className={`chip ${active[id] ? "on" : ""}`} onClick={() => toggleSound(id)}>
                <span className={`eq ${active[id] ? "on" : ""}`} aria-hidden="true"><i /><i /><i /><i /></span>
                {label}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volumes[id]}
                aria-label={`${label} volume`}
                onPointerDown={unlock}
                onChange={(event) => changeVolume(id, Number(event.target.value))}
              />
            </div>
          ))}
        </div>
        <ReadingPlaylists bookItemId={book.itemId} dark />
        {done && (
          <div className="finish-callout" style={{ display: "grid" }}>
            <p>Saved {done.minutes} min. Streak: {done.streak} day{done.streak === 1 ? "" : "s"}.</p>
            <p className="muted">Update where you left off.</p>
            <ProgressEditor
              book={live}
              onSave={async (patch) => {
                const data = await api<{ book: BookView }>(`/api/library/${book.itemId}`, { method: "PATCH", body: JSON.stringify(patch) });
                setLive(data.book);
                await onChanged();
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
