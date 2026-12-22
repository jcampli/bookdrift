"use client";

import { useEffect, useRef, useState } from "react";
import { AppChrome } from "./AppChrome";
import { api } from "./api";
import type { BookView } from "@/lib/library";
import { TROPES } from "@/lib/flair";
import Link from "next/link";
import { TbrJar } from "./TbrJar";
import { PlacementToast, type PlacementNotice } from "./PlacementToast";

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
  const fileRef = useRef<HTMLInputElement>(null);

  async function reload() {
    const data = await api<{ books: BookView[] }>("/api/library");
    setBooks(data.books);
  }

  useEffect(() => {
    reload().catch((error: Error) => setMessage(error.message));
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

  async function lookup() {
    const data = await api<{ hit: Hit }>(`/api/isbn?isbn=${encodeURIComponent(isbn)}`);
    setHits([data.hit]);
    setScanner(false);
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
        <button className="quiet-btn" onClick={() => fileRef.current?.click()}>Import CSV</button>
        <Link href="/series" className="quiet-btn" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>Series</Link>
        <button className="quiet-btn" onClick={() => setJar(true)}>TBR Jar</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const form = new FormData();
          form.set("file", file);
          const data = await api<{ imported: number; format: string }>("/api/import", { method: "POST", body: form });
          setMessage(`Imported ${data.imported} books from ${data.format}.`);
          await reload();
        }} />
      </div>
      {message && <p className="muted">{message}</p>}

      {hits.length > 0 && (
        <section style={{ marginTop: 16 }}>
          <h2 className="serif">Results</h2>
          <div style={{ display: "grid", gap: 8 }}>
            {hits.map((hit) => (
              <div key={`${hit.title}-${hit.isbn13}`} className="card" style={{ display: "flex", gap: 10, padding: 10 }}>
                {hit.coverUrl && <img src={hit.coverUrl} alt="" width={42} height={64} style={{ objectFit: "cover" }} />}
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
      <div className="toolbar-row" style={{ marginTop: 12 }}>
        <label className="muted" htmlFor="tbr-mood">Mood</label>
        <select id="tbr-mood" className="filter-select" value={trope} onChange={(event) => setTrope(event.target.value)}>
          <option value="">All moods</option>
          {TROPES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      <section style={{ marginTop: 8, display: "grid", gap: 8 }}>
        {books.filter((book) => book.status === (view === "dnf" ? "dnf" : "want_to_read") && (!trope || book.tropes.includes(trope))).map((book) => (
          <div key={book.itemId} className="card" style={{ display: "flex", gap: 10, padding: 10, alignItems: "center" }}>
            {book.coverUrl && <img src={book.coverUrl} alt="" width={42} height={64} style={{ objectFit: "cover" }} />}
            <div style={{ flex: 1 }}>
              <strong className="serif">{book.title}</strong>
              <div className="muted">{book.authors.join(", ")}{book.owned ? " · Owned" : ""}{book.rating ? ` · ${book.rating}★` : ""}{book.loanedTo ? ` · Lent to ${book.loanedTo}` : ""}</div>
              {view === "dnf" && <div className="muted">{book.dnfPage ? `Stopped on page ${book.dnfPage}` : "Did not finish"}{book.dnfReason ? ` · ${book.dnfReason}` : ""}</div>}
              <div className="chip-row" style={{ paddingBottom: 0 }}>
                {book.tropes.map((item) => <span key={item} className="badge">{item}</span>)}
              </div>
            </div>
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

      {scanner && <Scanner isbn={isbn} setIsbn={setIsbn} onLookup={lookup} onClose={() => setScanner(false)} onFound={(value) => { setIsbn(value); }} />}
    </AppChrome>
  );
}

function Scanner({ isbn, setIsbn, onLookup, onClose, onFound }: { isbn: string; setIsbn: (value: string) => void; onLookup: () => void; onClose: () => void; onFound: (value: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState("Point the camera at an ISBN barcode.");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: number | null = null;
    let stopped = false;

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const Detector = (window as unknown as { BarcodeDetector?: new (options: { formats: string[] }) => { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
        if (Detector && videoRef.current) {
          const detector = new Detector({ formats: ["ean_13", "ean_8", "upc_a"] });
          timer = window.setInterval(async () => {
            if (!videoRef.current || stopped) return;
            const codes = await detector.detect(videoRef.current).catch(() => []);
            if (codes[0]?.rawValue) {
              onFound(codes[0].rawValue);
              setStatus(`Found ${codes[0].rawValue}`);
            }
          }, 500);
          return;
        }
        const { Html5Qrcode } = await import("html5-qrcode");
        const scanner = new Html5Qrcode("bookdrift-scanner");
        await scanner.start({ facingMode: "environment" }, { fps: 8, qrbox: 220 }, (text) => {
          onFound(text);
          setStatus(`Found ${text}`);
        }, () => undefined);
        (window as unknown as { bookdriftScanner?: { stop: () => Promise<void> } }).bookdriftScanner = scanner;
      } catch {
        setStatus("Camera unavailable. Type the ISBN instead.");
      }
    }
    start();
    return () => {
      stopped = true;
      if (timer) window.clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      const scanner = (window as unknown as { bookdriftScanner?: { stop: () => Promise<void> } }).bookdriftScanner;
      scanner?.stop().catch(() => undefined);
    };
  }, [onFound]);

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet">
        <h2 className="serif">Scan a barcode</h2>
        <p className="muted">{status}</p>
        <video ref={videoRef} playsInline muted style={{ width: "100%", borderRadius: 12, background: "#111", minHeight: 180 }} />
        <div id="bookdrift-scanner" />
        <input className="field" style={{ marginTop: 10 }} value={isbn} onChange={(event) => setIsbn(event.target.value)} placeholder="Or type an ISBN" />
        <button className="btn" style={{ marginTop: 10 }} onClick={onLookup}>Look up ISBN</button>
      </div>
    </>
  );
}
