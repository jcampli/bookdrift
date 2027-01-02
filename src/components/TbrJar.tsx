"use client";

import { useMemo, useState } from "react";
import type { BookView } from "@/lib/library";
import { TROPES } from "@/lib/flair";
import { api } from "./api";
import { haptic } from "@/lib/native";
import { shelfCoverSrc } from "@/lib/cover-url";

const SLIP_COLORS = ["#f3d2b8", "#d7e3d4", "#f0e2b8", "#e7cfc4", "#d5dde8", "#ead7c8"];

export function TbrJar({
  books,
  onClose,
  onChanged,
}: {
  books: BookView[];
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const [mood, setMood] = useState("");
  const [length, setLength] = useState<"any" | "short" | "medium" | "epic">("any");
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [drawn, setDrawn] = useState<BookView | null>(null);
  const [drawing, setDrawing] = useState(false);

  const eligible = useMemo(() => {
    return books.filter((book) => {
      if (book.status !== "want_to_read") return false;
      if (ownedOnly && !book.owned) return false;
      if (mood && !book.tropes.includes(mood)) return false;
      const pages = book.totalPages ?? book.pageCount ?? 0;
      if (length === "short" && !(pages > 0 && pages < 300)) return false;
      if (length === "medium" && !(pages >= 300 && pages <= 450)) return false;
      if (length === "epic" && !(pages > 450)) return false;
      return true;
    });
  }, [books, mood, length, ownedOnly]);

  function draw() {
    if (!eligible.length) return;
    void haptic("medium");
    setDrawing(true);
    setDrawn(null);
    window.setTimeout(() => {
      const pick = eligible[Math.floor(Math.random() * eligible.length)];
      setDrawn(pick);
      setDrawing(false);
    }, 700);
  }

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet">
        <div className="sheet-head"><h2 className="serif">TBR Jar</h2><button className="chip" onClick={onClose}>Close</button></div>
        <p className="muted">What should I read next?</p>
        <div className="jar-stage" aria-hidden="true">
          <svg viewBox="0 0 220 180" className="jar-art">
            <ellipse cx="110" cy="168" rx="62" ry="8" fill="rgba(48,36,24,0.08)" />
            <path d="M62 58 h96 v78 q0 28 -48 28 q-48 0 -48 -28 z" fill="#f7fbff" stroke="#c9b7a4" strokeWidth="2" />
            <path d="M70 70 h80 v62 q0 18 -40 18 q-40 0 -40 -18 z" fill="#eef6fb" opacity="0.7" />
            {eligible.slice(0, 8).map((book, index) => (
              <g key={book.itemId} transform={`translate(${78 + (index % 4) * 16} ${108 + Math.floor(index / 4) * 18}) rotate(${index % 2 ? 12 : -10})`}>
                <rect width="22" height="14" rx="2" fill={SLIP_COLORS[index % SLIP_COLORS.length]} stroke="#c4a88a" />
              </g>
            ))}
            <rect x="78" y="42" width="64" height="16" rx="4" fill="#efe4d4" stroke="#c9b7a4" />
            <path d="M74 58 h72" stroke="#fff" strokeOpacity="0.7" />
          </svg>
          {drawing && <div className="jar-slip"> </div>}
        </div>
        <label className="muted" htmlFor="jar-mood">Mood</label>
        <select id="jar-mood" className="filter-select" style={{ width: "100%", margin: "6px 0 10px" }} value={mood} onChange={(event) => setMood(event.target.value)}>
          <option value="">Any mood</option>
          {TROPES.map((trope) => <option key={trope} value={trope}>{trope}</option>)}
        </select>
        <div className="segmented" role="group" aria-label="Page length" style={{ width: "100%", marginBottom: 10 }}>
          {([["any", "Any"], ["short", "Short"], ["medium", "Medium"], ["epic", "Epic"]] as const).map(([id, label]) => (
            <button key={id} className={length === id ? "on" : ""} onClick={() => setLength(id)}>{label}</button>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 0 }}>Short under 300 pages, medium 300–450, epic 450+.</p>
        <button className={`chip ${ownedOnly ? "on" : ""}`} onClick={() => setOwnedOnly((value) => !value)}>{ownedOnly ? "Owned only" : "Any TBR book"}</button>
        <p className="muted">{eligible.length} slip{eligible.length === 1 ? "" : "s"} in the jar.</p>
        <button className="btn" onClick={draw} disabled={!eligible.length || drawing}>{drawing ? "Drawing…" : "Draw a Slip"}</button>
        {drawn && (
          <div className="card jar-reveal">
            {drawn.coverUrl && <img src={shelfCoverSrc(drawn.coverUrl)} alt="" width={64} height={96} decoding="async" />}
            <div>
              <strong className="serif">{drawn.title}</strong>
              <div className="muted">{drawn.authors.join(", ")}</div>
              <div className="muted">{drawn.totalPages ?? drawn.pageCount ?? "—"} pages</div>
              <div className="toolbar-row" style={{ marginTop: 8 }}>
                <button className="btn" onClick={async () => {
                  await api(`/api/library/${drawn.itemId}`, { method: "PATCH", body: JSON.stringify({ status: "reading" }) });
                  await onChanged();
                  onClose();
                }}>Start Reading</button>
                <button className="quiet-btn" onClick={draw}>Draw Again</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
