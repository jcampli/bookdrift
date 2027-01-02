"use client";

import { memo, type PointerEvent as ReactPointerEvent } from "react";
import {
  ART_DEFAULT,
  HANG_DEFAULT,
  HANGING_TRINKET_IDS,
  PLANT_DEFAULT,
  RUG_DEFAULT,
  SLEEPING_PET_IDS,
  WINDOW_TRINKET_IDS,
  defaultTrinketPos,
  isShelfTrinket,
  lampDefault,
  resolvePos,
  type DecorLayout,
} from "@/lib/decor-layout";
import { lightingMode } from "@/lib/room-types";
import { shelfGeometry, shelfShape } from "@/lib/shelf-geometry";
import { FLOOR_HARDWOOD, WALL_PLASTER, realisticCutout, woodTexture } from "@/lib/realistic";
import { ROOM_HEIGHT, ROOM_MIN_X, ROOM_MIN_Y, ROOM_WIDTH } from "@/lib/room-space";
import { WINDOW_SCENES } from "@/lib/rooms";
import { RealisticCutout, RealisticThumb } from "./realistic-art";
import { EREADER_SCREEN, ereaderStandSrc, type EreaderSticker } from "@/lib/ereader";

type Ink = string;

function MaterialDefs({ uid }: { uid: string }) {
  return (
    <>
      <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f6e7b4" />
        <stop offset="0.28" stopColor="#d4b06a" />
        <stop offset="0.62" stopColor="#8d6a32" />
        <stop offset="1" stopColor="#efd79a" />
      </linearGradient>
      <linearGradient id={`${uid}-brass-v`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f3e0a8" />
        <stop offset="0.45" stopColor="#c4a15a" />
        <stop offset="1" stopColor="#7a5a28" />
      </linearGradient>
      <linearGradient id={`${uid}-ceramic`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fffaf2" />
        <stop offset="0.35" stopColor="#f3eadc" />
        <stop offset="0.78" stopColor="#d9cbb8" />
        <stop offset="1" stopColor="#f7f1e6" />
      </linearGradient>
      <linearGradient id={`${uid}-cocoa`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8a5340" />
        <stop offset="0.4" stopColor="#6d3b2a" />
        <stop offset="1" stopColor="#3f241c" />
      </linearGradient>
      <linearGradient id={`${uid}-cider`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#e08a48" />
        <stop offset="0.45" stopColor="#c46a32" />
        <stop offset="1" stopColor="#8c4a22" />
      </linearGradient>
      <radialGradient id={`${uid}-glass`} cx="32%" cy="28%" r="70%">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.72" />
        <stop offset="0.35" stopColor="#e7f3fa" stopOpacity="0.28" />
        <stop offset="1" stopColor="#9eb7c9" stopOpacity="0.18" />
      </radialGradient>
      <linearGradient id={`${uid}-terracotta`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#d4845c" />
        <stop offset="0.45" stopColor="#b56845" />
        <stop offset="1" stopColor="#7a3d28" />
      </linearGradient>
      <linearGradient id={`${uid}-leaf`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6f9a62" />
        <stop offset="0.55" stopColor="#3f6b45" />
        <stop offset="1" stopColor="#24462c" />
      </linearGradient>
      <linearGradient id={`${uid}-leaf-back`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3d6844" />
        <stop offset="1" stopColor="#1d3a26" />
      </linearGradient>
      <linearGradient id={`${uid}-wax`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff6de" />
        <stop offset="0.55" stopColor="#f0ddb4" />
        <stop offset="1" stopColor="#d7bc88" />
      </linearGradient>
      <linearGradient id={`${uid}-frame`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#c4a06a" />
        <stop offset="0.4" stopColor="#8a623c" />
        <stop offset="1" stopColor="#5c3d28" />
      </linearGradient>
      <linearGradient id={`${uid}-gold-frame`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f0d78c" />
        <stop offset="0.45" stopColor="#c4a15a" />
        <stop offset="1" stopColor="#8d6a32" />
      </linearGradient>
      <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff6de" />
        <stop offset="0.55" stopColor="#f0d7a0" />
        <stop offset="1" stopColor="#d4b06a" />
      </linearGradient>
      <radialGradient id={`${uid}-bulb`} cx="50%" cy="40%" r="60%">
        <stop offset="0" stopColor="#fff8e4" />
        <stop offset="0.45" stopColor="#ffe7b0" />
        <stop offset="1" stopColor="#e7a23a" stopOpacity="0.2" />
      </radialGradient>
      <linearGradient id={`${uid}-ocean`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#d7e8f2" />
        <stop offset="0.5" stopColor="#8fb4c8" />
        <stop offset="1" stopColor="#5d849c" />
      </linearGradient>
      <linearGradient id={`${uid}-pumpkin`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#e08a48" />
        <stop offset="0.45" stopColor="#c46a32" />
        <stop offset="1" stopColor="#8c3e1c" />
      </linearGradient>
      <linearGradient id={`${uid}-rug-wool`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e4d3b4" />
        <stop offset="1" stopColor="#c4ae8c" />
      </linearGradient>
    </>
  );
}

export function RoomDefs({ uid, shelf, shelfStyle = "oak", photos = true }: { uid: string; shelf: { color: string; edge: string; grain: string; recess: string }; shelfStyle?: string; photos?: boolean }) {
  const wood = photos ? woodTexture(shelfStyle) : "";
  return (
    <defs>
      <filter id={`${uid}-wood`} x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9 0.035" numOctaves="2" seed="7" result="noise" />
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0 0.12  0 0 0 0.45 0" />
      </filter>
      <filter id={`${uid}-soft-beam`} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
      <linearGradient id={`${uid}-wall-wash`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.18" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.08" />
      </linearGradient>
      <linearGradient id={`${uid}-shelf-face`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={shelf.color} />
        <stop offset="0.45" stopColor={shelf.grain} />
        <stop offset="1" stopColor={shelf.edge} />
      </linearGradient>
      <linearGradient id={`${uid}-recess`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={shelf.recess} />
        <stop offset="1" stopColor="#1a120e" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id={`${uid}-page`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f7f0e2" />
        <stop offset="1" stopColor="#e4d5bc" />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
        <stop offset="0.4" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0.08" />
      </linearGradient>
      <linearGradient id={`${uid}-spine-curve`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1a100c" stopOpacity="0.42" />
        <stop offset="0.08" stopColor="#fff4de" stopOpacity="0.28" />
        <stop offset="0.22" stopColor="#fff8ea" stopOpacity="0.10" />
        <stop offset="0.48" stopColor="#000000" stopOpacity="0.02" />
        <stop offset="0.78" stopColor="#1a100c" stopOpacity="0.18" />
        <stop offset="1" stopColor="#120c08" stopOpacity="0.46" />
      </linearGradient>
      <linearGradient id={`${uid}-spine-crown`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff6e4" stopOpacity="0.22" />
        <stop offset="0.18" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="0.82" stopColor="#000000" stopOpacity="0" />
        <stop offset="1" stopColor="#1a100c" stopOpacity="0.28" />
      </linearGradient>
      <linearGradient id={`${uid}-stack-curve`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff6e4" stopOpacity="0.26" />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.04" />
        <stop offset="1" stopColor="#1a100c" stopOpacity="0.34" />
      </linearGradient>
      <linearGradient id={`${uid}-page-block`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#efe4cf" />
        <stop offset="0.45" stopColor="#f6efe2" />
        <stop offset="1" stopColor="#e5d6be" />
      </linearGradient>
      <linearGradient id={`${uid}-foil-sheen`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff6d2" stopOpacity="0.0" />
        <stop offset="0.45" stopColor="#ffe7a3" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fff6d2" stopOpacity="0.0" />
      </linearGradient>
      <pattern id={`${uid}-plaster`} width="160" height="160" patternUnits="userSpaceOnUse">
        {photos ? <image href={WALL_PLASTER} width="160" height="160" preserveAspectRatio="xMidYMid slice" /> : <rect width="160" height="160" fill="#efe6d6" />}
      </pattern>
      <pattern id={`${uid}-floor`} width="220" height="220" patternUnits="userSpaceOnUse">
        {photos ? <image href={FLOOR_HARDWOOD} width="220" height="220" preserveAspectRatio="xMidYMid slice" /> : <rect width="220" height="220" fill="#c4a882" />}
      </pattern>
      <pattern id={`${uid}-weave`} width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 1 H4 M0 3 H4" stroke="rgba(255,255,255,0.10)" strokeWidth="0.6" />
        <path d="M1 0 V4 M3 0 V4" stroke="rgba(40,24,12,0.08)" strokeWidth="0.5" />
      </pattern>
      <pattern id={`${uid}-cloth`} width="3" height="3" patternUnits="userSpaceOnUse">
        <path d="M0 0.6 H3 M0 1.8 H3" stroke="rgba(255,248,236,0.16)" strokeWidth="0.45" />
        <path d="M0.7 0 V3 M2.1 0 V3" stroke="rgba(28,16,10,0.14)" strokeWidth="0.4" />
      </pattern>
      <pattern id={`${uid}-linen`} width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 1.2 H5 M0 3.4 H5" stroke="rgba(255,248,236,0.12)" strokeWidth="0.55" />
        <path d="M1.4 0 V5 M3.6 0 V5" stroke="rgba(32,20,12,0.12)" strokeWidth="0.5" />
      </pattern>
      <pattern id={`${uid}-papergrain`} width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="1.2" cy="1.4" r="0.35" fill="rgba(40,24,12,0.10)" />
        <circle cx="4.1" cy="3.2" r="0.28" fill="rgba(255,248,236,0.12)" />
        <circle cx="2.6" cy="5.1" r="0.3" fill="rgba(40,24,12,0.08)" />
      </pattern>
      <pattern id={`${uid}-leather`} width="7" height="7" patternUnits="userSpaceOnUse">
        <circle cx="1.5" cy="2" r="0.45" fill="rgba(20,10,6,0.16)" />
        <circle cx="4.8" cy="4.6" r="0.4" fill="rgba(255,236,210,0.08)" />
        <path d="M0 5.5 Q3.5 4.6 7 5.8" stroke="rgba(20,10,6,0.10)" strokeWidth="0.4" fill="none" />
      </pattern>
      <pattern id={`${uid}-pages`} width="2.4" height="10" patternUnits="userSpaceOnUse">
        <path d="M0.4 0 V10" stroke="rgba(104,78,50,0.16)" strokeWidth="0.28" />
        <path d="M1.5 0 V10" stroke="rgba(255,250,240,0.22)" strokeWidth="0.22" />
      </pattern>
      <pattern id={`${uid}-pages-across`} width="10" height="1.55" patternUnits="userSpaceOnUse">
        <path d="M0 0.28 H10" stroke="rgba(104,78,50,0.36)" strokeWidth="0.36" />
        <path d="M0 0.92 H10" stroke="rgba(255,250,240,0.42)" strokeWidth="0.26" />
      </pattern>
      <pattern id={`${uid}-signatures`} width="8.8" height="14" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="1.15" height="14" fill="rgba(72,48,28,0.42)" />
        <path d="M3.1 0 V14" stroke="rgba(120,92,62,0.2)" strokeWidth="0.28" />
        <path d="M5.4 0 V14" stroke="rgba(255,248,236,0.28)" strokeWidth="0.24" />
        <path d="M7.2 0 V14" stroke="rgba(120,92,62,0.16)" strokeWidth="0.22" />
      </pattern>
      <pattern id={`${uid}-fiber`} width="11" height="11" patternUnits="userSpaceOnUse">
        <circle cx="1.6" cy="2.2" r="0.34" fill="rgba(120,88,52,0.2)" />
        <circle cx="6.4" cy="4.8" r="0.26" fill="rgba(255,248,236,0.28)" />
        <circle cx="3.4" cy="8.1" r="0.24" fill="rgba(96,70,42,0.16)" />
        <circle cx="8.8" cy="7.4" r="0.2" fill="rgba(140,104,64,0.14)" />
        <path d="M0.5 6.2 Q2.8 5.4 5.1 6.5" stroke="rgba(130,98,64,0.16)" strokeWidth="0.32" fill="none" />
        <path d="M6.2 1.4 Q8.2 2.2 10.2 1.2" stroke="rgba(255,248,236,0.18)" strokeWidth="0.28" fill="none" />
      </pattern>
      <linearGradient id={`${uid}-gold-foil`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#8d6a22" />
        <stop offset="0.18" stopColor="#f3e0a0" />
        <stop offset="0.42" stopColor="#c9a227" />
        <stop offset="0.62" stopColor="#fff4c8" />
        <stop offset="0.84" stopColor="#b8892c" />
        <stop offset="1" stopColor="#7a5a1c" />
      </linearGradient>
      <linearGradient id={`${uid}-paper-tone`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f7f0e2" />
        <stop offset="0.18" stopColor="#efe4cf" />
        <stop offset="0.55" stopColor="#f4ecdc" />
        <stop offset="0.86" stopColor="#e7d7be" />
        <stop offset="1" stopColor="#dcc9ab" />
      </linearGradient>
      <linearGradient id={`${uid}-board-edge`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1a100c" stopOpacity="0.38" />
        <stop offset="0.45" stopColor="#fff4de" stopOpacity="0.10" />
        <stop offset="1" stopColor="#120c08" stopOpacity="0.28" />
      </linearGradient>
      {wood && (
        <>
          <pattern id={`${uid}-woodtex`} width="140" height="140" patternUnits="userSpaceOnUse">
            <image href={wood} width="140" height="140" preserveAspectRatio="xMidYMid slice" />
          </pattern>
          <pattern id={`${uid}-woodtex-back`} width="140" height="140" patternUnits="userSpaceOnUse">
            <image href={wood} width="140" height="140" preserveAspectRatio="xMidYMid slice" />
          </pattern>
        </>
      )}
      <linearGradient id={`${uid}-bay-lip`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000000" stopOpacity="0.62" />
        <stop offset="0.45" stopColor="#000000" stopOpacity="0.22" />
        <stop offset="1" stopColor="#000000" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${uid}-bay-side`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#000000" stopOpacity="0.46" />
        <stop offset="0.14" stopColor="#000000" stopOpacity="0.08" />
        <stop offset="0.86" stopColor="#000000" stopOpacity="0.06" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.5" />
      </linearGradient>
      <linearGradient id={`${uid}-bay-floor`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000000" stopOpacity="0" />
        <stop offset="1" stopColor="#000000" stopOpacity="0.34" />
      </linearGradient>
      <linearGradient id={`${uid}-wall-side`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff8ea" stopOpacity="0.16" />
        <stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="1" stopColor="#2a1c12" stopOpacity="0.14" />
      </linearGradient>
      <linearGradient id={`${uid}-floor-depth`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a2414" stopOpacity="0.22" />
        <stop offset="0.35" stopColor="#3a2414" stopOpacity="0.04" />
        <stop offset="1" stopColor="#1a1008" stopOpacity="0.16" />
      </linearGradient>
      <radialGradient id={`${uid}-day-bounce`} cx="28%" cy="18%" r="62%">
        <stop offset="0" stopColor="#fff8ea" stopOpacity="0.28" />
        <stop offset="1" stopColor="#fff8ea" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-night-pool`} cx="50%" cy="42%" r="48%">
        <stop offset="0" stopColor="#ffd089" stopOpacity="0.28" />
        <stop offset="0.55" stopColor="#ffb15a" stopOpacity="0.08" />
        <stop offset="1" stopColor="#ffb15a" stopOpacity="0" />
      </radialGradient>
      <pattern id={`${uid}-planks`} width="78" height="22" patternUnits="userSpaceOnUse">
        <path d="M0 21.2 H78" stroke="rgba(52,30,14,0.42)" strokeWidth="0.9" />
        <path d="M0 0.7 H78" stroke="rgba(255,236,200,0.2)" strokeWidth="0.6" />
        <path d="M26 0 V22" stroke="rgba(52,30,14,0.28)" strokeWidth="0.7" />
        <path d="M58 0 V22" stroke="rgba(52,30,14,0.18)" strokeWidth="0.55" />
        <path d="M4 8 C18 6.5, 34 9.5, 50 7.4 S70 8.6 76 7.8" stroke="rgba(90,56,28,0.16)" strokeWidth="0.55" fill="none" />
        <path d="M2 15 C20 16.4, 38 13.8, 56 15.6 S72 14.2 77 15" stroke="rgba(255,230,190,0.1)" strokeWidth="0.45" fill="none" />
      </pattern>
      <radialGradient id={`${uid}-lamp-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffe7b0" stopOpacity="0.85" />
        <stop offset="1" stopColor="#ffe7b0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-candle-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffd48a" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ffb14a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-gold-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f3c98a" />
        <stop offset="0.55" stopColor="#e7a36a" />
        <stop offset="1" stopColor="#c98462" />
      </linearGradient>
      <linearGradient id={`${uid}-dusk-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2c3558" />
        <stop offset="1" stopColor="#c47a62" />
      </linearGradient>
      <linearGradient id={`${uid}-sunbeam`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffd089" stopOpacity="0.0" />
        <stop offset="0.35" stopColor="#ffd089" stopOpacity="0.28" />
        <stop offset="1" stopColor="#ffb15a" stopOpacity="0.0" />
      </linearGradient>
      <linearGradient id={`${uid}-edge-gold`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f7e7b0" />
        <stop offset="0.5" stopColor="#c9a227" />
        <stop offset="1" stopColor="#f0d78c" />
      </linearGradient>
      <linearGradient id={`${uid}-edge-crimson`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f4d2c8" />
        <stop offset="0.38" stopColor="#d47882" />
        <stop offset="0.72" stopColor="#a33d4c" />
        <stop offset="1" stopColor="#5c1c28" />
      </linearGradient>
      <linearGradient id={`${uid}-edge-starry`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#243056" />
        <stop offset="0.45" stopColor="#1a2238" />
        <stop offset="1" stopColor="#12182c" />
      </linearGradient>
      <linearGradient id={`${uid}-edge-sunset`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f0c27a" />
        <stop offset="0.5" stopColor="#e07a5f" />
        <stop offset="1" stopColor="#6b4c9a" />
      </linearGradient>
      <MaterialDefs uid={uid} />
    </defs>
  );
}

function frame(uid: string, x: number, y: number, w: number, h: number, ink: Ink) {
  return (
    <g>
      <rect x={x + 5} y={y + 7} width={w} height={h} rx="2" fill="rgba(40,28,18,0.28)" />
      <rect x={x} y={y} width={w} height={h} rx="2.5" fill={`url(#${uid}-frame)`} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} rx="1.5" fill={`url(#${uid}-gold-frame)`} />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} fill="#efe2c8" />
      <rect x={x + 8} y={y + 8} width={w - 16} height={h - 16} fill="#f7f1e6" stroke={ink} strokeOpacity="0.12" />
      <path d={`M${x + 3} ${y + 4} H${x + w - 8}`} stroke="#fff6de" strokeOpacity="0.45" strokeWidth="1.1" />
      <path d={`M${x + 4} ${y + 5} V${y + h - 10}`} stroke="#fff6de" strokeOpacity="0.22" strokeWidth="1" />
    </g>
  );
}

export function WindowArt({ uid, view, lighting, ink, x = 122, y = 22 }: { uid: string; view: string; lighting: string; ink: Ink; x?: number; y?: number }) {
  const kind = view === "city" ? "city-dusk" : view === "garden" ? "morning-garden" : view === "sea" ? "golden-hour" : view;
  const mode = lightingMode(lighting);
  const scene = WINDOW_SCENES[kind];
  if (kind === "none") return null;
  const dx = x - 122;
  const dy = y - 22;
  return (
    <g transform={`translate(${dx} ${dy})`}>
      <defs>
        <clipPath id={`${uid}-window-clip`}>
          <rect x="130" y="30" width="146" height="110" rx="2" />
        </clipPath>
      </defs>
      <rect x="122" y="22" width="162" height="128" rx="5" fill="#d8c4a4" />
      <rect x="124" y="24" width="158" height="122" rx="4" fill="#efe4d2" stroke={ink} strokeOpacity="0.28" />
      <g clipPath={`url(#${uid}-window-clip)`}>
        {scene && (
          <image href={scene} x="130" y="30" width="146" height="110" preserveAspectRatio="xMidYMid slice" />
        )}
        {kind === "rainy-city" && Array.from({ length: 8 }).map((_, index) => (
          <line
            key={index}
            className="rain-streak"
            x1={138 + index * 16}
            y1={34}
            x2={132 + index * 16}
            y2={52}
            stroke="#d7e6f4"
            strokeOpacity="0.55"
            strokeWidth="1.1"
            style={{ animationDelay: `${index * 0.12}s` }}
          />
        ))}
        {kind === "snowy-cabin" && Array.from({ length: 10 }).map((_, index) => (
          <circle
            key={index}
            className="snow-flake"
            cx={138 + (index * 13) % 130}
            cy={36 + (index % 4) * 8}
            r={index % 2 ? 1.3 : 1.8}
            fill="#f7fbff"
            style={{ animationDelay: `${index * 0.35}s` }}
          />
        ))}
        {(kind === "golden-hour" || kind === "default") && !scene && (
          <g>
            <rect x="130" y="30" width="146" height="110" fill={`url(#${uid}-gold-sky)`} />
            <circle cx="236" cy="62" r="16" fill="#ffe7b0" />
            <circle cx="236" cy="62" r="28" fill="#ffd48a" opacity="0.32" />
            <path d="M130 108 C158 92, 176 112, 204 98 C228 86, 250 104, 276 94 L276 140 L130 140 Z" fill="#8d6a4e" />
            <path d="M130 122 C160 112, 188 128, 220 116 C246 108, 258 122, 276 116 L276 140 L130 140 Z" fill="#6e5340" />
            <ellipse cx="168" cy="118" rx="18" ry="6" fill="#f0c27a" opacity="0.35" />
          </g>
        )}
        {!scene && kind === "rainy-twilight" && (
          <g>
            <rect x="130" y="30" width="146" height="110" fill="#3c4a63" />
            <rect x="130" y="30" width="146" height="48" fill="#2a354c" />
            <circle cx="248" cy="52" r="10" fill="#d5deea" opacity="0.7" />
            <path d="M130 96 L154 78 L176 98 L204 72 L236 96 L276 80 L276 140 L130 140 Z" fill="#243044" />
            <rect x="168" y="100" width="16" height="22" fill="#1b2434" />
            <rect x="172" y="106" width="4" height="5" fill="#e7c27a" />
            {Array.from({ length: 14 }).map((_, index) => (
              <line key={index} x1={138 + index * 10} y1={36 + (index % 3) * 8} x2={132 + index * 10} y2={58 + (index % 3) * 8} stroke="#d5e2ef" strokeOpacity="0.45" />
            ))}
          </g>
        )}
        {!scene && kind === "morning-garden" && (
          <g>
            <rect x="130" y="30" width="146" height="110" fill="#d7e6f2" />
            <circle cx="156" cy="50" r="12" fill="#fff4cc" />
            <ellipse cx="190" cy="58" rx="22" ry="8" fill="#fff" opacity="0.7" />
            <path d="M130 108 C160 96, 190 112, 220 100 C246 90, 260 106, 276 98 L276 140 L130 140 Z" fill="#7d9a72" />
            <path d="M148 118 C150 96, 162 92, 166 112" stroke="#4f6b45" strokeWidth="2" fill="none" />
            <circle cx="166" cy="108" r="7" fill="#c76b7a" />
            <circle cx="198" cy="114" r="6" fill="#e0b15a" />
            <path d="M214 124 C216 100, 232 96, 236 120" stroke="#3f5a3c" strokeWidth="2" fill="none" />
            <circle cx="236" cy="112" r="8" fill="#6f8f62" />
          </g>
        )}
        {!scene && kind === "city-dusk" && (
          <g>
            <rect x="130" y="30" width="146" height="110" fill={`url(#${uid}-dusk-sky)`} />
            <circle cx="248" cy="58" r="9" fill="#f0d2a2" opacity="0.85" />
            <rect x="138" y="86" width="18" height="54" fill="#2a3144" />
            <rect x="160" y="72" width="22" height="68" fill="#343c52" />
            <rect x="186" y="92" width="16" height="48" fill="#252c3c" />
            <rect x="206" y="64" width="26" height="76" fill="#3a435c" />
            <rect x="236" y="84" width="18" height="56" fill="#2c3346" />
            <rect x="256" y="98" width="14" height="42" fill="#232a3a" />
            {[
              [164, 80], [170, 92], [212, 74], [220, 88], [212, 102], [240, 94], [142, 96],
            ].map(([x, y]) => (
              <rect key={`${x}-${y}`} x={x} y={y} width="4" height="5" fill="#f0c878" />
            ))}
          </g>
        )}
        {mode === "night" && <rect x="130" y="30" width="146" height="110" fill="#0c1220" opacity="0.38" />}
        {mode === "golden" && <rect x="130" y="30" width="146" height="110" fill="#ffb15a" opacity="0.12" />}
      </g>
      <line x1="203" y1="30" x2="203" y2="140" stroke="#f7f1e6" strokeWidth="3" />
      <line x1="130" y1="84" x2="276" y2="84" stroke="#f7f1e6" strokeWidth="3" />
      <rect x="124" y="140" width="158" height="7" fill="#b08958" />
      <rect x="124" y="145" width="158" height="3" fill="#6d4c32" opacity="0.35" />
    </g>
  );
}

export function FramedArt({ uid, art, ink, x = ART_DEFAULT.x, y = ART_DEFAULT.y, lighting = "day", photo }: { uid: string; art: string; ink: Ink; x?: number; y?: number; lighting?: string; photo?: string }) {
  const kind = art === "portrait" ? "literary" : art;
  if (kind === "none") return null;
  if (photo) {
    const clip = `${uid}-photo-${Math.round(x)}-${Math.round(y)}`;
    return (
      <g>
        {frame(uid, x, y, 72, 92, ink)}
        <defs>
          <clipPath id={clip}>
            <rect x={x + 8} y={y + 8} width="56" height="76" />
          </clipPath>
        </defs>
        <image href={photo} x={x + 8} y={y + 8} width="56" height="76" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clip})`} />
        <rect x={x + 8} y={y + 8} width="56" height="76" fill="none" stroke="#f0d78c" strokeOpacity="0.45" />
      </g>
    );
  }
  if (realisticCutout(kind)) {
    return <RealisticCutout id={kind} x={x} y={y} lighting={lighting} anchor="top" align="left" shadow={false} />;
  }
  const dx = x - ART_DEFAULT.x;
  const dy = y - ART_DEFAULT.y;
  const clip = `${uid}-art-clip`;
  return (
    <g transform={`translate(${dx} ${dy})`}>
      <defs>
        <clipPath id={clip}>
          <rect x="28" y="42" width="66" height="84" />
        </clipPath>
      </defs>
      {frame(uid, 22, 36, 78, 96, ink)}
      <g clipPath={`url(#${clip})`}>
        {kind === "botanical" && (
          <g>
            <rect x="28" y="42" width="66" height="84" fill="#f6f0e4" />
            <path d="M61 118 C59 96, 46 82, 38 64" stroke="#4f6848" strokeWidth="1.5" fill="none" />
            <path d="M61 110 C72 92, 80 78, 86 62" stroke="#4f6848" strokeWidth="1.5" fill="none" />
            <ellipse cx="44" cy="72" rx="9" ry="15" fill="#6f8a64" transform="rotate(-28 44 72)" />
            <ellipse cx="44" cy="72" rx="4" ry="10" fill="#8eaa7c" transform="rotate(-28 44 72)" opacity="0.55" />
            <ellipse cx="78" cy="74" rx="9" ry="15" fill="#5d7a56" transform="rotate(26 78 74)" />
            <path d="M78 62 C80 72, 76 82, 74 88" stroke="#d7e6c8" strokeWidth="0.7" fill="none" />
            <ellipse cx="58" cy="58" rx="8" ry="13" fill="#7d9a70" />
            <path d="M58 48 V70" stroke="#d7e6c8" strokeWidth="0.7" />
            <circle cx="61" cy="50" r="5.2" fill="#c76b62" />
            <circle cx="59" cy="48" r="1.6" fill="#f0c2b8" />
            <circle cx="53" cy="45" r="3.4" fill="#e0b15a" />
            <text x="61" y="122" textAnchor="middle" fontSize="5" fill="#6f675e" fontFamily="Georgia, serif">HERBARIUM</text>
          </g>
        )}
        {kind === "abstract" && (
          <g>
            <rect x="28" y="42" width="66" height="84" fill="#f3eadc" />
            <rect x="34" y="50" width="28" height="36" fill="#8c4a32" />
            <rect x="36" y="52" width="10" height="32" fill="#a85a3c" opacity="0.45" />
            <circle cx="74" cy="68" r="14" fill="#2f4a45" />
            <circle cx="70" cy="64" r="5" fill="#4d6d66" opacity="0.55" />
            <path d="M36 108 C52 88, 70 112, 88 92" stroke="#c4a574" strokeWidth="4" fill="none" />
            <rect x="58" y="96" width="28" height="18" fill="#d9c2a3" />
            <path d="M60 100 H82" stroke="#b79b72" strokeWidth="0.8" />
          </g>
        )}
        {kind === "coastal" && (
          <g>
            <rect x="28" y="42" width="66" height="40" fill="#9eb7c9" />
            <rect x="28" y="42" width="66" height="18" fill="#c5d6e2" opacity="0.55" />
            <circle cx="78" cy="56" r="7" fill="#f4e2b8" />
            <circle cx="76" cy="54" r="3" fill="#fff6de" opacity="0.7" />
            <path d="M28 78 C42 70, 54 82, 68 74 C80 68, 88 76, 94 72 L94 126 L28 126 Z" fill="#6f8ea3" />
            <path d="M28 96 L48 84 L62 98 L78 80 L94 94 L94 126 L28 126 Z" fill="#5c6d62" />
            <path d="M28 112 C48 106, 70 116, 94 108 L94 126 L28 126 Z" fill="#d9c7a4" />
            <path d="M34 118 H70" stroke="#efe2c8" strokeWidth="0.8" opacity="0.7" />
          </g>
        )}
        {kind === "starry" && (
          <g>
            <rect x="28" y="42" width="66" height="84" fill="#1c2744" />
            <circle cx="72" cy="60" r="8" fill="#f0e2b8" />
            <circle cx="70" cy="58" r="3" fill="#fff6de" opacity="0.7" />
            {[
              [38, 52], [48, 70], [58, 48], [84, 78], [42, 96], [66, 88], [80, 104], [52, 110],
            ].map(([sx, sy]) => (
              <circle key={`${sx}-${sy}`} cx={sx} cy={sy} r="1.1" fill="#f7f1e6" />
            ))}
            <path d="M28 108 C46 96, 62 112, 94 98 L94 126 L28 126 Z" fill="#243044" />
            <path d="M54 108 L58 92 L62 108" fill="#1a2233" />
          </g>
        )}
        {kind === "literary" && (
          <g>
            <rect x="28" y="42" width="66" height="84" fill="#f3ead8" />
            <rect x="36" y="50" width="50" height="2" fill="#8c4a32" />
            <text x="61" y="68" textAnchor="middle" fontSize="7" fill="#1f1a17" fontFamily="Georgia, serif">READ</text>
            <text x="61" y="80" textAnchor="middle" fontSize="7" fill="#1f1a17" fontFamily="Georgia, serif">SLOWLY</text>
            <path d="M46 92 H76" stroke="#8c4a32" strokeWidth="1" />
            <text x="61" y="106" textAnchor="middle" fontSize="5" fill="#6f675e" fontFamily="Georgia, serif">A QUIET EDITION</text>
            <rect x="40" y="112" width="42" height="6" fill="#d9c2a3" />
          </g>
        )}
      </g>
      <path d="M30 44 L58 44 L34 86 Z" fill="#ffffff" opacity="0.22" />
      <path d="M78 48 L90 48 L90 70 Z" fill="#ffffff" opacity="0.1" />
      <rect x="28" y="42" width="66" height="84" fill="none" stroke="#ffffff" strokeOpacity="0.28" />
    </g>
  );
}

function Pot({ uid, x, y, kind }: { uid: string; x: number; y: number; kind: "terracotta" | "cream" | "clay" }) {
  const fill = kind === "cream" ? `url(#${uid}-ceramic)` : kind === "clay" ? "#c4a574" : `url(#${uid}-terracotta)`;
  return (
    <g>
      <ellipse cx={x} cy={y + 6} rx="20" ry="5" fill="rgba(40,28,18,0.28)" />
      <path d={`M${x - 15} ${y} L${x - 11} ${y - 30} L${x + 11} ${y - 30} L${x + 15} ${y} Z`} fill={fill} />
      <path d={`M${x - 13} ${y - 4} L${x - 10} ${y - 26}`} stroke="#fff6de" strokeOpacity="0.28" strokeWidth="1.4" />
      <path d={`M${x + 8} ${y - 26} L${x + 12} ${y - 2}`} stroke="#3a2014" strokeOpacity="0.18" strokeWidth="1.6" />
      <ellipse cx={x} cy={y - 30} rx="13" ry="4" fill={kind === "terracotta" ? "#8c4a32" : "#8d7048"} />
      <ellipse cx={x} cy={y - 31} rx="10" ry="2.6" fill="#3d2a1c" />
      <ellipse cx={x - 3} cy={y - 31.4} rx="4" ry="1.2" fill="#5a4030" opacity="0.7" />
      <path d={`M${x - 14} ${y - 28} Q${x} ${y - 24} ${x + 14} ${y - 28}`} stroke="#f0d2b0" strokeOpacity="0.35" fill="none" />
    </g>
  );
}

function Leaf({ x, y, rx, ry, rot, fill, vein }: { x: number; y: number; rx: number; ry: number; rot: number; fill: string; vein?: string }) {
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={fill} />
      <path d={`M${x} ${y - ry + 2} Q${x + 1} ${y} ${x} ${y + ry - 2}`} stroke={vein ?? "#d7e6c8"} strokeWidth="0.8" fill="none" opacity="0.8" />
      <path d={`M${x} ${y - 2} Q${x + rx * 0.45} ${y - 4} ${x + rx * 0.7} ${y - ry * 0.2}`} stroke={vein ?? "#d7e6c8"} strokeWidth="0.6" fill="none" opacity="0.55" />
      <path d={`M${x} ${y + 2} Q${x - rx * 0.4} ${y + 1} ${x - rx * 0.65} ${y + ry * 0.25}`} stroke={vein ?? "#cfe0bc"} strokeWidth="0.6" fill="none" opacity="0.45" />
    </g>
  );
}

export function PlantArt({ uid = "plant", kind, x = PLANT_DEFAULT.x, y = PLANT_DEFAULT.y, lighting = "day" }: { uid?: string; kind: string; x?: number; y?: number; lighting?: string }) {
  const plant = kind === "olive" ? "monstera" : kind === "fern" ? "pothos" : kind === "snake" ? "succulent" : kind;
  if (plant === "none") return null;
  if (realisticCutout(plant) || realisticCutout(kind)) {
    return <RealisticCutout id={realisticCutout(kind) ? kind : plant} x={x} y={y + 8} lighting={lighting} anchor="bottom" align="center" />;
  }
  const dx = x - PLANT_DEFAULT.x;
  const dy = y - PLANT_DEFAULT.y;
  return (
    <g transform={`translate(${dx} ${dy})`}>
      {plant === "monstera" && (
        <g>
          <Leaf x={18} y={478} rx={13} ry={20} rot={-32} fill={`url(#${uid}-leaf-back)`} />
          <Leaf x={56} y={474} rx={13} ry={20} rot={30} fill={`url(#${uid}-leaf-back)`} />
          <path d="M35 516 C16 490, 12 458, 34 442 C56 458, 58 490, 35 516" fill={`url(#${uid}-leaf)`} />
          <path d="M35 508 C24 492, 22 470, 34 456" stroke="#d7e6c8" strokeWidth="1.1" fill="none" />
          <path d="M36 486 C46 478, 50 466, 42 456" stroke="#d7e6c8" strokeWidth="1" fill="none" />
          <ellipse cx="28" cy="468" rx="3.2" ry="7" fill="#2a4a30" opacity="0.35" />
          <ellipse cx="44" cy="466" rx="3" ry="6.5" fill="#2a4a30" opacity="0.3" />
          <Leaf x={16} y={492} rx={12} ry={18} rot={-28} fill="#3f6b45" />
          <path d="M12 486 C10 478, 14 472, 20 476" stroke="#1d3a26" strokeWidth="1.4" fill="none" />
          <Leaf x={54} y={488} rx={12} ry={18} rot={26} fill="#355e3c" />
          <path d="M58 480 C62 474, 58 468, 52 472" stroke="#1d3a26" strokeWidth="1.3" fill="none" />
          <Leaf x={27} y={466} rx={9} ry={15} rot={-12} fill="#4f7d52" />
          <Leaf x={45} y={464} rx={9} ry={15} rot={14} fill="#3a6840" />
          <path d="M34 500 C28 470, 22 448, 18 430" stroke="#2f5a38" strokeWidth="1.2" fill="none" />
          <Leaf x={20} y={438} rx={8} ry={16} rot={-18} fill="#5d8a58" />
          <path d="M36 498 C42 468, 50 446, 54 428" stroke="#2f5a38" strokeWidth="1.2" fill="none" />
          <Leaf x={56} y={436} rx={8} ry={16} rot={16} fill="#4a7848" />
          <Pot uid={uid} x={34} y={550} kind="terracotta" />
        </g>
      )}
      {plant === "pothos" && (
        <g>
          <path d="M36 524 C16 506, 10 482, 28 468" stroke="#2f5a38" strokeWidth="2.2" fill="none" />
          <path d="M36 524 C58 504, 64 480, 46 464" stroke="#24462c" strokeWidth="2.2" fill="none" />
          <Leaf x={20} y={486} rx={10} ry={6} rot={-34} fill="#5d8658" />
          <Leaf x={54} y={480} rx={10} ry={6} rot={32} fill="#4f7d52" />
          <path d="M30 472 C16 446, 38 428, 28 408" stroke="#3f6b45" strokeWidth="1.8" fill="none" />
          <path d="M46 468 C62 442, 40 426, 52 404" stroke="#2f5a38" strokeWidth="1.8" fill="none" />
          <Leaf x={22} y={444} rx={9} ry={5} rot={-22} fill="#6d9464" />
          <Leaf x={34} y={420} rx={8} ry={4.5} rot={16} fill="#4f7d52" />
          <Leaf x={56} y={436} rx={9} ry={5} rot={24} fill="#5d8658" />
          <Leaf x={46} y={414} rx={8} ry={4.5} rot={-18} fill="#3f6b45" />
          <path d="M28 412 C20 390, 36 374, 30 356" stroke="#3f6b45" strokeWidth="1.5" fill="none" />
          <Leaf x={24} y={376} rx={7} ry={4} rot={-16} fill="#7aa36e" />
          <Leaf x={34} y={360} rx={6.5} ry={3.6} rot={18} fill="#4f7d52" />
          <path d="M48 408 C58 386, 44 368, 52 350" stroke="#2f5a38" strokeWidth="1.4" fill="none" />
          <Leaf x={54} y={368} rx={7} ry={4} rot={20} fill="#6d9464" />
          <Pot uid={uid} x={36} y={550} kind="clay" />
        </g>
      )}
      {plant === "succulent" && (
        <g>
          <ellipse cx="24" cy="522" rx="5" ry="9" fill="#5d7a56" transform="rotate(-28 24 522)" />
          <ellipse cx="40" cy="522" rx="5" ry="9" fill="#6f8f62" transform="rotate(28 40 522)" />
          <ellipse cx="32" cy="518" rx="6" ry="10" fill="#7d9a72" />
          <ellipse cx="32" cy="510" rx="4.4" ry="8" fill="#9bb888" />
          <ellipse cx="26" cy="514" rx="3.6" ry="7" fill="#8aaa78" transform="rotate(-18 26 514)" />
          <ellipse cx="38" cy="514" rx="3.6" ry="7" fill="#6d8a64" transform="rotate(18 38 514)" />
          <path d="M32 504 V516" stroke="#d7e6c8" strokeWidth="0.7" />
          <Pot uid={uid} x={32} y={550} kind="terracotta" />
        </g>
      )}
      {plant !== "monstera" && plant !== "pothos" && plant !== "succulent" && (
        <g>
          <path d="M34 526 C28 494, 22 474, 20 452" stroke="#a89070" strokeWidth="1.6" fill="none" />
          <path d="M34 526 C42 496, 50 476, 54 454" stroke="#8d7358" strokeWidth="1.6" fill="none" />
          <path d="M34 526 C34 498, 37 478, 35 458" stroke="#b79b72" strokeWidth="1.4" fill="none" />
          <ellipse cx="20" cy="450" rx="5" ry="9" fill="#c4a882" />
          <ellipse cx="54" cy="452" rx="5" ry="9" fill="#b79b72" />
          <circle cx="35" cy="454" r="3.6" fill="#d9c2a3" />
          <path d="M20 444 Q22 450 18 456" stroke="#8d7358" strokeWidth="0.6" fill="none" />
          <Pot uid={uid} x={34} y={550} kind="cream" />
        </g>
      )}
    </g>
  );
}

export function LampArt({ uid, kind, lighting, x, y }: { uid: string; kind: string; lighting: string; x?: number; y?: number }) {
  const mode = lightingMode(lighting);
  const glow = mode === "night" ? 1 : mode === "golden" ? 0.55 : 0.28;
  if (kind === "none") return null;
  const fallback = lampDefault(kind);
  const px = x ?? fallback.x;
  const py = y ?? fallback.y;
  const dx = px - fallback.x;
  const dy = py - fallback.y;
  if (realisticCutout(kind) && (kind === "brass" || kind === "ceramic" || kind === "paper")) {
    return <RealisticCutout id={kind} x={px} y={py + 6} lighting={lighting} anchor="bottom" align="center" />;
  }
  if (kind === "brass") {
    return (
      <g transform={`translate(${dx} ${dy})`}>
        <circle cx="292" cy="468" r={mode === "night" ? 62 : 38} fill={`url(#${uid}-lamp-glow)`} opacity={glow} />
        <ellipse cx="348" cy="550" rx="16" ry="3.6" fill="rgba(40,28,18,0.28)" />
        <ellipse cx="348" cy="546" rx="13" ry="3.2" fill={`url(#${uid}-brass)`} />
        <rect x="343" y="498" width="9" height="48" rx="2" fill={`url(#${uid}-brass-v)`} />
        <rect x="344.5" y="500" width="2.4" height="44" fill="#f6e7b4" opacity="0.45" />
        <path d="M347 500 C347 464, 314 448, 296 470" stroke={`url(#${uid}-brass)`} strokeWidth="5.2" fill="none" />
        <path d="M347 500 C347 468, 318 454, 300 472" stroke="#f6e7b4" strokeWidth="1.3" fill="none" opacity="0.8" />
        <path d="M280 464 L310 464 L318 488 L272 488 Z" fill={`url(#${uid}-shade)`} />
        <path d="M284 468 L306 468 L310 478 L280 478 Z" fill="#fff6de" opacity="0.4" />
        <ellipse cx="295" cy="488" rx="20" ry="3.6" fill="#f6e2b0" />
        <ellipse cx="295" cy="486" rx="8" ry="5" fill={`url(#${uid}-bulb)`} opacity={mode === "night" ? 0.95 : 0.55} />
        <path d="M276 466 L314 466" stroke="#8d6a32" strokeWidth="1.2" />
      </g>
    );
  }
  if (kind === "fairy") {
    return (
      <g transform={`translate(${dx} ${dy})`}>
        <FairyString
          uid={`${uid}-lamp-fairy`}
          lighting={lighting}
          anchors={[
            { x: 24, y: 168 },
            { x: 92, y: 162 },
            { x: 160, y: 170 },
            { x: 228, y: 161 },
            { x: 296, y: 169 },
            { x: 368, y: 164 },
          ]}
          sag={11}
          bulbsPerSwag={2}
          hang={6.5}
        />
      </g>
    );
  }
  if (kind === "paper") {
    return (
      <g transform={`translate(${dx} ${dy})`}>
        <circle cx="332" cy="486" r={mode === "night" ? 42 : 24} fill={`url(#${uid}-lamp-glow)`} opacity={glow} />
        <ellipse cx="332" cy="550" rx="12" ry="3" fill="rgba(40,28,18,0.24)" />
        <rect x="329" y="508" width="6" height="40" rx="1" fill={`url(#${uid}-brass-v)`} />
        <ellipse cx="332" cy="492" rx="16" ry="20" fill="#f6ead0" stroke="#c4a574" />
        <ellipse cx="332" cy="492" rx="12" ry="16" fill={`url(#${uid}-bulb)`} opacity={mode === "night" ? 0.7 : 0.35} />
        <path d="M318 486 H346" stroke="#e0d0b0" />
        <path d="M320 498 H344" stroke="#e0d0b0" opacity="0.7" />
        <ellipse cx="326" cy="482" rx="5" ry="8" fill="#fff" opacity="0.28" />
      </g>
    );
  }
  return (
    <g transform={`translate(${dx} ${dy})`}>
      <circle cx="332" cy="478" r={mode === "night" ? 50 : 30} fill={`url(#${uid}-lamp-glow)`} opacity={glow} />
      <ellipse cx="332" cy="550" rx="14" ry="3.2" fill="rgba(40,28,18,0.24)" />
      <path d="M319 546 L324 510 L340 510 L345 546 Z" fill={`url(#${uid}-ceramic)`} />
      <path d="M323 514 L326 542" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.3" />
      <rect x="322" y="504" width="20" height="7" rx="2" fill="#c4a484" />
      <path d="M314 506 L322 480 L342 480 L350 506 Z" fill={`url(#${uid}-shade)`} stroke="#c4a574" />
      <ellipse cx="332" cy="492" rx="9" ry="4" fill={`url(#${uid}-bulb)`} opacity={mode === "night" ? 0.9 : 0.45} />
      <path d="M318 484 L346 484" stroke="#fff6de" strokeOpacity="0.45" />
    </g>
  );
}

export function RugArt({ uid, kind, x = RUG_DEFAULT.x, y = RUG_DEFAULT.y, lighting = "day" }: { uid: string; kind: string; x?: number; y?: number; lighting?: string }) {
  if (kind === "none") return null;
  if (realisticCutout(kind)) {
    return <RealisticCutout id={kind} x={x} y={y} lighting={lighting} anchor="center" align="center" shadow />;
  }
  const fill = kind === "kilim" ? "#8c4a32" : kind === "linen" ? "#d9cbb3" : "#cbb79a";
  const dx = x - RUG_DEFAULT.x;
  const dy = y - RUG_DEFAULT.y;
  return (
    <g transform={`translate(${dx} ${dy})`}>
      <ellipse cx="195" cy="698" rx="176" ry="42" fill="rgba(40,28,18,0.16)" />
      <ellipse cx="195" cy="690" rx="172" ry="46" fill={kind === "wool" ? `url(#${uid}-rug-wool)` : fill} opacity="0.96" />
      <ellipse cx="195" cy="690" rx="172" ry="46" fill={`url(#${uid}-weave)`} />
      <ellipse cx="195" cy="690" rx="140" ry="32" fill="none" stroke={kind === "kilim" ? "#e0b15a" : "#efe2c8"} strokeOpacity="0.45" strokeWidth="1.4" />
      <ellipse cx="195" cy="690" rx="104" ry="20" fill="none" stroke={kind === "kilim" ? "#f0d2b0" : "#8d7048"} strokeOpacity="0.28" />
      {kind === "kilim" && (
        <g opacity="0.55">
          <path d="M150 688 L165 680 L180 688 L165 696 Z" fill="#e0b15a" />
          <path d="M210 688 L225 680 L240 688 L225 696 Z" fill="#e0b15a" />
        </g>
      )}
      {Array.from({ length: 11 }).map((_, index) => (
        <path key={index} d={`M${92 + index * 20} 706 q3 8 0 12`} stroke={fill} strokeWidth="1.3" fill="none" opacity="0.8" />
      ))}
    </g>
  );
}

export function CandleArt({ uid, x, y, lighting }: { uid: string; x: number; y: number; lighting: string }) {
  const mode = lightingMode(lighting);
  return (
    <g>
      <ellipse cx={x + 8} cy={y + 1} rx="9" ry="2.2" fill="rgba(40,28,18,0.26)" />
      <circle cx={x + 8} cy={y - 18} r={mode === "night" ? 28 : 16} fill={`url(#${uid}-candle-glow)`} opacity={mode === "night" ? 0.9 : 0.45} />
      <rect x={x + 1.5} y={y - 17} width="14" height="17" rx="2.2" fill="#d5e4ec" opacity="0.42" stroke="#c5d4de" />
      <rect x={x + 3} y={y - 13} width="11" height="12" rx="1.2" fill={`url(#${uid}-wax)`} />
      <ellipse cx={x + 8.5} cy={y - 13} rx="5.2" ry="1.6" fill="#f7edd4" />
      <ellipse cx={x + 8.5} cy={y - 12.4} rx="3.4" ry="1" fill="#e7d3a4" />
      <path d={`M${x + 8.5} ${y - 13.2} v-3.2`} stroke="#3a2a1c" strokeWidth="0.7" />
      <path className="candle-flame" d={`M${x + 8.5} ${y - 16} q2.6 -6.4 0 -11 q-2.6 4.2 0 11`} fill="#e7a23a" />
      <path d={`M${x + 8.5} ${y - 17} q1.3 -3.6 0 -6.2 q-1.3 2.4 0 6.2`} fill="#ffe7a3" />
      <ellipse cx={x + 8.5} cy={y - 21.5} rx="1.1" ry="2" fill="#fff8e4" />
      <path d={`M${x + 3.2} ${y - 15} v12`} stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
    </g>
  );
}

export function MugArt({ x, y, tone = "cream" }: { x: number; y: number; tone?: "cream" | "cocoa" | "cider" }) {
  const body = tone === "cocoa" ? "#6d3b2a" : tone === "cider" ? "#c46a32" : "#f4efe6";
  const rim = tone === "cocoa" ? "#3b2218" : tone === "cider" ? "#8c4a22" : "#6d4c32";
  const handle = tone === "cream" ? "#c4b6a4" : rim;
  return (
    <g>
      <ellipse cx={x + 11} cy={y + 1} rx="11" ry="2.4" fill="rgba(40,28,18,0.24)" />
      <path className="steam" d={`M${x + 7} ${y - 20} q3 -8 -1 -14`} stroke="#f7f1e6" strokeWidth="1.2" fill="none" opacity="0.8" />
      <path className="steam" d={`M${x + 12} ${y - 20} q-2 -9 2 -15`} stroke="#efe8dc" strokeWidth="1.1" fill="none" style={{ animationDelay: "0.6s" }} />
      <path className="steam" d={`M${x + 16} ${y - 19} q2 -7 0 -12`} stroke="#fff" strokeWidth="0.8" fill="none" opacity="0.55" style={{ animationDelay: "1.1s" }} />
      <path d={`M${x + 3} ${y - 16} h16 v11 q0 6 -8 6 q-8 0 -8 -6 z`} fill={body} stroke={handle} />
      <path d={`M${x + 5} ${y - 14} v10`} stroke="#ffffff" strokeOpacity={tone === "cream" ? 0.55 : 0.22} strokeWidth="1.3" />
      <ellipse cx={x + 11} cy={y - 16} rx="8" ry="2.5" fill={rim} />
      <ellipse cx={x + 11} cy={y - 16.2} rx="6.2" ry="1.6" fill={tone === "cider" ? "#a85a28" : "#4a3020"} />
      <ellipse cx={x + 9} cy={y - 16.4} rx="2.2" ry="0.7" fill="#fff6de" opacity="0.35" />
      <path d={`M${x + 19} ${y - 12} q7 2 0 9`} stroke={handle} strokeWidth="1.8" fill="none" />
      {tone === "cocoa" && (
        <>
          <circle cx={x + 9} cy={y - 12} r="1.4" fill="#f4efe6" />
          <circle cx={x + 13} cy={y - 11} r="1.1" fill="#f4efe6" />
        </>
      )}
    </g>
  );
}

function PineNeedles({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  const dir = flip ? -1 : 1;
  return (
    <g>
      <path d={`M${x} ${y} l${-7 * dir} 11 l${7 * dir} -3 l${7 * dir} 3 z`} fill="#1f4a32" />
      <path d={`M${x} ${y + 1} l${-4 * dir} 7`} stroke="#3f7a4c" strokeWidth="0.7" />
      <path d={`M${x} ${y + 1} l${4 * dir} 7`} stroke="#2f6a40" strokeWidth="0.7" />
    </g>
  );
}

function Garland({ lights }: { lights?: boolean }) {
  return (
    <g>
      <path d="M28 188 C90 214, 150 176, 210 204 C270 230, 320 184, 366 206" stroke="#1f4a32" strokeWidth="6" fill="none" />
      <path d="M28 188 C90 214, 150 176, 210 204 C270 230, 320 184, 366 206" stroke="#3f7a4c" strokeWidth="2" fill="none" />
      {[40, 68, 96, 124, 152, 180, 208, 236, 264, 292, 320, 348].map((x, index) => (
        <g key={x}>
          <PineNeedles x={x} y={194 + (index % 2) * 10} flip={index % 2 === 1} />
          {index % 2 === 0 && <circle cx={x + 3} cy={210 + (index % 2) * 6} r="2.3" fill="#a33b36" />}
          {index % 2 === 0 && <circle cx={x + 2.2} cy={209 + (index % 2) * 6} r="0.7" fill="#f0c2b8" />}
          {lights && <circle className="fairy-bulb" cx={x} cy={190 + (index % 2) * 8} r="2.2" fill="#ffe7a3" />}
        </g>
      ))}
    </g>
  );
}

function PineGarland() {
  return <Garland lights />;
}

function MapleGarland() {
  return (
    <g>
      <path d="M26 190 C92 218, 154 178, 216 208 C278 234, 328 184, 366 206" stroke="#8c4a22" strokeWidth="2.4" fill="none" />
      {[46, 82, 118, 154, 190, 226, 262, 298, 334].map((x, index) => (
        <g key={x}>
          <path d={`M${x} ${198 + (index % 2) * 8} l6 -8 l4 6 l8 -2 l-4 8 l6 4 l-8 2 l-2 8 l-6 -6 l-8 2 l4 -8 z`} fill={index % 2 ? "#d4843a" : "#c45c28"} />
          <path d={`M${x + 4} ${196 + (index % 2) * 8} l2 10`} stroke="#8c4a22" strokeWidth="0.6" />
        </g>
      ))}
    </g>
  );
}

function TwinkleLights({ lighting }: { lighting: string }) {
  const night = lightingMode(lighting) === "night";
  return (
    <g>
      <path d="M30 182 C100 206, 170 170, 240 198 C300 222, 340 186, 364 196" stroke="#6d5334" strokeWidth="1.4" fill="none" />
      {[48, 78, 108, 138, 168, 198, 228, 258, 288, 318, 346].map((x, index) => (
        <g key={x}>
          <circle className="fairy-bulb" cx={x} cy={190 + (index % 2) * 10} r={night ? 3.4 : 2.6} fill={index % 2 ? "#ffe7a3" : "#ffd27a"} />
          <circle cx={x} cy={190 + (index % 2) * 10} r={night ? 8 : 5} fill="#ffe7a3" opacity={night ? 0.28 : 0.16} />
          <circle cx={x - 0.6} cy={188 + (index % 2) * 10} r="0.7" fill="#fff8e4" />
        </g>
      ))}
    </g>
  );
}

function BlossomBranch() {
  return (
    <g>
      <path d="M42 214 C90 168, 150 176, 198 150" stroke="#6d4c3d" strokeWidth="2.6" fill="none" />
      <path d="M118 176 C140 160, 168 168, 186 154" stroke="#6d4c3d" strokeWidth="1.6" fill="none" />
      {[70, 92, 114, 136, 158, 176].map((x, index) => (
        <g key={x}>
          <circle cx={x} cy={188 - index * 5} r="5.6" fill="#f4c6d4" />
          <circle cx={x + 3.2} cy={186 - index * 5} r="3.4" fill="#f7dce4" />
          <circle cx={x - 2.4} cy={190 - index * 5} r="2.6" fill="#efb4c6" />
          <circle cx={x} cy={188 - index * 5} r="1.3" fill="#e0b15a" />
        </g>
      ))}
    </g>
  );
}

function HarvestMoon({ lighting, x, y }: { lighting: string; x: number; y: number }) {
  const night = lightingMode(lighting) === "night";
  return (
    <g transform={`translate(${x - 318} ${y - 78})`}>
      <circle cx="318" cy="78" r={night ? 28 : 22} fill="#f0c27a" opacity={night ? 0.95 : 0.8} />
      <circle cx="326" cy="72" r="16" fill="#f7e2b0" opacity="0.55" />
      <circle cx="312" cy="74" r="4" fill="#e0b15a" opacity="0.35" />
      <circle cx="324" cy="84" r="3" fill="#d4a05a" opacity="0.3" />
      <circle cx="318" cy="78" r="34" fill="#f0c27a" opacity={night ? 0.18 : 0.1} />
    </g>
  );
}

function GardenWindowGlow({ lighting, x, y }: { lighting: string; x: number; y: number }) {
  const night = lightingMode(lighting) === "night";
  return (
    <g transform={`translate(${x - 292} ${y - 70})`} opacity={night ? 0.55 : 0.85}>
      <rect x="248" y="36" width="86" height="70" rx="4" fill="#d7efc8" opacity="0.35" />
      <circle cx="292" cy="58" r="10" fill="#ffe7a3" opacity="0.7" />
      <path d="M256 92 C270 70, 286 78, 300 64 C314 78, 326 70, 328 92" fill="#7d9a62" />
    </g>
  );
}

function hangingArt(id: string, lighting: string) {
  if (id === "garland") return <Garland lights />;
  if (id === "pine-garland") return <PineGarland />;
  if (id === "maple-garland") return <MapleGarland />;
  if (id === "twinkle-lights") return <TwinkleLights lighting={lighting} />;
  if (id === "blossom-branch") return <BlossomBranch />;
  return null;
}

function SnowGlobe({ uid, x, y, glow, lighting }: { uid: string; x: number; y: number; glow?: boolean; lighting: string }) {
  const night = lightingMode(lighting) === "night";
  const cx = x + 14;
  const cy = y - 18;
  return (
    <g>
      {glow && <circle cx={cx} cy={cy} r={night ? 24 : 18} fill="#d7eef8" opacity={night ? 0.5 : 0.32} />}
      <ellipse cx={cx} cy={y} rx="13" ry="2.6" fill="rgba(40,28,18,0.26)" />
      <circle cx={cx} cy={cy} r="15" fill={`url(#${uid}-glass)`} stroke="#8fb4c6" strokeWidth="1.3" />
      <circle cx={cx} cy={cy} r="12.4" fill="#e7f4fb" opacity="0.55" />
      <ellipse cx={cx} cy={y - 8} rx="10" ry="3" fill="#f7fbfe" />
      <path d={`M${cx - 8} ${y - 11} l4 -8 l4 8 z`} fill="#2f5a38" />
      <path d={`M${cx - 3} ${y - 11} l3.4 -7 l3.4 7 z`} fill="#3f6b45" />
      <path d={`M${cx + 2} ${y - 10} h8 l-1.5 -7 h-5 z`} fill="#8c4a32" />
      <rect x={cx + 4.5} y={y - 16} width="3" height="5" fill="#f3e6c8" />
      <rect x={cx + 5.4} y={y - 14.5} width="1.3" height="3.2" fill="#6d4c3d" />
      {[[-6, -8], [-2, -12], [3, -7], [6, -11], [0, -4], [-4, -3], [5, -2]].map(([ox, oy], index) => (
        <circle key={index} cx={cx + ox} cy={cy + oy} r={index % 2 ? 0.8 : 1.1} fill="#fff" />
      ))}
      <ellipse cx={cx - 5} cy={cy - 6} rx="3.4" ry="2.2" fill="#fff" opacity="0.72" />
      <rect x={x + 6} y={y - 5} width="16" height="5" rx="1.2" fill="#6d4c3d" />
      <rect x={x + 8} y={y - 6.5} width="12" height="2" rx="1" fill={`url(#${uid}-brass)`} />
    </g>
  );
}

function trinketShape(uid: string, id: string, x: number, y: number, lighting: string) {
  if (id === "stack" || id === "first-spine") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="13" ry="2.5" fill="rgba(40,28,18,0.24)" />
        <rect x={x} y={y - 8} width="24" height="7" rx="1" fill="#8c4a32" />
        <rect x={x + 1} y={y - 7} width="22" height="1.4" fill="#c47a62" opacity="0.45" />
        <rect x={x + 1} y={y - 15} width="22" height="7" rx="1" fill="#2f4a45" />
        <rect x={x + 2} y={y - 22} width="20" height="7" rx="1" fill="#c4a574" />
        <rect x={x + 20} y={y - 22} width="2.2" height="7" fill="#f3ead8" />
        <path d={`M${x + 16} ${y - 22} v-9`} stroke="#8c4a32" strokeWidth="1.4" />
        <path d={`M${x + 16} ${y - 31} q3 2 0 5`} fill="#8c4a32" />
      </g>
    );
  }
  if (id === "mug") return <MugArt x={x} y={y} />;
  if (id === "hourglass" || id === "clock") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="9" ry="2" fill="rgba(40,28,18,0.22)" />
        <rect x={x + 5} y={y - 25} width="14" height="2.4" rx="0.6" fill={`url(#${uid}-brass)`} />
        <path d={`M${x + 7} ${y - 22} L${x + 17} ${y - 22} L${x + 12} ${y - 13} Z`} fill="#f7edd4" stroke="#b08948" />
        <path d={`M${x + 8} ${y - 21} L${x + 16} ${y - 21} L${x + 12} ${y - 15} Z`} fill="#e7d3a4" opacity="0.7" />
        <path d={`M${x + 7} ${y - 4} L${x + 17} ${y - 4} L${x + 12} ${y - 13} Z`} fill="#f0e2c4" stroke="#b08948" />
        <path d={`M${x + 11} ${y - 16} h2 v5`} stroke="#c4a574" strokeWidth="0.8" />
        <rect x={x + 5} y={y - 4} width="14" height="2.4" rx="0.6" fill={`url(#${uid}-brass)`} />
        <path d={`M${x + 8} ${y - 20} l2 6`} stroke="#fff" strokeOpacity="0.45" />
      </g>
    );
  }
  if (id === "bookends") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="14" ry="2.2" fill="rgba(40,28,18,0.22)" />
        <path d={`M${x + 2} ${y} v-18 h6 v18`} fill={`url(#${uid}-brass)`} />
        <path d={`M${x + 3.2} ${y - 17} h2.2 v16`} fill="#f6e7b4" opacity="0.45" />
        <path d={`M${x + 18} ${y} v-18 h6 v18`} fill={`url(#${uid}-brass)`} />
        <rect x={x + 8} y={y - 16} width="10" height="16" fill="#6d4c3d" />
        <rect x={x + 9} y={y - 15} width="2" height="14" fill="#8c6248" opacity="0.5" />
      </g>
    );
  }
  if (id === "globe") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="11" ry="2.4" fill="rgba(40,28,18,0.24)" />
        <circle cx={x + 12} cy={y - 16} r="12" fill={`url(#${uid}-ocean)`} stroke="#7d9aab" />
        <path d={`M${x + 6} ${y - 20} q4 -2 7 1 q3 4 1 7 q-5 1 -8 -2 z`} fill="#6f8f62" />
        <path d={`M${x + 14} ${y - 14} q4 1 5 4 q-3 3 -6 1 z`} fill="#7d9a72" />
        <path d={`M${x + 4} ${y - 16} q8 -9 16 0`} stroke="#d7e6c8" strokeOpacity="0.35" fill="none" />
        <ellipse cx={x + 12} cy={y - 16} rx="12" ry="4.5" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="1.1" transform={`rotate(-18 ${x + 12} ${y - 16})`} />
        <path d={`M${x + 12} ${y - 28} v24`} stroke={`url(#${uid}-brass)`} strokeWidth="1" />
        <circle cx={x + 8} cy={y - 21} r="2.3" fill="#fff" opacity="0.7" />
        <rect x={x + 5} y={y - 5} width="14" height="4" rx="1" fill={`url(#${uid}-brass)`} />
        <path d={`M${x + 12} ${y - 5} v-3`} stroke="#8d6a32" strokeWidth="1.4" />
      </g>
    );
  }
  if (id === "snowglobe") return <SnowGlobe uid={uid} x={x} y={y} lighting={lighting} />;
  if (id === "vinyl") {
    return (
      <g>
        <ellipse cx={x + 11} cy={y + 1} rx="11" ry="2.2" fill="rgba(40,28,18,0.22)" />
        <rect x={x + 2} y={y - 22} width="18" height="21" rx="1" fill="#2a3036" />
        <rect x={x + 3} y={y - 21} width="4" height="19" fill="#3a4148" opacity="0.6" />
        <circle cx={x + 11} cy={y - 12} r="6.2" fill="#1f1a17" />
        <circle cx={x + 11} cy={y - 12} r="4.4" fill="none" stroke="#3a342c" strokeWidth="0.6" />
        <circle cx={x + 11} cy={y - 12} r="1.6" fill="#c4a574" />
        <path d={`M${x + 4} ${y - 20} h6`} stroke="#f0d78c" strokeOpacity="0.4" />
      </g>
    );
  }
  if (id === "candle") return <CandleArt uid={uid} x={x} y={y} lighting={lighting} />;
  if (id === "cat") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="11" ry="2.2" fill="rgba(40,28,18,0.22)" />
        <ellipse cx={x + 12} cy={y - 8} rx="10" ry="6.5" fill="#c4a484" />
        <ellipse cx={x + 12} cy={y - 9} rx="7" ry="4" fill="#d7bc9a" opacity="0.45" />
        <circle cx={x + 12} cy={y - 17} r="6.5" fill="#c4a484" />
        <path d={`M${x + 6} ${y - 21} l2.4 -6 l3.4 4.4`} fill="#b08968" />
        <path d={`M${x + 18} ${y - 21} l-2.4 -6 l-3.4 4.4`} fill="#b08968" />
        <path d={`M${x + 7.2} ${y - 21} l1.4 -3.4`} stroke="#e7c8b0" strokeWidth="0.8" />
        <circle cx={x + 10} cy={y - 17} r="0.9" fill="#1f1a17" />
        <circle cx={x + 14} cy={y - 17} r="0.9" fill="#1f1a17" />
        <path d={`M${x + 11.4} ${y - 15.4} h1.4`} stroke="#8c4a32" strokeWidth="0.7" />
        <path d={`M${x + 20} ${y - 8} q6 2 4 8`} stroke="#c4a484" strokeWidth="1.6" fill="none" />
      </g>
    );
  }
  if (id === "vase") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="9" ry="2.2" fill="rgba(40,28,18,0.22)" />
        <path d={`M${x + 6} ${y} C${x + 3} ${y - 16}, ${x + 8} ${y - 20}, ${x + 12} ${y - 20} C${x + 16} ${y - 20}, ${x + 21} ${y - 16}, ${x + 18} ${y} Z`} fill={`url(#${uid}-ceramic)`} stroke="#b7ad9f" />
        <ellipse cx={x + 12} cy={y - 20} rx="5" ry="1.6" fill="#efe6d6" stroke="#b7ad9f" />
        <path d={`M${x + 8} ${y - 16} v12`} stroke="#fff" strokeOpacity="0.4" />
      </g>
    );
  }
  if (id === "bust") {
    return (
      <g>
        <ellipse cx={x + 11} cy={y + 1} rx="10" ry="2.2" fill="rgba(40,28,18,0.22)" />
        <ellipse cx={x + 11} cy={y - 16} rx="6.5" ry="7.5" fill="#f3eadc" />
        <path d={`M${x + 8} ${y - 18} q3 -1 6 1`} stroke="#d9cbb3" fill="none" />
        <path d={`M${x + 4} ${y} C${x + 6} ${y - 11}, ${x + 16} ${y - 11}, ${x + 18} ${y}`} fill="#e4d8c4" />
        <path d={`M${x + 7} ${y - 8} q4 2 8 0`} stroke="#cfc1aa" fill="none" />
      </g>
    );
  }
  if (id === "bowl" || id === "five-star" || id === "summer") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="12" ry="2.2" fill="rgba(40,28,18,0.2)" />
        <ellipse cx={x + 12} cy={y - 4} rx="11" ry="4.5" fill="#d9c2a3" stroke="#b79b72" />
        <ellipse cx={x + 12} cy={y - 5.2} rx="8" ry="2.6" fill="#efe2c8" />
        {id === "five-star" && <path d={`M${x + 12} ${y - 8} l1.2 2.4 h2.5 l-2 1.6 l0.8 2.4 l-2.5 -1.5 l-2.5 1.5 l0.8 -2.4 l-2 -1.6 h2.5 z`} fill="#d4af37" />}
        {id === "summer" && <ellipse cx={x + 12} cy={y - 6} rx="4" ry="2.2" fill="#f4efe6" />}
      </g>
    );
  }
  if (id === "five-read") {
    return (
      <g>
        <path d={`M${x + 8} ${y} v-18 h7 v18`} fill="#8c4a32" />
        <path d={`M${x + 8} ${y - 18} h7 l-3.5 4 z`} fill="#c47a62" />
        <path d={`M${x + 10} ${y - 14} h3`} stroke="#f0d2b0" strokeOpacity="0.5" />
      </g>
    );
  }
  if (id === "winter" || id === "spring" || id === "autumn" || id === "ten-read") {
    const fill = id === "winter" ? "#dfe7ea" : id === "spring" ? "#e7b7c2" : id === "ten-read" ? "#d4af37" : "#c4a574";
    return (
      <g>
        <ellipse cx={x + 11} cy={y + 1} rx="8" ry="2" fill="rgba(40,28,18,0.2)" />
        <circle cx={x + 11} cy={y - 8} r="6.2" fill={fill} />
        <circle cx={x + 9} cy={y - 10} r="1.6" fill="#fff" opacity="0.4" />
        {id === "autumn" && <path d={`M${x + 11} ${y - 14} v-4`} stroke="#6d4c3d" />}
        {id === "winter" && <path d={`M${x + 11} ${y - 14} q4 -2 2 -6`} stroke="#7d9a72" fill="none" />}
      </g>
    );
  }
  if (id === "watcher" || id === "importer") {
    return (
      <g>
        <rect x={x + 4} y={y - 14} width="16" height="13" rx="1" fill="#efe6d6" stroke="#c4b6a4" />
        <path d={`M${x + 6} ${y - 10} h12`} stroke="#8d7048" strokeWidth="0.7" />
        <path d={`M${x + 6} ${y - 7} h8`} stroke="#8d7048" strokeWidth="0.7" />
      </g>
    );
  }
  if (id === "glow-snowglobe") return <SnowGlobe uid={uid} x={x} y={y} glow lighting={lighting} />;
  if (id === "hearth-wreath") {
    return (
      <g>
        <circle cx={x + 12} cy={y - 14} r="11" fill="none" stroke="#1f4a32" strokeWidth="4.4" />
        <circle cx={x + 12} cy={y - 14} r="11" fill="none" stroke="#4f7d52" strokeWidth="1.5" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return <ellipse key={deg} cx={x + 12 + Math.cos(rad) * 11} cy={y - 14 + Math.sin(rad) * 11} rx="2.4" ry="1.3" fill="#2f6a40" transform={`rotate(${deg} ${x + 12 + Math.cos(rad) * 11} ${y - 14 + Math.sin(rad) * 11})`} />;
        })}
        <circle cx={x + 12} cy={y - 22} r="2" fill="#c4453c" />
        <circle cx={x + 18} cy={y - 12} r="1.6" fill="#e0c27a" />
        <path className="candle-flame" d={`M${x + 12} ${y - 8} q2 -5 0 -8 q-2 3 0 8`} fill="#e7a23a" />
      </g>
    );
  }
  if (id === "cocoa-mug") return <MugArt x={x} y={y} tone="cocoa" />;
  if (id === "velvet-pumpkins") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="14" ry="2.3" fill="rgba(40,28,18,0.22)" />
        <ellipse cx={x + 8} cy={y - 7} rx="7.2" ry="6.2" fill={`url(#${uid}-pumpkin)`} />
        <path d={`M${x + 8} ${y - 13} q-3 6 0 12`} stroke="#8c3e1c" strokeOpacity="0.45" fill="none" />
        <path d={`M${x + 5} ${y - 12} q-1 5 0 10`} stroke="#e0a06a" strokeOpacity="0.4" fill="none" />
        <path d={`M${x + 8} ${y - 13} q1 -4 0 -5`} stroke="#3f6b45" strokeWidth="1.5" fill="none" />
        <ellipse cx={x + 17} cy={y - 6} rx="6.2" ry="5.3" fill="#a34e28" />
        <path d={`M${x + 17} ${y - 11} q-2.4 5 0 10`} stroke="#6d3018" strokeOpacity="0.4" fill="none" />
        <path d={`M${x + 17} ${y - 11} v-3.4`} stroke="#3f6b45" strokeWidth="1.4" />
      </g>
    );
  }
  if (id === "black-tapers") {
    const night = lightingMode(lighting) === "night";
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="10" ry="2" fill="rgba(40,28,18,0.22)" />
        <circle cx={x + 8} cy={y - 26} r={night ? 10 : 6} fill="#ffe7b0" opacity={night ? 0.45 : 0.25} />
        <rect x={x + 6} y={y - 22} width="4.2" height="22" rx="0.6" fill="#1a1614" />
        <rect x={x + 6.6} y={y - 21} width="1" height="18" fill="#3a342c" opacity="0.5" />
        <rect x={x + 14} y={y - 18} width="4.2" height="18" rx="0.6" fill="#2a2420" />
        <ellipse cx={x + 8.1} cy={y - 22} rx="2.1" ry="0.7" fill="#3a3028" />
        <path className="candle-flame" d={`M${x + 8} ${y - 22} q1.7 -5.2 0 -8.4 q-1.7 3.2 0 8.4`} fill="#e7a23a" />
        <path className="candle-flame" d={`M${x + 16} ${y - 18} q1.7 -5.2 0 -8.4 q-1.7 3.2 0 8.4`} fill="#e7a23a" />
        <circle cx={x + 8} cy={y - 27} r="1" fill="#fff4cc" />
      </g>
    );
  }
  if (id === "raven-bookends") {
    return (
      <g>
        <ellipse cx={x + 13} cy={y + 1} rx="14" ry="2.2" fill="rgba(40,28,18,0.22)" />
        <path d={`M${x + 3} ${y} v-14 q1 -8 8 -10 q6 2 4 8 q-3 2 -4 6 v10`} fill="#1a1614" />
        <path d={`M${x + 8} ${y - 20} q6 -2 8 2`} stroke="#2a2420" fill="none" />
        <path d={`M${x + 14} ${y - 18} l5 1 l-4 2`} fill="#1a1614" />
        <circle cx={x + 11} cy={y - 17} r="1" fill="#e0c27a" />
        <path d={`M${x + 23} ${y} v-14 q-1 -8 -8 -10 q-6 2 -4 8 q3 2 4 6 v10`} fill="#241e1a" />
        <circle cx={x + 17} cy={y - 17} r="1" fill="#e0c27a" />
        <rect x={x + 11} y={y - 13} width="6" height="13" fill="#6d4c3d" />
      </g>
    );
  }
  if (id === "cobweb-lantern") {
    const night = lightingMode(lighting) === "night";
    return (
      <g>
        <circle cx={x + 12} cy={y - 14} r={night ? 14 : 9} fill="#ffe7b0" opacity={night ? 0.4 : 0.22} />
        <path d={`M${x + 12} ${y - 28} v5`} stroke="#6d5334" />
        <rect x={x + 6} y={y - 22} width="12" height="16" rx="2" fill="#3b2a24" stroke={`url(#${uid}-brass)`} />
        <rect x={x + 8} y={y - 19} width="8" height="10" fill="#f0c27a" opacity="0.85" />
        <rect x={x + 8} y={y - 19} width="8" height="10" fill={`url(#${uid}-glass)`} opacity="0.35" />
        <path d={`M${x + 4} ${y - 24} q8 4 16 0`} stroke="#e7e1d6" strokeWidth="0.7" fill="none" />
        <path d={`M${x + 5} ${y - 20} q7 6 14 1`} stroke="#e7e1d6" strokeWidth="0.6" fill="none" />
        <path d={`M${x + 7} ${y - 24} l3 8`} stroke="#e7e1d6" strokeWidth="0.5" />
      </g>
    );
  }
  if (id === "cider-mug") return <MugArt x={x} y={y} tone="cider" />;
  if (id === "knit-throw") {
    return (
      <g>
        <ellipse cx={x + 13} cy={y + 1} rx="13" ry="2.2" fill="rgba(40,28,18,0.2)" />
        <path d={`M${x + 2} ${y - 4} q10 -12 22 -2 q-4 9 -12 9 q-8 0 -10 -7`} fill="#d7c09a" />
        <path d={`M${x + 4} ${y - 7} h16`} stroke="#8c4a32" strokeWidth="1" />
        <path d={`M${x + 5} ${y - 4} h15`} stroke="#b08968" strokeWidth="1" />
        <path d={`M${x + 6} ${y - 1} h13`} stroke="#8c4a32" strokeWidth="1" />
        <path d={`M${x + 8} ${y - 9} v8`} stroke="#c4a574" strokeWidth="0.7" />
        <path d={`M${x + 14} ${y - 9} v8`} stroke="#c4a574" strokeWidth="0.7" />
      </g>
    );
  }
  if (id === "acorn-lamp") {
    const night = lightingMode(lighting) === "night";
    return (
      <g>
        <circle cx={x + 12} cy={y - 16} r={night ? 14 : 9} fill="#ffe7b0" opacity={night ? 0.45 : 0.25} />
        <ellipse cx={x + 12} cy={y - 15} rx="8" ry="7.2" fill="#e0b15a" />
        <ellipse cx={x + 12} cy={y - 16} rx="5" ry="4" fill={`url(#${uid}-bulb)`} opacity="0.7" />
        <path d={`M${x + 5} ${y - 20} h14 q-1 -4 -7 -4 q-6 0 -7 4`} fill="#8c4a22" />
        <path d={`M${x + 12} ${y - 24} v-3`} stroke="#6d4c3d" />
        <rect x={x + 10} y={y - 8} width="4" height="8" fill={`url(#${uid}-brass-v)`} />
      </g>
    );
  }
  if (id === "pastel-vase") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="9" ry="2.2" fill="rgba(40,28,18,0.2)" />
        <path d={`M${x + 6} ${y} C${x + 4} ${y - 16}, ${x + 20} ${y - 16}, ${x + 18} ${y} Z`} fill="#f4c6d4" stroke="#d9a3b4" />
        <path d={`M${x + 8} ${y - 14} v10`} stroke="#fff" strokeOpacity="0.45" />
        <ellipse cx={x + 12} cy={y - 16} rx="6" ry="2" fill="#f7dce4" />
      </g>
    );
  }
  if (id === "golden-wax-seal") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="11" ry="2.2" fill="rgba(40,28,18,0.22)" />
        <circle cx={x + 12} cy={y - 11} r="10" fill="#c9a227" />
        <circle cx={x + 12} cy={y - 11} r="8.2" fill="#e0b15a" />
        <circle cx={x + 12} cy={y - 11} r="6.4" fill="none" stroke="#8d6a12" strokeWidth="0.8" />
        <path d={`M${x + 12} ${y - 16.5} l1.3 2.6 2.9.3-2.2 1.9.7 2.8-2.7-1.6-2.7 1.6.7-2.8-2.2-1.9 2.9-.3z`} fill="#8d6a12" />
        <ellipse cx={x + 9} cy={y - 14} rx="2.4" ry="1.4" fill="#fff6d2" opacity="0.55" />
      </g>
    );
  }
  if (id === "crystal-snow-lantern") {
    const night = lightingMode(lighting) === "night";
    return (
      <g>
        <ellipse cx={x + 12} cy={y + 1} rx="10" ry="2.2" fill="rgba(40,28,18,0.22)" />
        {night && <circle cx={x + 12} cy={y - 14} r="14" fill="#ffe7b0" opacity="0.35" />}
        <rect x={x + 6} y={y - 22} width="12" height="18" rx="2" fill="#d7e7f2" stroke="#9bb4c4" />
        <rect x={x + 7.2} y={y - 20.5} width="9.6" height="15" rx="1.4" fill="#f4fbff" opacity="0.7" />
        <circle cx={x + 10} cy={y - 12} r="1.1" fill="#fff" />
        <circle cx={x + 14} cy={y - 9} r="0.8" fill="#fff" />
        <circle cx={x + 12} cy={y - 15} r="0.7" fill="#fff" />
        <path d={`M${x + 8} ${y - 22} h8 l-1.5 -3 h-5 z`} fill={`url(#${uid}-brass)`} />
        <rect x={x + 11} y={y - 27} width="2" height="3" rx="0.6" fill="#8d6a32" />
        <path d={`M${x + 8.4} ${y - 18} v10`} stroke="#fff" strokeOpacity="0.55" />
      </g>
    );
  }
  if (id === "botanical-press") {
    return (
      <g>
        <rect x={x + 3} y={y - 22} width="18" height="22" rx="1" fill={`url(#${uid}-frame)`} />
        <rect x={x + 5} y={y - 20} width="14" height="18" fill="#f7f1e6" />
        <path d={`M${x + 12} ${y - 18} v14`} stroke="#3f6b45" />
        <ellipse cx={x + 9} cy={y - 12} rx="3" ry="5" fill="#7d9a62" />
        <ellipse cx={x + 15} cy={y - 10} rx="3" ry="5" fill="#4f7d52" />
        <path d={`M${x + 6} ${y - 18} l8 4`} stroke="#fff" strokeOpacity="0.35" />
      </g>
    );
  }
  return <circle cx={x + 10} cy={y - 8} r="5" fill="#d9c2a3" />;
}

function EreaderStandArt({
  uid,
  x,
  y,
  caseColor,
  stickers,
  coverUrl,
  lighting,
}: {
  uid: string;
  x: number;
  y: number;
  caseColor: string;
  stickers: string[];
  coverUrl?: string;
  lighting: string;
}) {
  const width = 64;
  const height = 88;
  const left = x - width / 2;
  const top = y - height;
  const points = EREADER_SCREEN.map(([px, py]) => `${left + px * width},${top + py * height}`).join(" ");
  const xs = EREADER_SCREEN.map(([px]) => left + px * width);
  const ys = EREADER_SCREEN.map(([, py]) => top + py * height);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const stickerIds = stickers.filter((item): item is EreaderSticker => item === "star" || item === "moon" || item === "coffee" || item === "leaf" || item === "badge");
  return (
    <g>
      <ellipse cx={x + 1} cy={y - 0.4} rx={24} ry={4.2} fill="rgba(28,16,8,0.38)" />
      <image href={ereaderStandSrc(caseColor)} x={left} y={top} width={width} height={height} preserveAspectRatio="xMidYMid meet" />
      <clipPath id={`${uid}-screen`}>
        <polygon points={points} />
      </clipPath>
      {coverUrl ? (
        <g clipPath={`url(#${uid}-screen)`}>
          <image
            href={coverUrl}
            x={minX}
            y={minY}
            width={maxX - minX}
            height={maxY - minY}
            preserveAspectRatio="xMidYMid slice"
            opacity={lighting === "night" || lighting === "evening" ? 0.78 : 0.92}
          />
          <polygon points={points} fill="rgba(228, 222, 210, 0.22)" />
        </g>
      ) : (
        <g clipPath={`url(#${uid}-screen)`}>
          <polygon points={points} fill="#e3ddd3" />
          <circle cx={x + 1} cy={(minY + maxY) / 2 - 1} r={5.2} fill="#cfc6b8" />
          <circle cx={x + 3.4} cy={(minY + maxY) / 2 - 2.2} r={4.4} fill="#e3ddd3" />
        </g>
      )}
      <polygon points={points} fill="none" stroke="rgba(48,42,36,0.35)" strokeWidth="0.55" />
      {stickerIds.map((sticker, index) => (
        <image
          key={sticker}
          href={`/realistic/ereader-sticker-${sticker}.webp`}
          x={left + width * 0.28 + index * 8.4}
          y={top + height * 0.705}
          width={9}
          height={9}
          preserveAspectRatio="xMidYMid meet"
        />
      ))}
    </g>
  );
}

function hitBox(id: string, x: number, y: number, shelf: boolean, surface?: string) {
  if (HANGING_TRINKET_IDS.has(id)) return { x: 18, y: 164, w: 354, h: 58 };
  if (WINDOW_TRINKET_IDS.has(id)) return { x: x - 28, y: y - 28, w: 56, h: 52 };
  const cutout = realisticCutout(id, surface);
  if (cutout) return { x: x - cutout.width / 2 - 4, y: y - cutout.height - 4, w: cutout.width + 8, h: cutout.height + 8 };
  const scale = shelf ? 1.45 : 1;
  return { x: x - 6, y: y - 34 * scale, w: 36 * scale, h: 38 * scale };
}

export const TrinketArt = memo(function TrinketArt({
  uid,
  ids,
  lighting,
  layout,
  shelfShape: shape,
  moveMode,
  selectedId,
  onItemPointerDown,
  onItemTap,
  reactId,
  ereaderCover,
  ereaderCase = "black",
  ereaderStickers = [],
}: {
  uid: string;
  ids: string[];
  lighting: string;
  layout?: DecorLayout;
  shelfShape?: string;
  moveMode?: boolean;
  selectedId?: string | null;
  onItemPointerDown?: (id: string, event: ReactPointerEvent<SVGGElement>) => void;
  onItemTap?: (id: string) => void;
  reactId?: string | null;
  ereaderCover?: string;
  ereaderCase?: string;
  ereaderStickers?: string[];
}) {
  const ordered = [...ids].sort((a, b) => {
    if (a === "stack") return -1;
    if (b === "stack") return 1;
    const aTop = layout?.[a]?.surface === "stack" ? 1 : 0;
    const bTop = layout?.[b]?.surface === "stack" ? 1 : 0;
    return aTop - bTop;
  });
  return (
    <g>
      {ordered.map((id) => {
        const pos = resolvePos(layout, id, defaultTrinketPos(id, ids), shape);
        const shelf = isShelfTrinket(id);
        const hanging = HANGING_TRINKET_IDS.has(id);
        const windowed = WINDOW_TRINKET_IDS.has(id);
        const box = hitBox(id, pos.x, pos.y, shelf, pos.surface);
        const selected = selectedId === id;
        return (
          <g
            key={id}
            data-decor={id}
            data-decor-x={pos.x}
            data-decor-y={pos.y}
            data-decor-surface={pos.surface ?? ""}
            onPointerDown={(event) => onItemPointerDown?.(id, event)}
            onClick={(event) => {
              if (moveMode || !SLEEPING_PET_IDS.has(id)) return;
              event.stopPropagation();
              onItemTap?.(id);
            }}
            style={{ cursor: moveMode ? "grab" : SLEEPING_PET_IDS.has(id) ? "pointer" : undefined }}
          >
            {hanging && realisticCutout(id) && (
              <RealisticCutout id={id} x={pos.x} y={pos.y + 8} lighting={lighting} anchor="center" align="center" shadow={false} />
            )}
            {hanging && !realisticCutout(id) && (
              <g transform={`translate(${pos.x - HANG_DEFAULT.x} ${pos.y - HANG_DEFAULT.y})`}>
                {hangingArt(id, lighting)}
              </g>
            )}
            {id === "harvest-moon" && <HarvestMoon lighting={lighting} x={pos.x} y={pos.y} />}
            {id === "garden-window" && <GardenWindowGlow lighting={lighting} x={pos.x} y={pos.y} />}
            {id === "ereader-stand" && (
              <EreaderStandArt
                uid={`${uid}-ereader`}
                x={pos.x}
                y={pos.y}
                caseColor={ereaderCase}
                stickers={ereaderStickers}
                coverUrl={ereaderCover}
                lighting={lighting}
              />
            )}
            {id !== "ereader-stand" && !hanging && !windowed && realisticCutout(id) && (
              <>
                {(id === "crystal-snow-lantern" || id === "cobweb-lantern" || id === "twinkle-lights" || id === "mars-amber-lantern" || id === "stormglass-lantern" || id === "starlight-orbs" || id === "starlight-cauldron" || id === "wizard-lantern-staff" || id === "floating-candle-trio" || id === "glowing-potion-vials" || id === "neon-gold-glass-lantern" || id === "glowing-loot-chest" || id === "emerald-sovereign-amulet" || id === "flaming-gold-greatsword" || id === "luminous-spice-vial" || id === "eight-pointed-star-relic" || id === "gold-pocket-watch" || id === "goblin-brew-bomb") && (lightingMode(lighting) === "night" || lightingMode(lighting) === "golden") && (
                  <circle cx={pos.x} cy={pos.y - (realisticCutout(id)?.height ?? 40) * 0.62} r={lightingMode(lighting) === "night" ? 22 : 16} fill={`url(#${uid}-lamp-glow)`} opacity={lightingMode(lighting) === "night" ? 0.55 : 0.32} />
                )}
                <RealisticCutout id={id} x={pos.x} y={id === "cloaked-tea-reader" ? pos.y + 10 : pos.y} lighting={lighting} anchor="bottom" align="center" surface={pos.surface} />
                {reactId === id && (
                  <text className="pet-react" x={pos.x + 18} y={pos.y - (realisticCutout(id, pos.surface)?.height ?? 40) - 4} textAnchor="middle" fontSize="11" fill="#f4e2b8" fontFamily="Georgia, serif">
                    {id === "sleeping-cat" ? "♡" : "zZz"}
                  </text>
                )}
              </>
            )}
            {id !== "ereader-stand" && !hanging && !windowed && !realisticCutout(id) && shelf && (
              <g transform={`translate(${pos.x} ${pos.y}) scale(1.45) translate(${-pos.x} ${-pos.y})`}>
                {trinketShape(uid, id, pos.x, pos.y, lighting)}
              </g>
            )}
            {id !== "ereader-stand" && !hanging && !windowed && !realisticCutout(id) && !shelf && trinketShape(uid, id, pos.x, pos.y, lighting)}
            {(moveMode || SLEEPING_PET_IDS.has(id)) && (
              <rect
                x={hanging ? box.x + (pos.x - HANG_DEFAULT.x) : windowed ? pos.x - 28 : box.x}
                y={hanging ? box.y + (pos.y - HANG_DEFAULT.y) : windowed ? pos.y - 28 : box.y}
                width={box.w}
                height={box.h}
                rx="4"
                fill={moveMode && selected ? "rgba(255, 214, 140, 0.16)" : "transparent"}
                stroke={moveMode ? (selected ? "#c47a3a" : "rgba(140,74,50,0.55)") : "none"}
                strokeDasharray="3 2"
                strokeWidth={selected ? 1.8 : 1.1}
              />
            )}
          </g>
        );
      })}
    </g>
  );
});

function woodFill(uid: string, wood: string | null, shelf: { color: string }): string {
  return wood ? `url(#${uid}-woodtex)` : shelf.color;
}

function ladderSpan(y: number): { left: number; right: number } {
  const t = Math.min(1, Math.max(0, (y - 150) / 400));
  return { left: 78 - t * 54, right: 312 + t * 54 };
}

export function ShelfCase({ uid, shelf, shelfStyle = "oak", shelfShape: shapeId = "classic" }: { uid: string; shelf: { color: string; edge: string; grain: string; recess: string }; shelfStyle?: string; shelfShape?: string }) {
  const wood = woodTexture(shelfStyle);
  const fill = woodFill(uid, wood, shelf);
  const shape = shelfShape(shapeId);
  const geom = shelfGeometry(shape);

  if (shape === "floating") {
    return <g />;
  }

  if (shape === "ladder") {
    const top = ladderSpan(geom.caseTop);
    const bot = ladderSpan(geom.caseBottom);
    return (
      <g>
        <polygon points={`${top.left}, ${geom.caseTop} ${top.right}, ${geom.caseTop} ${bot.right}, ${geom.caseBottom} ${bot.left}, ${geom.caseBottom}`} fill={wood ? `url(#${uid}-woodtex-back)` : shelf.recess} />
        <polygon points={`${top.left}, ${geom.caseTop} ${top.right}, ${geom.caseTop} ${bot.right}, ${geom.caseBottom} ${bot.left}, ${geom.caseBottom}`} fill="rgba(18,10,6,0.34)" />
        <polygon points={`${top.left - 10}, ${geom.caseTop - 8} ${top.left + 4}, ${geom.caseTop - 8} ${bot.left + 4}, ${geom.caseBottom + 6} ${bot.left - 12}, ${geom.caseBottom + 6}`} fill={fill} />
        <polygon points={`${top.right - 4}, ${geom.caseTop - 8} ${top.right + 10}, ${geom.caseTop - 8} ${bot.right + 12}, ${geom.caseBottom + 6} ${bot.right - 4}, ${geom.caseBottom + 6}`} fill={fill} />
        <polygon points={`${top.left - 10}, ${geom.caseTop - 8} ${top.left - 6}, ${geom.caseTop - 8} ${bot.left - 8}, ${geom.caseBottom + 6} ${bot.left - 12}, ${geom.caseBottom + 6}`} fill="rgba(255,236,200,0.22)" />
      </g>
    );
  }

  if (shape === "arched") {
    return (
      <g>
        <path d={`M18 ${geom.caseBottom} V188 Q18 118 195 108 Q372 118 372 188 V${geom.caseBottom} Z`} fill={fill} />
        <path d={`M30 ${geom.caseBottom - 8} V196 Q30 136 195 126 Q360 136 360 196 V${geom.caseBottom - 8} Z`} fill={wood ? `url(#${uid}-woodtex-back)` : shelf.recess} />
        <path d={`M30 ${geom.caseBottom - 8} V196 Q30 136 195 126 Q360 136 360 196 V${geom.caseBottom - 8} Z`} fill="rgba(18,10,6,0.36)" />
        <path d={`M30 ${geom.caseBottom - 8} V196 Q30 136 195 126 Q360 136 360 196 V${geom.caseBottom - 8} Z`} fill={`url(#${uid}-bay-side)`} />
        {[geom.row0 - 16, geom.row1 - 16, geom.ledge - 16].map((y) => (
          <rect key={y} x="30" y={y} width="330" height="16" fill={`url(#${uid}-bay-lip)`} />
        ))}
        <path d="M22 188 Q22 124 195 112 Q368 124 368 188" fill="none" stroke="rgba(255,236,200,0.28)" strokeWidth="3" />
      </g>
    );
  }

  if (shape === "cube") {
    return (
      <g>
        <rect x="8" y="154" width="374" height="396" rx="3" fill={fill} />
        <rect x="18" y="166" width="122" height="372" fill={wood ? `url(#${uid}-woodtex-back)` : shelf.recess} />
        <rect x="150" y="166" width="222" height="372" fill={wood ? `url(#${uid}-woodtex-back)` : shelf.recess} />
        <rect x="18" y="166" width="122" height="372" fill="rgba(18,10,6,0.34)" />
        <rect x="150" y="166" width="222" height="372" fill="rgba(18,10,6,0.34)" />
        <rect x="140" y="154" width="12" height="396" fill={fill} />
        <rect x="8" y="154" width="374" height="12" fill={fill} />
        <rect x="8" y="542" width="374" height="10" fill={fill} />
        <rect x="8" y="154" width="3" height="396" fill="rgba(255,236,200,0.2)" />
      </g>
    );
  }

  if (!wood) {
    return (
      <g>
        <rect x="8" y="154" width="374" height="396" rx="6" fill={shelf.edge} />
        <rect x="14" y="160" width="362" height="384" fill={`url(#${uid}-recess)`} />
        <rect x="14" y="160" width="362" height="384" fill="#1a120e" opacity="0.18" />
        <rect x="14" y="160" width="362" height="384" filter={`url(#${uid}-wood)`} opacity="0.28" />
        {Array.from({ length: 18 }).map((_, index) => (
          <path key={index} d={`M${20 + index * 19} 166 C${26 + index * 19} 260, ${16 + index * 19} 350, ${24 + index * 19} 530`} stroke={shelf.grain} strokeOpacity="0.18" fill="none" />
        ))}
        <rect x="8" y="154" width="10" height="396" fill={`url(#${uid}-shelf-face)`} />
        <rect x="372" y="154" width="10" height="396" fill={`url(#${uid}-shelf-face)`} />
        <rect x="8" y="154" width="374" height="12" fill={`url(#${uid}-shelf-face)`} />
        <rect x="8" y="154" width="374" height="396" filter={`url(#${uid}-wood)`} opacity="0.22" />
        <rect x="18" y="168" width="8" height="370" fill="#000" opacity="0.12" />
        <rect x="364" y="168" width="8" height="370" fill="#000" opacity="0.16" />
      </g>
    );
  }
  return (
    <g>
      <rect x="6" y="148" width="378" height="14" rx="2" fill={`url(#${uid}-woodtex)`} />
      <rect x="6" y="148" width="378" height="4" fill="rgba(255,236,200,0.28)" />
      <rect x="8" y="154" width="374" height="396" rx="4" fill={`url(#${uid}-woodtex)`} />
      <rect x="16" y="166" width="358" height="372" fill={`url(#${uid}-woodtex-back)`} />
      <rect x="16" y="166" width="358" height="372" fill="rgba(18,10,6,0.46)" />
      <rect x="16" y="166" width="358" height="372" fill={`url(#${uid}-bay-side)`} />
      <path d="M195 166 V538" stroke="rgba(20,10,6,0.22)" strokeWidth="1.1" />
      <path d="M196.2 166 V538" stroke="rgba(255,236,200,0.08)" strokeWidth="0.6" />
      {[166, 286, 402, 526].map((y) => (
        <g key={y}>
          <rect x="16" y={y} width="358" height="22" fill={`url(#${uid}-bay-lip)`} />
          <rect x="16" y={y + 18} width="358" height="28" fill={`url(#${uid}-bay-floor)`} />
        </g>
      ))}
      <rect x="8" y="154" width="12" height="396" fill={`url(#${uid}-woodtex)`} />
      <rect x="370" y="154" width="12" height="396" fill={`url(#${uid}-woodtex)`} />
      <rect x="8" y="154" width="3" height="396" fill="rgba(255,236,200,0.22)" />
      <rect x="379" y="154" width="3" height="396" fill="rgba(20,10,6,0.28)" />
      <rect x="8" y="542" width="374" height="10" fill={`url(#${uid}-woodtex)`} />
      <rect x="8" y="548" width="374" height="4" fill="rgba(20,10,6,0.28)" />
    </g>
  );
}

export function ShelfBoard({ uid, y, shelf, shelfStyle = "oak", shelfShape: shapeId = "classic" }: { uid: string; y: number; shelf: { color: string; edge: string; grain: string }; shelfStyle?: string; shelfShape?: string }) {
  const wood = woodTexture(shelfStyle);
  const fill = woodFill(uid, wood, shelf);
  const shape = shelfShape(shapeId);
  const geom = shelfGeometry(shape);
  if (shape === "floating") {
    return (
      <g>
        <rect x="20" y={y + 16} width="350" height="12" fill="rgba(20,12,8,0.32)" />
        <rect x="16" y={y - 4} width="358" height="20" rx="1.4" fill={fill} />
        <rect x="16" y={y - 4} width="358" height="4" fill="rgba(255,236,200,0.34)" />
        <rect x="16" y={y + 12} width="358" height="4" fill="rgba(40,22,10,0.38)" />
      </g>
    );
  }
  if (shape === "ladder") {
    const span = ladderSpan(y);
    return (
      <g>
        <rect x={span.left} y={y + 12} width={span.right - span.left} height="10" fill="rgba(20,12,8,0.3)" />
        <rect x={span.left - 4} y={y} width={span.right - span.left + 8} height="14" rx="1.2" fill={fill} />
        <rect x={span.left - 4} y={y} width={span.right - span.left + 8} height="3.2" fill="rgba(255,236,200,0.34)" />
      </g>
    );
  }
  if (shape === "arched") {
    return (
      <g>
        <rect x="32" y={y - 18} width="326" height="18" fill={`url(#${uid}-bay-lip)`} />
        <rect x="30" y={y + 12} width="330" height="10" fill="rgba(20,12,8,0.34)" />
        <rect x="28" y={y} width="334" height="14" rx="1.2" fill={fill} />
        <rect x="28" y={y} width="334" height="3.2" fill="rgba(255,236,200,0.34)" />
      </g>
    );
  }
  if (shape === "cube") {
    if (y >= geom.ledge - 1) {
      return (
        <g>
          <rect x="16" y={y} width="358" height="14" rx="1.2" fill={fill} />
          <rect x="16" y={y} width="358" height="3.2" fill="rgba(255,236,200,0.34)" />
          <rect x="16" y={y + 12} width="358" height="8" fill="rgba(20,12,8,0.28)" />
        </g>
      );
    }
    return (
      <g>
        <rect x="18" y={y} width="122" height="12" fill={fill} />
        <rect x="150" y={y} width="222" height="12" fill={fill} />
        <rect x="18" y={y} width="122" height="3" fill="rgba(255,236,200,0.3)" />
        <rect x="150" y={y} width="222" height="3" fill="rgba(255,236,200,0.3)" />
        <rect x="18" y={y + 12} width="122" height="8" fill="rgba(20,12,8,0.28)" />
        <rect x="150" y={y + 12} width="222" height="8" fill="rgba(20,12,8,0.28)" />
      </g>
    );
  }
  if (!wood) {
    return (
      <g>
        <rect x="18" y={y - 18} width="354" height="18" fill="#000" opacity="0.16" />
        <rect x="14" y={y + 10} width="362" height="8" fill="rgba(20,12,8,0.28)" />
        <rect x="12" y={y} width="366" height="12" rx="1.5" fill={`url(#${uid}-shelf-face)`} stroke={shelf.edge} />
        <rect x="12" y={y} width="366" height="12" filter={`url(#${uid}-wood)`} opacity="0.42" />
        <path d={`M18 ${y + 2.5} H370`} stroke="rgba(255,255,255,0.34)" strokeWidth="1.2" />
        <path d={`M20 ${y + 5} H180`} stroke={shelf.grain} strokeOpacity="0.45" strokeWidth="1" />
        <path d={`M190 ${y + 7} H310`} stroke={shelf.grain} strokeOpacity="0.35" strokeWidth="1" />
        <path d={`M70 ${y + 9} H250`} stroke="rgba(40,24,12,0.22)" strokeWidth="1" />
        <path d={`M270 ${y + 4} H360`} stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <rect x="12" y={y + 11} width="366" height="3" fill={shelf.edge} opacity="0.7" />
      </g>
    );
  }
  return (
    <g>
      <rect x="16" y={y - 26} width="358" height="26" fill={`url(#${uid}-bay-lip)`} />
      <rect x="14" y={y + 13} width="362" height="12" fill="rgba(12,8,4,0.46)" />
      <rect x="12" y={y} width="366" height="15" rx="1.2" fill={`url(#${uid}-woodtex)`} />
      <rect x="12" y={y} width="366" height="2.4" fill="rgba(255,244,220,0.42)" />
      <rect x="12" y={y + 2.4} width="366" height="1.2" fill="rgba(255,236,200,0.16)" />
      <rect x="12" y={y + 12} width="366" height="3.6" fill="rgba(28,14,6,0.48)" />
      <path d={`M16 ${y + 1.2} H374`} stroke="rgba(255,248,230,0.5)" strokeWidth="1.15" />
      <path d={`M18 ${y + 8} H200`} stroke="rgba(40,22,10,0.18)" strokeWidth="0.7" />
      <path d={`M210 ${y + 6.4} H360`} stroke="rgba(255,236,200,0.12)" strokeWidth="0.6" />
    </g>
  );
}

type FairyPoint = { x: number; y: number };

function catenaryPath(anchors: FairyPoint[], sag: number): string {
  if (!anchors.length) return "";
  let d = `M${anchors[0].x.toFixed(2)} ${anchors[0].y.toFixed(2)}`;
  for (let index = 0; index < anchors.length - 1; index += 1) {
    const start = anchors[index];
    const end = anchors[index + 1];
    const cx = (start.x + end.x) / 2;
    const cy = Math.max(start.y, end.y) + sag;
    d += ` Q${cx.toFixed(2)} ${cy.toFixed(2)} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  }
  return d;
}

function pointOnSwag(start: FairyPoint, end: FairyPoint, t: number, sag: number): FairyPoint {
  const cx = (start.x + end.x) / 2;
  const cy = Math.max(start.y, end.y) + sag;
  const mt = 1 - t;
  return {
    x: mt * mt * start.x + 2 * mt * t * cx + t * t * end.x,
    y: mt * mt * start.y + 2 * mt * t * cy + t * t * end.y,
  };
}

function fairyTiming(index: number): { duration: number; delay: number } {
  const duration = 2.4 + ((index * 0.47) % 2.4);
  const delay = (index * 0.61 + (index % 3) * 0.28) % duration;
  return { duration, delay };
}

function MicroFairyBulb({
  uid,
  x,
  y,
  hang,
  index,
  scale = 1,
}: {
  uid: string;
  x: number;
  y: number;
  hang: number;
  index: number;
  scale?: number;
}) {
  const { duration, delay } = fairyTiming(index);
  const bulbY = y + hang;
  return (
    <g
      className="micro-fairy"
      style={{ animationDuration: `${duration.toFixed(2)}s`, animationDelay: `${delay.toFixed(2)}s` }}
    >
      <line x1={x} y1={y} x2={x} y2={bulbY - 2.1 * scale} stroke="#6a4a28" strokeWidth={0.45 * scale} />
      <circle className="micro-fairy-bloom micro-fairy-bloom-far" cx={x} cy={bulbY} r={11.5 * scale} fill={`url(#${uid}-fairy-bloom)`} />
      <circle className="micro-fairy-bloom micro-fairy-bloom-mid" cx={x} cy={bulbY} r={6.4 * scale} fill={`url(#${uid}-fairy-bloom)`} />
      <ellipse className="micro-fairy-glass" cx={x} cy={bulbY} rx={2.05 * scale} ry={2.85 * scale} fill={`url(#${uid}-fairy-glass)`} />
      <ellipse className="micro-fairy-filament" cx={x} cy={bulbY + 0.2 * scale} rx={0.5 * scale} ry={0.95 * scale} fill="#fffef2" />
      <circle cx={x - 0.55 * scale} cy={bulbY - 0.9 * scale} r={0.48 * scale} fill="#fffef2" opacity="0.9" />
      <path
        className="micro-fairy-sparkle"
        style={{ animationDuration: `${(3.1 + (index % 5) * 0.34).toFixed(2)}s`, animationDelay: `${(delay + 0.4).toFixed(2)}s` }}
        d={`M${x} ${bulbY - 3.4 * scale} L${x + 0.45 * scale} ${bulbY - 0.45 * scale} L${x + 3.4 * scale} ${bulbY} L${x + 0.45 * scale} ${bulbY + 0.45 * scale} L${x} ${bulbY + 3.4 * scale} L${x - 0.45 * scale} ${bulbY + 0.45 * scale} L${x - 3.4 * scale} ${bulbY} L${x - 0.45 * scale} ${bulbY - 0.45 * scale} Z`}
        fill="#fff8dc"
      />
    </g>
  );
}

function FairyString({
  uid,
  lighting,
  anchors,
  sag,
  bulbsPerSwag,
  hang,
  subtle = false,
}: {
  uid: string;
  lighting: string;
  anchors: FairyPoint[];
  sag: number;
  bulbsPerSwag: number;
  hang: number;
  subtle?: boolean;
}) {
  const mode = lightingMode(lighting);
  const bulbs: { x: number; y: number; hang: number; index: number }[] = [];
  let bulbIndex = 0;
  for (let index = 0; index < anchors.length - 1; index += 1) {
    const start = anchors[index];
    const end = anchors[index + 1];
    for (let bulb = 1; bulb <= bulbsPerSwag; bulb += 1) {
      const t = bulb / (bulbsPerSwag + 1);
      const point = pointOnSwag(start, end, t, sag);
      bulbs.push({
        x: point.x,
        y: point.y,
        hang: hang + ((bulbIndex % 3) - 1) * 0.7,
        index: bulbIndex,
      });
      bulbIndex += 1;
    }
  }
  return (
    <g className={`fairy-string fairy-${mode}${subtle ? " fairy-subtle" : ""}`}>
      <defs>
        <radialGradient id={`${uid}-fairy-bloom`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.95" />
          <stop offset="0.28" stopColor="#f0c56a" stopOpacity="0.55" />
          <stop offset="0.62" stopColor="#d4923a" stopOpacity="0.18" />
          <stop offset="1" stopColor="#c47a28" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-fairy-glass`} cx="38%" cy="32%" r="70%">
          <stop offset="0" stopColor="#fffef2" />
          <stop offset="0.45" stopColor="#ffe7a8" />
          <stop offset="1" stopColor="#d7a24a" />
        </radialGradient>
      </defs>
      <path d={catenaryPath(anchors, sag)} stroke="#3f2a18" strokeWidth={subtle ? 0.42 : 0.58} fill="none" opacity="0.55" />
      <path d={catenaryPath(anchors, sag)} stroke="#8a6234" strokeWidth={subtle ? 0.28 : 0.38} fill="none" />
      <path d={catenaryPath(anchors, sag)} stroke="#c4a06a" strokeWidth={subtle ? 0.12 : 0.16} fill="none" opacity="0.7" />
      {anchors.map((anchor) => (
        <g key={`${anchor.x}-${anchor.y}`}>
          <circle cx={anchor.x} cy={anchor.y} r={subtle ? 0.7 : 0.95} fill="#4a3018" />
          <circle cx={anchor.x - 0.2} cy={anchor.y - 0.25} r={subtle ? 0.28 : 0.38} fill="#d7b57a" />
        </g>
      ))}
      {bulbs.map((bulb) => (
        <MicroFairyBulb
          key={`${bulb.x}-${bulb.y}-${bulb.index}`}
          uid={uid}
          x={bulb.x}
          y={bulb.y}
          hang={bulb.hang}
          index={bulb.index}
          scale={subtle ? 0.78 : 1}
        />
      ))}
    </g>
  );
}

function caseFairyAnchors(shape: string): { top: FairyPoint[]; shelf: FairyPoint[]; sag: number; shelfSag: number } {
  const geom = shelfGeometry(shape);
  const topY = Math.max(16, geom.caseTop - 7);
  if (shape === "arched") {
    return {
      top: [
        { x: 30, y: topY + 22 },
        { x: 86, y: topY + 6 },
        { x: 140, y: topY - 4 },
        { x: 195, y: topY - 8 },
        { x: 250, y: topY - 4 },
        { x: 304, y: topY + 6 },
        { x: 360, y: topY + 22 },
      ],
      shelf: [
        { x: 42, y: geom.top - 6 },
        { x: 118, y: geom.top - 8 },
        { x: 195, y: geom.top - 9 },
        { x: 272, y: geom.top - 8 },
        { x: 348, y: geom.top - 6 },
      ],
      sag: 8,
      shelfSag: 5,
    };
  }
  if (shape === "ladder") {
    return {
      top: [
        { x: 78, y: topY + 4 },
        { x: 136, y: topY + 1 },
        { x: 195, y: topY + 3 },
        { x: 254, y: topY + 1 },
        { x: 312, y: topY + 4 },
      ],
      shelf: [
        { x: 86, y: geom.top - 5 },
        { x: 150, y: geom.top - 7 },
        { x: 214, y: geom.top - 7 },
        { x: 278, y: geom.top - 5 },
      ],
      sag: 7,
      shelfSag: 4.5,
    };
  }
  return {
    top: [
      { x: 20, y: topY + 2 },
      { x: 78, y: topY - 1 },
      { x: 136, y: topY + 2 },
      { x: 195, y: topY - 2 },
      { x: 254, y: topY + 2 },
      { x: 312, y: topY - 1 },
      { x: 370, y: topY + 2 },
    ],
    shelf: [
      { x: 28, y: geom.top - 5 },
      { x: 96, y: geom.top - 7 },
      { x: 164, y: geom.top - 5 },
      { x: 232, y: geom.top - 7 },
      { x: 300, y: geom.top - 5 },
      { x: 362, y: geom.top - 6 },
    ],
    sag: 9,
    shelfSag: 5,
  };
}

export function FairyCaseLights({ shape, lighting, uid = "case" }: { shape: string; lighting: string; uid?: string }) {
  const layout = caseFairyAnchors(shape);
  return (
    <g pointerEvents="none" className="case-fairy">
      <FairyString
        uid={`${uid}-fairy-top`}
        lighting={lighting}
        anchors={layout.top}
        sag={layout.sag}
        bulbsPerSwag={2}
        hang={6.2}
      />
      <FairyString
        uid={`${uid}-fairy-shelf`}
        lighting={lighting}
        anchors={layout.shelf}
        sag={layout.shelfSag}
        bulbsPerSwag={1}
        hang={4.4}
        subtle
      />
    </g>
  );
}

export function LightingWash({ uid, lighting }: { uid: string; lighting: string }) {
  const mode = lightingMode(lighting);
  if (mode === "golden") {
    return (
      <g pointerEvents="none">
        <ellipse cx="230" cy="70" rx="150" ry="70" fill="#ffe2b0" opacity="0.2" />
        <polygon points="132,24 286,24 400,250 400,500 40,210" fill={`url(#${uid}-sunbeam)`} filter={`url(#${uid}-soft-beam)`} opacity="0.85" />
        <ellipse cx="250" cy="340" rx="160" ry="100" fill="#ffbf72" opacity="0.12" />
        <ellipse cx="220" cy="620" rx="190" ry="58" fill="#ffc888" opacity="0.16" />
        <rect x={ROOM_MIN_X} y={ROOM_MIN_Y} width={ROOM_WIDTH} height={ROOM_HEIGHT} fill="#e8a85c" opacity="0.12" />
      </g>
    );
  }
  if (mode === "night") {
    return (
      <g pointerEvents="none">
        <rect x={ROOM_MIN_X} y={ROOM_MIN_Y} width={ROOM_WIDTH} height={ROOM_HEIGHT} fill="#070b16" opacity="0.46" />
        <ellipse cx="196" cy="300" rx="190" ry="150" fill={`url(#${uid}-night-pool)`} />
        <ellipse cx="292" cy="448" rx="86" ry="36" fill="#ffd089" opacity="0.1" />
        <ellipse cx="268" cy="640" rx="140" ry="36" fill="#ffbf72" opacity="0.1" />
      </g>
    );
  }
  return (
    <g pointerEvents="none">
      <rect x={ROOM_MIN_X} y={ROOM_MIN_Y} width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={`url(#${uid}-day-bounce)`} />
      <ellipse cx="150" cy="90" rx="120" ry="54" fill="#fffaf0" opacity="0.08" />
      <ellipse cx="210" cy="620" rx="170" ry="40" fill="#fff6e4" opacity="0.06" />
      <rect x={ROOM_MIN_X} y={ROOM_MIN_Y} width={ROOM_WIDTH} height={ROOM_HEIGHT} fill="#fff8e6" opacity="0.03" />
    </g>
  );
}

export function DecorThumb({ kind, id }: { kind: "art" | "plant" | "lamp" | "window" | "trinket" | "rug"; id: string }) {
  if (id !== "none" && realisticCutout(id)) return <RealisticThumb id={id} />;
  const uid = `thumb-${kind}-${id}`.replace(/[^a-zA-Z0-9-]/g, "");
  return (
    <svg viewBox="0 0 72 56" width="72" height="56" aria-hidden="true">
      <defs>
        <MaterialDefs uid={uid} />
        <radialGradient id={`${uid}-lamp-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffe7b0" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffe7b0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-candle-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffd48a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffb14a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="72" height="56" rx="8" fill="#f7f1e6" />
      {id === "none" && <text x="36" y="32" textAnchor="middle" fontSize="9" fill="#6f675e">None</text>}
      {kind === "window" && id !== "none" && <WindowThumb id={id} />}
      {kind === "art" && id !== "none" && (
        <g transform="translate(8 -8) scale(0.72)">
          <FramedArt uid={uid} art={id} ink="#1f1a17" />
        </g>
      )}
      {kind === "plant" && id !== "none" && (
        <g transform="translate(8 50) scale(0.42) translate(-8 -540)">
          <PlantArt uid={uid} kind={id} />
        </g>
      )}
      {kind === "lamp" && id !== "none" && id !== "fairy" && (
        <g transform="translate(-118 -198) scale(0.46)">
          <LampArt uid={uid} kind={id} lighting="golden" />
        </g>
      )}
      {kind === "lamp" && id === "fairy" && (
        <g transform="translate(-4 -62) scale(0.22)">
          <LampArt uid={uid} kind="fairy" lighting="night" />
        </g>
      )}
      {kind === "trinket" && <TrinketThumb uid={uid} id={id} />}
      {kind === "rug" && id !== "none" && (
        <g>
          <ellipse cx="36" cy="34" rx="26" ry="10" fill={id === "kilim" ? "#8c4a32" : id === "linen" ? "#d9cbb3" : "#cbb79a"} />
          <ellipse cx="36" cy="34" rx="18" ry="6" fill="none" stroke="#efe2c8" strokeOpacity="0.5" />
        </g>
      )}
    </svg>
  );
}

function WindowThumb({ id }: { id: string }) {
  const scene = WINDOW_SCENES[id];
  if (scene) {
    return (
      <g>
        <image href={scene} x="16" y="8" width="40" height="32" preserveAspectRatio="xMidYMid slice" />
        <rect x="16" y="8" width="40" height="32" rx="2" fill="none" stroke="#c4a574" />
        <line x1="36" y1="8" x2="36" y2="40" stroke="#f7f1e6" strokeWidth="1.5" />
        <line x1="16" y1="24" x2="56" y2="24" stroke="#f7f1e6" strokeWidth="1.5" />
      </g>
    );
  }
  const sky = id === "rainy-twilight" ? "#3c4a63" : id === "city-dusk" ? "#3a435c" : id === "morning-garden" ? "#d7e6f2" : id === "default" ? "#d7e6f2" : "#e7a36a";
  const land = id === "morning-garden" ? "#7d9a72" : id === "city-dusk" ? "#2a3144" : id === "rainy-twilight" ? "#243044" : "#8d6a4e";
  return (
    <g>
      <rect x="16" y="8" width="40" height="32" rx="2" fill={sky} stroke="#c4a574" />
      <rect x="16" y="28" width="40" height="12" fill={land} />
      <line x1="36" y1="8" x2="36" y2="40" stroke="#f7f1e6" strokeWidth="1.5" />
      <line x1="16" y1="24" x2="56" y2="24" stroke="#f7f1e6" strokeWidth="1.5" />
      {id === "golden-hour" && <circle cx="48" cy="16" r="4" fill="#ffe7b0" />}
      {id === "rainy-twilight" && <line x1="22" y1="12" x2="20" y2="20" stroke="#d5e2ef" />}
      {id === "morning-garden" && <circle cx="46" cy="32" r="3" fill="#c76b7a" />}
      {id === "city-dusk" && <rect x="42" y="30" width="4" height="6" fill="#f0c878" />}
    </g>
  );
}

function TrinketThumb({ uid, id }: { uid: string; id: string }) {
  if (HANGING_TRINKET_IDS.has(id)) {
    return (
      <g transform="translate(-8 -28) scale(0.28)">
        {hangingArt(id, "day")}
      </g>
    );
  }
  if (id === "harvest-moon") return <circle cx="36" cy="28" r="14" fill="#f0c27a" />;
  if (id === "garden-window") {
    return (
      <g>
        <rect x="16" y="12" width="40" height="30" rx="3" fill="#d7efc8" />
        <circle cx="36" cy="22" r="6" fill="#ffe7a3" />
      </g>
    );
  }
  return <g transform="translate(12 2) scale(1.35)">{trinketShape(uid, id, 16, 36, "day")}</g>;
}
