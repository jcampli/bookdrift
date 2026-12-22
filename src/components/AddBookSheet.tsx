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
        <div style={{ display: "flex", gap: 8 }}>
          <input className="field" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search title or author" onKeyDown={(event) => event.key === "Enter" && search()} />
          <button className="btn" onClick={search}>Search</button>
        </div>
        <button className="chip" style={{ marginTop: 10 }} onClick={() => setScanner(true)}>Scan ISBN</button>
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
        {scanner && <MiniScanner isbn={isbn} setIsbn={setIsbn} onLookup={lookup} onClose={() => setScanner(false)} onFound={setIsbn} />}
      </div>
    </>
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
