"use client";

import { useEffect, useMemo, useState } from "react";
import { AppChrome } from "./AppChrome";
import { api } from "./api";
import Link from "next/link";
import { SeriesPanel } from "./SeriesPanel";

type Release = {
  id: string;
  title: string;
  authors: string[];
  series: string;
  effectiveDate: string;
  daysUntil: number;
  released: boolean;
  watched: boolean;
  overrideNote: string | null;
};

export function ReleasesPage() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [follows, setFollows] = useState<{ id: string; kind: string; name: string }[]>([]);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [message, setMessage] = useState("");
  const [view, setView] = useState<"feed" | "calendar">("feed");

  async function reload() {
    const data = await api<{ releases: Release[]; follows: { id: string; kind: string; name: string }[] }>("/api/releases");
    setReleases(data.releases);
    setFollows(data.follows);
  }

  useEffect(() => {
    reload().catch((error: Error) => setMessage(error.message));
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, Release[]>();
    for (const release of releases) {
      const key = view === "calendar" ? release.effectiveDate.slice(0, 7) : weekLabel(release.effectiveDate);
      map.set(key, [...(map.get(key) ?? []), release]);
    }
    return [...map.entries()];
  }, [releases, view]);

  async function act(body: Record<string, string>) {
    const data = await api<{ releases: Release[]; follows: { id: string; kind: string; name: string }[]; added?: number }>("/api/releases", {
      method: "POST",
      body: JSON.stringify(body),
    });
    setReleases(data.releases);
    setFollows(data.follows);
    if (typeof data.added === "number") setMessage(`Sync added ${data.added} releases.`);
  }

  return (
    <AppChrome>
      <h1 className="serif" style={{ fontWeight: 500 }}>Releases</h1>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className={`chip ${view === "feed" ? "on" : ""}`} onClick={() => setView("feed")}>Feed</button>
        <button className={`chip ${view === "calendar" ? "on" : ""}`} onClick={() => setView("calendar")}>Calendar</button>
        <button className="chip" onClick={() => act({ action: "sync" })}>Sync followed authors</button>
      </div>
      {message && <p className="muted">{message}</p>}
      <div style={{ marginTop: 12 }}><Link href="/series">Series Progress</Link></div>
      <div style={{ marginTop: 12 }}><SeriesPanel /></div>

      <div className="card" style={{ padding: 12, marginTop: 12 }}>
        <strong>Follow an author or series</strong>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Author or series" />
          <button className="btn" onClick={() => act({ action: "follow", name, kind: "author" })}>Author</button>
          <button className="btn secondary" onClick={() => act({ action: "follow", name, kind: "series" })}>Series</button>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
          {follows.map((follow) => <span key={follow.id} className="chip">{follow.name}</span>)}
        </div>
      </div>

      <div className="card" style={{ padding: 12, marginTop: 12 }}>
        <strong>Watch a title</strong>
        <input className="field" style={{ marginTop: 8 }} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Title" />
        <input className="field" style={{ marginTop: 8 }} value={date} onChange={(event) => setDate(event.target.value)} placeholder="2027-04-06" />
        <button className="btn" style={{ marginTop: 8 }} onClick={() => act({ action: "manual", title, releaseDate: date, authors: "" })}>Watch this title</button>
      </div>

      {view === "calendar" && <MonthGrid releases={releases} />}

      {groups.map(([label, items]) => (
        <section key={label} style={{ marginTop: 18 }}>
          <h2 className="serif">{label}</h2>
          {items.map((release) => (
            <div key={release.id} className="card" style={{ padding: 12, marginBottom: 8 }}>
              <strong className="serif">{release.title}</strong>
              <div className="muted">{release.authors.join(", ")}{release.series ? ` · ${release.series}` : ""}</div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
                <span className="muted">{release.effectiveDate}</span>
                <span className="badge">{release.released ? "Out now" : `${release.daysUntil} days`}</span>
              </div>
              {release.overrideNote && <div className="muted">Date note: {release.overrideNote}</div>}
              <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                <button className="chip" onClick={() => act({ action: release.watched ? "unwatch" : "watch", releaseId: release.id })}>
                  {release.watched ? "Watching" : "Watch"}
                </button>
                <button className="chip" onClick={() => {
                  const next = prompt("Corrected date YYYY-MM-DD", release.effectiveDate);
                  if (next) act({ action: "override", releaseId: release.id, releaseDate: next, note: "Reader correction", scope: "community" });
                }}>Fix date</button>
                {release.released && (
                  <button className="btn" onClick={async () => {
                    await api("/api/library", { method: "POST", body: JSON.stringify({ hit: { title: release.title, authors: release.authors, year: null, isbn13: null, coverUrl: "", pageCount: null, publisher: "", subjects: [], description: "", olKey: null, source: "release" }, status: "want_to_read" }) });
                    setMessage(`${release.title} moved to your library.`);
                  }}>Move to shelf</button>
                )}
              </div>
            </div>
          ))}
        </section>
      ))}
    </AppChrome>
  );
}

function weekLabel(date: string): string {
  const value = new Date(`${date}T00:00:00Z`);
  const start = new Date(value);
  start.setUTCDate(value.getUTCDate() - value.getUTCDay());
  return `Week of ${start.toISOString().slice(0, 10)}`;
}

function MonthGrid({ releases }: { releases: Release[] }) {
  const months = [...new Set(releases.map((release) => release.effectiveDate.slice(0, 7)))].sort();
  const [index, setIndex] = useState(0);
  const key = months[Math.min(index, Math.max(months.length - 1, 0))] ?? new Date().toISOString().slice(0, 7);
  const year = Number(key.slice(0, 4));
  const month = Number(key.slice(5, 7));
  const start = new Date(Date.UTC(year, month - 1, 1));
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const pad = start.getUTCDay();
  const marked = new Set(releases.filter((release) => release.effectiveDate.startsWith(key)).map((release) => Number(release.effectiveDate.slice(8, 10))));
  return (
    <div className="card" style={{ padding: 12, marginTop: 12 }}>
      <div className="sheet-head">
        <button className="chip" disabled={index <= 0} onClick={() => setIndex((value) => Math.max(0, value - 1))}>Previous</button>
        <strong className="serif">{start.toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" })}</strong>
        <button className="chip" disabled={index >= months.length - 1} onClick={() => setIndex((value) => Math.min(months.length - 1, value + 1))}>Next</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginTop: 8, textAlign: "center" }}>
        {["S", "M", "T", "W", "T", "F", "S"].map((day, dayIndex) => <span key={`${day}-${dayIndex}`} className="muted">{day}</span>)}
        {Array.from({ length: pad }).map((_, padIndex) => <span key={`pad-${padIndex}`} />)}
        {Array.from({ length: days }).map((_, dayIndex) => {
          const day = dayIndex + 1;
          return <span key={day} className={marked.has(day) ? "badge" : ""} style={{ minHeight: 28, display: "grid", placeItems: "center" }}>{day}</span>;
        })}
      </div>
    </div>
  );
}
