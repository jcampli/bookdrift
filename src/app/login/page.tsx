"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/api";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [login, setLogin] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    try {
      if (mode === "login") {
        await api("/api/auth/login", { method: "POST", body: JSON.stringify({ login, password }) });
      } else {
        await api("/api/auth/signup", { method: "POST", body: JSON.stringify({ email, username, password, displayName: username }) });
      }
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    }
  }

  return (
    <div className="app-shell">
      <main className="main" style={{ maxWidth: 440, margin: "0 auto", paddingTop: "calc(48px + env(safe-area-inset-top))" }}>
        <div className="brand">Bookdrift</div>
        <p className="muted">A gallery shelf for the books you keep.</p>
        <button className="btn" style={{ width: "100%", margin: "12px 0" }} onClick={async () => {
          await api("/api/auth/demo", { method: "POST", body: "{}" });
          router.replace("/");
        }}>Explore the demo shelf</button>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <button className={`chip ${mode === "login" ? "on" : ""}`} onClick={() => setMode("login")}>Sign in</button>
            <button className={`chip ${mode === "signup" ? "on" : ""}`} onClick={() => setMode("signup")}>Create account</button>
          </div>
          {mode === "login" ? (
            <input className="field" placeholder="Email or username" value={login} onChange={(event) => setLogin(event.target.value)} />
          ) : (
            <>
              <input className="field" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
              <input className="field" style={{ marginTop: 8 }} placeholder="Username" value={username} onChange={(event) => setUsername(event.target.value)} />
            </>
          )}
          <input className="field" style={{ marginTop: 8 }} type="password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} />
          {error && <p>{error}</p>}
          <button className="btn" style={{ width: "100%", marginTop: 12 }} onClick={submit}>{mode === "login" ? "Sign in" : "Create account"}</button>
        </div>
      </main>
    </div>
  );
}
