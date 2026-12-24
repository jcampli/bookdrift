"use client";

const DUST = [
  { left: "8%", delay: "0s", duration: "11s", size: 5 },
  { left: "18%", delay: "1.4s", duration: "13s", size: 3 },
  { left: "27%", delay: "0.6s", duration: "10s", size: 6 },
  { left: "39%", delay: "2.2s", duration: "14s", size: 4 },
  { left: "48%", delay: "0.9s", duration: "12s", size: 3 },
  { left: "57%", delay: "1.8s", duration: "15s", size: 5 },
  { left: "66%", delay: "0.3s", duration: "11.5s", size: 4 },
  { left: "74%", delay: "2.6s", duration: "13.5s", size: 6 },
  { left: "83%", delay: "1.1s", duration: "10.5s", size: 3 },
  { left: "91%", delay: "2s", duration: "12.5s", size: 5 },
];

const BULBS = [18, 46, 74, 102, 130, 158, 186, 214, 242, 270, 298, 326, 354];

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
  return (
    <div className="welcome-intro">
      <div className="welcome-sky" aria-hidden="true">
        <img src="/realistic/window-starry-meadow.webp" alt="" />
      </div>
      <svg className="welcome-lights" viewBox="0 0 372 54" aria-hidden="true">
        <path d="M8 16 C48 34, 86 8, 124 24 C162 40, 204 10, 246 26 C286 40, 328 12, 364 22" stroke="#3f2a18" strokeWidth="0.8" fill="none" opacity="0.7" />
        <path d="M8 16 C48 34, 86 8, 124 24 C162 40, 204 10, 246 26 C286 40, 328 12, 364 22" stroke="#c4a06a" strokeWidth="0.35" fill="none" />
        {BULBS.map((x, index) => {
          const y = 20 + Math.sin(index * 0.9) * 7;
          return (
            <g key={x} className="micro-fairy fairy-night" style={{ animationDuration: `${(2.5 + (index % 5) * 0.42).toFixed(2)}s`, animationDelay: `${(index * 0.31).toFixed(2)}s` }}>
              <line x1={x} y1={y - 5} x2={x} y2={y + 1} stroke="#6a4a28" strokeWidth="0.5" />
              <circle className="micro-fairy-bloom micro-fairy-bloom-far" cx={x} cy={y + 4.2} r="12" fill="#f0c56a" />
              <ellipse className="micro-fairy-glass" cx={x} cy={y + 4.2} rx="2.2" ry="3" fill="#ffe7a8" />
              <ellipse className="micro-fairy-filament" cx={x} cy={y + 4.4} rx="0.55" ry="1" fill="#fffef2" />
              <circle cx={x - 0.6} cy={y + 3.2} r="0.5" fill="#fffef2" />
            </g>
          );
        })}
      </svg>
      <div className="welcome-dust" aria-hidden="true">
        {DUST.map((dot) => (
          <span
            key={dot.left}
            className="intro-dust"
            style={{ left: dot.left, width: dot.size, height: dot.size, animationDelay: dot.delay, animationDuration: dot.duration }}
          />
        ))}
      </div>
      <div className="welcome-copy intro-rise">
        <p className="welcome-kicker">Bookdrift</p>
        <h1 className="serif">Your cozy virtual bookshelf, lit for late-night reading.</h1>
        <p className="welcome-lead">Arrange the books you keep, dress a quiet room, and come back when the lights are low.</p>
      </div>
      <div className="welcome-preview intro-rise" aria-hidden="true">
        <div className="welcome-shelf">
          <img className="welcome-window" src="/realistic/window-starry-meadow.webp" alt="" />
          <img className="welcome-art" src="/realistic/art-library.webp" alt="" />
          <div className="welcome-case">
            <span /><span /><span /><span /><span /><span /><span />
          </div>
          <img className="welcome-lamp" src="/realistic/lamp-brass.webp" alt="" />
          <img className="welcome-plant" src="/realistic/plant-monstera.webp" alt="" />
        </div>
      </div>
      <div className="welcome-actions intro-rise">
        <button className="btn welcome-primary" onClick={onCreate}>Create Account</button>
        <button className="btn secondary welcome-secondary" onClick={onSignIn}>Sign In</button>
        <button className="welcome-guest" onClick={onGuest} disabled={guestBusy}>
          {guestBusy ? "Opening the guest shelf…" : "Explore as guest"}
        </button>
      </div>
    </div>
  );
}
