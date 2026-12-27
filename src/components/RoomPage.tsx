"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import type { DecorLayout, DecorPos } from "@/lib/decor-layout";
import { ARTS, LAMPS, PLANTS, RUGS, SHELF_PLANTS, SHELVES, TEMPLATES, TRINKETS, WALLS, WINDOWS } from "@/lib/rooms";
import { packIdForItem } from "@/lib/decor-packs";
import { DISPLAY_MODES } from "@/lib/flair";
import { SHELF_SHAPES } from "@/lib/shelf-geometry";
import { AddBookSheet } from "./AddBookSheet";
import { EREADER_CASES, EREADER_CASE_LABEL, EREADER_STICKERS, EREADER_STICKER_LABEL } from "@/lib/ereader";
import { formatLabel } from "@/lib/book-format";
import { DecorShop } from "./DecorShop";
import { PlusModal, type BillingState } from "./PlusModal";
import { SeriesPanel } from "./SeriesPanel";
import { ReadingBingo } from "./ReadingBingo";
import Link from "next/link";
import { haptic } from "@/lib/native";
import { readShelfCache, writeShelfCache, type ShelfPayload } from "./shelf-cache";

type TrinketState = { id: string; name: string; unlocked: boolean; unlock?: string; core: boolean };

function applyRoomPatch(room: RoomView, patch: Record<string, unknown>): RoomView {
  return {
    ...room,
    ...(typeof patch.name === "string" ? { name: patch.name } : {}),
    ...(typeof patch.wall === "string" ? { wall: patch.wall } : {}),
    ...(typeof patch.windowView === "string" ? { windowView: patch.windowView } : {}),
    ...(typeof patch.lighting === "string" ? { lighting: patch.lighting } : {}),
    ...(typeof patch.shelfStyle === "string" ? { shelfStyle: patch.shelfStyle } : {}),
    ...(typeof patch.shelfShape === "string" ? { shelfShape: patch.shelfShape } : {}),
    ...(typeof patch.rug === "string" ? { rug: patch.rug } : {}),
    ...(typeof patch.lamp === "string" ? { lamp: patch.lamp } : {}),
    ...(typeof patch.plants === "string" ? { plants: patch.plants } : {}),
    ...(typeof patch.art === "string" ? { art: patch.art } : {}),
    ...(Array.isArray(patch.gallery) ? { gallery: patch.gallery as RoomView["gallery"], art: (patch.gallery as RoomView["gallery"])[0]?.art === "photo" ? "botanical" : (patch.gallery as RoomView["gallery"])[0]?.art ?? "none" } : {}),
    ...(typeof patch.fairyLights === "boolean" ? { fairyLights: patch.fairyLights } : {}),
    ...(typeof patch.templateId === "string" ? { templateId: patch.templateId } : {}),
    ...(Array.isArray(patch.trinkets) ? { trinkets: patch.trinkets.filter((id): id is string => typeof id === "string") } : {}),
    ...(patch.decorLayout && typeof patch.decorLayout === "object" ? { decorLayout: patch.decorLayout as DecorLayout } : {}),
    ...(typeof patch.ereaderCase === "string" ? { ereaderCase: patch.ereaderCase } : {}),
    ...(Array.isArray(patch.ereaderStickers) ? { ereaderStickers: patch.ereaderStickers.filter((id): id is string => typeof id === "string") } : {}),
  };
}

export function RoomPage() {
  const cached = readShelfCache();
  const [rooms, setRooms] = useState<RoomView[]>(cached?.rooms ?? []);
  const [books, setBooks] = useState<BookView[]>(cached?.books ?? []);
  const [trinkets, setTrinkets] = useState<TrinketState[]>(cached?.trinkets ?? []);
  const [roomId, setRoomId] = useState<string | null>(cached?.rooms[0]?.id ?? null);
  const [moveMode, setMoveMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDecorId, setSelectedDecorId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const [panel, setPanel] = useState<"none" | "decor" | "unplaced" | "book" | "trinkets" | "new" | "share" | "add" | "shop" | "plus" | "series" | "rename" | "more" | "bingo">("none");
  const [billing, setBilling] = useState<BillingState | null>((cached?.billing as BillingState | null) ?? null);
  const [roomName, setRoomName] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [trope, setTrope] = useState("");
  const [activeBook, setActiveBook] = useState<BookView | null>(null);
  const [query, setQuery] = useState("");
  const [shelfFilter, setShelfFilter] = useState<"owned" | "loved">("owned");
  const [formatFilter, setFormatFilter] = useState("");
  const [error, setError] = useState("");
  const [packPreview, setPackPreview] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const data = await api<ShelfPayload & { billing: BillingState }>("/api/rooms");
    writeShelfCache(data);
    setRooms(data.rooms);
    setBooks(data.books);
    setTrinkets(data.trinkets);
    setBilling(data.billing);
    setRoomId((current) => {
      const next = current && data.rooms.some((room) => room.id === current) ? current : data.rooms[0]?.id ?? null;
      if (next && typeof window !== "undefined") window.sessionStorage.setItem("bookdrift-room", next);
      return next;
    });
  }, []);

  useEffect(() => {
    reload().catch((err: Error) => setError(err.message));
  }, [reload]);

  const room = rooms.find((item) => item.id === roomId) ?? rooms[0];
  const shownRoom = previewRoom(room, packPreview);
  const ownsPackItem = (itemId: string) => {
    const packId = packIdForItem(itemId);
    return !packId || Boolean(billing?.plus || billing?.packs.includes(packId));
  };
  const shelfBooks = useMemo(() => {
    return books.filter((book) => {
      if (!book.owned && !book.loved) return false;
      if (shelfFilter === "loved") return book.loved;
      if (formatFilter && book.format !== formatFilter) return false;
      if (trope && !book.tropes.includes(trope) && !books.some((other) => other.placement?.stackIds.includes(book.itemId) && other.tropes.includes(trope))) return false;
      return true;
    });
  }, [books, shelfFilter, trope, formatFilter]);
  const sceneBooks = useMemo(() => {
    const visible = new Set(shelfBooks.map((book) => book.itemId));
    const companions = books.filter((book) => shelfBooks.some((placed) => placed.placement?.stackIds.includes(book.itemId)) && !visible.has(book.itemId));
    return [...shelfBooks, ...companions];
  }, [books, shelfBooks]);
  const unplaced = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return books.filter((book) => (book.owned || book.loved) && !book.placement && (!needle || book.title.toLowerCase().includes(needle) || book.authors.join(" ").toLowerCase().includes(needle)));
  }, [books, query]);
  const unplacedCount = books.filter((book) => (book.owned || book.loved) && !book.placement).length;

  const selectBook = useCallback((id: string | null) => {
    selectedRef.current = id;
    setSelectedId(id);
    if (id) setSelectedDecorId(null);
  }, []);

  const selectDecor = useCallback((id: string | null) => {
    setSelectedDecorId(id);
    if (id) selectBook(null);
  }, [selectBook]);

  const drop = useCallback(async (shelfId: string, slotIndex: number) => {
    const itemId = selectedRef.current;
    if (!itemId || !room) return;
    const faceOut = room.shelves.find((shelf) => shelf.id === shelfId)?.kind === "ledge";
    const moving = books.find((book) => book.itemId === itemId);
    const displayMode = moving?.placement?.displayMode ?? (faceOut ? "face" : "spine");
    setBooks((current) => {
      const movingBook = current.find((book) => book.itemId === itemId);
      const occupant = current.find((book) => book.itemId !== itemId && book.placement?.shelfId === shelfId && book.placement.slotIndex === slotIndex);
      return current.map((book) => {
        if (book.itemId === itemId) {
          return { ...book, placement: { shelfId, slotIndex, faceOut: displayMode === "face", displayMode, stacked: false, stackIds: [], roomId: room.id } };
        }
        if (occupant && book.itemId === occupant.itemId) {
          if (!movingBook?.placement) return { ...book, placement: null };
          return {
            ...book,
            placement: {
              shelfId: movingBook.placement.shelfId,
              slotIndex: movingBook.placement.slotIndex,
              faceOut: occupant.placement?.faceOut ?? false,
              displayMode: occupant.placement?.displayMode ?? "spine",
              stacked: false,
              stackIds: [],
              roomId: room.id,
            },
          };
        }
        return book;
      });
    });
    selectBook(null);
    try {
      await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId, shelfId, slotIndex, faceOut: displayMode === "face", displayMode }) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place that book.");
      await reload();
    }
  }, [books, reload, room, selectBook]);

  const patchRoom = useCallback(async (patch: Record<string, unknown>) => {
    if (!room) return;
    setRooms((current) => current.map((item) => item.id === room.id ? applyRoomPatch(item, patch) : item));
    try {
      const data = await api<{ rooms: RoomView[] }>(`/api/rooms/${room.id}`, { method: "PATCH", body: JSON.stringify(patch) });
      setRooms(data.rooms);
      const cachedShelf = readShelfCache();
      if (cachedShelf) writeShelfCache({ ...cachedShelf, rooms: data.rooms });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that change.");
      await reload();
    }
  }, [reload, room]);

  const moveDecor = useCallback(async (id: string, pos: DecorPos) => {
    if (!room) return;
    let next: DecorLayout = { ...(room.decorLayout ?? {}), [id]: pos };
    setRooms((current) => current.map((item) => {
      if (item.id !== room.id) return item;
      next = { ...(item.decorLayout ?? {}), [id]: pos };
      return { ...item, decorLayout: next };
    }));
    try {
      await api(`/api/rooms/${room.id}`, { method: "PATCH", body: JSON.stringify({ decorLayout: next }) });
      const cachedShelf = readShelfCache();
      if (cachedShelf) {
        writeShelfCache({
          ...cachedShelf,
          rooms: cachedShelf.rooms.map((item) => item.id === room.id ? { ...item, decorLayout: next } : item),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that decor position.");
      await reload();
    }
  }, [reload, room]);

  const onSelectBook = useCallback((book: BookView) => selectBook(book.itemId), [selectBook]);
  const onDropSlot = useCallback((shelfId: string, slotIndex: number) => {
    if (!selectedRef.current) return;
    void drop(shelfId, slotIndex);
  }, [drop]);
  const onBookTap = useCallback((book: BookView) => {
    void haptic("light");
    setActiveBook(book);
    setPanel("book");
  }, []);

  const setShelfDisplay = useCallback(async (itemId: string, displayMode: "spine" | "face" | "edges") => {
    setBooks((current) => current.map((book) => book.itemId === itemId && book.placement
      ? { ...book, placement: { ...book.placement, displayMode, faceOut: displayMode === "face", stacked: false, stackIds: [] } }
      : book));
    try {
      await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId, displayMode }) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not turn that book.");
      await reload();
    }
  }, [reload]);

  const setShelfStack = useCallback(async (itemId: string, stacked: boolean, stackIds: string[]) => {
    setBooks((current) => current.map((book) => {
      if (book.itemId === itemId && book.placement) {
        return { ...book, placement: { ...book.placement, stacked, stackIds: stacked ? stackIds : [], displayMode: "spine", faceOut: false } };
      }
      if (stacked && stackIds.includes(book.itemId)) return { ...book, placement: null };
      return book;
    }));
    try {
      await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId, stacked, stackIds }) });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not stack that book.");
      await reload();
    }
  }, [reload]);

  return (
    <AppChrome>
      {error && <p>{error}</p>}
      <div className="shelf-page">
        <div className="shelf-toolbar">
          <div className="room-tabs" role="tablist" aria-label="Rooms">
            {rooms.map((item) => (
              <button key={item.id} className={`room-pill ${item.id === room?.id ? "on" : ""}`} onClick={() => {
                setRoomId(item.id);
                window.sessionStorage.setItem("bookdrift-room", item.id);
              }}>{item.name}</button>
            ))}
            <button className="icon-btn" aria-label="New room" onClick={() => { setRoomName(""); setPanel("new"); }}>+</button>
            {room && (
              <button className="icon-btn" aria-label="Rename or delete room" onClick={() => { setRenameValue(room.name); setPanel("rename"); }}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 16.5 V20 h3.5 L19 8.5 15.5 5 4 16.5 Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M13.8 6.7 l3.5 3.5" stroke="currentColor" strokeWidth="1.6" /></svg>
              </button>
            )}
          </div>
          {room && (
            <div className="segmented" role="group" aria-label="Lighting">
              {LIGHTING.map((item) => (
                <button key={item.id} className={lightingMode(room.lighting) === item.id ? "on" : ""} onClick={() => patchRoom({ lighting: item.id })}>
                  {item.id === "golden" ? "Golden" : item.name}
                </button>
              ))}
            </div>
          )}
        </div>
        {room && (
          <label className="muted" htmlFor="shelf-format-filter" style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 0 4px" }}>
            Format
            <select id="shelf-format-filter" className="filter-select" style={{ flex: 1 }} value={formatFilter} onChange={(event) => setFormatFilter(event.target.value)}>
              <option value="">All formats</option>
              <option value="kindle">Kindle / E-book</option>
              <option value="hardcover">Hardcover</option>
              <option value="paperback">Paperback</option>
              <option value="audiobook">Audiobook</option>
              <option value="special_edition">Special Edition</option>
            </select>
          </label>
        )}

        {packPreview && (
          <div className="pack-preview-banner">
            <span>Previewing {decorName(packPreview)}</span>
            <button className="chip" onClick={() => setPackPreview(null)}>Clear</button>
            <button className="chip" onClick={() => setPanel("shop")}>Unlock pack</button>
          </div>
        )}

        {shownRoom && (
          <RoomScene
            room={shownRoom}
            books={sceneBooks}
            interactive
            moveMode={moveMode}
            selectedId={selectedId}
            selectedDecorId={selectedDecorId}
            onSelectBook={onSelectBook}
            onSelectDecor={selectDecor}
            ereaderCover={(() => {
              const reading = books.filter((book) => book.status === "reading");
              const current = reading.find((book) => book.format === "kindle") ?? reading[0];
              return current?.customCoverImage || current?.coverUrl || "";
            })()}
            onMoveDecor={moveDecor}
            onDropSlot={onDropSlot}
            onBookTap={onBookTap}
          />
        )}

        {moveMode && <p className="muted move-hint">Drag a piece, or tap it and then tap where it should go.</p>}
        {moveMode && selectedId && room && (
          <div className="chip-row" style={{ padding: "0 12px 8px" }}>
            {DISPLAY_MODES.map((mode) => (
              <button key={mode.id} className={`chip ${books.find((book) => book.itemId === selectedId)?.placement?.displayMode === mode.id && !books.find((book) => book.itemId === selectedId)?.placement?.stacked ? "on" : ""}`} onClick={() => { void setShelfDisplay(selectedId, mode.id); }}>{mode.name}</button>
            ))}
            <button className={`chip ${books.find((book) => book.itemId === selectedId)?.placement?.stacked ? "on" : ""}`} onClick={() => {
              const book = books.find((item) => item.itemId === selectedId);
              void setShelfStack(selectedId, !book?.placement?.stacked, book?.placement?.stackIds ?? []);
            }}>{books.find((book) => book.itemId === selectedId)?.placement?.stacked ? "Stand up" : "Horizontal Stack"}</button>
          </div>
        )}

        <div className="action-dock">
          <button className="dock-btn primary" onClick={() => setPanel("add")}>+ Add Book</button>
          <button className="dock-btn" onClick={() => setPanel("decor")}>Decorate</button>
          <button className={`dock-btn ${moveMode ? "on" : ""}`} onClick={() => { void haptic("medium"); setMoveMode((value) => !value); selectBook(null); setSelectedDecorId(null); }}>
            {moveMode ? "Done" : "Move"}
          </button>
          <button className="dock-btn" onClick={() => setPanel("more")}>
            More
            {unplacedCount > 0 && <span className="dock-badge">{unplacedCount}</span>}
          </button>
        </div>
      </div>

      {panel !== "none" && <div className="backdrop" onClick={() => setPanel("none")} />}

      {panel === "more" && room && (
        <div className="sheet">
          <div className="sheet-head"><h2 className="serif">Library</h2><button className="chip" onClick={() => setPanel("none")}>Close</button></div>
          <div className="segmented" role="group" aria-label="Shelf filter" style={{ marginBottom: 12 }}>
            <button className={shelfFilter === "owned" ? "on" : ""} onClick={() => setShelfFilter("owned")}>Owned</button>
            <button className={shelfFilter === "loved" ? "on" : ""} onClick={() => setShelfFilter("loved")}>Loved</button>
          </div>
          <label className="muted" htmlFor="format-filter">Format</label>
          <select id="format-filter" className="filter-select" style={{ width: "100%", margin: "6px 0 14px" }} value={formatFilter} onChange={(event) => setFormatFilter(event.target.value)}>
            <option value="">All formats</option>
            <option value="kindle">Kindle / E-book</option>
            <option value="hardcover">Hardcover</option>
            <option value="paperback">Paperback</option>
            <option value="audiobook">Audiobook</option>
            <option value="special_edition">Special Edition</option>
          </select>
          <label className="muted" htmlFor="mood-filter">Mood</label>
          <select id="mood-filter" className="filter-select" style={{ width: "100%", margin: "6px 0 14px" }} value={trope} onChange={(event) => setTrope(event.target.value)}>
            <option value="">All moods</option>
            {TROPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <div className="more-list">
            <button className="more-row" onClick={() => setPanel("unplaced")}><span>Unplaced books</span><span className="muted">{unplacedCount}</span></button>
            <button className="more-row" onClick={() => setPanel("trinkets")}><span>Milestones & trinkets</span></button>
            <button className="more-row" onClick={() => setPanel("bingo")}><span>Reading Bingo</span></button>
            <button className="more-row" onClick={() => setPanel("share")}><span>Share card</span></button>
            <button className="more-row" onClick={() => setPanel("series")}><span>Series on this shelf</span></button>
            <Link href="/series" className="more-row"><span>Series progress</span></Link>
            <button className="more-row" onClick={() => setPanel("plus")}><span>Bookdrift+</span></button>
          </div>
        </div>
      )}

      {panel === "decor" && room && (
        <div className="sheet">
          <div className="sheet-head"><h2 className="serif">Decorate</h2><button className="chip" onClick={() => setPanel("none")}>Close</button></div>
          {packPreview && (
            <div className="pack-preview-banner">
              <span>Previewing {decorName(packPreview)}</span>
              <button className="chip" onClick={() => setPackPreview(null)}>Clear</button>
              <button className="chip" onClick={() => setPanel("shop")}>Unlock pack</button>
            </div>
          )}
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
              trinkets: template.trinkets,
            });
          }} />
          <Zone label="Wall" value={room.wall} options={WALLS} onPick={(wall) => patchRoom({ wall })} />
          <PreviewZone label="Window View" kind="window" value={shownRoom?.windowView ?? room.windowView} options={WINDOWS} locked={(id) => !ownsPackItem(id)} onPick={(windowView) => {
            if (!ownsPackItem(windowView)) { setPackPreview(windowView); return; }
            setPackPreview(null);
            patchRoom({ windowView });
          }} />
          <div className="toolbar-row" style={{ marginBottom: 12 }}>
            <button className={`chip ${room.fairyLights ? "on" : ""}`} onClick={() => patchRoom({ fairyLights: !room.fairyLights })}>{room.fairyLights ? "Twinkling Fairy Lights on" : "Twinkling Fairy Lights"}</button>
          </div>
          <Zone label="Light" value={room.lighting} options={LIGHTING} onPick={(lighting) => patchRoom({ lighting })} />
          <Zone label="Shelves" value={room.shelfStyle} options={SHELVES} onPick={(shelfStyle) => patchRoom({ shelfStyle })} />
          <Zone label="Shelf Shape" value={room.shelfShape || "classic"} options={SHELF_SHAPES.map((item) => ({ id: item.id, name: item.name }))} onPick={(shelfShape) => patchRoom({ shelfShape })} />
          <PreviewZone label="Rug" kind="rug" value={shownRoom?.rug ?? room.rug} options={RUGS} locked={(id) => !ownsPackItem(id)} onPick={(rug) => {
            if (!ownsPackItem(rug)) { setPackPreview(rug); return; }
            setPackPreview(null);
            patchRoom({ rug });
          }} />
          <PreviewZone label="Lamp" kind="lamp" value={room.lamp} options={LAMPS} onPick={(lamp) => patchRoom({ lamp })} />
          <PreviewZone label="Floor plants" kind="plant" value={room.plants} options={PLANTS} onPick={(plants) => patchRoom({ plants })} />
          <PreviewZone label="Pictures" kind="art" value={(shownRoom?.gallery?.[0]?.art === "photo" ? "botanical" : shownRoom?.art) ?? room.art} options={ARTS} locked={(id) => !ownsPackItem(id)} onPick={(art) => {
            if (!ownsPackItem(art)) { setPackPreview(art); return; }
            setPackPreview(null);
            const current = room.gallery?.length ? [...room.gallery] : [];
            if (art === "none") {
              patchRoom({ gallery: current.slice(1), art: current[1]?.art === "photo" ? "botanical" : current[1]?.art ?? "none" });
              return;
            }
            const next = current.length ? [{ ...current[0], id: "art", art, photo: undefined }, ...current.slice(1)] : [{ id: "art", art }];
            patchRoom({ gallery: next, art });
          }} />
          <p className="muted">Gallery wall</p>
          <div className="chip-row" style={{ marginBottom: 8 }}>
            {(room.gallery ?? []).map((frame, index) => (
              <button key={frame.id} className="chip" onClick={() => {
                const next = (room.gallery ?? []).filter((item) => item.id !== frame.id).map((item, itemIndex) => ({ ...item, id: itemIndex === 0 ? "art" : `frame-${itemIndex + 1}` }));
                patchRoom({ gallery: next });
              }}>Remove frame {index + 1}</button>
            ))}
            {(room.gallery?.length ?? 0) < 4 && (
              <button className="chip" onClick={() => {
                const current = room.gallery ?? [];
                const art = ARTS.find((item) => item.id !== "none" && ownsPackItem(item.id) && !current.some((frame) => frame.art === item.id))?.id ?? "moon";
                patchRoom({ gallery: [...current, { id: current.length ? `frame-${current.length + 1}` : "art", art }] });
              }}>Add frame</button>
            )}
          </div>
          {(room.gallery ?? []).map((frame, index) => (
            <div key={frame.id} style={{ marginBottom: 10 }}>
              <p className="muted">Frame {index + 1}</p>
              <div className="decor-grid">
                {ARTS.filter((item) => item.id !== "none").map((option) => {
                  const locked = !ownsPackItem(option.id);
                  return (
                  <button key={option.id} className={`decor-card ${frame.art === option.id || packPreview === option.id ? "on" : ""} ${locked ? "locked" : ""}`} onClick={() => {
                    if (locked) { setPackPreview(option.id); return; }
                    setPackPreview(null);
                    const next = (room.gallery ?? []).map((item) => item.id === frame.id ? { id: item.id, art: option.id } : item);
                    patchRoom({ gallery: next });
                  }}>
                    <DecorThumb kind="art" id={option.id} />
                    <span>{option.name}</span>
                    {locked && <span className="decor-lock">Locked</span>}
                  </button>
                  );
                })}
              </div>
              <label className="quiet-btn" style={{ display: "inline-flex", marginTop: 6 }}>
                Upload Your Own Photo
                <input type="file" accept="image/*" hidden onChange={async (event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  try {
                    const photo = await compressPhoto(file);
                    const data = await api<{ rooms: RoomView[] }>(`/api/rooms/${room.id}/photo`, { method: "POST", body: JSON.stringify({ photo, frameId: frame.id }) });
                    setRooms(data.rooms);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Could not frame that photo.");
                  }
                }} />
              </label>
            </div>
          ))}
          {!(room.gallery?.length) && (
            <label className="quiet-btn" style={{ display: "inline-flex", marginBottom: 12 }}>
              Upload Your Own Photo
              <input type="file" accept="image/*" hidden onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                try {
                  const photo = await compressPhoto(file);
                  const data = await api<{ rooms: RoomView[] }>(`/api/rooms/${room.id}/photo`, { method: "POST", body: JSON.stringify({ photo }) });
                  setRooms(data.rooms);
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Could not frame that photo.");
                }
              }} />
            </label>
          )}
          <div className="toolbar-row" style={{ marginBottom: 12 }}>
            <button className="quiet-btn" onClick={() => patchRoom({ decorLayout: {} })}>Reset decor positions</button>
            <button className="quiet-btn" onClick={() => setPanel("shop")}>Decor Shop</button>
          </div>
          <p className="muted">Shelf Plants</p>
          <div className="decor-grid">
            {SHELF_PLANTS.map((item) => {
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
          {room.trinkets.includes("ereader-stand") && (
            <div style={{ marginBottom: 14 }}>
              <p className="muted">Cozy E-Reader Stand</p>
              <div className="chip-row">
                {EREADER_CASES.map((item) => (
                  <button key={item} className={`chip ${room.ereaderCase === item ? "on" : ""}`} onClick={() => patchRoom({ ereaderCase: item })}>{EREADER_CASE_LABEL[item]}</button>
                ))}
              </div>
              <div className="chip-row">
                {EREADER_STICKERS.map((item) => {
                  const on = (room.ereaderStickers ?? []).includes(item);
                  return (
                    <button key={item} className={`chip ${on ? "on" : ""}`} onClick={() => patchRoom({ ereaderStickers: on ? (room.ereaderStickers ?? []).filter((id) => id !== item) : [...(room.ereaderStickers ?? []), item] })}>{EREADER_STICKER_LABEL[item]}</button>
                  );
                })}
              </div>
            </div>
          )}
          <p className="muted">Shelf objects</p>
          <div className="decor-grid">
            {TRINKETS.filter((item) => !item.id.startsWith("shelf-") && (item.core || trinkets.find((trinket) => trinket.id === item.id)?.unlocked || Boolean(packIdForItem(item.id)))).map((item) => {
              const locked = !ownsPackItem(item.id);
              const on = (shownRoom ?? room).trinkets.includes(item.id);
              return (
                <button key={item.id} className={`decor-card ${on ? "on" : ""} ${locked ? "locked" : ""}`} onClick={() => {
                  if (locked) { setPackPreview(item.id); return; }
                  setPackPreview(null);
                  const placed = room.trinkets.includes(item.id);
                  const next = placed ? room.trinkets.filter((id) => id !== item.id) : [...room.trinkets, item.id];
                  patchRoom({ trinkets: next });
                }}>
                  <DecorThumb kind="trinket" id={item.id} />
                  <span>{item.name}</span>
                  {locked && <span className="decor-lock">Locked</span>}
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
                {book.coverUrl && <img src={book.coverUrl} alt="" width={36} height={54} decoding="async" style={{ objectFit: "cover" }} />}
                <span><strong className="serif">{book.title}</strong><br /><span className="muted">{book.authors.join(", ")} · {formatLabel(book.format)}</span></span>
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
        <BookDetailSheet book={books.find((book) => book.itemId === activeBook.itemId) ?? activeBook} onClose={() => setPanel("none")} onChanged={reload} showUnplace companions={books.filter((book) => book.owned || book.loved)} />
      )}

      {panel === "bingo" && <ReadingBingo books={books} onClose={() => setPanel("none")} />}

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
        <DecorShop billing={billing} onClose={() => setPanel("none")} onChanged={reload} onPreview={(itemId) => {
          setPackPreview(itemId);
          setPanel("none");
        }} onPlace={async (itemId) => {
          if (!room) return;
          setPackPreview(null);
          if (WINDOWS.some((item) => item.id === itemId)) {
            await patchRoom({ windowView: itemId });
            return;
          }
          if (RUGS.some((item) => item.id === itemId)) {
            await patchRoom({ rug: itemId });
            return;
          }
          if (ARTS.some((item) => item.id === itemId)) {
            const current = room.gallery?.length ? [...room.gallery] : [];
            const next = current.length ? [{ ...current[0], id: "art", art: itemId, photo: undefined }, ...current.slice(1)] : [{ id: "art", art: itemId }];
            await patchRoom({ gallery: next, art: itemId });
            return;
          }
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

function PreviewZone({ label, kind, value, options, onPick, locked }: { label: string; kind: "art" | "plant" | "lamp" | "window" | "rug"; value: string; options: { id: string; name: string }[]; onPick: (id: string) => void; locked?: (id: string) => boolean }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="muted" style={{ marginBottom: 6 }}>{label}</div>
      <div className="decor-grid">
        {options.map((option) => {
          const isLocked = Boolean(locked?.(option.id));
          return (
          <button key={option.id} className={`decor-card ${value === option.id ? "on" : ""} ${isLocked ? "locked" : ""}`} onClick={() => onPick(option.id)}>
            <DecorThumb kind={kind} id={option.id} />
            <span>{option.name}</span>
            {isLocked && <span className="decor-lock">Locked</span>}
          </button>
          );
        })}
      </div>
    </div>
  );
}

async function compressPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not read that photo.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let quality = 0.72;
  let photo = canvas.toDataURL("image/jpeg", quality);
  while (photo.length > 170000 && quality > 0.4) {
    quality -= 0.1;
    photo = canvas.toDataURL("image/jpeg", quality);
  }
  if (photo.length > 180000) throw new Error("Choose a smaller photo.");
  return photo;
}

function decorName(itemId: string): string {
  return WINDOWS.find((item) => item.id === itemId)?.name
    ?? RUGS.find((item) => item.id === itemId)?.name
    ?? ARTS.find((item) => item.id === itemId)?.name
    ?? TRINKETS.find((item) => item.id === itemId)?.name
    ?? itemId;
}

function previewRoom(room: RoomView | undefined, itemId: string | null): RoomView | undefined {
  if (!room || !itemId) return room;
  if (WINDOWS.some((item) => item.id === itemId)) return { ...room, windowView: itemId };
  if (RUGS.some((item) => item.id === itemId)) return { ...room, rug: itemId };
  if (ARTS.some((item) => item.id === itemId)) {
    const gallery = room.gallery?.length ? [{ ...room.gallery[0], id: "art", art: itemId, photo: undefined }, ...room.gallery.slice(1)] : [{ id: "art", art: itemId }];
    return { ...room, art: itemId, gallery };
  }
  if (TRINKETS.some((item) => item.id === itemId) && !room.trinkets.includes(itemId)) return { ...room, trinkets: [...room.trinkets, itemId] };
  return room;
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
