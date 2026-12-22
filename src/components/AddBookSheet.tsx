"use client";

import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";
import type { BillingState } from "./PlusModal";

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

export function AddBookSheet({
  roomId,
  roomName,
  billing,
  onClose,
  onAdded,
  onLimit,
}: {
  roomId: string;
  roomName: string;
  billing: BillingState | null;
  onClose: () => void;
  onAdded: () => Promise<void>;
  onLimit: () => void;
}) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [isbn, setIsbn] = useState("");
  const [scanner, setScanner] = useState(false);
  const [message, setMessage] = useState("");
  const [pick, setPick] = useState<Hit | null>(null);
  const [mode, setMode] = useState<"search" | "isbn" | "shelf">("search");
  const [photo, setPhoto] = useState("");
  const [batch, setBatch] = useState("");
  const [scanNote, setScanNote] = useState("");
  const [matches, setMatches] = useState<{ title: string; authors: string[]; hit: Hit | null; selected: boolean }[]>([]);
  const [scanning, setScanning] = useState(false);

  async function search() {
    const data = await api<{ hits: Hit[] }>(`/api/search?q=${encodeURIComponent(q)}`);
    setHits(data.hits);
  }

  async function lookup() {
    const data = await api<{ hit: Hit }>(`/api/isbn?isbn=${encodeURIComponent(isbn)}`);
    setHits([data.hit]);
    setScanner(false);
  }

  async function add(hit: Hit, mode: "shelf" | "tbr" | "reading") {
    try {
      await api("/api/library", {
        method: "POST",
        body: JSON.stringify({
          hit,
          status: mode === "reading" ? "reading" : mode === "tbr" ? "want_to_read" : "finished",
          owned: mode === "shelf",
          roomId: mode === "shelf" ? roomId : undefined,
        }),
      });
      setMessage(mode === "shelf" ? `${hit.title} is on ${roomName}.` : mode === "reading" ? `${hit.title} is now reading.` : `${hit.title} is on your TBR.`);
      setPick(null);
      await onAdded();
    } catch (error) {
      if (error instanceof ApiError && error.code === "BOOK_LIMIT_REACHED") onLimit();
      else setMessage(error instanceof Error ? error.message : "Could not add that book.");
    }
  }

  const counter = billing?.plus ? "Bookdrift+ · unlimited books" : `${billing?.bookCount ?? 0} / ${billing?.bookLimit ?? 25} free books`;

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet">
        <div className="sheet-head"><h2 className="serif">Add Book</h2><button className="chip" onClick={onClose}>Close</button></div>
        <p className="muted">{counter}</p>
        <div className="segmented" role="tablist" aria-label="Add book method" style={{ width: "100%", marginBottom: 12 }}>
          <button className={mode === "search" ? "on" : ""} onClick={() => setMode("search")}>Search</button>
          <button className={mode === "isbn" ? "on" : ""} onClick={() => { setMode("isbn"); setScanner(true); }}>Scan ISBN</button>
          <button className={mode === "shelf" ? "on" : ""} onClick={() => setMode("shelf")}>Snap Shelf Photo</button>
        </div>
        {mode === "search" && (
          <div style={{ display: "flex", gap: 8 }}>
            <input className="field" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search title or author" onKeyDown={(event) => event.key === "Enter" && search()} />
            <button className="btn" onClick={search}>Search</button>
          </div>
        )}
        {mode === "shelf" && (
          <ShelfScan
            photo={photo}
            batch={batch}
            note={scanNote}
            matches={matches}
            scanning={scanning}
            onPhoto={async (file) => {
              setScanning(true);
              setScanNote("");
              try {
                const image = await compressShelfPhoto(file);
                setPhoto(image);
                const data = await api<{ mode: string; matches: { title: string; authors: string[]; hit: Hit | null }[]; note?: string }>("/api/shelf-scan", {
                  method: "POST",
                  body: JSON.stringify({ image }),
                });
                setMatches(data.matches.map((item) => ({ ...item, selected: Boolean(item.hit) })));
                setScanNote(data.mode === "manual_assist"
                  ? "Automatic spine recognition turns on when OPENAI_API_KEY is set. Type or paste titles below to add them in one tap."
                  : data.matches.length ? "Check the books to add." : "No titles were readable. Paste them below.");
              } catch (error) {
                setScanNote(error instanceof Error ? error.message : "Could not read that photo.");
              } finally {
                setScanning(false);
              }
            }}
            onBatch={setBatch}
            onFind={async () => {
              setScanning(true);
              try {
                const titles = batch.split("\n").map((line) => line.trim()).filter(Boolean);
                const data = await api<{ matches: { title: string; authors: string[]; hit: Hit | null }[] }>("/api/shelf-scan", {
                  method: "POST",
                  body: JSON.stringify({ titles }),
                });
                setMatches(data.matches.map((item) => ({ ...item, selected: Boolean(item.hit) })));
              } catch (error) {
                setScanNote(error instanceof Error ? error.message : "Could not match those titles.");
              } finally {
                setScanning(false);
              }
            }}
            onToggle={(index) => setMatches((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, selected: !item.selected } : item))}
            onAdd={async () => {
              const chosen = matches.filter((item) => item.selected && item.hit);
              try {
                for (const item of chosen) {
                  if (item.hit) await add(item.hit, "shelf");
                }
                setMessage(chosen.length ? `Added ${chosen.length} book${chosen.length === 1 ? "" : "s"} to ${roomName}.` : "Choose at least one matched book.");
              } catch (error) {
                if (error instanceof ApiError && error.code === "BOOK_LIMIT_REACHED") onLimit();
                else setMessage(error instanceof Error ? error.message : "Could not add those books.");
              }
            }}
          />
        )}
        {message && <p className="muted">{message}</p>}
        <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
          {hits.map((hit) => (
            <div key={`${hit.title}-${hit.isbn13}`} className="card" style={{ display: "flex", gap: 10, padding: 10 }}>
              {hit.coverUrl && <img src={hit.coverUrl} alt="" width={42} height={64} style={{ objectFit: "cover" }} />}
              <div style={{ flex: 1 }}>
                <strong className="serif">{hit.title}</strong>
                <div className="muted">{hit.authors.join(", ")}</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  <button className="btn" onClick={() => add(hit, "shelf")}>Add to this shelf</button>
                  <button className="chip" onClick={() => setPick(hit)}>More</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {pick && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            <button className="chip" onClick={() => add(pick, "tbr")}>Add to TBR</button>
            <button className="chip" onClick={() => add(pick, "reading")}>Currently Reading</button>
          </div>
        )}
        {(scanner || mode === "isbn") && <MiniScanner isbn={isbn} setIsbn={setIsbn} onLookup={lookup} onClose={() => { setScanner(false); setMode("search"); }} onFound={setIsbn} />}
      </div>
    </>
  );
}

async function compressShelfPhoto(file: File): Promise<string> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not read that photo.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Could not read that photo."));
      reader.readAsDataURL(file);
    });
  }
}

function ShelfScan({
  photo,
  batch,
  note,
  matches,
  scanning,
  onPhoto,
  onBatch,
  onFind,
  onToggle,
  onAdd,
}: {
  photo: string;
  batch: string;
  note: string;
  matches: { title: string; authors: string[]; hit: Hit | null; selected: boolean }[];
  scanning: boolean;
  onPhoto: (file: File) => Promise<void>;
  onBatch: (value: string) => void;
  onFind: () => Promise<void>;
  onToggle: (index: number) => void;
  onAdd: () => Promise<void>;
}) {
  return (
    <div className="shelf-scan">
      {photo && <img className="shelf-photo" src={photo} alt="Shelf photo" />}
      <label className="quiet-btn shelf-photo-btn">
        {photo ? "Choose another photo" : "Take or choose a shelf photo"}
        <input type="file" accept="image/*" capture="environment" hidden onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onPhoto(file);
        }} />
      </label>
      {scanning && <p className="muted">Reading the shelf…</p>}
      {note && <p className="muted">{note}</p>}
      <textarea className="field" rows={4} value={batch} onChange={(event) => onBatch(event.target.value)} placeholder={"One title per line\nPiranesi\nCirce"} />
      <button className="quiet-btn" style={{ marginTop: 8 }} onClick={() => void onFind()} disabled={scanning || !batch.trim()}>Find these books</button>
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        {matches.map((item, index) => (
          <label key={`${item.title}-${index}`} className="card scan-match">
            <input type="checkbox" checked={item.selected} disabled={!item.hit} onChange={() => onToggle(index)} />
            <span>
              <strong className="serif">{item.hit?.title ?? item.title}</strong>
              <span className="muted">{item.hit ? item.authors.join(", ") : "No catalog match yet"}</span>
            </span>
          </label>
        ))}
      </div>
      {matches.length > 0 && <button className="btn" style={{ marginTop: 10 }} onClick={() => void onAdd()}>Add selected to shelf</button>}
    </div>
  );
}

function MiniScanner({ isbn, setIsbn, onLookup, onClose, onFound }: { isbn: string; setIsbn: (value: string) => void; onLookup: () => void; onClose: () => void; onFound: (value: string) => void }) {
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
        }
      } catch {
        setStatus("Camera unavailable. Type the ISBN instead.");
      }
    }
    start();
    return () => {
      stopped = true;
      if (timer) window.clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onFound]);

  return (
    <div style={{ marginTop: 12 }}>
      <p className="muted">{status}</p>
      <video ref={videoRef} playsInline muted style={{ width: "100%", borderRadius: 12, background: "#111", minHeight: 140 }} />
      <input className="field" style={{ marginTop: 10 }} value={isbn} onChange={(event) => setIsbn(event.target.value)} placeholder="Or type an ISBN" />
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button className="btn" onClick={onLookup}>Look up ISBN</button>
        <button className="chip" onClick={onClose}>Cancel scan</button>
      </div>
    </div>
  );
}
