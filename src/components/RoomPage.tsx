"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AppChrome } from "./AppChrome";
import { RoomScene } from "./RoomScene";
import { api } from "./api";
import type { BookView } from "@/lib/library";
import type { RoomView } from "@/lib/shelves";
import { ARTS, LAMPS, LIGHTING, PLANTS, RUGS, SHELVES, TEMPLATES, TRINKETS, WALLS, WINDOWS } from "@/lib/rooms";

type TrinketState = { id: string; name: string; unlocked: boolean; unlock?: string; core: boolean };

export function RoomPage() {
  const [rooms, setRooms] = useState<RoomView[]>([]);
  const [books, setBooks] = useState<BookView[]>([]);
  const [trinkets, setTrinkets] = useState<TrinketState[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [moveMode, setMoveMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const [panel, setPanel] = useState<"none" | "decor" | "unplaced" | "book" | "trinkets" | "new">("none");
  const [activeBook, setActiveBook] = useState<BookView | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  async function reload() {
    const data = await api<{ rooms: RoomView[]; books: BookView[]; trinkets: TrinketState[] }>("/api/rooms");
    setRooms(data.rooms);
    setBooks(data.books);
    setTrinkets(data.trinkets);
    setRoomId((current) => current ?? data.rooms[0]?.id ?? null);
  }

  useEffect(() => {
    reload().catch((err: Error) => setError(err.message));
  }, []);

  const room = rooms.find((item) => item.id === roomId) ?? rooms[0];
  const unplaced = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return books.filter((book) => !book.placement && (!needle || book.title.toLowerCase().includes(needle) || book.authors.join(" ").toLowerCase().includes(needle)));
  }, [books, query]);

  function selectBook(id: string | null) {
    selectedRef.current = id;
    setSelectedId(id);
  }

  async function drop(shelfId: string, slotIndex: number) {
    const itemId = selectedRef.current;
    if (!itemId) return;
    await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId, shelfId, slotIndex }) });
    selectBook(null);
    await reload();
  }

  async function patchRoom(patch: Record<string, string | string[]>) {
    if (!room) return;
    const data = await api<{ rooms: RoomView[] }>(`/api/rooms/${room.id}`, { method: "PATCH", body: JSON.stringify(patch) });
    setRooms(data.rooms);
  }

  return (
    <AppChrome>
      {error && <p>{error}</p>}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 10 }}>
        {rooms.map((item) => (
          <button key={item.id} className={`chip ${item.id === room?.id ? "on" : ""}`} onClick={() => setRoomId(item.id)}>{item.name}</button>
        ))}
        <button className="chip" onClick={() => setPanel("new")}>New room</button>
      </div>

      {room && (
        <RoomScene
          room={room}
          books={books}
          interactive
          moveMode={moveMode}
          selectedId={selectedId}
          onSelectBook={(book) => selectBook(book.itemId)}
          onDropSlot={async (shelfId, slotIndex) => {
            if (!selectedId) return;
            await drop(shelfId, slotIndex);
          }}
          onBookTap={(book) => {
            setActiveBook(book);
            setPanel("book");
          }}
        />
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button className={`chip ${moveMode ? "on" : ""}`} onClick={() => { setMoveMode((value) => !value); selectBook(null); }}>
          {moveMode ? "Move mode on" : "Tap to move"}
        </button>
        <button className="chip" onClick={() => setPanel("decor")}>Decorate</button>
        <button className="chip" onClick={() => setPanel("unplaced")}>Unplaced · {books.filter((book) => !book.placement).length}</button>
        <button className="chip" onClick={() => setPanel("trinkets")}>Trinkets</button>
      </div>
      {moveMode && <p className="muted">Tap a book, then tap a slot. Scrolling stays free.</p>}

      {panel !== "none" && <div className="backdrop" onClick={() => setPanel("none")} />}

      {panel === "decor" && room && (
        <div className="sheet">
          <div className="sheet-head"><h2 className="serif">Decorate</h2><button className="chip" onClick={() => setPanel("none")}>Close</button></div>
          <Zone label="Template" value={room.templateId} options={TEMPLATES.map((item) => ({ id: item.id, name: item.name }))} onPick={(id) => {
            const template = TEMPLATES.find((item) => item.id === id);
            if (!template) return;
            patchRoom({
              templateId: template.id,
              wall: template.wall,
              windowView: template.windowView,
              lighting: template.lighting,
              shelfStyle: template.shelfStyle,
              rug: template.rug,
              lamp: template.lamp,
              plants: template.plants,
              art: template.art,
            });
          }} />
          <Zone label="Wall" value={room.wall} options={WALLS} onPick={(wall) => patchRoom({ wall })} />
          <Zone label="Window" value={room.windowView} options={WINDOWS} onPick={(windowView) => patchRoom({ windowView })} />
          <Zone label="Light" value={room.lighting} options={LIGHTING} onPick={(lighting) => patchRoom({ lighting })} />
          <Zone label="Shelves" value={room.shelfStyle} options={SHELVES} onPick={(shelfStyle) => patchRoom({ shelfStyle })} />
          <Zone label="Rug" value={room.rug} options={RUGS} onPick={(rug) => patchRoom({ rug })} />
          <Zone label="Lamp" value={room.lamp} options={LAMPS} onPick={(lamp) => patchRoom({ lamp })} />
          <Zone label="Plants" value={room.plants} options={PLANTS} onPick={(plants) => patchRoom({ plants })} />
          <Zone label="Art" value={room.art} options={ARTS} onPick={(art) => patchRoom({ art })} />
          <p className="muted">Shelf objects</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {TRINKETS.filter((item) => item.core || trinkets.find((trinket) => trinket.id === item.id)?.unlocked).map((item) => {
              const on = room.trinkets.includes(item.id);
              return (
                <button key={item.id} className={`chip ${on ? "on" : ""}`} onClick={() => {
                  const next = on ? room.trinkets.filter((id) => id !== item.id) : [...room.trinkets, item.id];
                  patchRoom({ trinkets: next });
                }}>{item.name}</button>
              );
            })}
          </div>
        </div>
      )}

      {panel === "unplaced" && room && (
        <div className="sheet">
          <div className="sheet-head"><h2 className="serif">Unplaced library</h2><button className="chip" onClick={() => setPanel("none")}>Close</button></div>
          <input className="field" placeholder="Search unplaced books" value={query} onChange={(event) => setQuery(event.target.value)} />
          <button className="btn" style={{ marginTop: 10 }} onClick={async () => {
            await api(`/api/rooms/${room.id}`, { method: "POST", body: "{}" });
            await reload();
            setPanel("none");
          }}>Auto-arrange onto shelf</button>
          <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
            {unplaced.map((book) => (
              <button key={book.itemId} className="card" style={{ textAlign: "left", padding: 10, display: "flex", gap: 10 }} onClick={() => {
                selectBook(book.itemId);
                setMoveMode(true);
                setPanel("none");
              }}>
                {book.coverUrl && <img src={book.coverUrl} alt="" width={36} height={54} style={{ objectFit: "cover" }} />}
                <span><strong className="serif">{book.title}</strong><br /><span className="muted">{book.authors.join(", ")}</span></span>
              </button>
            ))}
            {!unplaced.length && <p className="muted">Every book has a place, or nothing matches.</p>}
          </div>
        </div>
      )}

      {panel === "trinkets" && (
        <div className="sheet">
          <div className="sheet-head"><h2 className="serif">Milestones & trinkets</h2><button className="chip" onClick={() => setPanel("none")}>Close</button></div>
          {trinkets.map((item) => (
            <div key={item.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
              <strong>{item.name}</strong>
              <div className="muted">{item.unlocked ? "Unlocked" : item.unlock || "Locked"}</div>
            </div>
          ))}
        </div>
      )}

      {panel === "book" && activeBook && (
        <BookSheet book={activeBook} onClose={() => setPanel("none")} onChanged={reload} />
      )}

      {panel === "new" && (
        <div className="sheet">
          <h2 className="serif">New room</h2>
          {TEMPLATES.map((template) => (
            <button key={template.id} className="card" style={{ display: "block", width: "100%", textAlign: "left", padding: 12, marginBottom: 8 }} onClick={async () => {
              const data = await api<{ rooms: RoomView[] }>("/api/rooms", { method: "POST", body: JSON.stringify({ name: template.name, templateId: template.id }) });
              setRooms(data.rooms);
              setPanel("none");
            }}>
              <strong className="serif">{template.name}</strong>
              <div className="muted">{template.blurb}</div>
            </button>
          ))}
        </div>
      )}
    </AppChrome>
  );
}

function Zone({ label, value, options, onPick }: { label: string; value: string; options: { id: string; name: string }[]; onPick: (id: string) => void }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="muted" style={{ marginBottom: 6 }}>{label}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {options.map((option) => (
          <button key={option.id} className={`chip ${value === option.id ? "on" : ""}`} onClick={() => onPick(option.id)}>{option.name}</button>
        ))}
      </div>
    </div>
  );
}

function BookSheet({ book, onClose, onChanged }: { book: BookView; onClose: () => void; onChanged: () => Promise<void> }) {
  const [status, setStatus] = useState(book.status);
  const [rating, setRating] = useState(book.rating ?? 0);
  const [notes, setNotes] = useState(book.notes);
  const [editions, setEditions] = useState<{ id: string; publisher: string; cover_url: string; isbn13: string | null }[]>([]);

  useEffect(() => {
    api<{ editions: { id: string; publisher: string; cover_url: string; isbn13: string | null }[] }>(`/api/library/${book.itemId}`)
      .then((data) => setEditions(data.editions))
      .catch(() => undefined);
  }, [book.itemId]);

  return (
    <div className="sheet">
      <div className="sheet-head"><h2 className="serif">{book.title}</h2><button className="chip" onClick={onClose}>Close</button></div>
      <p className="muted">{book.authors.join(", ")}</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {["reading", "finished", "want_to_read", "dnf"].map((value) => (
          <button key={value} className={`chip ${status === value ? "on" : ""}`} onClick={() => setStatus(value)}>{value.replaceAll("_", " ")}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6, margin: "12px 0" }}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button key={value} className={`chip ${rating === value ? "on" : ""}`} onClick={() => setRating(value)}>{value}★</button>
        ))}
      </div>
      <textarea className="field" rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Notes" />
      {editions.length > 1 && (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", marginTop: 10 }}>
          {editions.map((edition) => (
            <button key={edition.id} className="chip" onClick={async () => {
              await api(`/api/library/${book.itemId}`, { method: "PATCH", body: JSON.stringify({ editionId: edition.id }) });
              await onChanged();
            }}>{edition.publisher || edition.isbn13 || "Edition"}</button>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button className="btn" onClick={async () => {
          await api(`/api/library/${book.itemId}`, { method: "PATCH", body: JSON.stringify({ status, rating: rating || null, notes }) });
          await onChanged();
          onClose();
        }}>Save</button>
        <button className="btn secondary" onClick={async () => {
          await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId: book.itemId, unplace: true }) });
          await onChanged();
          onClose();
        }}>Return to unplaced</button>
      </div>
    </div>
  );
}
