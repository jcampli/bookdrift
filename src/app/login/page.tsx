"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/api";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [login, setLogin] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");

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
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    }
  }

  return (
    <div className="app-shell">
      <main className="main login-page">
        <div className="brand">Bookdrift</div>
        <p className="muted">A gallery shelf for the books you keep.</p>
        <button className="btn" style={{ width: "100%", margin: "12px 0" }} onClick={async () => {
          await api("/api/auth/demo", { method: "POST", body: "{}" });
          router.replace("/");
        }}>Continue as Guest / Demo</button>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <button className={`chip ${mode === "login" ? "on" : ""}`} onClick={() => { setMode("login"); setError(""); }}>Sign in</button>
            <button className={`chip ${mode === "signup" ? "on" : ""}`} onClick={() => { setMode("signup"); setError(""); }}>Create account</button>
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
          <button className="btn" style={{ width: "100%", marginTop: 12 }} onClick={submit}>{mode === "login" ? "Sign in" : "Create account"}</button>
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
