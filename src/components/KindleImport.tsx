"use client";

import { useRef, useState } from "react";
import { api } from "./api";

type Summary = {
  source: string;
  added: number;
  matched: number;
  skipped: number;
  highlights: number;
  notes: number;
  limitReached: boolean;
  books: { title: string; authors: string[]; status: string; highlights: number; notes: number }[];
};

type ImportTab = "goodreads" | "storygraph" | "fable" | "kobo" | "kindle";

const SOURCE_LABEL: Record<ImportTab, string> = {
  goodreads: "Goodreads",
  storygraph: "StoryGraph",
  fable: "Fable",
  kobo: "Kobo",
  kindle: "Kindle",
};

export function KindleImport({ onImported, initialTab = "kindle" }: { onImported?: () => Promise<void> | void; initialTab?: ImportTab }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<ImportTab>(initialTab);
  const [message, setMessage] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [pending, setPending] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(file: File, commit: boolean) {
    const form = new FormData();
    form.set("file", file);
    if (commit) form.set("commit", "1");
    setBusy(true);
    try {
      if (tab !== "kindle") {
        const data = await api<{ imported: number; format: string }>("/api/import", { method: "POST", body: form });
        setMessage(`Imported ${data.imported} books from ${data.format}.`);
        setSummary(null);
        await onImported?.();
        return;
      }
      const data = await api<{ preview: boolean; summary: Summary }>("/api/import/kindle", { method: "POST", body: form });
      setSummary(data.summary);
      setPending(commit ? null : file);
      setMessage(commit
        ? `Imported ${data.summary.added} Kindle books, ${data.summary.highlights} highlights, and ${data.summary.notes} notes.`
        : "Review the Kindle preview, then import.");
      if (commit) await onImported?.();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not read that file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="kindle-import">
      <div className="chip-row" role="tablist" aria-label="Import source" style={{ marginBottom: 10 }}>
        {(Object.keys(SOURCE_LABEL) as ImportTab[]).map((id) => (
          <button key={id} className={`chip ${tab === id ? "on" : ""}`} onClick={() => { setTab(id); setSummary(null); }}>{SOURCE_LABEL[id]}</button>
        ))}
      </div>
      {tab === "kindle" ? (
        <div className="muted" style={{ marginBottom: 10 }}>
          <p>Highlights: connect the Kindle to a computer and upload <strong>My Clippings.txt</strong>, or export a notebook from the Kindle app as HTML or CSV.</p>
          <p>Library: request your Amazon data and upload the Kindle library CSV. Books are tagged Kindle and matched to titles already on your shelves.</p>
        </div>
      ) : tab === "fable" ? (
        <p className="muted">Fable has no export button. Upload a ShelfBridge or Fable Xport CSV, including the Goodreads-style file or the detailed Fable CSV.</p>
      ) : tab === "kobo" ? (
        <p className="muted">Upload a Kobo CSV with Title, Attribution, ISBN, and ReadStatus, or the KoboReader.sqlite file from the hidden .kobo folder.</p>
      ) : (
        <p className="muted">Upload a {SOURCE_LABEL[tab]} CSV export.</p>
      )}
      <button className="quiet-btn" disabled={busy} onClick={() => fileRef.current?.click()}>
        {tab === "kindle" ? "Choose Kindle file" : tab === "kobo" ? "Choose Kobo file" : "Choose CSV"}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept={tab === "kindle" ? ".txt,.csv,.html,.htm,text/plain,text/csv,text/html" : tab === "kobo" ? ".csv,.sqlite,text/csv,application/vnd.sqlite3,application/x-sqlite3" : ".csv,text/csv"}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void send(file, tab !== "kindle");
        }}
      />
      {message && <p className="muted">{message}</p>}
      {summary && (
        <div className="card" style={{ padding: 10, marginTop: 8 }}>
          <strong className="serif">Kindle preview</strong>
          <p className="muted">{summary.books.length} books · {summary.highlights} highlights · {summary.notes} notes · {summary.matched} already on your shelves</p>
          <div style={{ display: "grid", gap: 6, maxHeight: 180, overflow: "auto" }}>
            {summary.books.slice(0, 12).map((book) => (
              <div key={`${book.title}-${book.authors.join(",")}`}>
                <strong>{book.title}</strong>
                <div className="muted">{book.authors.join(", ") || "Unknown"} · {book.status} · {book.highlights} highlights · {book.notes} notes</div>
              </div>
            ))}
          </div>
          {pending && (
            <button className="btn" style={{ marginTop: 8 }} disabled={busy} onClick={() => void send(pending, true)}>
              Import these Kindle books
            </button>
          )}
          {summary.limitReached && <p className="muted">Some new books were skipped. Highlights for books already in your library were still saved.</p>}
        </div>
      )}
    </div>
  );
}
