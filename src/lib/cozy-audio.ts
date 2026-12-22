export type SoundId = "rain" | "fire" | "cafe" | "thunder";

const SOUND_IDS: SoundId[] = ["rain", "fire", "cafe", "thunder"];
const FADE_MS = 480;

type Layer = {
  audio: HTMLAudioElement;
  gain: GainNode | null;
  source: MediaElementAudioSourceNode | null;
  target: number;
  fadeTimer: number | null;
  active: boolean;
};

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function preferredSrc(id: SoundId): string {
  const probe = document.createElement("audio");
  const aac = probe.canPlayType('audio/mp4; codecs="mp4a.40.2"');
  return aac ? `/audio/${id}.m4a` : `/audio/${id}.mp3`;
}

export class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private layers = new Map<SoundId, Layer>();
  private unlocked = false;
  private readonly ios = isIos();
  private useWebAudio = true;

  preload(): void {
    SOUND_IDS.forEach((id) => this.layer(id));
  }

  unlock(): void {
    this.preload();
    if (!this.ios) {
      const ctx = this.ensureContext();
      if (ctx?.state === "suspended") void ctx.resume();
      if (ctx) {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
      }
    }
    if (this.unlocked) return;
    this.layers.forEach((layer) => {
      layer.audio.muted = true;
      const play = layer.audio.play();
      if (play) {
        void play
          .then(() => {
            if (!layer.active) {
              layer.audio.pause();
              layer.audio.currentTime = 0;
            }
            layer.audio.muted = false;
          })
          .catch(() => {
            layer.audio.muted = false;
          });
      } else {
        layer.audio.muted = false;
      }
    });
    this.unlocked = true;
  }

  setLayer(id: SoundId, active: boolean, volume: number): void {
    const layer = this.layer(id);
    layer.target = Math.max(0, Math.min(1, volume));
    if (active) {
      if (!this.unlocked) this.unlock();
      layer.active = true;
      void this.startLayer(layer);
      this.fade(layer, layer.target);
    } else {
      layer.active = false;
      this.fade(layer, 0, () => {
        layer.audio.pause();
      });
    }
  }

  setVolume(id: SoundId, volume: number): void {
    const layer = this.layers.get(id);
    if (!layer) return;
    layer.target = Math.max(0, Math.min(1, volume));
    if (layer.active) this.fade(layer, layer.target);
  }

  stop(): void {
    this.layers.forEach((layer) => {
      if (layer.fadeTimer) window.clearInterval(layer.fadeTimer);
      layer.fadeTimer = null;
      layer.active = false;
      layer.audio.pause();
      layer.audio.currentTime = 0;
      this.applyLevel(layer, 0);
      layer.audio.remove();
    });
    this.layers.clear();
    this.unlocked = false;
  }

  private layer(id: SoundId): Layer {
    const existing = this.layers.get(id);
    if (existing) return existing;
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "auto";
    audio.setAttribute("playsinline", "true");
    audio.setAttribute("webkit-playsinline", "true");
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    audio.src = preferredSrc(id);
    audio.setAttribute("data-cozy-sound", id);
    audio.style.display = "none";
    document.body.appendChild(audio);
    const layer: Layer = { audio, gain: null, source: null, target: 0, fadeTimer: null, active: false };
    this.layers.set(id, layer);
    this.applyLevel(layer, 0);
    return layer;
  }

  private ensureContext(): AudioContext | null {
    if (this.ios || !this.useWebAudio) return null;
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      this.useWebAudio = false;
      return null;
    }
    try {
      this.ctx = new Ctor();
      return this.ctx;
    } catch {
      this.useWebAudio = false;
      return null;
    }
  }

  private connectWebAudio(layer: Layer): void {
    if (this.ios || !this.useWebAudio || layer.source) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const source = ctx.createMediaElementSource(layer.audio);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain);
      gain.connect(ctx.destination);
      layer.source = source;
      layer.gain = gain;
      layer.audio.volume = 1;
    } catch {
      this.useWebAudio = false;
    }
  }

  private async startLayer(layer: Layer): Promise<void> {
    this.connectWebAudio(layer);
    if (this.ctx?.state === "suspended") {
      try {
        await this.ctx.resume();
      } catch {
        this.useWebAudio = false;
      }
    }
    try {
      await layer.audio.play();
    } catch {
      // Autoplay can still fail if the gesture was lost; the next tap retries.
    }
  }

  private fade(layer: Layer, to: number, done?: () => void): void {
    if (layer.fadeTimer) window.clearInterval(layer.fadeTimer);
    const from = this.currentLevel(layer);
    const started = performance.now();
    layer.fadeTimer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - started) / FADE_MS);
      const value = from + (to - from) * t;
      this.applyLevel(layer, value);
      if (t >= 1) {
        if (layer.fadeTimer) window.clearInterval(layer.fadeTimer);
        layer.fadeTimer = null;
        done?.();
      }
    }, 32);
  }

  private currentLevel(layer: Layer): number {
    if (layer.gain) return layer.gain.gain.value;
    return layer.audio.volume;
  }

  private applyLevel(layer: Layer, value: number): void {
    const level = Math.max(0, Math.min(1, value));
    if (layer.gain && this.ctx) {
      layer.gain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.03);
      layer.audio.volume = 1;
      return;
    }
    layer.audio.volume = level;
  }
}
