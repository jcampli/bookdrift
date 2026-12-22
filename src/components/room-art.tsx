"use client";

import { lightingMode } from "@/lib/room-types";

type Ink = string;

export function RoomDefs({ uid, shelf }: { uid: string; shelf: { color: string; edge: string; grain: string; recess: string } }) {
  return (
    <defs>
      <filter id={`${uid}-wood`} x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9 0.035" numOctaves="4" seed="7" result="noise" />
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0 0.12  0 0 0 0.45 0" />
      </filter>
      <filter id={`${uid}-soft`} x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="2.4" />
      </filter>
      <filter id={`${uid}-ao`} x="-30%" y="-30%" width="160%" height="180%">
        <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#2a1c12" floodOpacity="0.38" />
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
      <clipPath id={`${uid}-window-clip`}>
        <rect x="130" y="30" width="146" height="110" rx="2" />
      </clipPath>
      <clipPath id={`${uid}-art-clip`}>
        <rect x="28" y="42" width="66" height="84" />
      </clipPath>
    </defs>
  );
}

function frame(x: number, y: number, w: number, h: number, ink: Ink) {
  return (
    <g>
      <rect x={x + 4} y={y + 6} width={w} height={h} rx="2" fill="rgba(40,28,18,0.22)" />
      <rect x={x} y={y} width={w} height={h} rx="2" fill="#5c3d28" />
      <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} fill="#8a623c" />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} fill="#d7c09a" />
      <rect x={x + 8} y={y + 8} width={w - 16} height={h - 16} fill="#f7f1e6" stroke={ink} strokeOpacity="0.12" />
    </g>
  );
}

export function WindowArt({ uid, view, lighting, ink }: { uid: string; view: string; lighting: string; ink: Ink }) {
  const kind = view === "city" ? "city-dusk" : view === "garden" ? "morning-garden" : view === "sea" ? "golden-hour" : view;
  const mode = lightingMode(lighting);
  if (kind === "none") return null;
  return (
    <g>
      <rect x="122" y="22" width="162" height="128" rx="5" fill="#d8c4a4" />
      <rect x="124" y="24" width="158" height="122" rx="4" fill="#efe4d2" stroke={ink} strokeOpacity="0.28" />
      <g clipPath={`url(#${uid}-window-clip)`}>
        {kind === "golden-hour" && (
          <g>
            <rect x="130" y="30" width="146" height="110" fill={`url(#${uid}-gold-sky)`} />
            <circle cx="236" cy="62" r="16" fill="#ffe7b0" />
            <circle cx="236" cy="62" r="28" fill="#ffd48a" opacity="0.32" />
            <path d="M130 108 C158 92, 176 112, 204 98 C228 86, 250 104, 276 94 L276 140 L130 140 Z" fill="#8d6a4e" />
            <path d="M130 122 C160 112, 188 128, 220 116 C246 108, 258 122, 276 116 L276 140 L130 140 Z" fill="#6e5340" />
            <ellipse cx="168" cy="118" rx="18" ry="6" fill="#f0c27a" opacity="0.35" />
          </g>
        )}
        {kind === "rainy-twilight" && (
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
        {kind === "morning-garden" && (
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
        {kind === "city-dusk" && (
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

export function FramedArt({ uid, art, ink }: { uid: string; art: string; ink: Ink }) {
  const kind = art === "portrait" ? "literary" : art;
  if (kind === "none") return null;
  return (
    <g>
      {frame(22, 36, 78, 96, ink)}
      <g clipPath={`url(#${uid}-art-clip)`}>
        {kind === "botanical" && (
          <g>
            <rect x="28" y="42" width="66" height="84" fill="#f4efe4" />
            <path d="M61 116 C60 92, 48 78, 40 62" stroke="#5d6f52" strokeWidth="1.6" fill="none" />
            <path d="M61 108 C70 90, 78 78, 84 64" stroke="#5d6f52" strokeWidth="1.6" fill="none" />
            <ellipse cx="46" cy="70" rx="8" ry="14" fill="#7d9470" transform="rotate(-28 46 70)" />
            <ellipse cx="76" cy="72" rx="8" ry="14" fill="#6d8664" transform="rotate(26 76 72)" />
            <ellipse cx="58" cy="58" rx="7" ry="12" fill="#8aa37a" />
            <circle cx="61" cy="50" r="5" fill="#c76b62" />
            <circle cx="54" cy="46" r="3.5" fill="#e0b15a" />
            <text x="61" y="122" textAnchor="middle" fontSize="5" fill="#6f675e" fontFamily="Georgia, serif">HERBARIUM</text>
          </g>
        )}
        {kind === "abstract" && (
          <g>
            <rect x="28" y="42" width="66" height="84" fill="#efe6d6" />
            <rect x="34" y="50" width="28" height="36" fill="#8c4a32" />
            <circle cx="74" cy="68" r="14" fill="#2f4a45" />
            <path d="M36 108 C52 88, 70 112, 88 92" stroke="#c4a574" strokeWidth="4" fill="none" />
            <rect x="58" y="96" width="28" height="18" fill="#d9c2a3" />
          </g>
        )}
        {kind === "coastal" && (
          <g>
            <rect x="28" y="42" width="66" height="40" fill="#9eb7c9" />
            <circle cx="78" cy="56" r="7" fill="#f4e2b8" />
            <path d="M28 78 C42 70, 54 82, 68 74 C80 68, 88 76, 94 72 L94 126 L28 126 Z" fill="#6f8ea3" />
            <path d="M28 96 L48 84 L62 98 L78 80 L94 94 L94 126 L28 126 Z" fill="#5c6d62" />
            <path d="M28 112 C48 106, 70 116, 94 108 L94 126 L28 126 Z" fill="#d9c7a4" />
          </g>
        )}
        {kind === "starry" && (
          <g>
            <rect x="28" y="42" width="66" height="84" fill="#1c2744" />
            <circle cx="72" cy="60" r="8" fill="#f0e2b8" />
            {[
              [38, 52], [48, 70], [58, 48], [84, 78], [42, 96], [66, 88], [80, 104], [52, 110],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="#f7f1e6" />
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
      <path d="M30 44 L52 44 L34 78 Z" fill="#ffffff" opacity="0.18" />
      <rect x="28" y="42" width="66" height="84" fill="none" stroke="#ffffff" strokeOpacity="0.22" />
    </g>
  );
}

export function PlantArt({ kind }: { kind: string }) {
  const plant = kind === "olive" ? "monstera" : kind === "fern" ? "pothos" : kind === "snake" ? "succulent" : kind;
  if (plant === "none") return null;
  if (plant === "monstera") {
    return (
      <g>
        <ellipse cx="34" cy="556" rx="20" ry="5" fill="rgba(40,28,18,0.22)" />
        <path d="M20 550 L25 518 L45 518 L50 550 Z" fill="#b56845" />
        <path d="M22 522 L48 522 L46 518 L24 518 Z" fill="#8c4a32" />
        <ellipse cx="35" cy="518" rx="12" ry="3.5" fill="#6d3a28" />
        <path d="M35 516 C18 492, 14 462, 32 448 C52 462, 54 492, 35 516" fill="#2f5a38" />
        <path d="M35 516 C22 498, 20 474, 34 462" stroke="#d7e6c8" strokeWidth="1.1" fill="none" />
        <path d="M36 492 C44 484, 48 470, 40 462" stroke="#d7e6c8" strokeWidth="1.1" fill="none" />
        <ellipse cx="18" cy="492" rx="12" ry="18" fill="#3f6b45" transform="rotate(-28 18 492)" />
        <path d="M16 486 C12 480, 14 474, 20 476" stroke="#d7e6c8" strokeWidth="1" fill="none" />
        <ellipse cx="54" cy="488" rx="12" ry="18" fill="#355e3c" transform="rotate(26 54 488)" />
        <path d="M52 482 C58 476, 56 470, 50 472" stroke="#cfe0bc" strokeWidth="1" fill="none" />
        <ellipse cx="28" cy="468" rx="9" ry="14" fill="#4f7d52" transform="rotate(-12 28 468)" />
        <ellipse cx="44" cy="466" rx="9" ry="14" fill="#3a6840" transform="rotate(14 44 466)" />
      </g>
    );
  }
  if (plant === "pothos") {
    return (
      <g>
        <ellipse cx="36" cy="556" rx="16" ry="4.5" fill="rgba(40,28,18,0.2)" />
        <path d="M24 550 L28 526 L44 526 L48 550 Z" fill="#c4a574" />
        <ellipse cx="36" cy="526" rx="11" ry="3" fill="#8d7048" />
        <path d="M36 524 C18 508, 12 486, 28 472" stroke="#3f6b45" strokeWidth="2.2" fill="none" />
        <path d="M36 524 C56 506, 62 484, 46 468" stroke="#2f5a38" strokeWidth="2.2" fill="none" />
        <ellipse cx="22" cy="486" rx="9" ry="5" fill="#6d9464" transform="rotate(-34 22 486)" />
        <ellipse cx="52" cy="482" rx="9" ry="5" fill="#5d8658" transform="rotate(32 52 482)" />
        <path d="M30 472 C18 448, 36 430, 28 412" stroke="#4f7d52" strokeWidth="1.8" fill="none" />
        <path d="M46 468 C60 444, 42 428, 50 408" stroke="#3f6b45" strokeWidth="1.8" fill="none" />
        <ellipse cx="24" cy="444" rx="8" ry="4.5" fill="#7aa36e" transform="rotate(-22 24 444)" />
        <ellipse cx="34" cy="422" rx="7" ry="4" fill="#5d8658" transform="rotate(16 34 422)" />
        <ellipse cx="54" cy="438" rx="8" ry="4.5" fill="#6d9464" transform="rotate(24 54 438)" />
        <ellipse cx="46" cy="416" rx="7" ry="4" fill="#4f7d52" transform="rotate(-18 46 416)" />
        <path d="M28 412 C22 392, 34 378, 30 362" stroke="#4f7d52" strokeWidth="1.5" fill="none" />
        <ellipse cx="26" cy="378" rx="6.5" ry="3.6" fill="#7aa36e" transform="rotate(-16 26 378)" />
        <ellipse cx="34" cy="364" rx="6" ry="3.4" fill="#5d8658" transform="rotate(18 34 364)" />
      </g>
    );
  }
  if (plant === "succulent") {
    return (
      <g>
        <ellipse cx="32" cy="556" rx="14" ry="4" fill="rgba(40,28,18,0.2)" />
        <path d="M20 550 L24 530 L40 530 L44 550 Z" fill="#c46a45" />
        <ellipse cx="32" cy="530" rx="11" ry="3.2" fill="#8c4a32" />
        <ellipse cx="32" cy="520" rx="5.5" ry="9" fill="#7d9a72" />
        <ellipse cx="24" cy="522" rx="4.5" ry="8" fill="#6d8a64" transform="rotate(-26 24 522)" />
        <ellipse cx="40" cy="522" rx="4.5" ry="8" fill="#8aaa78" transform="rotate(26 40 522)" />
        <ellipse cx="32" cy="512" rx="4" ry="7" fill="#9bb888" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx="34" cy="556" rx="13" ry="4" fill="rgba(40,28,18,0.18)" />
      <path d="M24 550 C24 532, 44 532, 44 550 Z" fill="#d7cfc2" />
      <rect x="26" y="526" width="16" height="8" rx="2" fill="#cfc6b8" />
      <path d="M34 526 C30 496, 24 478, 22 458" stroke="#a89070" strokeWidth="1.5" fill="none" />
      <path d="M34 526 C40 498, 48 480, 52 460" stroke="#8d7358" strokeWidth="1.5" fill="none" />
      <path d="M34 526 C34 500, 36 482, 35 464" stroke="#b79b72" strokeWidth="1.3" fill="none" />
      <ellipse cx="22" cy="456" rx="4.5" ry="8" fill="#c4a882" />
      <ellipse cx="52" cy="458" rx="4.5" ry="8" fill="#b79b72" />
      <circle cx="35" cy="460" r="3.4" fill="#d9c2a3" />
    </g>
  );
}

export function LampArt({ uid, kind, lighting }: { uid: string; kind: string; lighting: string }) {
  const mode = lightingMode(lighting);
  const glow = mode === "night" ? 1 : mode === "golden" ? 0.55 : 0.28;
  if (kind === "none") return null;
  if (kind === "brass") {
    return (
      <g>
        <circle cx="292" cy="468" r={mode === "night" ? 62 : 38} fill={`url(#${uid}-lamp-glow)`} opacity={glow} />
        <ellipse cx="348" cy="548" rx="14" ry="3.5" fill="rgba(40,28,18,0.22)" />
        <rect x="343" y="498" width="8" height="48" rx="2" fill="#8d6a32" />
        <rect x="344" y="498" width="3" height="48" fill="#e0c27a" opacity="0.45" />
        <path d="M347 500 C347 466, 316 450, 298 470" stroke="#c4a15a" strokeWidth="5" fill="none" />
        <path d="M347 500 C347 468, 318 454, 300 472" stroke="#f0d7a0" strokeWidth="1.4" fill="none" />
        <path d="M282 466 L308 466 L316 486 L274 486 Z" fill="#d4b06a" />
        <path d="M286 468 L304 468 L308 478 L282 478 Z" fill="#f0d7a0" opacity="0.45" />
        <ellipse cx="295" cy="486" rx="18" ry="3.5" fill="#f6e2b0" />
      </g>
    );
  }
  if (kind === "fairy") {
    return (
      <g>
        <path d="M24 166 C80 190, 140 152, 200 176 C260 200, 320 156, 368 178" stroke="#b08958" strokeWidth="1.4" fill="none" />
        {[40, 78, 116, 154, 192, 230, 268, 306, 344].map((x, index) => {
          const y = 176 + (index % 2 === 0 ? 7 : -5);
          return (
            <g key={x} className="fairy-bulb" style={{ animationDelay: `${index * 0.18}s` }}>
              <circle cx={x} cy={y} r={mode === "night" ? 14 : 9} fill={`url(#${uid}-lamp-glow)`} opacity={mode === "night" ? 0.95 : 0.55} />
              <circle cx={x} cy={y} r="2.4" fill="#ffe7b0" />
              <circle cx={x} cy={y} r="1.1" fill="#fff8e4" />
            </g>
          );
        })}
      </g>
    );
  }
  if (kind === "paper") {
    return (
      <g>
        <circle cx="332" cy="486" r={mode === "night" ? 40 : 24} fill={`url(#${uid}-lamp-glow)`} opacity={glow} />
        <ellipse cx="332" cy="548" rx="11" ry="3" fill="rgba(40,28,18,0.18)" />
        <rect x="329" y="508" width="6" height="38" fill="#c4a574" />
        <ellipse cx="332" cy="492" rx="15" ry="19" fill="#f3e6c8" stroke="#c4a574" />
        <path d="M320 492 H344" stroke="#e0d0b0" />
        <ellipse cx="332" cy="478" rx="8" ry="4" fill="#fff6de" opacity="0.5" />
      </g>
    );
  }
  return (
    <g>
      <circle cx="332" cy="478" r={mode === "night" ? 48 : 30} fill={`url(#${uid}-lamp-glow)`} opacity={glow} />
      <ellipse cx="332" cy="548" rx="13" ry="3.2" fill="rgba(40,28,18,0.18)" />
      <path d="M320 546 L325 510 L339 510 L344 546 Z" fill="#d9c2a3" />
      <rect x="323" y="506" width="18" height="6" rx="2" fill="#c4a484" />
      <path d="M316 506 L323 482 L341 482 L348 506 Z" fill="#f3e6c8" stroke="#c4a574" />
      <ellipse cx="332" cy="490" rx="8" ry="3" fill="#fff6de" opacity="0.45" />
    </g>
  );
}

const TRINKET_X = [52, 92, 132, 172, 212, 252, 292, 332];

const SHELF_TRINKETS = new Set([
  "mug", "candle", "globe", "snowglobe", "bookends", "stack", "garland",
  "glow-snowglobe", "hearth-wreath", "cocoa-mug", "velvet-pumpkins", "black-tapers",
  "raven-bookends", "cobweb-lantern", "cider-mug", "knit-throw", "acorn-lamp",
  "pastel-vase", "botanical-press",
]);
const HANGING_TRINKETS = new Set(["garland", "pine-garland", "twinkle-lights", "maple-garland", "blossom-branch"]);

export function TrinketArt({ uid, ids, lighting }: { uid: string; ids: string[]; lighting: string }) {
  const shelfIds = ids.filter((id) => SHELF_TRINKETS.has(id) && !HANGING_TRINKETS.has(id));
  const floorIds = ids.filter((id) => !SHELF_TRINKETS.has(id) && !HANGING_TRINKETS.has(id) && id !== "harvest-moon" && id !== "garden-window");
  return (
    <g>
      {ids.includes("garland") && <Garland />}
      {ids.includes("pine-garland") && <PineGarland />}
      {ids.includes("maple-garland") && <MapleGarland />}
      {ids.includes("twinkle-lights") && <TwinkleLights lighting={lighting} />}
      {ids.includes("blossom-branch") && <BlossomBranch />}
      {ids.includes("harvest-moon") && <HarvestMoon lighting={lighting} />}
      {ids.includes("garden-window") && <GardenWindowGlow lighting={lighting} />}
      {shelfIds.slice(0, 6).map((id, index) => (
        <g key={`shelf-${id}-${index}`} transform={`translate(${232 + index * 36} 286) scale(1.45) translate(${-(232 + index * 36)} -286)`}>
          {trinketShape(uid, id, 232 + index * 36, 286, lighting)}
        </g>
      ))}
      {floorIds.slice(0, 8).map((id, index) => {
        const x = TRINKET_X[index] ?? 52 + index * 36;
        return <g key={`${id}-${index}`}>{trinketShape(uid, id, x, 612, lighting)}</g>;
      })}
    </g>
  );
}

function PineGarland() {
  return (
    <g>
      <path d="M24 186 C88 220, 148 172, 214 206 C276 236, 326 180, 368 208" stroke="#1f4a32" strokeWidth="7" fill="none" />
      <path d="M24 186 C88 220, 148 172, 214 206 C276 236, 326 180, 368 208" stroke="#3f7a4c" strokeWidth="2.4" fill="none" />
      {[40, 72, 108, 144, 180, 216, 252, 288, 324, 352].map((x, index) => (
        <g key={x}>
          <path d={`M${x} ${196 + (index % 2) * 10} l-7 12 l7 -3 l7 3 z`} fill={index % 2 ? "#2f6a40" : "#1f4a32"} />
          {index % 2 === 0 && <circle cx={x + 2} cy={210 + (index % 2) * 6} r="2.4" fill="#c4453c" />}
          {index % 3 === 0 && <circle cx={x - 3} cy={204} r="1.6" fill="#e0c27a" />}
        </g>
      ))}
    </g>
  );
}

function MapleGarland() {
  return (
    <g>
      <path d="M26 190 C92 218, 154 178, 216 208 C278 234, 328 184, 366 206" stroke="#8c4a22" strokeWidth="3" fill="none" />
      {[46, 82, 118, 154, 190, 226, 262, 298, 334].map((x, index) => (
        <path key={x} d={`M${x} ${198 + (index % 2) * 8} l6 -8 l4 6 l8 -2 l-4 8 l6 4 l-8 2 l-2 8 l-6 -6 l-8 2 l4 -8 z`} fill={index % 2 ? "#d4843a" : "#c45c28"} />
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
        </g>
      ))}
    </g>
  );
}

function BlossomBranch() {
  return (
    <g>
      <path d="M42 214 C90 168, 150 176, 198 150" stroke="#6d4c3d" strokeWidth="2.4" fill="none" />
      <path d="M118 176 C140 160, 168 168, 186 154" stroke="#6d4c3d" strokeWidth="1.6" fill="none" />
      {[70, 92, 114, 136, 158, 176].map((x, index) => (
        <g key={x}>
          <circle cx={x} cy={188 - index * 5} r="5.5" fill="#f4c6d4" />
          <circle cx={x + 3} cy={186 - index * 5} r="3.2" fill="#f7dce4" />
          <circle cx={x} cy={188 - index * 5} r="1.3" fill="#e0b15a" />
        </g>
      ))}
    </g>
  );
}

function HarvestMoon({ lighting }: { lighting: string }) {
  const night = lightingMode(lighting) === "night";
  return (
    <g>
      <circle cx="318" cy="78" r={night ? 28 : 22} fill="#f0c27a" opacity={night ? 0.95 : 0.8} />
      <circle cx="326" cy="72" r="16" fill="#f7e2b0" opacity="0.55" />
      <circle cx="318" cy="78" r="34" fill="#f0c27a" opacity={night ? 0.18 : 0.1} />
    </g>
  );
}

function GardenWindowGlow({ lighting }: { lighting: string }) {
  const night = lightingMode(lighting) === "night";
  return (
    <g opacity={night ? 0.55 : 0.85}>
      <rect x="248" y="36" width="86" height="70" rx="4" fill="#d7efc8" opacity="0.35" />
      <circle cx="292" cy="58" r="10" fill="#ffe7a3" opacity="0.7" />
      <path d="M256 92 C270 70, 286 78, 300 64 C314 78, 326 70, 328 92" fill="#7d9a62" />
    </g>
  );
}

function Garland() {
  return (
    <g>
      <path d="M28 188 C90 214, 150 176, 210 204 C270 230, 320 184, 366 206" stroke="#2f5a38" strokeWidth="5" fill="none" />
      <path d="M28 188 C90 214, 150 176, 210 204 C270 230, 320 184, 366 206" stroke="#4f7d52" strokeWidth="2" fill="none" />
      {[48, 86, 124, 162, 200, 238, 276, 314, 348].map((x, index) => (
        <g key={x}>
          <ellipse cx={x} cy={198 + (index % 2) * 8} rx="7" ry="3.5" fill={index % 2 ? "#3f6b45" : "#2f5a38"} transform={`rotate(${index % 2 ? 24 : -20} ${x} ${198 + (index % 2) * 8})`} />
          {index % 3 === 0 && <circle cx={x + 4} cy={204 + (index % 2) * 6} r="2.2" fill="#8c2f3a" />}
        </g>
      ))}
    </g>
  );
}

export function CandleArt({ uid, x, y, lighting }: { uid: string; x: number; y: number; lighting: string }) {
  const mode = lightingMode(lighting);
  return (
    <g>
      <circle cx={x + 8} cy={y - 18} r={mode === "night" ? 28 : 16} fill={`url(#${uid}-candle-glow)`} opacity={mode === "night" ? 0.9 : 0.45} />
      <rect x={x + 2} y={y - 16} width="13" height="16" rx="2" fill="#d7e4ea" opacity="0.55" stroke="#b7c6ce" />
      <rect x={x + 4} y={y - 12} width="9" height="11" rx="1" fill="#f3e6c8" />
      <path className="candle-flame" d={`M${x + 8.5} ${y - 16} q2.4 -6 0 -10 q-2.4 4 0 10`} fill="#e7a23a" />
      <ellipse cx={x + 8.5} cy={y - 20} rx="1.4" ry="2.4" fill="#fff4cc" />
    </g>
  );
}

export function MugArt({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path className="steam" d={`M${x + 8} ${y - 20} q2 -7 0 -12`} stroke="#efe8dc" strokeWidth="1.3" fill="none" />
      <path className="steam" d={`M${x + 13} ${y - 20} q2 -8 0 -13`} stroke="#efe8dc" strokeWidth="1.3" fill="none" style={{ animationDelay: "0.6s" }} />
      <ellipse cx={x + 11} cy={y - 1} rx="10" ry="2.4" fill="rgba(40,28,18,0.2)" />
      <path d={`M${x + 3} ${y - 16} h16 v12 q0 5 -8 5 q-8 0 -8 -5 z`} fill="#f4efe6" stroke="#c4b6a4" />
      <ellipse cx={x + 11} cy={y - 16} rx="8" ry="2.4" fill="#6d4c32" />
      <path d={`M${x + 19} ${y - 12} q7 2 0 9`} stroke="#c4b6a4" strokeWidth="1.8" fill="none" />
      <path d={`M${x + 5} ${y - 14} h4`} stroke="#ffffff" strokeOpacity="0.45" />
    </g>
  );
}

function trinketShape(uid: string, id: string, x: number, y: number, lighting: string) {
  if (id === "stack" || id === "first-spine") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y} rx="13" ry="2.5" fill="rgba(40,28,18,0.2)" />
        <rect x={x} y={y - 8} width="24" height="7" rx="1" fill="#8c4a32" />
        <rect x={x + 1} y={y - 15} width="22" height="7" rx="1" fill="#2f4a45" />
        <rect x={x + 2} y={y - 22} width="20" height="7" rx="1" fill="#c4a574" />
        <rect x={x + 20} y={y - 22} width="2" height="7" fill="#f3ead8" />
        <path d={`M${x + 16} ${y - 22} v-8`} stroke="#8c4a32" strokeWidth="1.4" />
      </g>
    );
  }
  if (id === "mug") return <MugArt x={x} y={y} />;
  if (id === "hourglass" || id === "clock") {
    return (
      <g>
        <rect x={x + 6} y={y - 24} width="12" height="2" fill="#b08948" />
        <path d={`M${x + 7} ${y - 22} L${x + 17} ${y - 22} L${x + 12} ${y - 13} Z`} fill="#f0e2c4" stroke="#b08948" />
        <path d={`M${x + 7} ${y - 4} L${x + 17} ${y - 4} L${x + 12} ${y - 13} Z`} fill="#e7d3a4" stroke="#b08948" />
        <rect x={x + 6} y={y - 4} width="12" height="2" fill="#b08948" />
      </g>
    );
  }
  if (id === "bookends") {
    return (
      <g>
        <path d={`M${x + 2} ${y} v-18 h5 v18`} fill="#8d6a32" />
        <path d={`M${x + 3} ${y - 18} h3 v18`} fill="#e0c27a" opacity="0.4" />
        <path d={`M${x + 18} ${y} v-18 h5 v18`} fill="#8d6a32" />
        <rect x={x + 7} y={y - 16} width="11" height="16" fill="#6d4c3d" />
      </g>
    );
  }
  if (id === "globe") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y} rx="11" ry="2.4" fill="rgba(40,28,18,0.2)" />
        <circle cx={x + 12} cy={y - 16} r="12" fill="#d5e4ee" stroke="#9eb7c9" />
        <path d={`M${x + 4} ${y - 16} q8 -8 16 0`} stroke="#7d9a72" fill="none" />
        <path d={`M${x + 6} ${y - 12} q6 6 12 0`} stroke="#6f8ea3" fill="none" />
        <circle cx={x + 8} cy={y - 20} r="2.4" fill="#fff" opacity="0.75" />
        <rect x={x + 5} y={y - 5} width="14" height="4" rx="1" fill="#8d6a32" />
      </g>
    );
  }
  if (id === "snowglobe") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y} rx="11" ry="2.4" fill="rgba(40,28,18,0.2)" />
        <circle cx={x + 12} cy={y - 16} r="12" fill="#e7f0f6" stroke="#c5d4de" />
        <path d={`M${x + 6} ${y - 10} h12 l-2 -8 h-8 z`} fill="#8c4a32" />
        <circle cx={x + 9} cy={y - 20} r="1.1" fill="#fff" />
        <circle cx={x + 14} cy={y - 18} r="0.9" fill="#fff" />
        <circle cx={x + 12} cy={y - 22} r="0.8" fill="#fff" />
        <circle cx={x + 8} cy={y - 20} r="2" fill="#fff" opacity="0.55" />
        <rect x={x + 5} y={y - 5} width="14" height="4" rx="1" fill="#6d4c3d" />
      </g>
    );
  }
  if (id === "vinyl") {
    return (
      <g>
        <rect x={x + 2} y={y - 22} width="18" height="20" rx="1" fill="#2a3036" />
        <circle cx={x + 11} cy={y - 12} r="6" fill="#1f1a17" />
        <circle cx={x + 11} cy={y - 12} r="1.6" fill="#c4a574" />
      </g>
    );
  }
  if (id === "candle") return <CandleArt uid={uid} x={x} y={y} lighting={lighting} />;
  if (id === "cat") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y - 8} rx="10" ry="6.5" fill="#c4a484" />
        <circle cx={x + 12} cy={y - 17} r="6.5" fill="#c4a484" />
        <path d={`M${x + 6} ${y - 21} l2.4 -6 l3.4 4.4`} fill="#c4a484" />
        <path d={`M${x + 18} ${y - 21} l-2.4 -6 l-3.4 4.4`} fill="#c4a484" />
        <circle cx={x + 10} cy={y - 17} r="0.9" fill="#1f1a17" />
        <circle cx={x + 14} cy={y - 17} r="0.9" fill="#1f1a17" />
      </g>
    );
  }
  if (id === "vase") {
    return <path d={`M${x + 6} ${y} C${x + 4} ${y - 18}, ${x + 20} ${y - 18}, ${x + 18} ${y} Z`} fill="#d7cfc2" stroke="#b7ad9f" />;
  }
  if (id === "bust") {
    return (
      <g>
        <ellipse cx={x + 11} cy={y - 16} rx="6.5" ry="7.5" fill="#efe6d6" />
        <path d={`M${x + 4} ${y} C${x + 6} ${y - 11}, ${x + 16} ${y - 11}, ${x + 18} ${y}`} fill="#e4d8c4" />
      </g>
    );
  }
  if (id === "bowl" || id === "five-star" || id === "summer") {
    return <ellipse cx={x + 12} cy={y - 4} rx="11" ry="4.5" fill="#d9c2a3" stroke="#b79b72" />;
  }
  if (id === "five-read") {
    return <path d={`M${x + 8} ${y} v-16 h6 v16`} fill="#8c4a32" />;
  }
  if (id === "winter" || id === "spring" || id === "autumn" || id === "ten-read") {
    return <circle cx={x + 11} cy={y - 8} r="6" fill={id === "winter" ? "#dfe7ea" : id === "spring" ? "#e7b7c2" : "#c4a574"} />;
  }
  if (id === "watcher" || id === "importer") {
    return <rect x={x + 4} y={y - 14} width="16" height="12" rx="1" fill="#efe6d6" stroke="#c4b6a4" />;
  }
  if (id === "glow-snowglobe") {
    const night = lightingMode(lighting) === "night";
    return (
      <g>
        <circle cx={x + 14} cy={y - 18} r={night ? 22 : 18} fill="#d7eef8" opacity={night ? 0.5 : 0.32} />
        <ellipse cx={x + 14} cy={y} rx="13" ry="2.6" fill="rgba(40,28,18,0.2)" />
        <circle cx={x + 14} cy={y - 18} r="15" fill="#f4fbfe" stroke="#8fb4c6" strokeWidth="1.4" />
        <circle cx={x + 14} cy={y - 18} r="12.5" fill="#e7f4fb" />
        <path d={`M${x + 7} ${y - 12} h14 l-2.5 -9 h-9 z`} fill="#8c4a32" />
        <rect x={x + 11} y={y - 18} width="7" height="6" fill="#f3e6c8" />
        <rect x={x + 13.5} y={y - 16} width="2" height="4" fill="#6d4c3d" />
        <circle cx={x + 10} cy={y - 24} r="1.3" fill="#fff" />
        <circle cx={x + 16} cy={y - 22} r="1.1" fill="#fff" />
        <circle cx={x + 13} cy={y - 26} r="1" fill="#fff" />
        <circle cx={x + 18} cy={y - 25} r="0.8" fill="#fff" />
        <ellipse cx={x + 9} cy={y - 24} rx="3.2" ry="2.2" fill="#fff" opacity="0.7" />
        <rect x={x + 6} y={y - 5} width="16" height="5" rx="1.2" fill="#6d4c3d" />
        <rect x={x + 8} y={y - 6.5} width="12" height="2" rx="1" fill="#8d6a32" />
      </g>
    );
  }
  if (id === "hearth-wreath") {
    return (
      <g>
        <circle cx={x + 12} cy={y - 14} r="11" fill="none" stroke="#2f5a38" strokeWidth="4" />
        <circle cx={x + 12} cy={y - 14} r="11" fill="none" stroke="#4f7d52" strokeWidth="1.4" />
        <circle cx={x + 12} cy={y - 22} r="2" fill="#c4453c" />
        <circle cx={x + 18} cy={y - 12} r="1.6" fill="#e0c27a" />
        <path className="candle-flame" d={`M${x + 12} ${y - 8} q2 -5 0 -8 q-2 3 0 8`} fill="#e7a23a" />
      </g>
    );
  }
  if (id === "cocoa-mug") {
    return (
      <g>
        <path className="steam" d={`M${x + 8} ${y - 20} q2 -7 0 -12`} stroke="#efe8dc" strokeWidth="1.3" fill="none" />
        <path className="steam" d={`M${x + 13} ${y - 20} q2 -8 0 -13`} stroke="#efe8dc" strokeWidth="1.3" fill="none" />
        <path d={`M${x + 3} ${y - 16} h16 v12 q0 5 -8 5 q-8 0 -8 -5 z`} fill="#6d3b2a" stroke="#4a281c" />
        <ellipse cx={x + 11} cy={y - 16} rx="8" ry="2.4" fill="#3b2218" />
        <path d={`M${x + 19} ${y - 12} q7 2 0 9`} stroke="#4a281c" strokeWidth="1.8" fill="none" />
        <circle cx={x + 9} cy={y - 12} r="1.4" fill="#f4efe6" />
        <circle cx={x + 13} cy={y - 11} r="1.1" fill="#f4efe6" />
      </g>
    );
  }
  if (id === "velvet-pumpkins") {
    return (
      <g>
        <ellipse cx={x + 8} cy={y - 7} rx="7" ry="6" fill="#c46a32" />
        <ellipse cx={x + 16} cy={y - 6} rx="6" ry="5.2" fill="#a34e28" />
        <path d={`M${x + 8} ${y - 13} v-3`} stroke="#3f6b45" strokeWidth="1.4" />
        <path d={`M${x + 16} ${y - 11} v-3`} stroke="#3f6b45" strokeWidth="1.4" />
      </g>
    );
  }
  if (id === "black-tapers") {
    const night = lightingMode(lighting) === "night";
    return (
      <g>
        <circle cx={x + 8} cy={y - 26} r={night ? 10 : 6} fill="#ffe7b0" opacity={night ? 0.45 : 0.25} />
        <rect x={x + 6} y={y - 22} width="4" height="22" fill="#1f1a17" />
        <rect x={x + 14} y={y - 18} width="4" height="18" fill="#2a2420" />
        <path className="candle-flame" d={`M${x + 8} ${y - 22} q1.6 -5 0 -8 q-1.6 3 0 8`} fill="#e7a23a" />
        <path className="candle-flame" d={`M${x + 16} ${y - 18} q1.6 -5 0 -8 q-1.6 3 0 8`} fill="#e7a23a" />
      </g>
    );
  }
  if (id === "raven-bookends") {
    return (
      <g>
        <path d={`M${x + 4} ${y} v-16 q4 -8 10 -4 q-2 6 -6 8 v12`} fill="#1f1a17" />
        <circle cx={x + 10} cy={y - 16} r="1" fill="#e0c27a" />
        <path d={`M${x + 20} ${y} v-16 q-4 -8 -10 -4 q2 6 6 8 v12`} fill="#2a2420" />
        <rect x={x + 10} y={y - 14} width="8" height="14" fill="#6d4c3d" />
      </g>
    );
  }
  if (id === "cobweb-lantern") {
    const night = lightingMode(lighting) === "night";
    return (
      <g>
        <circle cx={x + 12} cy={y - 14} r={night ? 14 : 9} fill="#ffe7b0" opacity={night ? 0.4 : 0.22} />
        <path d={`M${x + 12} ${y - 26} v4`} stroke="#6d5334" />
        <rect x={x + 6} y={y - 22} width="12" height="16" rx="2" fill="#3b2a24" stroke="#c4a574" />
        <rect x={x + 8} y={y - 19} width="8" height="10" fill="#f0c27a" opacity="0.8" />
        <path d={`M${x + 4} ${y - 24} q8 4 16 0`} stroke="#d9d3c8" strokeWidth="0.7" fill="none" />
        <path d={`M${x + 5} ${y - 20} q7 6 14 1`} stroke="#d9d3c8" strokeWidth="0.6" fill="none" />
      </g>
    );
  }
  if (id === "cider-mug") {
    return (
      <g>
        <path className="steam" d={`M${x + 9} ${y - 20} q2 -7 0 -12`} stroke="#efe8dc" strokeWidth="1.3" fill="none" />
        <path d={`M${x + 3} ${y - 16} h16 v12 q0 5 -8 5 q-8 0 -8 -5 z`} fill="#c46a32" stroke="#8c4a22" />
        <ellipse cx={x + 11} cy={y - 16} rx="8" ry="2.4" fill="#8c4a22" />
        <path d={`M${x + 19} ${y - 12} q7 2 0 9`} stroke="#8c4a22" strokeWidth="1.8" fill="none" />
      </g>
    );
  }
  if (id === "knit-throw") {
    return (
      <g>
        <path d={`M${x + 2} ${y - 4} q10 -10 22 -2 q-4 8 -12 8 q-8 0 -10 -6`} fill="#c4a574" />
        <path d={`M${x + 4} ${y - 6} h16`} stroke="#8c4a32" strokeWidth="1" />
        <path d={`M${x + 6} ${y - 3} h14`} stroke="#8c4a32" strokeWidth="1" />
      </g>
    );
  }
  if (id === "acorn-lamp") {
    const night = lightingMode(lighting) === "night";
    return (
      <g>
        <circle cx={x + 12} cy={y - 16} r={night ? 14 : 9} fill="#ffe7b0" opacity={night ? 0.45 : 0.25} />
        <ellipse cx={x + 12} cy={y - 16} rx="8" ry="7" fill="#e0b15a" />
        <path d={`M${x + 6} ${y - 20} h12`} stroke="#8c4a22" />
        <rect x={x + 10} y={y - 8} width="4" height="8" fill="#6d4c3d" />
      </g>
    );
  }
  if (id === "pastel-vase") {
    return (
      <g>
        <path d={`M${x + 6} ${y} C${x + 4} ${y - 16}, ${x + 20} ${y - 16}, ${x + 18} ${y} Z`} fill="#f4c6d4" stroke="#d9a3b4" />
        <ellipse cx={x + 12} cy={y - 16} rx="6" ry="2" fill="#f7dce4" />
      </g>
    );
  }
  if (id === "botanical-press") {
    return (
      <g>
        <rect x={x + 3} y={y - 22} width="18" height="22" rx="1" fill="#efe6d6" stroke="#8d7048" />
        <path d={`M${x + 12} ${y - 18} v14`} stroke="#3f6b45" />
        <ellipse cx={x + 9} cy={y - 12} rx="3" ry="5" fill="#7d9a62" />
        <ellipse cx={x + 15} cy={y - 10} rx="3" ry="5" fill="#4f7d52" />
      </g>
    );
  }
  return <circle cx={x + 10} cy={y - 8} r="5" fill="#d9c2a3" />;
}

export function ShelfCase({ uid, shelf }: { uid: string; shelf: { color: string; edge: string; grain: string; recess: string } }) {
  return (
    <g>
      <rect x="16" y="168" width="358" height="372" rx="6" fill={shelf.edge} />
      <rect x="22" y="174" width="346" height="360" fill={`url(#${uid}-recess)`} />
      <rect x="22" y="174" width="346" height="360" fill="#1a120e" opacity="0.18" />
      <rect x="22" y="174" width="346" height="360" filter={`url(#${uid}-wood)`} opacity="0.28" />
      {Array.from({ length: 18 }).map((_, index) => (
        <path key={index} d={`M${28 + index * 18} 178 C${34 + index * 18} 260, ${24 + index * 18} 340, ${32 + index * 18} 520`} stroke={shelf.grain} strokeOpacity="0.18" fill="none" />
      ))}
      <rect x="16" y="168" width="10" height="372" fill={`url(#${uid}-shelf-face)`} />
      <rect x="364" y="168" width="10" height="372" fill={`url(#${uid}-shelf-face)`} />
      <rect x="16" y="168" width="358" height="12" fill={`url(#${uid}-shelf-face)`} />
      <rect x="16" y="168" width="358" height="372" filter={`url(#${uid}-wood)`} opacity="0.22" />
      <rect x="26" y="180" width="8" height="348" fill="#000" opacity="0.12" />
      <rect x="356" y="180" width="8" height="348" fill="#000" opacity="0.16" />
    </g>
  );
}

export function ShelfBoard({ uid, y, shelf }: { uid: string; y: number; shelf: { color: string; edge: string; grain: string } }) {
  return (
    <g>
      <rect x="26" y={y - 18} width="338" height="18" fill="#000" opacity="0.16" />
      <rect x="22" y={y + 10} width="346" height="8" fill="rgba(20,12,8,0.28)" filter={`url(#${uid}-soft)`} />
      <rect x="20" y={y} width="350" height="12" rx="1.5" fill={`url(#${uid}-shelf-face)`} stroke={shelf.edge} />
      <rect x="20" y={y} width="350" height="12" filter={`url(#${uid}-wood)`} opacity="0.42" />
      <path d={`M26 ${y + 2.5} H362`} stroke="rgba(255,255,255,0.34)" strokeWidth="1.2" />
      <path d={`M28 ${y + 5} H180`} stroke={shelf.grain} strokeOpacity="0.45" strokeWidth="1" />
      <path d={`M190 ${y + 7} H300`} stroke={shelf.grain} strokeOpacity="0.35" strokeWidth="1" />
      <path d={`M70 ${y + 9} H250`} stroke="rgba(40,24,12,0.22)" strokeWidth="1" />
      <path d={`M260 ${y + 4} H350`} stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      <rect x="20" y={y + 11} width="350" height="3" fill={shelf.edge} opacity="0.7" />
    </g>
  );
}

export function LightingWash({ uid, lighting }: { uid: string; lighting: string }) {
  const mode = lightingMode(lighting);
  if (mode === "golden") {
    return (
      <g pointerEvents="none">
        <polygon points="124,24 286,24 390,210 390,420 40,180" fill={`url(#${uid}-sunbeam)`} />
        <rect width="390" height="640" fill="#e8a85c" opacity="0.12" />
      </g>
    );
  }
  if (mode === "night") {
    return <rect width="390" height="640" fill="#0b1020" opacity="0.42" pointerEvents="none" />;
  }
  return <rect width="390" height="640" fill="#fff8e6" opacity="0.05" pointerEvents="none" />;
}

export function DecorThumb({ kind, id }: { kind: "art" | "plant" | "lamp" | "window" | "trinket"; id: string }) {
  return (
    <svg viewBox="0 0 72 56" width="72" height="56" aria-hidden="true">
      <rect width="72" height="56" rx="8" fill="#f7f1e6" />
      {id === "none" && <text x="36" y="32" textAnchor="middle" fontSize="9" fill="#6f675e">None</text>}
      {kind === "window" && id !== "none" && <WindowThumb id={id} />}
      {kind === "art" && id !== "none" && <ArtThumb id={id} />}
      {kind === "plant" && id !== "none" && <PlantThumb id={id} />}
      {kind === "lamp" && id !== "none" && <LampThumb id={id} />}
      {kind === "trinket" && <TrinketThumb id={id} />}
    </svg>
  );
}

function WindowThumb({ id }: { id: string }) {
  const sky = id === "rainy-twilight" ? "#3c4a63" : id === "city-dusk" ? "#3a435c" : id === "morning-garden" ? "#d7e6f2" : "#e7a36a";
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

function ArtThumb({ id }: { id: string }) {
  const fill = id === "starry" ? "#1c2744" : id === "coastal" ? "#9eb7c9" : id === "abstract" ? "#efe6d6" : "#f4efe4";
  return (
    <g>
      <rect x="20" y="6" width="32" height="40" fill="#6d4c32" />
      <rect x="24" y="10" width="24" height="32" fill={fill} />
      {id === "botanical" && <ellipse cx="36" cy="26" rx="5" ry="10" fill="#7d9470" />}
      {id === "abstract" && <circle cx="40" cy="22" r="6" fill="#8c4a32" />}
      {id === "coastal" && <path d="M24 30 L34 22 L44 32 L48 26 L48 42 L24 42 Z" fill="#5c6d62" />}
      {id === "starry" && <circle cx="40" cy="18" r="3" fill="#f0e2b8" />}
      {id === "literary" && <text x="36" y="28" textAnchor="middle" fontSize="6" fill="#1f1a17" fontFamily="Georgia, serif">READ</text>}
    </g>
  );
}

function PlantThumb({ id }: { id: string }) {
  const leaf = id === "succulent" ? "#7d9a72" : id === "dried" ? "#c4a882" : "#4f7d52";
  return (
    <g>
      <path d="M28 46 L31 34 L41 34 L44 46 Z" fill="#b56845" />
      <ellipse cx="36" cy="26" rx="8" ry="10" fill={leaf} />
      {id === "pothos" && <path d="M36 34 C28 28, 26 20, 34 16" stroke="#3f6b45" fill="none" />}
      {id === "monstera" && <path d="M36 30 L32 22" stroke="#d7e6c8" />}
    </g>
  );
}

function LampThumb({ id }: { id: string }) {
  if (id === "fairy") {
    return (
      <g>
        <path d="M12 22 C24 30, 36 16, 48 24 C54 28, 58 22, 62 24" stroke="#c4a574" fill="none" />
        {[18, 30, 42, 54].map((x) => <circle key={x} cx={x} cy="24" r="2.4" fill="#e7a23a" />)}
      </g>
    );
  }
  if (id === "brass") {
    return (
      <g>
        <path d="M46 46 V28 C46 16, 30 14, 26 24" stroke="#b08948" strokeWidth="2.5" fill="none" />
        <path d="M18 24 H34 L38 32 H14 Z" fill="#d4b06a" />
      </g>
    );
  }
  return (
    <g>
      <rect x="32" y="30" width="8" height="16" rx="2" fill="#d9c2a3" />
      <path d="M24 30 L28 16 H44 L48 30 Z" fill="#f3e6c8" stroke="#c4a574" />
    </g>
  );
}

function TrinketThumb({ id }: { id: string }) {
  if (id === "stack" || id === "first-spine") return <g><rect x="24" y="34" width="24" height="6" fill="#8c4a32" /><rect x="26" y="28" width="20" height="6" fill="#2f4a45" /><rect x="28" y="22" width="16" height="6" fill="#c4a574" /></g>;
  if (id === "mug") return <g><rect x="26" y="22" width="16" height="18" rx="3" fill="#efe4d4" stroke="#8c4a32" strokeWidth="1.4" /><path d="M42 26 q6 2 0 8" stroke="#8c4a32" strokeWidth="1.4" fill="none" /></g>;
  if (id === "vase") return <path d="M28 42 C26 24, 46 24, 44 42 Z" fill="#cfc6b8" stroke="#8d8478" />;
  if (id === "bust") return <g><ellipse cx="36" cy="22" rx="8" ry="9" fill="#e4d8c4" stroke="#8d8478" /><path d="M24 42 C26 32, 46 32, 48 42" fill="#d9cbb3" stroke="#8d8478" /></g>;
  if (id === "hourglass" || id === "clock") return <g><path d="M28 16 H44 L36 28 L44 40 H28 L36 28 Z" fill="#f0e2c4" stroke="#b08948" /></g>;
  if (id === "bookends") return <g><rect x="24" y="20" width="4" height="22" fill="#b08948" /><rect x="44" y="20" width="4" height="22" fill="#b08948" /><rect x="29" y="24" width="14" height="18" fill="#6d4c3d" /></g>;
  if (id === "globe") return <g><circle cx="36" cy="26" r="12" fill="#d5e4ee" stroke="#9eb7c9" /><rect x="28" y="38" width="16" height="4" fill="#c4a574" /></g>;
  if (id === "snowglobe") return <g><circle cx="36" cy="26" r="12" fill="#e7f0f6" stroke="#c5d4de" /><rect x="28" y="38" width="16" height="4" fill="#6d4c3d" /><circle cx="36" cy="22" r="1.4" fill="#fff" /></g>;
  if (id === "garland") return <path d="M12 24 C24 36, 36 16, 48 28 C56 34, 60 24, 64 26" stroke="#2f5a38" strokeWidth="4" fill="none" />;
  if (id === "vinyl") return <g><rect x="24" y="12" width="24" height="28" fill="#2a3036" /><circle cx="36" cy="26" r="7" fill="#1f1a17" /><circle cx="36" cy="26" r="2" fill="#c4a574" /></g>;
  if (id === "candle") return <g><circle cx="36" cy="16" r="6" fill="#ffe7b0" /><rect x="31" y="22" width="10" height="18" fill="#f0e2c4" /></g>;
  if (id === "cat") return <g><ellipse cx="36" cy="34" rx="12" ry="8" fill="#c4a484" /><circle cx="36" cy="22" r="8" fill="#c4a484" /><path d="M29 16 l3 -7 l5 6" fill="#c4a484" /><path d="M43 16 l-3 -7 l-5 6" fill="#c4a484" /></g>;
  if (id === "pine-garland") return <path d="M10 24 C24 38, 40 14, 54 28 C62 34, 66 22, 64 26" stroke="#1f4a32" strokeWidth="5" fill="none" />;
  if (id === "glow-snowglobe") return <g><circle cx="36" cy="26" r="12" fill="#eaf6fb" stroke="#b7d0de" /><rect x="28" y="38" width="16" height="4" fill="#6d4c3d" /><circle cx="36" cy="22" r="6" fill="#d7eef8" opacity="0.7" /></g>;
  if (id === "hearth-wreath") return <g><circle cx="36" cy="28" r="12" fill="none" stroke="#2f5a38" strokeWidth="4" /><circle cx="36" cy="16" r="2.2" fill="#c4453c" /></g>;
  if (id === "cocoa-mug") return <g><rect x="26" y="22" width="16" height="18" rx="3" fill="#6d3b2a" /><path d="M42 26 q6 2 0 8" stroke="#4a281c" strokeWidth="1.4" fill="none" /><circle cx="32" cy="30" r="1.4" fill="#f4efe6" /></g>;
  if (id === "twinkle-lights") return <g><path d="M12 24 C28 36, 44 16, 60 26" stroke="#6d5334" fill="none" /><circle cx="22" cy="28" r="2.4" fill="#ffe7a3" /><circle cx="36" cy="22" r="2.4" fill="#ffd27a" /><circle cx="50" cy="28" r="2.4" fill="#ffe7a3" /></g>;
  if (id === "velvet-pumpkins") return <g><ellipse cx="30" cy="32" rx="9" ry="8" fill="#c46a32" /><ellipse cx="44" cy="34" rx="8" ry="7" fill="#a34e28" /></g>;
  if (id === "black-tapers") return <g><rect x="30" y="16" width="4" height="26" fill="#1f1a17" /><rect x="40" y="20" width="4" height="22" fill="#2a2420" /><circle cx="32" cy="14" r="3" fill="#e7a23a" /></g>;
  if (id === "raven-bookends") return <g><path d="M24 42 v-16 q6 -10 12 -4 q-2 8 -8 10 v10" fill="#1f1a17" /><path d="M50 42 v-16 q-6 -10 -12 -4 q2 8 8 10 v10" fill="#2a2420" /></g>;
  if (id === "harvest-moon") return <circle cx="36" cy="28" r="12" fill="#f0c27a" />;
  if (id === "cobweb-lantern") return <g><rect x="28" y="18" width="16" height="22" rx="2" fill="#3b2a24" stroke="#c4a574" /><rect x="31" y="22" width="10" height="12" fill="#f0c27a" /></g>;
  if (id === "maple-garland") return <path d="M12 26 C28 38, 44 16, 60 28" stroke="#c45c28" strokeWidth="4" fill="none" />;
  if (id === "cider-mug") return <g><rect x="26" y="22" width="16" height="18" rx="3" fill="#c46a32" /><path d="M42 26 q6 2 0 8" stroke="#8c4a22" strokeWidth="1.4" fill="none" /></g>;
  if (id === "knit-throw") return <path d="M18 34 q18 -16 36 -2 q-6 12 -18 12 q-12 0 -18 -10" fill="#c4a574" />;
  if (id === "acorn-lamp") return <g><ellipse cx="36" cy="26" rx="10" ry="9" fill="#e0b15a" /><rect x="33" y="35" width="6" height="8" fill="#6d4c3d" /></g>;
  if (id === "blossom-branch") return <g><path d="M16 40 C30 18, 48 22, 58 14" stroke="#6d4c3d" fill="none" /><circle cx="30" cy="26" r="5" fill="#f4c6d4" /><circle cx="42" cy="20" r="5" fill="#f7dce4" /></g>;
  if (id === "pastel-vase") return <path d="M28 42 C26 24, 46 24, 44 42 Z" fill="#f4c6d4" stroke="#d9a3b4" />;
  if (id === "garden-window") return <g><rect x="18" y="12" width="36" height="28" rx="3" fill="#d7efc8" /><circle cx="36" cy="22" r="6" fill="#ffe7a3" /></g>;
  if (id === "botanical-press") return <g><rect x="24" y="12" width="24" height="30" fill="#efe6d6" stroke="#8d7048" /><ellipse cx="32" cy="28" rx="4" ry="7" fill="#7d9a62" /></g>;
  return <circle cx="36" cy="28" r="10" fill="#d9c2a3" stroke="#8d8478" />;
}
