"use client";

type Ink = string;

function frame(x: number, y: number, w: number, h: number, ink: Ink) {
  return (
    <g>
      <rect x={x + 3} y={y + 4} width={w} height={h} rx="2" fill="rgba(40,28,18,0.16)" />
      <rect x={x} y={y} width={w} height={h} rx="2" fill="#6d4c32" />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill="#d7c09a" />
      <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} fill="#f7f1e6" stroke={ink} strokeOpacity="0.12" />
    </g>
  );
}

export function WindowArt({ view, lighting, ink }: { view: string; lighting: string; ink: Ink }) {
  const kind = view === "city" ? "city-dusk" : view === "garden" ? "morning-garden" : view === "sea" ? "golden-hour" : view;
  if (kind === "none") return null;
  return (
    <g>
      <rect x="124" y="24" width="158" height="122" rx="4" fill="#efe4d2" stroke={ink} strokeOpacity="0.28" />
      <clipPath id="window-clip">
        <rect x="130" y="30" width="146" height="110" rx="2" />
      </clipPath>
      <g clipPath="url(#window-clip)">
        {kind === "golden-hour" && (
          <g>
            <defs>
              <linearGradient id="gold-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f3c98a" />
                <stop offset="0.55" stopColor="#e7a36a" />
                <stop offset="1" stopColor="#c98462" />
              </linearGradient>
            </defs>
            <rect x="130" y="30" width="146" height="110" fill="url(#gold-sky)" />
            <circle cx="236" cy="62" r="16" fill="#ffe7b0" />
            <circle cx="236" cy="62" r="26" fill="#ffd48a" opacity="0.28" />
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
            <defs>
              <linearGradient id="dusk-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#2c3558" />
                <stop offset="1" stopColor="#c47a62" />
              </linearGradient>
            </defs>
            <rect x="130" y="30" width="146" height="110" fill="url(#dusk-sky)" />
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
        {lighting === "evening" && <rect x="130" y="30" width="146" height="110" fill="#121826" opacity="0.18" />}
      </g>
      <line x1="203" y1="30" x2="203" y2="140" stroke="#f7f1e6" strokeWidth="3" />
      <line x1="130" y1="84" x2="276" y2="84" stroke="#f7f1e6" strokeWidth="3" />
      <rect x="124" y="140" width="158" height="6" fill="#c4a574" />
    </g>
  );
}

export function FramedArt({ art, ink }: { art: string; ink: Ink }) {
  const kind = art === "portrait" ? "literary" : art;
  if (kind === "none") return null;
  return (
    <g>
      {frame(22, 36, 78, 96, ink)}
      <clipPath id="art-clip">
        <rect x="28" y="42" width="66" height="84" />
      </clipPath>
      <g clipPath="url(#art-clip)">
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
    </g>
  );
}

export function PlantArt({ kind }: { kind: string }) {
  const plant = kind === "olive" ? "monstera" : kind === "fern" ? "pothos" : kind === "snake" ? "succulent" : kind;
  if (plant === "none") return null;
  if (plant === "monstera") {
    return (
      <g>
        <ellipse cx="28" cy="556" rx="16" ry="4" fill="rgba(40,28,18,0.16)" />
        <path d="M18 548 L22 522 L36 522 L40 548 Z" fill="#b56845" />
        <rect x="20" y="518" width="18" height="6" rx="2" fill="#8c4a32" />
        <path d="M29 520 C18 500, 16 478, 28 468 C40 478, 42 500, 29 520" fill="#3f6b45" />
        <path d="M29 500 C22 492, 20 484, 28 480" stroke="#d7e6c8" strokeWidth="1.2" fill="none" />
        <path d="M30 492 C36 486, 38 478, 32 474" stroke="#d7e6c8" strokeWidth="1.2" fill="none" />
        <path d="M28 508 C14 498, 10 484, 20 476 C28 486, 30 498, 28 508" fill="#4f7d52" />
        <path d="M32 506 C48 496, 52 482, 42 474 C34 484, 32 496, 32 506" fill="#355e3c" />
      </g>
    );
  }
  if (plant === "pothos") {
    return (
      <g>
        <ellipse cx="30" cy="556" rx="14" ry="4" fill="rgba(40,28,18,0.16)" />
        <path d="M20 548 L23 528 L37 528 L40 548 Z" fill="#c4a574" />
        <path d="M30 528 C18 516, 16 500, 28 492" stroke="#4f7d52" strokeWidth="2" fill="none" />
        <path d="M30 528 C44 514, 48 498, 36 488" stroke="#3f6b45" strokeWidth="2" fill="none" />
        <ellipse cx="24" cy="500" rx="7" ry="4" fill="#6d9464" transform="rotate(-30 24 500)" />
        <ellipse cx="40" cy="498" rx="7" ry="4" fill="#5d8658" transform="rotate(28 40 498)" />
        <path d="M28 492 C22 470, 34 458, 30 446" stroke="#4f7d52" strokeWidth="1.6" fill="none" />
        <ellipse cx="26" cy="462" rx="6" ry="3.5" fill="#7aa36e" transform="rotate(-20 26 462)" />
        <ellipse cx="34" cy="450" rx="6" ry="3.5" fill="#5d8658" transform="rotate(18 34 450)" />
      </g>
    );
  }
  if (plant === "succulent") {
    return (
      <g>
        <ellipse cx="28" cy="556" rx="13" ry="4" fill="rgba(40,28,18,0.16)" />
        <path d="M18 548 L21 532 L35 532 L38 548 Z" fill="#c46a45" />
        <ellipse cx="28" cy="532" rx="10" ry="3" fill="#8c4a32" />
        <ellipse cx="28" cy="524" rx="5" ry="8" fill="#7d9a72" />
        <ellipse cx="22" cy="526" rx="4" ry="7" fill="#6d8a64" transform="rotate(-24 22 526)" />
        <ellipse cx="34" cy="526" rx="4" ry="7" fill="#8aaa78" transform="rotate(24 34 526)" />
        <ellipse cx="28" cy="518" rx="3.5" ry="6" fill="#9bb888" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx="30" cy="556" rx="12" ry="4" fill="rgba(40,28,18,0.16)" />
      <path d="M22 548 C22 532, 38 532, 38 548 Z" fill="#d7cfc2" />
      <rect x="24" y="528" width="12" height="8" rx="2" fill="#cfc6b8" />
      <path d="M30 528 C28 500, 24 486, 22 470" stroke="#a89070" strokeWidth="1.4" fill="none" />
      <path d="M30 528 C34 502, 40 488, 44 474" stroke="#8d7358" strokeWidth="1.4" fill="none" />
      <path d="M30 528 C30 504, 32 490, 31 476" stroke="#b79b72" strokeWidth="1.2" fill="none" />
      <ellipse cx="22" cy="470" rx="4" ry="7" fill="#c4a882" />
      <ellipse cx="44" cy="474" rx="4" ry="7" fill="#b79b72" />
      <circle cx="31" cy="474" r="3" fill="#d9c2a3" />
    </g>
  );
}

export function LampArt({ kind }: { kind: string }) {
  if (kind === "none") return null;
  if (kind === "brass") {
    return (
      <g>
        <defs>
          <radialGradient id="brass-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#ffe7b0" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffe7b0" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="292" cy="468" r="34" fill="url(#brass-glow)" />
        <ellipse cx="348" cy="548" rx="12" ry="3" fill="rgba(40,28,18,0.18)" />
        <rect x="344" y="500" width="6" height="46" rx="2" fill="#b08948" />
        <path d="M347 502 C347 470, 318 456, 300 474" stroke="#c4a15a" strokeWidth="4" fill="none" />
        <path d="M286 470 L304 470 L310 486 L280 486 Z" fill="#d4b06a" />
        <ellipse cx="295" cy="486" rx="15" ry="3" fill="#f0d7a0" />
      </g>
    );
  }
  if (kind === "fairy") {
    return (
      <g>
        <defs>
          <radialGradient id="fairy-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#ffe7b0" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffe7b0" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M24 168 C80 188, 140 156, 200 176 C260 196, 320 160, 368 178" stroke="#c4a574" strokeWidth="1.2" fill="none" />
        {[40, 78, 116, 154, 192, 230, 268, 306, 344].map((x, index) => {
          const y = 176 + (index % 2 === 0 ? 6 : -4);
          return (
            <g key={x}>
              <circle cx={x} cy={y} r="8" fill="url(#fairy-glow)" />
              <circle cx={x} cy={y} r="2.2" fill="#ffe7b0" />
            </g>
          );
        })}
      </g>
    );
  }
  if (kind === "paper") {
    return (
      <g>
        <circle cx="332" cy="486" r="22" fill="#ffe7b0" opacity="0.28" />
        <ellipse cx="332" cy="548" rx="10" ry="3" fill="rgba(40,28,18,0.16)" />
        <rect x="329" y="508" width="5" height="38" fill="#c4a574" />
        <ellipse cx="332" cy="492" rx="14" ry="18" fill="#f3e6c8" stroke="#c4a574" />
        <path d="M322 492 H342" stroke="#e0d0b0" />
      </g>
    );
  }
  return (
    <g>
      <defs>
        <radialGradient id="ceramic-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffe7b0" stopOpacity="0.65" />
          <stop offset="1" stopColor="#ffe7b0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="332" cy="478" r="28" fill="url(#ceramic-glow)" />
      <ellipse cx="332" cy="548" rx="12" ry="3" fill="rgba(40,28,18,0.16)" />
      <path d="M322 546 L326 512 L338 512 L342 546 Z" fill="#d9c2a3" />
      <rect x="324" y="508" width="16" height="6" rx="2" fill="#c4a484" />
      <path d="M318 508 L324 486 L340 486 L346 508 Z" fill="#f3e6c8" stroke="#c4a574" />
    </g>
  );
}

const TRINKET_X = [48, 86, 124, 162, 200, 238, 276, 314];

export function TrinketArt({ ids }: { ids: string[] }) {
  return (
    <g>
      {ids.slice(0, 8).map((id, index) => {
        const x = TRINKET_X[index] ?? 48 + index * 36;
        return <g key={`${id}-${index}`}>{trinketShape(id, x)}</g>;
      })}
    </g>
  );
}

function trinketShape(id: string, x: number) {
  const y = 612;
  if (id === "stack" || id === "first-spine") {
    return (
      <g>
        <rect x={x} y={y - 8} width="22" height="6" rx="1" fill="#8c4a32" />
        <rect x={x + 1} y={y - 14} width="20" height="6" rx="1" fill="#2f4a45" />
        <rect x={x + 2} y={y - 20} width="18" height="6" rx="1" fill="#c4a574" />
        <path d={`M${x + 16} ${y - 20} v-8`} stroke="#8c4a32" strokeWidth="1.4" />
      </g>
    );
  }
  if (id === "mug") {
    return (
      <g>
        <path d={`M${x + 8} ${y - 22} q2 -6 0 -10`} stroke="#d9d3c8" strokeWidth="1.2" fill="none" />
        <path d={`M${x + 13} ${y - 22} q2 -7 0 -11`} stroke="#d9d3c8" strokeWidth="1.2" fill="none" />
        <rect x={x + 4} y={y - 18} width="14" height="16" rx="3" fill="#f4efe6" stroke="#c4b6a4" />
        <path d={`M${x + 18} ${y - 14} q6 2 0 8`} stroke="#c4b6a4" strokeWidth="1.6" fill="none" />
      </g>
    );
  }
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
        <path d={`M${x + 2} ${y} v-16 h4 v16`} fill="#b08948" />
        <path d={`M${x + 16} ${y} v-16 h4 v16`} fill="#b08948" />
        <rect x={x + 6} y={y - 14} width="10" height="14" fill="#6d4c3d" />
      </g>
    );
  }
  if (id === "globe") {
    return (
      <g>
        <circle cx={x + 12} cy={y - 14} r="10" fill="#d5e4ee" stroke="#9eb7c9" />
        <circle cx={x + 9} cy={y - 17} r="2" fill="#fff" opacity="0.8" />
        <rect x={x + 6} y={y - 4} width="12" height="3" rx="1" fill="#c4a574" />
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
  if (id === "candle") {
    return (
      <g>
        <circle cx={x + 10} cy={y - 22} r="8" fill="#ffe7b0" opacity="0.35" />
        <rect x={x + 6} y={y - 16} width="8" height="14" rx="1" fill="#f0e2c4" />
        <path d={`M${x + 10} ${y - 16} q2 -5 0 -8 q-2 3 0 8`} fill="#e7a23a" />
      </g>
    );
  }
  if (id === "cat") {
    return (
      <g>
        <ellipse cx={x + 12} cy={y - 8} rx="9" ry="6" fill="#c4a484" />
        <circle cx={x + 12} cy={y - 16} r="6" fill="#c4a484" />
        <path d={`M${x + 7} ${y - 20} l2 -5 l3 4`} fill="#c4a484" />
        <path d={`M${x + 17} ${y - 20} l-2 -5 l-3 4`} fill="#c4a484" />
        <circle cx={x + 10} cy={y - 16} r="0.8" fill="#1f1a17" />
        <circle cx={x + 14} cy={y - 16} r="0.8" fill="#1f1a17" />
      </g>
    );
  }
  if (id === "vase") {
    return <path d={`M${x + 6} ${y} C${x + 4} ${y - 16}, ${x + 18} ${y - 16}, ${x + 16} ${y} Z`} fill="#d7cfc2" stroke="#b7ad9f" />;
  }
  if (id === "bust") {
    return (
      <g>
        <ellipse cx={x + 11} cy={y - 16} rx="6" ry="7" fill="#efe6d6" />
        <path d={`M${x + 4} ${y} C${x + 6} ${y - 10}, ${x + 16} ${y - 10}, ${x + 18} ${y}`} fill="#e4d8c4" />
      </g>
    );
  }
  if (id === "bowl" || id === "five-star" || id === "summer") {
    return <ellipse cx={x + 12} cy={y - 4} rx="10" ry="4" fill="#d9c2a3" stroke="#b79b72" />;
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
  return <circle cx={x + 10} cy={y - 8} r="5" fill="#d9c2a3" />;
}

export function ShelfBoard({ y, color, edge }: { y: number; color: string; edge: string }) {
  return (
    <g>
      <rect x="24" y={y + 8} width="346" height="5" fill="rgba(40,28,18,0.14)" />
      <rect x="22" y={y} width="346" height="10" rx="2" fill={color} stroke={edge} />
      <path d={`M28 ${y + 3} H360`} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      <path d={`M30 ${y + 6} H200`} stroke="rgba(80,50,20,0.12)" strokeWidth="1" />
      <path d={`M210 ${y + 7} H350`} stroke="rgba(80,50,20,0.10)" strokeWidth="1" />
    </g>
  );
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
  if (id === "vinyl") return <g><rect x="24" y="12" width="24" height="28" fill="#2a3036" /><circle cx="36" cy="26" r="7" fill="#1f1a17" /><circle cx="36" cy="26" r="2" fill="#c4a574" /></g>;
  if (id === "candle") return <g><circle cx="36" cy="16" r="6" fill="#ffe7b0" /><rect x="31" y="22" width="10" height="18" fill="#f0e2c4" /></g>;
  if (id === "cat") return <g><ellipse cx="36" cy="34" rx="12" ry="8" fill="#c4a484" /><circle cx="36" cy="22" r="8" fill="#c4a484" /><path d="M29 16 l3 -7 l5 6" fill="#c4a484" /><path d="M43 16 l-3 -7 l-5 6" fill="#c4a484" /></g>;
  return <circle cx="36" cy="28" r="10" fill="#d9c2a3" stroke="#8d8478" />;
}
