"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppChrome } from "./AppChrome";
import { BookDetailSheet } from "./BookDetailSheet";
import { CozyRead } from "./CozyRead";
import { FocusTimer } from "./FocusTimer";
import { shelfCoverSrc } from "@/lib/cover-url";
import type { BillingState } from "./PlusModal";
import { PlusModal } from "./PlusModal";
import { ProgressEditor } from "./ProgressEditor";
import { ShareStudio } from "./ShareStudio";
import { api } from "./api";
import type { BookView } from "@/lib/library";
import { FormatBadge } from "./FormatBadge";
import { publishWidgetSnapshot } from "@/lib/widget-native";
import { formatRating, type RatingScale } from "@/lib/rating-scale";

export function ReadingPage() {
  const params = useSearchParams();
  const [books, setBooks] = useState<BookView[]>([]);
  const [active, setActive] = useState<BookView | null>(null);
  const [cozy, setCozy] = useState<BookView | null>(null);
  const [focus, setFocus] = useState<BookView | null>(null);
  const [plus, setPlus] = useState(false);
  const [billing, setBilling] = useState<BillingState | null>(null);
  const [share, setShare] = useState(false);
  const [message, setMessage] = useState("");
  const [ratingScale, setRatingScale] = useState<RatingScale>("half");

  async function reload() {
    const data = await api<{ books: BookView[] }>("/api/library");
    setBooks(data.books);
    setActive((current) => data.books.find((book) => book.itemId === current?.itemId) ?? null);
    void publishWidgetSnapshot(data.books);
    const billingData = await api<{ billing: BillingState }>("/api/billing").catch(() => null);
    if (billingData) setBilling(billingData.billing);
    const me = await api<{ user: { ratingScale?: RatingScale } }>("/api/auth/me").catch(() => null);
    if (me?.user.ratingScale === "decimal") setRatingScale("decimal");
  }

  useEffect(() => {
    reload().catch((error: Error) => setMessage(error.message));
  }, []);

  useEffect(() => {
    const itemId = params.get("item");
    if (!itemId || !books.length) return;
    const book = books.find((entry) => entry.itemId === itemId);
    if (book) setActive(book);
  }, [books, params]);

  const reading = books.filter((book) => book.status === "reading");

  return (
    <AppChrome>
      <h1 className="serif page-title">Now</h1>
      <p className="muted page-lead">The books open on your table.</p>
      <div className="toolbar-row" style={{ marginBottom: 14 }}>
        <button className="quiet-btn" onClick={() => setShare(true)}>Share card</button>
        {reading[0] && <button className="btn" onClick={() => setFocus(reading[0])}>Focus</button>}
        {reading[0] && <button className="quiet-btn" onClick={() => setCozy(reading[0])}>Cozy Read</button>}
      </div>
      {message && <p>{message}</p>}
      <div className="reading-list">
        {reading.map((book) => (
          <article key={book.itemId} className="card reading-card">
            <button className="reading-cover" onClick={() => setActive(book)}>
              {book.coverUrl ? <img src={shelfCoverSrc(book.coverUrl)} alt="" loading="lazy" decoding="async" /> : <span style={{ background: book.palette[0] }} />}
            </button>
            <div className="reading-body">
              <button className="reading-title" onClick={() => setActive(book)}>
                <strong className="serif">{book.title}</strong>
                <span className="muted">{book.authors.join(", ")}</span>
                <FormatBadge format={book.format} />
                {book.rating ? <span className="muted">{formatRating(book.rating, ratingScale)}{ratingScale === "decimal" ? "/10" : "★"}</span> : null}
                <span className="chip-row" style={{ paddingBottom: 0 }}>
                  {book.tropes.map((trope) => <span key={trope} className="badge">{trope}</span>)}
                </span>
              </button>
              <button className="chip" onClick={() => setFocus(book)}>Focus</button>
              <button className="chip" onClick={() => setCozy(book)}>Cozy Read</button>
              <ProgressEditor
                book={book}
                onSave={async (patch) => {
                  setBooks((current) => current.map((item) => item.itemId === book.itemId ? { ...item, ...patch } : item));
                  try {
                    await api(`/api/library/${book.itemId}`, { method: "PATCH", body: JSON.stringify(patch) });
                  } catch (error) {
                    setMessage(error instanceof Error ? error.message : "Could not save progress.");
                    await reload();
                  }
                }}
              />
              {book.progressPercent >= 100 && (
                <div className="finish-callout">
                  <button className="btn" onClick={async () => {
                    setBooks((current) => current.map((item) => item.itemId === book.itemId ? { ...item, status: "finished", owned: true } : item));
                    try {
                      await api(`/api/library/${book.itemId}`, { method: "PATCH", body: JSON.stringify({ status: "finished", owned: true }) });
                    } catch (error) {
                      setMessage(error instanceof Error ? error.message : "Could not mark that finished.");
                      await reload();
                    }
                  }}>Mark finished</button>
                  <button className="chip" onClick={async () => {
                    setBooks((current) => current.map((item) => item.itemId === book.itemId ? { ...item, status: "finished", owned: true, loved: true } : item));
                    try {
                      await api(`/api/library/${book.itemId}`, { method: "PATCH", body: JSON.stringify({ status: "finished", owned: true, loved: true }) });
                    } catch (error) {
                      setMessage(error instanceof Error ? error.message : "Could not mark that finished.");
                      await reload();
                    }
                  }}>Finished and loved</button>
                </div>
              )}
            </div>
          </article>
        ))}
        {!reading.length && <p className="muted">Nothing is in progress. Start a book from your TBR.</p>}
      </div>
      {active && <BookDetailSheet book={active} onClose={() => setActive(null)} onChanged={reload} />}
      {cozy && <CozyRead book={cozy} onClose={() => setCozy(null)} onChanged={reload} />}
      {focus && <FocusTimer book={focus} plus={Boolean(billing?.plus)} onClose={() => setFocus(null)} onChanged={reload} onUpgrade={() => setPlus(true)} />}
      {plus && billing && <PlusModal billing={billing} onClose={() => setPlus(false)} onChanged={reload} />}
      {share && <ShareStudio books={books} onClose={() => setShare(false)} />}
    </AppChrome>
  );
}
