"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/components/api";
import { WelcomeIntro } from "@/components/WelcomeIntro";
import { clearOnboardingDone, invalidateShelfDataCache, writeAuthCache } from "@/components/shelf-cache";

export default function LoginPage() {
  const [showIntro, setShowIntro] = useState(true);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [login, setLogin] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [guestBusy, setGuestBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextMode = params.get("mode");
    if (nextMode === "signup" || nextMode === "login") {
      setMode(nextMode);
      setShowIntro(false);
    }
    api<{ user: { username: string } | null }>("/api/auth/me")
      .then((data) => {
        if (data.user) {
          writeAuthCache(true);
          window.location.assign("/");
        }
      })
      .catch(() => undefined);
  }, []);

  function openAccount(next: "login" | "signup") {
    setMode(next);
    setError("");
    setShowIntro(false);
    window.history.replaceState(null, "", `/login?mode=${next}`);
  }

  async function enterGuest() {
    setGuestBusy(true);
    setError("");
    try {
      await api("/api/auth/demo", { method: "POST", body: "{}" });
      await invalidateShelfDataCache();
      clearOnboardingDone();
      writeAuthCache(true);
      window.location.assign("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the guest shelf");
      setGuestBusy(false);
    }
  }

  async function submit() {
    try {
      if (mode === "login") {
        await api("/api/auth/login", { method: "POST", body: JSON.stringify({ login, password }) });
      } else {
        if (!acceptedTerms) {
          setError("Agree to the Terms and Privacy Policy to create an account.");
          return;
        }
        await api("/api/auth/signup", {
          method: "POST",
          body: JSON.stringify({ email, username, password, displayName, acceptedTerms }),
        });
      }
      await invalidateShelfDataCache();
      clearOnboardingDone();
      writeAuthCache(true);
      window.location.assign("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    }
  }

  if (showIntro) {
    return (
      <div className="app-shell welcome-shell">
        <WelcomeIntro
          onCreate={() => openAccount("signup")}
          onSignIn={() => openAccount("login")}
          onGuest={() => void enterGuest()}
          guestBusy={guestBusy}
        />
        {error && <p className="welcome-error">{error}</p>}
      </div>
    );
  }

  return (
    <div className="app-shell account-shell">
      <main className="main login-page account-page">
        <button className="quiet-btn account-back" onClick={() => { setShowIntro(true); window.history.replaceState(null, "", "/login"); }}>Back</button>
        <div className="brand">Bookdrift</div>
        <p className="muted">{mode === "signup" ? "Create your shelf and step into a first room." : "Welcome back to your lit shelf."}</p>
        <button className="btn" style={{ width: "100%", margin: "12px 0" }} onClick={() => void enterGuest()} disabled={guestBusy}>
          {guestBusy ? "Opening the guest shelf…" : "Continue as Guest / Demo"}
        </button>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <button className={`chip ${mode === "login" ? "on" : ""}`} onClick={() => { setMode("login"); setError(""); window.history.replaceState(null, "", "/login?mode=login"); }}>Sign in</button>
            <button className={`chip ${mode === "signup" ? "on" : ""}`} onClick={() => { setMode("signup"); setError(""); window.history.replaceState(null, "", "/login?mode=signup"); }}>Create account</button>
          </div>
          {mode === "login" ? (
            <input className="field" placeholder="Email or username" autoComplete="username" value={login} onChange={(event) => setLogin(event.target.value)} />
          ) : (
            <>
              <input className="field" placeholder="Email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
              <input className="field" style={{ marginTop: 8 }} placeholder="Display name" autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
              <input className="field" style={{ marginTop: 8 }} placeholder="Username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} />
            </>
          )}
          <input className="field" style={{ marginTop: 8 }} type="password" placeholder={mode === "signup" ? "Password (8+ characters)" : "Password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} />
          {mode === "signup" && (
            <label className="legal-check">
              <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
              <span>I agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span>
            </label>
          )}
          {error && <p>{error}</p>}
          <button className="btn" style={{ width: "100%", marginTop: 12 }} onClick={() => void submit()}>{mode === "login" ? "Sign in" : "Create account"}</button>
        </div>
        <p className="muted legal-foot">
          <Link href="/privacy">Privacy</Link>
          {" · "}
          <Link href="/terms">Terms</Link>
          {" · "}
          <Link href="/support">Support</Link>
        </p>
      </main>
    </div>
  );
}
