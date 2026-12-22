"use client";

import { useEffect, useState } from "react";
import type { BookView } from "@/lib/library";
import { api } from "./api";
import { ProgressEditor } from "./ProgressEditor";

export function BookDetailSheet({
  book,
  onClose,
  onChanged,
  showUnplace,
}: {
  book: BookView;
  onClose: () => void;
  onChanged: () => Promise<void>;
  showUnplace?: boolean;
}) {
  const [status, setStatus] = useState(book.status);
  const [rating, setRating] = useState(book.rating ?? 0);
  const [notes, setNotes] = useState(book.notes);
  const [owned, setOwned] = useState(book.owned);
  const [loved, setLoved] = useState(book.loved);
  const [live, setLive] = useState(book);
  const [editions, setEditions] = useState<{ id: string; publisher: string; cover_url: string; isbn13: string | null }[]>([]);

  useEffect(() => {
    setLive(book);
    setStatus(book.status);
    setOwned(book.owned);
    setLoved(book.loved);
  }, [book]);

  useEffect(() => {
    api<{ editions: { id: string; publisher: string; cover_url: string; isbn13: string | null }[] }>(`/api/library/${book.itemId}`)
      .then((data) => setEditions(data.editions))
      .catch(() => undefined);
  }, [book.itemId]);

  async function patch(body: Record<string, unknown>) {
    const data = await api<{ book: BookView }>(`/api/library/${book.itemId}`, { method: "PATCH", body: JSON.stringify(body) });
    setLive(data.book);
    setStatus(data.book.status);
    setOwned(data.book.owned);
    setLoved(data.book.loved);
    await onChanged();
  }

  return (
    <div className="sheet">
      <div className="sheet-head"><h2 className="serif">{book.title}</h2><button className="chip" onClick={onClose}>Close</button></div>
      <p className="muted">{book.authors.join(", ")}</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {["reading", "finished", "want_to_read", "dnf"].map((value) => (
          <button key={value} className={`chip ${status === value ? "on" : ""}`} onClick={() => setStatus(value)}>{labelFor(value)}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <button className={`chip ${owned ? "on" : ""}`} onClick={() => setOwned((value) => !value)}>{owned ? "Owned" : "Mark owned"}</button>
        <button className={`chip ${loved ? "on" : ""}`} onClick={() => setLoved((value) => !value)}>{loved ? "Loved" : "Mark loved"}</button>
      </div>
      {(status === "reading" || live.progressPercent > 0) && (
        <ProgressEditor book={live} onSave={(progress) => patch(progress)} />
      )}
      {live.progressPercent >= 100 && status !== "finished" && (
        <div className="finish-callout">
          <p>You reached the last page.</p>
          <button className="btn" onClick={() => patch({ status: "finished", owned: true })}>Mark finished</button>
          <button className="chip" onClick={() => patch({ status: "finished", owned: true, loved: true })}>Finished and loved</button>
        </div>
      )}
      <div style={{ display: "flex", gap: 6, margin: "12px 0" }}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button key={value} className={`chip ${rating === value ? "on" : ""}`} onClick={() => setRating(value)}>{value}★</button>
        ))}
      </div>
      <textarea className="field" rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Notes" />
      {editions.length > 1 && (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 10 }}>
          {editions.map((edition) => (
            <button key={edition.id} className="chip" onClick={() => patch({ editionId: edition.id })}>{edition.publisher || edition.isbn13 || "Edition"}</button>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button className="btn" onClick={async () => {
          await patch({ status, rating: rating || null, notes, owned, loved });
          onClose();
        }}>Save</button>
        {showUnplace && (
          <button className="btn secondary" onClick={async () => {
            await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId: book.itemId, unplace: true }) });
            await onChanged();
            onClose();
          }}>Return to unplaced</button>
        )}
      </div>
    </div>
  );
}

function labelFor(status: string): string {
  if (status === "want_to_read") return "TBR";
  if (status === "reading") return "Currently reading";
  if (status === "finished") return "Finished";
  return "Did not finish";
}
