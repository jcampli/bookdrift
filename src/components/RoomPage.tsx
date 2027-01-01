"use client";

import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import dynamic from "next/dynamic";
import { AppChrome } from "./AppChrome";
import { RoomScene } from "./RoomScene";
import { shelfCoverSrc } from "@/lib/cover-url";
import { pauseCoverPrefetch, prefetchCoverBlobs, prefetchCoverCors, resumeCoverPrefetch } from "@/lib/cover-prefetch";
import { InstantBookCloseup } from "./InstantBookCloseup";

const BookDetailSheet = dynamic(() => import("./BookDetailSheet").then((mod) => mod.BookDetailSheet));
const ShareStudio = dynamic(() => import("./ShareStudio").then((mod) => mod.ShareStudio));
const AddBookSheet = dynamic(() => import("./AddBookSheet").then((mod) => mod.AddBookSheet));
const DecorShop = dynamic(() => import("./DecorShop").then((mod) => mod.DecorShop));
const PlusModal = dynamic(() => import("./PlusModal").then((mod) => mod.PlusModal));
const SeriesPanel = dynamic(() => import("./SeriesPanel").then((mod) => mod.SeriesPanel));
const ReadingBingo = dynamic(() => import("./ReadingBingo").then((mod) => mod.ReadingBingo));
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
import { EREADER_CASES, EREADER_CASE_LABEL, EREADER_STICKERS, EREADER_STICKER_LABEL } from "@/lib/ereader";
import { formatLabel } from "@/lib/book-format";
import type { BillingState } from "./PlusModal";
import Link from "next/link";
import { haptic } from "@/lib/native";
import { readShelfCache, writeShelfCache, type ShelfPayload } from "./shelf-cache";
import { planShelfInsert } from "@/lib/shelf-insert";

type TrinketState = { id: string; name: string; unlocked: boolean; unlock?: string; core: boolean };

function sameJson(left: unknown, right: unknown): boolean {
  try {
    return JSON.stringify(left) === JSON.stringify(right);
  } catch {
    return false;
  }
}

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

export function RoomPage({
  initialShelf = null,
  initialAuthed = false,
  initialOnboarding = false,
  initialDisplayName = "",
  initialUserId = "",
}: {
  initialShelf?: (ShelfPayload & { billing: BillingState }) | null;
  initialAuthed?: boolean;
  initialOnboarding?: boolean;
  initialDisplayName?: string;
  initialUserId?: string;
}) {
  const [rooms, setRooms] = useState<RoomView[]>(initialShelf?.rooms ?? []);
  const [books, setBooks] = useState<BookView[]>(initialShelf?.books ?? []);
  const [trinkets, setTrinkets] = useState<TrinketState[]>(initialShelf?.trinkets ?? []);
  const [roomId, setRoomId] = useState<string | null>(initialShelf?.rooms[0]?.id ?? null);
  const [moveMode, setMoveMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailMounted, setDetailMounted] = useState(false);
  const [sheetReady, setSheetReady] = useState(false);
  const sheetTimer = useRef(0);
  const [selectedDecorId, setSelectedDecorId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const [panel, setPanel] = useState<"none" | "decor" | "unplaced" | "book" | "trinkets" | "new" | "share" | "add" | "shop" | "plus" | "series" | "rename" | "more" | "bingo">("none");
  const [billing, setBilling] = useState<BillingState | null>(initialShelf?.billing ?? null);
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
  const [undoMove, setUndoMove] = useState<null | { books: BookView[]; decor?: { roomId: string; layout: DecorLayout } }>(null);
  const [trayGhost, setTrayGhost] = useState<{ x: number; y: number; cover: string } | null>(null);
  const trayDrag = useRef<{ id: string; x: number; y: number; cover: string; pending: boolean; armed: boolean; moved: boolean; holdTimer?: number; pointerId: number } | null>(null);
  const trayMoved = useRef(false);

  const reload = useCallback(async () => {
    const data = await api<ShelfPayload & { billing: BillingState }>("/api/rooms");
    writeShelfCache(data);
    setRooms((current) => (sameJson(current, data.rooms) ? current : data.rooms));
    setBooks((current) => (sameJson(current, data.books) ? current : data.books));
    setTrinkets((current) => (sameJson(current, data.trinkets) ? current : data.trinkets));
    setBilling((current) => (sameJson(current, data.billing) ? current : data.billing));
    setRoomId((current) => {
      const next = current && data.rooms.some((room) => room.id === current) ? current : data.rooms[0]?.id ?? null;
      if (next && typeof window !== "undefined") window.sessionStorage.setItem("bookdrift-room", next);
      return next;
    });
  }, []);

  useLayoutEffect(() => {
    const cached = readShelfCache();
    if (cached) {
      setRooms(cached.rooms);
      setBooks(cached.books);
      setTrinkets(cached.trinkets);
      setBilling((cached.billing as BillingState | null) ?? null);
      setRoomId(cached.rooms[0]?.id ?? null);
      return;
    }
    if (initialShelf) writeShelfCache(initialShelf);
  }, [initialShelf]);

  useEffect(() => {
    reload().catch((err: Error) => setError(err.message));
  }, [reload]);

  useEffect(() => {
    if (!rooms.length || typeof caches === "undefined") return;
    const timer = window.setTimeout(() => {
      void caches.open("bookdrift-shell-v14").then(async (cache) => {
        if (await cache.match("/")) return;
        const response = await fetch("/", { credentials: "same-origin" });
        if (response.ok) await cache.put("/", response);
      }).catch(() => undefined);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [rooms.length]);

  useEffect(() => {
    if (!books.length) return;
    const urls = books
      .filter((book) => book.placement && (!roomId || book.placement.roomId === roomId))
      .map((book) => book.customCoverImage || shelfCoverSrc(book.coverUrl || ""));
    const timer = window.setTimeout(() => prefetchCoverBlobs(urls), 1600);
    return () => window.clearTimeout(timer);
  }, [books, roomId]);

  useEffect(() => {
    void import("./BookDetailSheet");
    void import("./BookCloseupPhoto");
  }, []);

  useEffect(() => {
    const warmWorker = () => {
      void import("./BookCloseupPhoto").then((mod) => mod.warmCloseupWorker()).catch(() => undefined);
    };
    const warmPlates = () => {
      for (const src of ["/realistic/closeup-edge-phone.webp", "/realistic/closeup-edge-phone-pages.png"]) {
        const image = new Image();
        image.decoding = "async";
        image.src = src;
      }
    };
    const workerTimer = window.setTimeout(warmWorker, 400);
    const plateTimer = window.setTimeout(warmPlates, 700);
    return () => {
      window.clearTimeout(workerTimer);
      window.clearTimeout(plateTimer);
    };
  }, []);

  const closeBook = useCallback(() => {
    window.clearTimeout(sheetTimer.current);
    setDetailMounted(false);
    setSheetReady(false);
    setPanel("none");
    resumeCoverPrefetch();
  }, []);

  useEffect(() => {
    if (panel !== "book") {
      window.clearTimeout(sheetTimer.current);
      setDetailMounted(false);
      setSheetReady(false);
      return;
    }
    const timer = window.setTimeout(() => setSheetReady(true), 5000);
    return () => window.clearTimeout(timer);
  }, [panel, activeBook?.itemId]);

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
    const shelf = room.shelves.find((item) => item.id === shelfId);
    const faceOut = shelf?.kind === "ledge";
    const moving = books.find((book) => book.itemId === itemId);
    const displayMode = moving?.placement?.displayMode ?? (faceOut ? "face" : "spine");
    const occupied = books
      .filter((book) => book.placement?.shelfId === shelfId)
      .map((book) => ({ itemId: book.itemId, slotIndex: book.placement?.slotIndex ?? 0 }));
    const moves = planShelfInsert({
      slotCount: shelf?.slotCount ?? 0,
      occupied,
      movingId: itemId,
      targetSlot: slotIndex,
    });
    const before = books;
    setUndoMove({ books: before });
    setBooks((current) => current.map((book) => {
      const move = moves.find((item) => item.itemId === book.itemId);
      if (book.itemId === itemId) {
        return { ...book, placement: { shelfId, slotIndex, faceOut: displayMode === "face", displayMode, stacked: false, stackIds: [], roomId: room.id } };
      }
      if (!move) return book;
      if (move.slotIndex == null) return { ...book, placement: null };
      if (!book.placement) return book;
      return { ...book, placement: { ...book.placement, shelfId, slotIndex: move.slotIndex, roomId: room.id } };
    }));
    selectBook(null);
    try {
      await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId, shelfId, slotIndex, faceOut: displayMode === "face", displayMode }) });
      const cachedShelf = readShelfCache();
      if (cachedShelf) {
        writeShelfCache({
          ...cachedShelf,
          books: cachedShelf.books.map((book) => {
            const move = moves.find((item) => item.itemId === book.itemId);
            if (book.itemId === itemId) {
              return { ...book, placement: { shelfId, slotIndex, faceOut: displayMode === "face", displayMode, stacked: false, stackIds: [], roomId: room.id } };
            }
            if (!move) return book;
            if (move.slotIndex == null) return { ...book, placement: null };
            if (!book.placement) return book;
            return { ...book, placement: { ...book.placement, shelfId, slotIndex: move.slotIndex, roomId: room.id } };
          }),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place that book.");
      setUndoMove(null);
      await reload();
    }
  }, [books, reload, room, selectBook]);

  const undoLastMove = useCallback(async () => {
    if (!undoMove) return;
    const snapshot = undoMove;
    setUndoMove(null);
    setBooks(snapshot.books);
    if (snapshot.decor) {
      setRooms((current) => current.map((item) => item.id === snapshot.decor?.roomId ? { ...item, decorLayout: snapshot.decor.layout } : item));
    }
    try {
      await api("/api/placements", {
        method: "POST",
        body: JSON.stringify({
          restore: snapshot.books.filter((book) => book.owned || book.loved).map((book) => ({
            itemId: book.itemId,
            shelfId: book.placement?.shelfId ?? null,
            slotIndex: book.placement?.slotIndex ?? null,
            displayMode: book.placement?.displayMode ?? "spine",
            stacked: Boolean(book.placement?.stacked),
            stackIds: book.placement?.stackIds ?? [],
          })),
        }),
      });
      if (snapshot.decor) {
        await api(`/api/rooms/${snapshot.decor.roomId}`, { method: "PATCH", body: JSON.stringify({ decorLayout: snapshot.decor.layout }) });
      }
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not undo that move.");
      await reload();
    }
  }, [reload, undoMove]);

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
    setUndoMove({ books, decor: { roomId: room.id, layout: { ...(room.decorLayout ?? {}) } } });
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
  }, [books, reload, room]);

  const onSelectBook = useCallback((book: BookView) => selectBook(book.itemId), [selectBook]);
  const onDropSlot = useCallback((shelfId: string, slotIndex: number) => {
    if (!selectedRef.current) return;
    void drop(shelfId, slotIndex);
  }, [drop]);
  const cancelDrag = useCallback(() => selectBook(null), [selectBook]);
  const onBookTap = useCallback((book: BookView) => {
    void haptic("light");
    pauseCoverPrefetch();
    void prefetchCoverCors(book.customCoverImage || shelfCoverSrc(book.coverUrl || ""));
    void import("./BookCloseupPhoto").then((mod) => mod.primeCloseupPhoto(book));
    setActiveBook(book);
    setPanel("book");
  }, []);
  const markDetailMounted = useCallback(() => setDetailMounted(true), []);

  const slotAtClient = useCallback((clientX: number, clientY: number) => {
    const svg = document.querySelector(".room-stage svg");
    if (!(svg instanceof SVGSVGElement)) return null;
    const stage = svg.getBoundingClientRect();
    if (clientX < stage.left || clientX > stage.right || clientY < stage.top || clientY > stage.bottom) return null;
    let best: { shelfId: string; slotIndex: number; dist: number; dx: number } | null = null;
    for (const slot of svg.querySelectorAll("[data-shelf][data-slot]")) {
      const box = (slot.querySelector('rect[fill="transparent"]') ?? slot).getBoundingClientRect();
      const dx = Math.abs(clientX - (box.left + box.width / 2));
      const dist = Math.hypot(dx, clientY - (box.top + box.height / 2));
      if (!best || dist < best.dist - 0.4 || (Math.abs(dist - best.dist) <= 0.4 && dx < best.dx)) {
        best = { shelfId: slot.getAttribute("data-shelf") || "", slotIndex: Number(slot.getAttribute("data-slot")), dist, dx };
      }
    }
    if (best && best.dist <= 42) return { shelfId: best.shelfId, slotIndex: best.slotIndex };
    return null;
  }, []);

  const beginTrayDrag = useCallback((event: ReactPointerEvent<HTMLButtonElement>, book: BookView) => {
    const touch = event.pointerType === "touch" || event.pointerType === "pen";
    const button = event.currentTarget;
    const pointerId = event.pointerId;
    if (trayDrag.current?.holdTimer) window.clearTimeout(trayDrag.current.holdTimer);
    trayMoved.current = false;
    const next = {
      id: book.itemId,
      x: event.clientX,
      y: event.clientY,
      cover: book.customCoverImage || shelfCoverSrc(book.coverUrl || ""),
      pending: touch,
      armed: !touch,
      moved: false,
      pointerId,
      holdTimer: undefined as number | undefined,
    };
    trayDrag.current = next;
    const arm = () => {
      if (trayDrag.current !== next) return;
      next.pending = false;
      next.armed = true;
      button.setPointerCapture(pointerId);
      button.classList.add("dragging");
      selectBook(book.itemId);
      setTrayGhost({ x: next.x, y: next.y, cover: next.cover });
    };
    if (touch) next.holdTimer = window.setTimeout(arm, 280);
    else arm();
  }, [selectBook]);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      const current = trayDrag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      const dist = Math.hypot(event.clientX - current.x, event.clientY - current.y);
      if (current.pending) {
        if (dist > 10) {
          if (current.holdTimer) window.clearTimeout(current.holdTimer);
          trayDrag.current = null;
        }
        return;
      }
      if (!current.armed) return;
      if (dist > 8) current.moved = true;
      if (current.moved) {
        trayMoved.current = true;
        setTrayGhost({ x: event.clientX, y: event.clientY, cover: current.cover });
      }
    };
    const finish = (event: PointerEvent) => {
      const current = trayDrag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      if (current.holdTimer) window.clearTimeout(current.holdTimer);
      trayDrag.current = null;
      setTrayGhost(null);
      document.querySelectorAll(".tray-book.dragging").forEach((node) => node.classList.remove("dragging"));
      if (event.type === "pointercancel" || !current.armed || !current.moved) {
        if (current.moved) selectBook(null);
        return;
      }
      const slot = slotAtClient(event.clientX, event.clientY);
      if (!slot) {
        selectBook(null);
        return;
      }
      selectBook(current.id);
      void drop(slot.shelfId, slot.slotIndex);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [drop, selectBook, slotAtClient]);

  const setShelfDisplay = useCallback(async (itemId: string, displayMode: "spine" | "face" | "edges") => {
    setBooks((current) => current.map((book) => book.itemId === itemId && book.placement
      ? { ...book, placement: { ...book.placement, displayMode, faceOut: displayMode === "face", stacked: false, stackIds: [] } }
      : book));
    try {
      await api("/api/placements", { method: "POST", body: JSON.stringify({ itemId, displayMode }) });
      const cachedShelf = readShelfCache();
      if (cachedShelf) {
        writeShelfCache({
          ...cachedShelf,
          books: cachedShelf.books.map((book) => book.itemId === itemId && book.placement
            ? { ...book, placement: { ...book.placement, displayMode, faceOut: displayMode === "face", stacked: false, stackIds: [] } }
            : book),
        });
      }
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
    <AppChrome
      initialReady={initialAuthed}
      initialOnboarding={initialOnboarding}
      initialDisplayName={initialDisplayName}
      initialUserId={initialUserId}
    >
      {error && <p>{error}</p>}
      <div className={`shelf-page${moveMode ? " editing" : ""}`}>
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
          <label className="format-filter" htmlFor="shelf-format-filter">
            <span>Format</span>
            <select id="shelf-format-filter" className="format-pill" value={formatFilter} onChange={(event) => setFormatFilter(event.target.value)}>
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

        {!shownRoom && <div className="shelf-skeleton" aria-hidden="true" />}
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
              return current?.customCoverImage || shelfCoverSrc(current?.coverUrl || "");
            })()}
            onMoveDecor={moveDecor}
            onDropSlot={onDropSlot}
            onCancelDrag={cancelDrag}
            onBookTap={onBookTap}
            paused={panel === "book"}
          />
        )}

        {moveMode && (
          <div className="move-dock">
            <p className="muted move-hint">Hold, then drag. Pause to open a gap. Drop outside to cancel.</p>
            <div className="chip-row move-tools">
              <button className="chip" disabled={!undoMove} onClick={() => { void undoLastMove(); }}>Undo last move</button>
            </div>
            <div className="inventory-tray" aria-label="Inventory tray">
              <span className="muted">Tray</span>
              {unplaced.length ? unplaced.map((book) => (
                <button
                  key={book.itemId}
                  type="button"
                  className="tray-book"
                  aria-label={book.title}
                  onPointerDown={(event) => beginTrayDrag(event, book)}
                  onClick={() => { if (!trayMoved.current) selectBook(book.itemId); }}
                >
                  {book.coverUrl ? <img src={shelfCoverSrc(book.coverUrl)} alt="" width={28} height={42} loading="lazy" decoding="async" draggable={false} /> : <span>{book.title.slice(0, 1)}</span>}
                </button>
              )) : <span className="muted">Books pushed off a full shelf land here.</span>}
            </div>
            {room && (
              <div className="chip-row move-tools">
                {DISPLAY_MODES.map((mode) => (
                  <button key={mode.id} className={`chip ${selectedId && books.find((book) => book.itemId === selectedId)?.placement?.displayMode === mode.id && !books.find((book) => book.itemId === selectedId)?.placement?.stacked ? "on" : ""}`} disabled={!selectedId} onClick={() => { if (selectedId) void setShelfDisplay(selectedId, mode.id); }}>{mode.name}</button>
                ))}
                <button className={`chip ${selectedId && books.find((book) => book.itemId === selectedId)?.placement?.stacked ? "on" : ""}`} disabled={!selectedId} onClick={() => {
                  const book = books.find((item) => item.itemId === selectedId);
                  if (!selectedId || !book) return;
                  void setShelfStack(selectedId, !book.placement?.stacked, book.placement?.stackIds ?? []);
                }}>{selectedId && books.find((book) => book.itemId === selectedId)?.placement?.stacked ? "Stand up" : "Horizontal Stack"}</button>
              </div>
            )}
          </div>
        )}
        {trayGhost && <div className="drag-ghost" style={{ opacity: 0.92, width: 42, height: 64, backgroundImage: trayGhost.cover ? `url("${trayGhost.cover}")` : "none", backgroundSize: "cover", transform: `translate3d(${trayGhost.x - 16}px, ${trayGhost.y - 40}px, 0)` }} />}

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

      {panel !== "none" && panel !== "book" && <div className="backdrop" onClick={() => setPanel("none")} />}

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
                {book.coverUrl && <img src={shelfCoverSrc(book.coverUrl)} alt="" width={36} height={54} loading="lazy" decoding="async" style={{ objectFit: "cover" }} />}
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
        <>
          {!detailMounted && (
            <InstantBookCloseup
              book={books.find((book) => book.itemId === activeBook.itemId) ?? activeBook}
              onClose={closeBook}
              onPhoto={() => {
                window.clearTimeout(sheetTimer.current);
                sheetTimer.current = window.setTimeout(() => setSheetReady(true), 240);
              }}
            />
          )}
          {sheetReady && (
            <Suspense fallback={null}>
              <BookDetailSheet
                book={books.find((book) => book.itemId === activeBook.itemId) ?? activeBook}
                onClose={closeBook}
                onChanged={reload}
                onMounted={markDetailMounted}
                showUnplace
                companions={books.filter((book) => book.owned || book.loved)}
              />
            </Suspense>
          )}
        </>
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
        <AddBookSheet roomId={room.id} roomName={room.name} billing={billing} onClose={() => setPanel("none")} onAdded={reload} />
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
