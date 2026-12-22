"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppChrome } from "./AppChrome";
import { ShareStudio } from "./ShareStudio";
import { api } from "./api";
import type { BookView } from "@/lib/library";
import { DecorShop } from "./DecorShop";
import { PlusModal, type BillingState } from "./PlusModal";
import { ReadingPlaylists } from "./ReadingPlaylists";
import { ReadingBingo } from "./ReadingBingo";
import { ReadingStats } from "./ReadingStats";

type User = {
  username: string;
  displayName: string;
  bio: string;
  email: string;
  profilePublic: boolean;
  notifyReleaseDay: boolean;
  notifyWeeklyDigest: boolean;
  yearlyGoal: number;
  readingStreak: number;
};

type Stats = {
  year: number;
  yearlyGoal: number;
  finishedThisYear: number;
  streak: number;
  averageRating: number | null;
  tropes: { name: string; count: number }[];
  formats: { name: string; count: number }[];
  months: { month: string; books: number; pages: number }[];
  totalMinutes: number;
  totalBooks: number;
  totalPages: number;
};

export function YouPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [books, setBooks] = useState<BookView[]>([]);
  const [digest, setDigest] = useState<{ subject: string; text: string; provider: string; configured: boolean } | null>(null);
  const [message, setMessage] = useState("");
  const [share, setShare] = useState(false);
  const [goal, setGoal] = useState(30);
  const [billing, setBilling] = useState<BillingState | null>(null);
  const [plus, setPlus] = useState(false);
  const [shop, setShop] = useState(false);
  const [bingo, setBingo] = useState(false);
  const [wrapped, setWrapped] = useState(false);

  useEffect(() => {
    api<{ user: User }>("/api/auth/me").then((data) => {
      setUser(data.user);
      setGoal(data.user.yearlyGoal || 30);
    }).catch(() => undefined);
    api<{ stats: Stats }>("/api/stats").then((data) => setStats(data.stats)).catch(() => undefined);
    api<{ books: BookView[] }>("/api/library").then((data) => setBooks(data.books)).catch(() => undefined);
    api<{ billing: BillingState }>("/api/billing").then((data) => setBilling(data.billing)).catch(() => undefined);
  }, []);

  if (!user) return <AppChrome><p>Loading…</p></AppChrome>;

  const finished = stats?.finishedThisYear ?? 0;
  const target = goal || 30;
  const ratio = Math.max(0, Math.min(1, finished / target));
  const circ = 2 * Math.PI * 42;

  return (
    <AppChrome>
      <h1 className="serif page-title">{user.displayName}</h1>
      <p className="muted page-lead">@{user.username}</p>
      <div className="you-links">
        {user.profilePublic && <Link href={`/u/${user.username}`} className="more-row"><span>Open public room</span></Link>}
        <Link href="/releases" className="more-row"><span>Release calendar</span></Link>
      </div>

      <div className="goal-card card">
        <svg viewBox="0 0 100 100" width="108" height="108" aria-hidden="true">
          <circle cx="50" cy="50" r="42" fill="none" stroke="#efe4d4" strokeWidth="8" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="#8c4a32" strokeWidth="8" strokeDasharray={`${circ * ratio} ${circ}`} strokeLinecap="round" transform="rotate(-90 50 50)" />
          <text x="50" y="54" textAnchor="middle" fontSize="16" fontFamily="Georgia, serif">{finished}/{target}</text>
        </svg>
        <div>
          <strong className="serif">{finished} / {target} books in {stats?.year ?? new Date().getFullYear()}</strong>
          <p className="muted">{(stats?.streak ?? user.readingStreak) || 0}-day reading streak</p>
          <label className="muted">Yearly goal</label>
          <input className="field" inputMode="numeric" value={goal} onChange={(event) => setGoal(Number(event.target.value) || 1)} />
        </div>
      </div>
      {stats?.tropes && <ReadingStats stats={stats} onWrapped={() => setWrapped(true)} />}
      <div className="you-links">
        <button className="more-row" onClick={() => setBingo(true)}><span>Reading Bingo</span></button>
      </div>
      {books.some((book) => book.loanedTo) && (
        <section className="card" style={{ padding: 12, marginTop: 14 }}>
          <strong className="serif">Loaned books</strong>
          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            {books.filter((book) => book.loanedTo).map((book) => (
              <div key={book.itemId} className="muted">{book.title} · Lent to {book.loanedTo}</div>
            ))}
          </div>
        </section>
      )}
      <button className="quiet-btn" style={{ marginTop: 12 }} onClick={() => setShare(true)}>Share card</button>
      <div className="card" style={{ padding: 12, marginTop: 14 }}>
        <ReadingPlaylists />
      </div>
      <div className="card" style={{ padding: 12, marginTop: 14 }}>
        <strong className="serif">{billing?.plus ? "Bookdrift+" : "Free plan"}</strong>
        <p className="muted">{billing?.plus ? "Unlimited books and every decor pack." : `${billing?.bookCount ?? books.length} / ${billing?.bookLimit ?? 25} free books`}</p>
        <div className="toolbar-row">
          <button className="btn" onClick={() => setPlus(true)}>Bookdrift+</button>
          <button className="quiet-btn" onClick={() => setShop(true)}>Decor Shop</button>
          <Link href="/series" className="quiet-btn" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>Series</Link>
          {billing?.previewMode && (
            <button className="chip" onClick={async () => {
              const data = await api<{ billing: BillingState }>("/api/billing", { method: "POST", body: JSON.stringify({ action: "reset" }) });
              setBilling(data.billing);
              setMessage("Reset to Free Plan.");
            }}>Reset to Free Plan</button>
          )}
        </div>
      </div>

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
        await api("/api/settings", { method: "PATCH", body: JSON.stringify({ ...user, yearlyGoal: goal }) });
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
      {share && <ShareStudio books={books} onClose={() => setShare(false)} />}
      {wrapped && <ShareStudio books={books} initialKind="wrapped" onClose={() => setWrapped(false)} />}
      {bingo && <ReadingBingo books={books} onClose={() => setBingo(false)} />}
      {plus && billing && <PlusModal billing={billing} onClose={() => setPlus(false)} onChanged={async () => {
        const data = await api<{ billing: BillingState }>("/api/billing");
        setBilling(data.billing);
      }} />}
      {shop && billing && <DecorShop billing={billing} onClose={() => setShop(false)} onChanged={async () => {
        const data = await api<{ billing: BillingState }>("/api/billing");
        setBilling(data.billing);
      }} />}
    </AppChrome>
  );
}
