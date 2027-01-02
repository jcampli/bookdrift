"use client";

import { useEffect, useState } from "react";
import { AppChrome } from "./AppChrome";
import { api } from "./api";
import { IsbnScanner } from "./IsbnScanner";
import type { BookView } from "@/lib/library";
import { TROPES } from "@/lib/flair";
import Link from "next/link";
import { TbrJar } from "./TbrJar";
import { PlacementToast, type PlacementNotice } from "./PlacementToast";
import { KindleImport } from "./KindleImport";
import { shelfCoverSrc } from "@/lib/cover-url";
import { FormatBadge } from "./FormatBadge";
import { BookDetailSheet } from "./BookDetailSheet";
import { formatRating, type RatingScale } from "@/lib/rating-scale";

type Hit = {
  title: string;
  authors: string[];
  year: number | null;
  isbn13: string | null;
  coverUrl: string;
  pageCount: number | null;
  publisher: string;
  subjects: string[];
  description: string;
  olKey: string | null;
  source: string;
};

export function LibraryPage() {
  const [books, setBooks] = useState<BookView[]>([]);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [message, setMessage] = useState("");
  const [scanner, setScanner] = useState(false);
  const [isbn, setIsbn] = useState("");
  const [trope, setTrope] = useState("");
  const [jar, setJar] = useState(false);
  const [view, setView] = useState<"tbr" | "dnf">("tbr");
  const [notice, setNotice] = useState<PlacementNotice | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [formatFilter, setFormatFilter] = useState("");
  const [active, setActive] = useState<BookView | null>(null);
  const [ratingScale, setRatingScale] = useState<RatingScale>("half");

  async function reload() {
    const data = await api<{ books: BookView[] }>("/api/library");
    setBooks(data.books);
    setActive((current) => data.books.find((book) => book.itemId === current?.itemId) ?? null);
    const me = await api<{ user: { ratingScale?: RatingScale } }>("/api/auth/me").catch(() => null);
    if (me?.user.ratingScale === "decimal") setRatingScale("decimal");
  }

  useEffect(() => {
    reload().catch((error: Error) => setMessage(error.message));
    if (new URLSearchParams(window.location.search).get("scan") === "1") setScanner(true);
  }, []);

  async function search() {
    const data = await api<{ hits: Hit[] }>(`/api/search?q=${encodeURIComponent(q)}`);
    setHits(data.hits);
  }

  async function addHit(hit: Hit) {
    await api("/api/library", { method: "POST", body: JSON.stringify({ hit, status: "want_to_read" }) });
    setMessage(`Added ${hit.title} to your TBR.`);
    await reload();
  }

  async function lookup(value = isbn) {
    try {
      const data = await api<{ hit: Hit }>(`/api/isbn?isbn=${encodeURIComponent(value)}`);
      setIsbn(value);
      setHits([data.hit]);
      setScanner(false);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No book matched that ISBN.");
    }
  }

  return (
    <AppChrome>
      <h1 className="serif page-title">TBR</h1>
      <p className="muted page-lead">Books waiting for a place on the shelf.</p>
      <div className="toolbar-row">
        <input className="field" style={{ flex: 1 }} value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search a title or author" onKeyDown={(event) => event.key === "Enter" && search()} />
        <button className="btn" onClick={search}>Search</button>
      </div>
      <div className="toolbar-row" style={{ marginTop: 10 }}>
        <button className="quiet-btn" onClick={() => setScanner(true)}>Scan ISBN</button>
        <button className="quiet-btn" onClick={() => setImportOpen(true)}>Import</button>
        <Link href="/series" className="quiet-btn" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>Series</Link>
        <button className="quiet-btn" onClick={() => setJar(true)}>TBR Jar</button>
      </div>
      {message && <p className="muted">{message}</p>}

      {hits.length > 0 && (
        <section style={{ marginTop: 16 }}>
          <h2 className="serif">Results</h2>
          <div style={{ display: "grid", gap: 8 }}>
            {hits.map((hit) => (
              <div key={`${hit.title}-${hit.isbn13}`} className="card" style={{ display: "flex", gap: 10, padding: 10 }}>
                {hit.coverUrl && <img src={shelfCoverSrc(hit.coverUrl)} alt="" width={42} height={64} loading="lazy" decoding="async" style={{ objectFit: "cover" }} />}
                <div style={{ flex: 1 }}>
                  <strong className="serif">{hit.title}</strong>
                  <div className="muted">{hit.authors.join(", ")}</div>
                </div>
                <button className="btn" onClick={() => addHit(hit)}>Add</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="segmented" role="group" aria-label="Library view" style={{ marginTop: 16 }}>
        <button className={view === "tbr" ? "on" : ""} onClick={() => setView("tbr")}>To read</button>
        <button className={view === "dnf" ? "on" : ""} onClick={() => setView("dnf")}>DNF</button>
      </div>
      <div className="filter-bar">
        <label className="format-filter" htmlFor="tbr-mood">
          <span>Mood</span>
          <select id="tbr-mood" className="format-pill" value={trope} onChange={(event) => setTrope(event.target.value)}>
            <option value="">All moods</option>
            {TROPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="format-filter" htmlFor="tbr-format">
          <span>Format</span>
          <select id="tbr-format" className="format-pill" value={formatFilter} onChange={(event) => setFormatFilter(event.target.value)}>
            <option value="">All formats</option>
            <option value="kindle">Kindle / E-book</option>
            <option value="hardcover">Hardcover</option>
            <option value="paperback">Paperback</option>
            <option value="audiobook">Audiobook</option>
            <option value="special_edition">Special Edition</option>
          </select>
        </label>
      </div>
      <section style={{ marginTop: 8, display: "grid", gap: 8 }}>
        {books.filter((book) => book.status === (view === "dnf" ? "dnf" : "want_to_read") && (!trope || book.tropes.includes(trope)) && (!formatFilter || book.format === formatFilter)).map((book) => (
          <div key={book.itemId} className="card" style={{ display: "flex", gap: 10, padding: 10, alignItems: "center" }}>
            {book.coverUrl && <img src={shelfCoverSrc(book.coverUrl)} alt="" width={42} height={64} loading="lazy" decoding="async" style={{ objectFit: "cover" }} />}
            <button className="reading-title" style={{ flex: 1, textAlign: "left" }} onClick={() => setActive(book)}>
              <strong className="serif">{book.title}</strong>
              <div className="muted">{book.authors.join(", ")}{book.owned ? " · Owned" : ""}{book.rating ? ` · ${formatRating(book.rating, ratingScale)}${ratingScale === "decimal" ? "/10" : "★"}` : ""}{book.loanedTo ? ` · Lent to ${book.loanedTo}` : ""}</div>
              <FormatBadge format={book.format} />
              {view === "dnf" && <div className="muted">{book.dnfPage ? `Stopped on page ${book.dnfPage}` : "Did not finish"}{book.dnfReason ? ` · ${book.dnfReason}` : ""}</div>}
              <div className="chip-row" style={{ paddingBottom: 0 }}>
                {book.tropes.map((item) => <span key={item} className="badge">{item}</span>)}
              </div>
            </button>
            <div style={{ display: "grid", gap: 6 }}>
              <button className="btn" onClick={async () => {
                await api(`/api/library/${book.itemId}`, { method: "PATCH", body: JSON.stringify({ status: "reading" }) });
                setMessage(`Started ${book.title}.`);
                await reload();
              }}>Start Reading</button>
              <button className="chip" onClick={async () => {
                const roomId = window.sessionStorage.getItem("bookdrift-room");
                const data = await api<{ placement?: { message: string; placed: boolean } | null }>(`/api/library/${book.itemId}`, {
                  method: "PATCH",
                  body: JSON.stringify({ owned: true, placeOwned: true, roomId }),
                });
                setNotice({
                  message: data.placement?.message ?? "Saved to Unplaced Books",
                  placed: Boolean(data.placement?.placed),
                });
                await reload();
              }}>{book.owned ? "Owned" : "I Own This"}</button>
            </div>
          </div>
        ))}
        {view === "tbr" && !books.some((book) => book.status === "want_to_read") && <p className="muted">Your TBR is empty. Search or scan a book to add one.</p>}
        {view === "dnf" && !books.some((book) => book.status === "dnf") && <p className="muted">No unfinished books are archived here.</p>}
      </section>
      {jar && <TbrJar books={books} onClose={() => setJar(false)} onChanged={reload} />}
      {notice && <PlacementToast notice={notice} onClose={() => setNotice(null)} />}

      {scanner && <IsbnScanner isbn={isbn} setIsbn={setIsbn} onLookup={lookup} onClose={() => setScanner(false)} />}
      {importOpen && (
        <>
          <div className="backdrop" onClick={() => setImportOpen(false)} />
          <div className="sheet">
            <div className="sheet-head"><h2 className="serif">Import books</h2><button className="chip" onClick={() => setImportOpen(false)}>Close</button></div>
            <KindleImport onImported={reload} />
          </div>
        </>
      )}
      {active && <BookDetailSheet book={books.find((book) => book.itemId === active.itemId) ?? active} onClose={() => setActive(null)} onChanged={reload} />}
    </AppChrome>
  );
}
