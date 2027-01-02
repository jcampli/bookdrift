"use client";

import { useEffect, useState } from "react";
import type { BookView } from "@/lib/library";

const QUICK = [10, 25, 50, 75, 100];

export function ProgressBar({ value }: { value: number }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="progress-track" aria-hidden="true">
      <div className="progress-fill" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function ProgressEditor({
  book,
  onSave,
}: {
  book: BookView;
  onSave: (patch: { progressPercent?: number; currentPage?: number | null; currentChapter?: number | null; totalPages?: number | null }) => Promise<void>;
}) {
  const [percent, setPercent] = useState(book.progressPercent);
  const [page, setPage] = useState(book.currentPage?.toString() ?? "");
  const [chapter, setChapter] = useState(book.currentChapter?.toString() ?? "");
  const [total, setTotal] = useState((book.totalPages ?? book.pageCount)?.toString() ?? "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPercent(book.progressPercent);
    setPage(book.currentPage?.toString() ?? "");
    setChapter(book.currentChapter?.toString() ?? "");
    setTotal((book.totalPages ?? book.pageCount)?.toString() ?? "");
  }, [book.progressPercent, book.currentPage, book.currentChapter, book.totalPages, book.pageCount]);

  async function save(next: { progressPercent?: number; currentPage?: number | null; currentChapter?: number | null; totalPages?: number | null }) {
    setBusy(true);
    try {
      await onSave(next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="progress-editor">
      <div className="progress-readout">
        <strong>{percent}% read</strong>
        <span className="muted">{total ? `Page ${page || 0} of ${total}` : "Pages optional"}</span>
      </div>
      <ProgressBar value={percent} />
      <input
        className="progress-slider"
        type="range"
        min={0}
        max={100}
        value={percent}
        aria-label="Percent read"
        onChange={(event) => setPercent(Number(event.target.value))}
        onPointerUp={() => save({ progressPercent: percent, totalPages: total ? Number(total) : null })}
        onKeyUp={() => save({ progressPercent: percent, totalPages: total ? Number(total) : null })}
      />
      <div className="quick-row">
        {QUICK.map((value) => (
          <button key={value} className={`chip ${percent === value ? "on" : ""}`} disabled={busy} onClick={() => {
            setPercent(value);
            if (total) setPage(String(Math.round((value / 100) * Number(total))));
            save({ progressPercent: value, totalPages: total ? Number(total) : null });
          }}>{value}%</button>
        ))}
      </div>
      <div className="page-row">
        <label>
          <span className="muted">Percent</span>
          <input className="field" inputMode="numeric" value={percent} onChange={(event) => setPercent(Number(event.target.value) || 0)} onBlur={() => save({ progressPercent: percent, totalPages: total ? Number(total) : null })} />
        </label>
        <label>
          <span className="muted">Page</span>
          <input className="field" inputMode="numeric" value={page} onChange={(event) => setPage(event.target.value)} onBlur={() => {
            const currentPage = page.trim() === "" ? null : Number(page);
            save({ currentPage, totalPages: total ? Number(total) : null });
          }} />
        </label>
        <label>
          <span className="muted">Chapter</span>
          <input className="field" inputMode="numeric" value={chapter} onChange={(event) => setChapter(event.target.value)} onBlur={() => {
            const currentChapter = chapter.trim() === "" ? null : Number(chapter);
            save({ currentChapter });
          }} />
        </label>
        <label>
          <span className="muted">Total</span>
          <input className="field" inputMode="numeric" value={total} onChange={(event) => setTotal(event.target.value)} onBlur={() => save({ totalPages: total ? Number(total) : null, currentPage: page ? Number(page) : null })} />
        </label>
      </div>
    </div>
  );
}
