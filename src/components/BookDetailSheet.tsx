"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import type { BookView } from "@/lib/library";
import { BOOK_FORMATS, formatLabel } from "@/lib/book-format";
import { openInKindle } from "@/lib/kindle-open";
import { FormatBadge } from "./FormatBadge";
import { DISPLAY_MODES, EDITION_TAGS, FEATURED_SPRAYED_EDGES, PAGE_TABS, TROPES } from "@/lib/flair";
import { api } from "./api";
import { CozyRead } from "./CozyRead";
import { FocusTimer } from "./FocusTimer";
import { ProgressEditor } from "./ProgressEditor";
import { BuddyReads } from "./BuddyReads";
import { ReadingPlaylists } from "./ReadingPlaylists";
import Link from "next/link";
import { PlacementToast, type PlacementNotice } from "./PlacementToast";
import { CopyPhotos } from "./CopyPhotos";
import { BookCloseupPhoto } from "./BookCloseupPhoto";
import { displayRating, formatRating, storedFromDisplay, type RatingScale } from "@/lib/rating-scale";

type Quote = { id: string; body: string; page: number | null };

export function BookDetailSheet({
  book,
  onClose,
  onChanged,
  showUnplace,
  companions,
  onMounted,
}: {
  book: BookView;
  onClose: () => void;
  onChanged: () => Promise<void>;
  showUnplace?: boolean;
  companions?: BookView[];
  onMounted?: () => void;
}) {
  const [status, setStatus] = useState(book.status);
  const [rating, setRating] = useState(book.rating ?? 0);
  const [ratingScale, setRatingScale] = useState<RatingScale>("half");
  const [decimalDraft, setDecimalDraft] = useState("");
  const [notes, setNotes] = useState(book.notes);
  const [reflection, setReflection] = useState(book.reflection);
  const [owned, setOwned] = useState(book.owned);
  const [loved, setLoved] = useState(book.loved);
  const [sprayedEdge, setSprayedEdge] = useState(book.sprayedEdge);
  const [sprayedEdgeColor, setSprayedEdgeColor] = useState(book.sprayedEdgeColor || "#c9a227");
  const [editionTag, setEditionTag] = useState(book.editionTag || "standard");
  const [displayMode, setDisplayMode] = useState(book.placement?.displayMode ?? (book.placement?.faceOut ? "face" : "spine"));
  const [pageTabs, setPageTabs] = useState(book.pageTabs);
  const [favoriteSeal, setFavoriteSeal] = useState(book.favoriteSeal);
  const [tropes, setTropes] = useState(book.tropes);
  const [live, setLive] = useState(book);
  const [editions, setEditions] = useState<{ id: string; publisher: string; cover_url: string; isbn13: string | null }[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [quoteBody, setQuoteBody] = useState("");
  const [quotePage, setQuotePage] = useState("");
  const [cozy, setCozy] = useState(false);
  const [focus, setFocus] = useState(false);
  const [stackPick, setStackPick] = useState<string[]>(book.placement?.stackIds ?? []);
  const [copied, setCopied] = useState("");
  const [seriesName, setSeriesName] = useState(book.seriesName);
  const [seriesNumber, setSeriesNumber] = useState(book.seriesNumber?.toString() ?? "");
  const [seriesTotal, setSeriesTotal] = useState(book.seriesTotal?.toString() ?? "");
  const [dnfPage, setDnfPage] = useState(book.dnfPage?.toString() ?? "");
  const [dnfReason, setDnfReason] = useState(book.dnfReason);
  const [loanedTo, setLoanedTo] = useState(book.loanedTo);
  const [noteKind, setNoteKind] = useState<"character" | "world" | "plot">("character");
  const [noteName, setNoteName] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [worldNotes, setWorldNotes] = useState<{ id: string; kind: string; name: string; note: string }[]>([]);
  const [notice, setNotice] = useState<PlacementNotice | null>(null);
  const [closing, setClosing] = useState(false);
  const [detailsReady, setDetailsReady] = useState(false);
  const [photoReady, setPhotoReady] = useState(false);

  useLayoutEffect(() => {
    onMounted?.();
  }, [onMounted]);

  useEffect(() => {
    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (!cancelled) setDetailsReady(true);
      });
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [book.itemId]);

  useEffect(() => {
    setPhotoReady(false);
    const timer = window.setTimeout(() => setPhotoReady(true), 1600);
    return () => window.clearTimeout(timer);
  }, [book.itemId]);

  function requestClose() {
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      onClose();
      return;
    }
    setClosing(true);
    window.setTimeout(onClose, 280);
  }

  useEffect(() => {
    setLive(book);
    setStatus(book.status);
    setOwned(book.owned);
    setLoved(book.loved);
    setRating(book.rating ?? 0);
    setSprayedEdge(book.sprayedEdge);
    setSprayedEdgeColor(book.sprayedEdgeColor || "#c9a227");
    setEditionTag(book.editionTag || "standard");
    setDisplayMode(book.placement?.displayMode ?? (book.placement?.faceOut ? "face" : "spine"));
    setPageTabs(book.pageTabs);
    setFavoriteSeal(book.favoriteSeal);
    setTropes(book.tropes);
    setReflection(book.reflection);
    setStackPick(book.placement?.stackIds ?? []);
    setSeriesName(book.seriesName);
    setSeriesNumber(book.seriesNumber?.toString() ?? "");
    setSeriesTotal(book.seriesTotal?.toString() ?? "");
    setDnfPage(book.dnfPage?.toString() ?? "");
    setDnfReason(book.dnfReason);
    setLoanedTo(book.loanedTo);
  }, [book]);

  useEffect(() => {
    if (!detailsReady) return;
    api<{ user: { ratingScale?: RatingScale } }>("/api/auth/me")
      .then((data) => setRatingScale(data.user.ratingScale === "decimal" ? "decimal" : "half"))
      .catch(() => undefined);
  }, [detailsReady]);

  useEffect(() => {
    if (!detailsReady) return;
    api<{ notes: { id: string; kind: string; name: string; note: string }[] }>(`/api/notes?itemId=${encodeURIComponent(book.itemId)}`)
      .then((data) => setWorldNotes(data.notes))
      .catch(() => undefined);
  }, [book.itemId, detailsReady]);

  useEffect(() => {
    if (!detailsReady) return;
    api<{ editions: { id: string; publisher: string; cover_url: string; isbn13: string | null }[]; quotes: Quote[] }>(`/api/library/${book.itemId}`)
      .then((data) => {
        setEditions(data.editions);
        setQuotes(data.quotes);
      })
      .catch(() => undefined);
  }, [book.itemId, detailsReady]);

  async function patch(body: Record<string, unknown>) {
    const becomingOwned = body.owned === true && !owned;
    const roomId = typeof window !== "undefined" ? window.sessionStorage.getItem("bookdrift-room") : null;
    const data = await api<{ book: BookView; placement?: { message: string; placed: boolean } | null }>(`/api/library/${book.itemId}`, {
      method: "PATCH",
      body: JSON.stringify(becomingOwned ? { ...body, placeOwned: true, roomId } : body),
    });
    setLive(data.book);
    setStatus(data.book.status);
    setOwned(data.book.owned);
    setLoved(data.book.loved);
    setRating(data.book.rating ?? 0);
    if (data.placement) setNotice({ message: data.placement.message, placed: data.placement.placed });
    await onChanged();
  }

  const previewBook = { ...live, sprayedEdge, sprayedEdgeColor };

  return (
    <>
    <div className={`backdrop book-backdrop ${closing ? "is-closing" : ""}`} onClick={requestClose} />
    <div className={`sheet book-closeup ${closing ? "is-closing" : ""}`} role="dialog" aria-label={book.title}>
      <div className="sheet-head"><h2 className="serif">{book.title}</h2><button className="chip" onClick={requestClose}>Close</button></div>
      <p className="muted">{book.authors.join(", ")}</p>
      <div className="chip-row" style={{ paddingBottom: 8 }}>
        <FormatBadge format={live.format} />
        {live.seriesName && <span className="badge">{live.seriesName}{live.seriesNumber ? ` · ${live.seriesNumber}` : ""}{live.seriesTotal ? ` of ${live.seriesTotal}` : ""}</span>}
      </div>
      <BookCloseupPhoto book={previewBook} onPhoto={() => setPhotoReady(true)} />
      <div className="book-closeup-facts">
        <span>{live.rating ? `${formatRating(live.rating, ratingScale)}${ratingScale === "decimal" ? " / 10" : " stars"}` : "Unrated"}</span>
        <span>{live.progressPercent > 0 ? `${Math.round(live.progressPercent)}% read` : labelFor(live.status)}</span>
        {live.currentPage && live.totalPages ? <span>Page {live.currentPage} of {live.totalPages}</span> : null}
      </div>
      {live.tropes.length > 0 && (
        <div className="chip-row" style={{ paddingBottom: 8 }}>
          {live.tropes.map((trope) => <span key={trope} className="badge">{trope}</span>)}
        </div>
      )}
      {book.description && <p className="book-closeup-description">{book.description}</p>}
      {photoReady ? <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {["reading", "finished", "want_to_read", "dnf"].map((value) => (
          <button key={value} className={`chip ${status === value ? "on" : ""}`} onClick={() => setStatus(value)}>{labelFor(value)}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <button className={`chip ${owned ? "on" : ""}`} onClick={() => {
          if (!owned) void patch({ owned: true });
          else setOwned(false);
        }}>{owned ? "Owned" : "Mark owned"}</button>
        <button className={`chip ${loved ? "on" : ""}`} onClick={() => setLoved((value) => !value)}>{loved ? "Loved" : "Mark loved"}</button>
        <button className="chip" onClick={() => setFocus(true)}>Focus</button>
        <button className="chip" onClick={() => setCozy(true)}>Cozy Read</button>
        {(status === "reading" || status === "want_to_read") && (
          <button className="quiet-btn" onClick={() => openInKindle(book.title, book.authors, live.asin)}>Open in Kindle</button>
        )}
      </div>
      <p className="muted" style={{ marginTop: 12 }}>Format</p>
      <div className="chip-row format-pills" role="group" aria-label="Format">
        {BOOK_FORMATS.map((format) => (
          <button key={format} className={`chip ${live.format === format ? "on" : ""}`} onClick={() => patch({ format })}>{formatLabel(format)}</button>
        ))}
      </div>
      {status === "dnf" && (
        <div style={{ marginTop: 10 }}>
          <input className="field" inputMode="numeric" value={dnfPage} onChange={(event) => setDnfPage(event.target.value)} placeholder="Page stopped" />
          <input className="field" style={{ marginTop: 8 }} value={dnfReason} onChange={(event) => setDnfReason(event.target.value)} placeholder="Short reason" />
        </div>
      )}
      <div className="toolbar-row" style={{ marginTop: 12 }}>
        <button className="quiet-btn" onClick={() => patch({ reread: true })}>Log a Re-read</button>
        <span className="muted">{live.status === "finished" || live.rereadCount > 0 ? `Read ${1 + live.rereadCount}×` : "Not finished yet"}</span>
      </div>
      <p className="muted" style={{ marginTop: 12 }}>Loan tracker</p>
      {live.loanedTo ? (
        <div className="toolbar-row">
          <span>Lent to {live.loanedTo}{live.loanedAt ? ` · ${live.loanedAt}` : ""}</span>
          <button className="quiet-btn" onClick={() => patch({ loanedTo: "" })}>Mark Returned</button>
        </div>
      ) : (
        <div className="toolbar-row">
          <input className="field" style={{ flex: 1 }} value={loanedTo} onChange={(event) => setLoanedTo(event.target.value)} placeholder="Lent to Sarah" />
          <button className="quiet-btn" onClick={() => patch({ loanedTo, loanedAt: new Date().toISOString().slice(0, 10) })}>Save loan</button>
        </div>
      )}
      <p className="muted" style={{ marginTop: 12 }}>Characters & World</p>
      <div style={{ display: "grid", gap: 8 }}>
        {worldNotes.map((item) => (
          <div key={item.id} className="card" style={{ padding: 10 }}>
            <strong className="serif">{item.name}</strong>
            <div className="muted">{item.kind === "world" ? "World" : item.kind === "plot" ? "Plot" : "Character"}</div>
            <div>{item.note}</div>
            <button className="chip" style={{ marginTop: 6 }} onClick={async () => {
              await api(`/api/notes?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
              setWorldNotes((current) => current.filter((note) => note.id !== item.id));
            }}>Remove</button>
          </div>
        ))}
      </div>
      <div className="segmented" role="group" aria-label="Note kind" style={{ marginTop: 8 }}>
        <button className={noteKind === "character" ? "on" : ""} onClick={() => setNoteKind("character")}>Character</button>
        <button className={noteKind === "world" ? "on" : ""} onClick={() => setNoteKind("world")}>World</button>
        <button className={noteKind === "plot" ? "on" : ""} onClick={() => setNoteKind("plot")}>Plot</button>
      </div>
      <input className="field" style={{ marginTop: 8 }} value={noteName} onChange={(event) => setNoteName(event.target.value)} placeholder="Name or place" />
      <input className="field" style={{ marginTop: 8 }} value={noteBody} onChange={(event) => setNoteBody(event.target.value)} placeholder="Who they are, or the lore" />
      <button className="quiet-btn" style={{ marginTop: 8 }} onClick={async () => {
        const data = await api<{ note: { id: string; kind: string; name: string; note: string } }>("/api/notes", { method: "POST", body: JSON.stringify({ itemId: book.itemId, kind: noteKind, name: noteName, note: noteBody }) });
        setWorldNotes((current) => [...current, data.note]);
        setNoteName("");
        setNoteBody("");
      }}>Add note</button>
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
      <p className="muted" style={{ marginBottom: 6 }}>Rating</p>
      {ratingScale === "decimal" ? (
        <div className="decimal-rating">
          <label className="muted">Precise score, 1.0 to 10.0</label>
          <input
            className="field"
            inputMode="decimal"
            value={decimalDraft || (rating ? displayRating(rating, "decimal").toFixed(1) : "")}
            onChange={(event) => {
              const next = event.target.value;
              setDecimalDraft(next);
              const parsed = Number(next);
              if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 10) setRating(storedFromDisplay(parsed, "decimal"));
            }}
            placeholder="8.4"
          />
          <button className="chip" onClick={() => { setRating(0); setDecimalDraft(""); }}>Clear</button>
        </div>
      ) : (
        <div className="half-stars">
          {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((value) => (
            <button key={value} className={`chip ${rating === value ? "on" : ""}`} onClick={() => setRating(value)}>{value}</button>
          ))}
          <button className="chip" onClick={() => setRating(0)}>Clear</button>
        </div>
      )}
      <p className="muted">Moods & tropes</p>
      <div className="chip-row">
        {TROPES.map((trope) => (
          <button key={trope} className={`chip ${tropes.includes(trope) ? "on" : ""}`} onClick={() => setTropes((current) => current.includes(trope) ? current.filter((item) => item !== trope) : [...current, trope])}>{trope}</button>
        ))}
      </div>
      <p className="muted">Special edition</p>
      <div className="chip-row">
        {EDITION_TAGS.map((tag) => (
          <button key={tag.id} className={`chip ${editionTag === tag.id ? "on" : ""}`} onClick={() => setEditionTag(tag.id)}>{tag.name}</button>
        ))}
      </div>
      {book.placement && (
        <>
          <p className="muted">On the shelf</p>
          <div className="chip-row">
            {DISPLAY_MODES.map((mode) => (
              <button key={mode.id} className={`chip ${displayMode === mode.id && !book.placement?.stacked ? "on" : ""}`} onClick={async () => {
                setDisplayMode(mode.id);
                try {
                  await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId: book.itemId, displayMode: mode.id }) });
                  await onChanged();
                } catch {
                  setDisplayMode(book.placement?.displayMode ?? (book.placement?.faceOut ? "face" : "spine"));
                }
              }}>{mode.name}</button>
            ))}
          </div>
        </>
      )}
      <p className="muted">Sprayed edges</p>
      <div className="chip-row">
        {FEATURED_SPRAYED_EDGES.map((edge) => (
          <button key={edge.id} className={`chip ${sprayedEdge === edge.id ? "on" : ""}`} onClick={() => setSprayedEdge(edge.id)}>{edge.name}</button>
        ))}
      </div>
      {sprayedEdge === "custom" && (
        <label className="toolbar-row" style={{ marginTop: 8 }}>
          <span className="muted">Custom edge color</span>
          <input type="color" value={sprayedEdgeColor} onChange={(event) => setSprayedEdgeColor(event.target.value)} />
        </label>
      )}
      {detailsReady ? (
        <CopyPhotos book={live} onSaved={async (next) => {
          setLive(next);
          await onChanged();
        }} />
      ) : null}
      <p className="muted">Annotation tabs</p>
      <div className="chip-row">
        {PAGE_TABS.map((tab) => (
          <button key={tab.id} className={`chip ${pageTabs === tab.id ? "on" : ""}`} onClick={() => setPageTabs(tab.id)}>{tab.name}</button>
        ))}
      </div>
      <button className={`chip ${favoriteSeal ? "on" : ""}`} onClick={() => setFavoriteSeal((value) => !value)}>{favoriteSeal ? "Gold seal on" : "All-time favorite seal"}</button>
      {showUnplace && book.placement && companions && (
        <div style={{ marginTop: 12 }}>
          <p className="muted">Stack your own books, lying flat</p>
          <div className="chip-row">
            {companions.filter((item) => item.itemId !== book.itemId).slice(0, 8).map((item) => (
              <button key={item.itemId} className={`chip ${stackPick.includes(item.itemId) ? "on" : ""}`} onClick={() => setStackPick((current) => current.includes(item.itemId) ? current.filter((id) => id !== item.itemId) : current.length < 3 ? [...current, item.itemId] : current)}>{item.title}</button>
            ))}
          </div>
          <button className="chip" onClick={async () => {
            await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId: book.itemId, stacked: true, stackIds: stackPick }) });
            await onChanged();
          }}>Horizontal Stack</button>
          {book.placement.stacked && (
            <button className="chip" onClick={async () => {
              await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId: book.itemId, stacked: false, stackIds: [] }) });
              await onChanged();
            }}>Stand the stack back up</button>
          )}
        </div>
      )}
      <p className="muted" style={{ marginTop: 12 }}>Series</p>
      <input className="field" value={seriesName} onChange={(event) => setSeriesName(event.target.value)} placeholder="Series name" />
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <input className="field" inputMode="numeric" value={seriesNumber} onChange={(event) => setSeriesNumber(event.target.value)} placeholder="Book #" />
        <input className="field" inputMode="numeric" value={seriesTotal} onChange={(event) => setSeriesTotal(event.target.value)} placeholder="of #" />
      </div>
      {seriesName && <p className="muted">{seriesNumber || "?"} of {seriesTotal || "?"} · <Link href="/series">Series Progress</Link></p>}
      {detailsReady ? <div style={{ marginTop: 12 }}><BuddyReads workId={book.workId} /></div> : null}
      {detailsReady ? <div style={{ marginTop: 12 }}><ReadingPlaylists bookItemId={book.itemId} compact /></div> : null}
      <textarea className="field" rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Notes" />
      <textarea className="field" style={{ marginTop: 8 }} rows={3} value={reflection} onChange={(event) => setReflection(event.target.value)} placeholder="Mini-review" />
      <p className="muted" style={{ marginTop: 12 }}>Saved quotes</p>
      <div style={{ display: "grid", gap: 8 }}>
        {quotes.map((quote) => (
          <div key={quote.id} className="card" style={{ padding: 10 }}>
            <div>{quote.body}</div>
            <div className="muted">{quote.page ? `Page ${quote.page}` : "No page"}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              <button className="chip" onClick={async () => {
                await navigator.clipboard.writeText(quote.body);
                setCopied(quote.id);
              }}>{copied === quote.id ? "Copied" : "Copy"}</button>
              <button className="chip" onClick={async () => {
                await api("/api/quotes", { method: "POST", body: JSON.stringify({ deleteId: quote.id }) });
                setQuotes((current) => current.filter((item) => item.id !== quote.id));
              }}>Remove</button>
            </div>
          </div>
        ))}
      </div>
      <textarea className="field" style={{ marginTop: 8 }} rows={2} value={quoteBody} onChange={(event) => setQuoteBody(event.target.value)} placeholder="Save a favorite line" />
      <input className="field" style={{ marginTop: 8 }} inputMode="numeric" value={quotePage} onChange={(event) => setQuotePage(event.target.value)} placeholder="Page number" />
      <button className="chip" style={{ marginTop: 8 }} onClick={async () => {
        const data = await api<{ quote: Quote }>("/api/quotes", { method: "POST", body: JSON.stringify({ itemId: book.itemId, body: quoteBody, page: quotePage ? Number(quotePage) : null }) });
        setQuotes((current) => [data.quote, ...current]);
        setQuoteBody("");
        setQuotePage("");
      }}>Save quote</button>
      {editions.length > 1 && (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 10 }}>
          {editions.map((edition) => (
            <button key={edition.id} className="chip" onClick={() => patch({ editionId: edition.id })}>{edition.publisher || edition.isbn13 || "Edition"}</button>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button className="btn" onClick={async () => {
          await patch({ status, rating: rating || null, notes, owned, loved, sprayedEdge, sprayedEdgeColor, editionTag, pageTabs, favoriteSeal, tropes, reflection, seriesName, seriesNumber: seriesNumber ? Number(seriesNumber) : null, seriesTotal: seriesTotal ? Number(seriesTotal) : null, dnfPage: dnfPage ? Number(dnfPage) : null, dnfReason });
          requestClose();
        }}>Save</button>
        {showUnplace && (
          <button className="btn secondary" onClick={async () => {
            await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId: book.itemId, unplace: true }) });
            await onChanged();
            requestClose();
          }}>Return to unplaced</button>
        )}
      </div>
      </> : null}
      {cozy && <CozyRead book={live} onClose={() => setCozy(false)} onChanged={onChanged} />}
      {focus && <FocusTimer book={live} onClose={() => setFocus(false)} onChanged={onChanged} />}
      {notice && <PlacementToast notice={notice} onClose={() => setNotice(null)} />}
    </div>
    </>
  );
}

function labelFor(status: string): string {
  if (status === "want_to_read") return "TBR";
  if (status === "reading") return "Currently reading";
  if (status === "finished") return "Finished";
  return "Did not finish";
}

