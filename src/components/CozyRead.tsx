"use client";

import { useEffect, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { api } from "./api";
import { ProgressEditor } from "./ProgressEditor";

type SoundId = "rain" | "fire" | "cafe";

export function CozyRead({ book, onClose, onChanged }: { book: BookView; onClose: () => void; onChanged: () => Promise<void> }) {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [volumes, setVolumes] = useState<Record<SoundId, number>>({ rain: 0.35, fire: 0.25, cafe: 0.2 });
  const [done, setDone] = useState<{ minutes: number; streak: number } | null>(null);
  const [live, setLive] = useState(book);
  const engine = useRef<SoundEngine | null>(null);

  useEffect(() => {
    engine.current = new SoundEngine();
    return () => engine.current?.stop();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    engine.current?.setVolumes(volumes);
  }, [volumes]);

  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;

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
            if (!startedAt) setStartedAt(new Date().toISOString());
            engine.current?.start();
            setRunning((value) => !value);
          }}>{running ? "Pause" : elapsed ? "Resume" : "Play"}</button>
          <button className="btn secondary" disabled={!elapsed} onClick={finish}>Finish session</button>
        </div>
        <div className="sound-stack">
          {([
            ["rain", "Gentle Rain"],
            ["fire", "Crackling Fireplace"],
            ["cafe", "Cozy Café"],
          ] as [SoundId, string][]).map(([id, label]) => (
            <label key={id}>
              <span>{label}</span>
              <input type="range" min={0} max={1} step={0.01} value={volumes[id]} onChange={(event) => setVolumes({ ...volumes, [id]: Number(event.target.value) })} />
            </label>
          ))}
        </div>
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

class SoundEngine {
  private ctx: AudioContext | null = null;
  private gains: Partial<Record<SoundId, GainNode>> = {};
  private nodes: AudioNode[] = [];
  private crackleTimer: number | null = null;

  start() {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (this.nodes.length) return;
    this.build("rain", this.rain());
    this.build("fire", this.fire());
    this.build("cafe", this.cafe());
  }

  setVolumes(volumes: Record<SoundId, number>) {
    (Object.keys(volumes) as SoundId[]).forEach((id) => {
      const gain = this.gains[id];
      if (gain) gain.gain.value = volumes[id];
    });
  }

  stop() {
    if (this.crackleTimer) window.clearInterval(this.crackleTimer);
    this.crackleTimer = null;
    this.nodes.forEach((node) => {
      try { (node as AudioScheduledSourceNode).stop?.(); } catch { /* already stopped */ }
      node.disconnect();
    });
    this.nodes = [];
    this.gains = {};
    void this.ctx?.close();
    this.ctx = null;
  }

  private build(id: SoundId, source: AudioNode) {
    if (!this.ctx) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.2;
    source.connect(gain);
    gain.connect(this.ctx.destination);
    this.gains[id] = gain;
    this.nodes.push(source, gain);
  }

  private noise(seconds = 2): AudioBuffer {
    const ctx = this.ctx!;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private rain(): AudioNode {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noise(3);
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    filter.Q.value = 0.6;
    source.connect(filter);
    source.start();
    this.nodes.push(source);
    return filter;
  }

  private fire(): AudioNode {
    const ctx = this.ctx!;
    const rumble = ctx.createBufferSource();
    rumble.buffer = this.noise(2);
    rumble.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 280;
    rumble.connect(low);
    rumble.start();
    this.nodes.push(rumble);
    const mix = ctx.createGain();
    low.connect(mix);
    this.crackleTimer = window.setInterval(() => {
      if (!this.ctx) return;
      const pop = this.ctx.createBufferSource();
      pop.buffer = this.noise(0.08);
      const band = this.ctx.createBiquadFilter();
      band.type = "highpass";
      band.frequency.value = 1800;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.4 + Math.random() * 0.5;
      pop.connect(band);
      band.connect(gain);
      gain.connect(mix);
      pop.start();
      pop.stop(this.ctx.currentTime + 0.08);
    }, 180);
    return mix;
  }

  private cafe(): AudioNode {
    const ctx = this.ctx!;
    const murmur = ctx.createBufferSource();
    murmur.buffer = this.noise(4);
    murmur.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 700;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.15;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    murmur.connect(filter);
    murmur.start();
    lfo.start();
    this.nodes.push(murmur, lfo, lfoGain);
    return filter;
  }
}
