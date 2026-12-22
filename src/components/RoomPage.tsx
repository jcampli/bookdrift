"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AppChrome } from "./AppChrome";
import { BookDetailSheet } from "./BookDetailSheet";
import { RoomScene } from "./RoomScene";
import { ShareStudio } from "./ShareStudio";
import { TROPES } from "@/lib/flair";
import { LIGHTING } from "@/lib/rooms";
import { lightingMode } from "@/lib/room-types";
import { DecorThumb } from "./room-art";
import { api, ApiError } from "./api";
import type { BookView } from "@/lib/library";
import type { RoomView } from "@/lib/shelves";
import { ARTS, LAMPS, PLANTS, RUGS, SHELVES, TEMPLATES, TRINKETS, WALLS, WINDOWS } from "@/lib/rooms";
import { AddBookSheet } from "./AddBookSheet";
import { DecorShop } from "./DecorShop";
import { PlusModal, type BillingState } from "./PlusModal";
import { SeriesPanel } from "./SeriesPanel";
import Link from "next/link";

type TrinketState = { id: string; name: string; unlocked: boolean; unlock?: string; core: boolean };

export function RoomPage() {
  const [rooms, setRooms] = useState<RoomView[]>([]);
  const [books, setBooks] = useState<BookView[]>([]);
  const [trinkets, setTrinkets] = useState<TrinketState[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [moveMode, setMoveMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const [panel, setPanel] = useState<"none" | "decor" | "unplaced" | "book" | "trinkets" | "new" | "share" | "add" | "shop" | "plus" | "series" | "rename">("none");
  const [billing, setBilling] = useState<BillingState | null>(null);
  const [roomName, setRoomName] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [trope, setTrope] = useState("");
  const [activeBook, setActiveBook] = useState<BookView | null>(null);
  const [query, setQuery] = useState("");
  const [shelfFilter, setShelfFilter] = useState<"owned" | "loved">("owned");
  const [error, setError] = useState("");

  async function reload() {
    const data = await api<{ rooms: RoomView[]; books: BookView[]; trinkets: TrinketState[]; billing: BillingState }>("/api/rooms");
    setRooms(data.rooms);
    setBooks(data.books);
    setTrinkets(data.trinkets);
    setBilling(data.billing);
    setRoomId((current) => current && data.rooms.some((room) => room.id === current) ? current : data.rooms[0]?.id ?? null);
  }

  useEffect(() => {
    reload().catch((err: Error) => setError(err.message));
  }, []);

  const room = rooms.find((item) => item.id === roomId) ?? rooms[0];
  const shelfBooks = useMemo(() => {
    return books.filter((book) => {
      if (!book.owned && !book.loved) return false;
      if (shelfFilter === "loved") return book.loved;
      if (trope && !book.tropes.includes(trope) && !books.some((other) => other.placement?.stackIds.includes(book.itemId) && other.tropes.includes(trope))) return false;
      return true;
    });
  }, [books, shelfFilter, trope]);
  const sceneBooks = useMemo(() => {
    const visible = new Set(shelfBooks.map((book) => book.itemId));
    const companions = books.filter((book) => shelfBooks.some((placed) => placed.placement?.stackIds.includes(book.itemId)) && !visible.has(book.itemId));
    return [...shelfBooks, ...companions];
  }, [books, shelfBooks]);
  const unplaced = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return books.filter((book) => (book.owned || book.loved) && !book.placement && (!needle || book.title.toLowerCase().includes(needle) || book.authors.join(" ").toLowerCase().includes(needle)));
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
      <h1 className="serif" style={{ fontWeight: 500, marginTop: 0 }}>Bookshelf</h1>
      <p className="muted" style={{ marginTop: 0 }}>Owned and loved books, arranged in the room.</p>
      <div className="chip-row">
        {rooms.map((item) => (
          <button key={item.id} className={`chip ${item.id === room?.id ? "on" : ""}`} onClick={() => setRoomId(item.id)}>{item.name}</button>
        ))}
        {room && <button className="chip" aria-label="Rename room" onClick={() => { setRenameValue(room.name); setPanel("rename"); }}>Rename</button>}
        <button className="chip" onClick={() => { setRoomName(""); setPanel("new"); }}>New room</button>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "4px 0 10px" }}>
        <button className="btn" onClick={() => setPanel("add")}>+ Add Book</button>
        <button className="chip" onClick={() => setPanel("series")}>Series</button>
        <button className="chip" onClick={() => setPanel("plus")}>Bookdrift+</button>
        <Link href="/series" className="chip" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>Series Progress</Link>
      </div>

      {room && (
        <div className="chip-row" style={{ marginTop: 8 }}>
          {LIGHTING.map((item) => (
            <button key={item.id} className={`chip ${lightingMode(room.lighting) === item.id ? "on" : ""}`} onClick={() => patchRoom({ lighting: item.id })}>{item.name}</button>
          ))}
          <button className="chip" onClick={() => setPanel("share")}>Share Card</button>
        </div>
      )}

      {room && (
        <RoomScene
          room={room}
          books={sceneBooks}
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

      <div className="chip-row" style={{ marginTop: 12 }}>
        <button className={`chip ${moveMode ? "on" : ""}`} onClick={() => { setMoveMode((value) => !value); selectBook(null); }}>
          {moveMode ? "Move mode on" : "Tap to move"}
        </button>
        <button className="chip" onClick={() => setPanel("decor")}>Decorate</button>
        <button className={`chip ${shelfFilter === "owned" ? "on" : ""}`} onClick={() => setShelfFilter("owned")}>All owned</button>
        <button className={`chip ${shelfFilter === "loved" ? "on" : ""}`} onClick={() => setShelfFilter("loved")}>Loved favorites</button>
        <button className={`chip ${panel === "unplaced" ? "on" : ""}`} onClick={() => setPanel("unplaced")}>Unplaced · {books.filter((book) => (book.owned || book.loved) && !book.placement).length}</button>
        <button className="chip" onClick={() => setPanel("trinkets")}>Trinkets</button>
      </div>
      <div className="chip-row">
        <button className={`chip ${!trope ? "on" : ""}`} onClick={() => setTrope("")}>All moods</button>
        {TROPES.map((item) => (
          <button key={item} className={`chip ${trope === item ? "on" : ""}`} onClick={() => setTrope(item)}>{item}</button>
        ))}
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
          <PreviewZone label="Window" kind="window" value={room.windowView} options={WINDOWS} onPick={(windowView) => patchRoom({ windowView })} />
          <Zone label="Light" value={room.lighting} options={LIGHTING} onPick={(lighting) => patchRoom({ lighting })} />
          <Zone label="Shelves" value={room.shelfStyle} options={SHELVES} onPick={(shelfStyle) => patchRoom({ shelfStyle })} />
          <Zone label="Rug" value={room.rug} options={RUGS} onPick={(rug) => patchRoom({ rug })} />
          <PreviewZone label="Lamp" kind="lamp" value={room.lamp} options={LAMPS} onPick={(lamp) => patchRoom({ lamp })} />
          <PreviewZone label="Plants" kind="plant" value={room.plants} options={PLANTS} onPick={(plants) => patchRoom({ plants })} />
          <PreviewZone label="Pictures" kind="art" value={room.art} options={ARTS} onPick={(art) => patchRoom({ art })} />
          <button className="chip" style={{ marginBottom: 10 }} onClick={() => setPanel("shop")}>Decor Shop</button>
          <p className="muted">Shelf objects</p>
          <div className="decor-grid">
            {TRINKETS.filter((item) => item.core || trinkets.find((trinket) => trinket.id === item.id)?.unlocked || billing?.packs.includes(packFor(item.id)) || billing?.plus && item.unlock?.includes("Pack")).map((item) => {
              const on = room.trinkets.includes(item.id);
              return (
                <button key={item.id} className={`decor-card ${on ? "on" : ""}`} onClick={() => {
                  const next = on ? room.trinkets.filter((id) => id !== item.id) : [...room.trinkets, item.id];
                  patchRoom({ trinkets: next });
                }}>
                  <DecorThumb kind="trinket" id={item.id} />
                  <span>{item.name}</span>
                </button>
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
        <BookDetailSheet book={activeBook} onClose={() => setPanel("none")} onChanged={reload} showUnplace companions={books.filter((book) => book.owned || book.loved)} />
      )}

      {panel === "share" && (
        <ShareStudio books={books} roomName={room?.name} onClose={() => setPanel("none")} />
      )}

      {panel === "new" && (
        <div className="sheet">
          <div className="sheet-head"><h2 className="serif">New room</h2><button className="chip" onClick={() => setPanel("none")}>Close</button></div>
          <input className="field" value={roomName} onChange={(event) => setRoomName(event.target.value)} placeholder="Fantasy, Sci-Fi, Favorites..." />
          {TEMPLATES.map((template) => (
            <button key={template.id} className={`card ${templateId === template.id ? "on" : ""}`} style={{ display: "block", width: "100%", textAlign: "left", padding: 12, marginTop: 8 }} onClick={() => setTemplateId(template.id)}>
              <strong className="serif">{template.name}</strong>
              <div className="muted">{template.blurb}</div>
            </button>
          ))}
          <button className="btn" style={{ marginTop: 12 }} onClick={async () => {
            try {
              const template = TEMPLATES.find((item) => item.id === templateId) ?? TEMPLATES[0];
              const data = await api<{ id: string; rooms: RoomView[] }>("/api/rooms", { method: "POST", body: JSON.stringify({ name: roomName.trim() || template.name, templateId: template.id }) });
              setRooms(data.rooms);
              setRoomId(data.id);
              setPanel("none");
            } catch (error) {
              if (error instanceof ApiError && error.code === "ROOM_LIMIT_REACHED") setPanel("plus");
              else setError(error instanceof Error ? error.message : "Could not create that room.");
            }
          }}>Create room</button>
        </div>
      )}

      {panel === "rename" && room && (
        <div className="sheet">
          <div className="sheet-head"><h2 className="serif">Room settings</h2><button className="chip" onClick={() => setPanel("none")}>Close</button></div>
          <input className="field" value={renameValue} onChange={(event) => setRenameValue(event.target.value)} />
          <button className="btn" style={{ marginTop: 10 }} onClick={async () => {
            await patchRoom({ name: renameValue.trim() || room.name });
            setPanel("none");
          }}>Save name</button>
          <button className="btn secondary" style={{ marginTop: 10 }} onClick={async () => {
            try {
              const data = await api<{ rooms: RoomView[] }>(`/api/rooms/${room.id}`, { method: "DELETE" });
              setRooms(data.rooms);
              setRoomId(data.rooms[0]?.id ?? null);
              setPanel("none");
              await reload();
            } catch (error) {
              setError(error instanceof Error ? error.message : "Could not delete that room.");
            }
          }}>Delete room</button>
        </div>
      )}

      {panel === "add" && room && (
        <AddBookSheet roomId={room.id} roomName={room.name} billing={billing} onClose={() => setPanel("none")} onAdded={reload} onLimit={() => setPanel("plus")} />
      )}
      {panel === "shop" && billing && (
        <DecorShop billing={billing} onClose={() => setPanel("none")} onChanged={reload} onPlace={async (itemId) => {
          if (!room) return;
          const next = room.trinkets.includes(itemId) ? room.trinkets : [...room.trinkets, itemId];
          await patchRoom({ trinkets: next });
        }} />
      )}
      {panel === "plus" && billing && <PlusModal billing={billing} onClose={() => setPanel("none")} onChanged={reload} />}
      {panel === "series" && (
        <>
          <div className="backdrop" onClick={() => setPanel("none")} />
          <div className="sheet"><SeriesPanel onClose={() => setPanel("none")} onOpenBook={(book) => { setActiveBook(book); setPanel("book"); }} /></div>
        </>
      )}
    </AppChrome>
  );
}

function PreviewZone({ label, kind, value, options, onPick }: { label: string; kind: "art" | "plant" | "lamp" | "window"; value: string; options: { id: string; name: string }[]; onPick: (id: string) => void }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="muted" style={{ marginBottom: 6 }}>{label}</div>
      <div className="decor-grid">
        {options.map((option) => (
          <button key={option.id} className={`decor-card ${value === option.id ? "on" : ""}`} onClick={() => onPick(option.id)}>
            <DecorThumb kind={kind} id={option.id} />
            <span>{option.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function packFor(itemId: string): string {
  if (["pine-garland", "glow-snowglobe", "hearth-wreath", "cocoa-mug", "twinkle-lights"].includes(itemId)) return "pack_winter_holiday";
  if (["velvet-pumpkins", "black-tapers", "raven-bookends", "harvest-moon", "cobweb-lantern"].includes(itemId)) return "pack_halloween";
  if (["maple-garland", "cider-mug", "knit-throw", "acorn-lamp"].includes(itemId)) return "pack_autumn";
  if (["blossom-branch", "pastel-vase", "garden-window", "botanical-press"].includes(itemId)) return "pack_spring";
  return "";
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
