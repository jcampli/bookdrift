"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppChrome } from "./AppChrome";
import { api } from "./api";

type User = {
  username: string;
  displayName: string;
  bio: string;
  email: string;
  profilePublic: boolean;
  notifyReleaseDay: boolean;
  notifyWeeklyDigest: boolean;
};

export function YouPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [digest, setDigest] = useState<{ subject: string; text: string; provider: string; configured: boolean } | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<{ user: User }>("/api/auth/me").then((data) => setUser(data.user)).catch(() => undefined);
  }, []);

  if (!user) return <AppChrome><p>Loading…</p></AppChrome>;

  return (
    <AppChrome>
      <h1 className="serif" style={{ fontWeight: 500 }}>{user.displayName}</h1>
      <p className="muted">@{user.username}</p>
      {user.profilePublic && <Link href={`/u/${user.username}`}>Open public room</Link>}
      <div style={{ marginTop: 8 }}><Link href="/releases">Release calendar</Link></div>
      <label className="muted" style={{ display: "block", marginTop: 16 }}>Display name</label>
      <input className="field" value={user.displayName} onChange={(event) => setUser({ ...user, displayName: event.target.value })} />
      <label className="muted" style={{ display: "block", marginTop: 10 }}>Bio</label>
      <textarea className="field" value={user.bio} onChange={(event) => setUser({ ...user, bio: event.target.value })} />
      <label style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <input type="checkbox" checked={user.profilePublic} onChange={(event) => setUser({ ...user, profilePublic: event.target.checked })} />
        Public profile
      </label>
      <label style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <input type="checkbox" checked={user.notifyReleaseDay} onChange={(event) => setUser({ ...user, notifyReleaseDay: event.target.checked })} />
        Release-day alerts
      </label>
      <label style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <input type="checkbox" checked={user.notifyWeeklyDigest} onChange={(event) => setUser({ ...user, notifyWeeklyDigest: event.target.checked })} />
        Weekly digest
      </label>
      <button className="btn" style={{ marginTop: 12 }} onClick={async () => {
        await api("/api/settings", { method: "PATCH", body: JSON.stringify(user) });
        setMessage("Saved.");
      }}>Save settings</button>

      <div className="card" style={{ padding: 12, marginTop: 18 }}>
        <strong>Email digest preview</strong>
        <p className="muted">Works with no mail keys. Sending uses Resend or SMTP when those env vars are set.</p>
        <button className="chip" onClick={async () => {
          const data = await api<{ digest: { subject: string; text: string; provider: string; configured: boolean } }>("/api/digest");
          setDigest(data.digest);
        }}>Preview email digest</button>
        {digest && (
          <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{digest.subject}{"\n\n"}{digest.text}{"\n\n"}Provider: {digest.provider}</pre>
        )}
      </div>

      {message && <p className="muted">{message}</p>}
      <button className="btn secondary" style={{ marginTop: 16 }} onClick={async () => {
        await api("/api/auth/logout", { method: "POST", body: "{}" });
        router.replace("/login");
      }}>Sign out</button>
    </AppChrome>
  );
}
