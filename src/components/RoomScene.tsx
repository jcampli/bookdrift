"use client";

import { memo, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";
import type { BookView } from "@/lib/library";
import {
  ART_DEFAULT,
  PLANT_DEFAULT,
  RUG_DEFAULT,
  WINDOW_DEFAULT,
  clampWallArt,
  separateFromWindow,
  defaultTrinketPos,
  frameDefault,
  frameSize,
  isShelfTrinket,
  lampDefault,
  lampGlowCenter,
  placeDecor,
  resolvePos,
  type DecorLayout,
  type DecorPos,
  type StackPad,
} from "@/lib/decor-layout";
import { BookStack, EdgesBook, FaceBook, SpineBook, shelfSlotFootprint, stackTop, type DragState } from "./shelf-books";
import { planShelfInsert } from "@/lib/shelf-insert";
import { shelfCoverSrc } from "@/lib/cover-url";
import { lightingMode, shelfTone, wallColor } from "@/lib/room-types";
import { candleGlowPoint, realisticCutout } from "@/lib/realistic";
import { FLOOR_BOTTOM, ROOM_HEIGHT, ROOM_MIN_X, ROOM_ORIGIN_X, ROOM_ORIGIN_Y, ROOM_WIDTH, toRoomLocal } from "@/lib/room-space";
import { ledgeSlotWidth, ledgeSlotX, rowSlotWidth, rowSlotX, shelfBaseY, shelfGeometry } from "@/lib/shelf-geometry";
import type { RoomView } from "@/lib/shelves";
import { FairyCaseLights, FramedArt, LampArt, LightingWash, PlantArt, RoomDefs, RugArt, ShelfBoard, ShelfCase, TrinketArt, WindowArt } from "./room-art";

type Props = {
  room: RoomView;
  books: BookView[];
  interactive?: boolean;
  moveMode?: boolean;
  selectedId?: string | null;
  selectedDecorId?: string | null;
  onSelectBook?: (book: BookView) => void;
  onSelectDecor?: (id: string | null) => void;
  onMoveDecor?: (id: string, pos: DecorPos) => void;
  onDropSlot?: (shelfId: string, slotIndex: number) => void;
  onCancelDrag?: () => void;
  onBookTap?: (book: BookView) => void;
  ereaderCover?: string;
  zoomable?: boolean;
  paused?: boolean;
};

function displayOf(book: BookView): "spine" | "face" | "edges" {
  if (book.placement?.stacked) return "spine";
  return book.placement?.displayMode ?? (book.placement?.faceOut ? "face" : "spine");
}

function spineLean(book: BookView, gapLeft: boolean, gapRight: boolean): number {
  const hash = book.itemId.charCodeAt(0) + book.itemId.charCodeAt(book.itemId.length - 1);
  if (gapRight && !gapLeft && hash % 3 === 0) return -3.6;
  if (gapLeft && gapRight && hash % 4 === 0) return hash % 2 === 0 ? 2.4 : -2.2;
  const swing = gapLeft || gapRight ? 1.4 : 0.45;
  return ((hash % 5) - 2) * swing * 0.4;
}

type PackedSlot = { slot: number; x: number; w: number };

function packShelfSlots(
  slotCount: number,
  left: number,
  right: number,
  slotWidth: number,
  ledge: boolean,
  bookAt: (slot: number) => BookView | undefined,
): PackedSlot[] {
  const books = Array.from({ length: slotCount }, (_, slot) => bookAt(slot));
  const raw = books.map((book) => shelfSlotFootprint(book, slotWidth, ledge));
  const occupied = raw.reduce((sum, width) => sum + width, 0);
  const gaps = Math.max(0, books.filter(Boolean).length - 1) * 0.4;
  const emptyCount = books.filter((book) => !book).length;
  const span = Math.max(slotWidth, right - left);
  const scale = occupied + gaps > span && occupied > 0 ? Math.max(0.74, (span - gaps) / occupied) : 1;
  const used = occupied * scale + gaps;
  const emptyW = emptyCount ? Math.max(16, (span - used) / emptyCount) : 0;
  let cursor = left;
  return books.map((book, slot) => {
    const w = book ? Math.max(12, raw[slot] * scale) : emptyW;
    const x = cursor;
    cursor += w + (book ? 0.4 : 0);
    return { slot, x, w };
  });
}

function clampView(zoom: number, x: number, y: number) {
  const nextZoom = Math.min(2.6, Math.max(1, zoom));
  const w = ROOM_WIDTH / nextZoom;
  const h = ROOM_HEIGHT / nextZoom;
  return {
    zoom: nextZoom,
    x: Math.min(ROOM_WIDTH - w, Math.max(0, x)),
    y: Math.min(ROOM_HEIGHT - h, Math.max(0, y)),
  };
}

function shelfFocusView() {
  const zoom = 2;
  const w = ROOM_WIDTH / zoom;
  const h = ROOM_HEIGHT / zoom;
  const cx = ROOM_ORIGIN_X + 162;
  const cy = ROOM_ORIGIN_Y + 348;
  return clampView(zoom, cx - w / 2, cy - h / 2);
}

function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number) {
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const local = point.matrixTransform(matrix.inverse());
  return { x: local.x, y: local.y };
}

function roomPoint(svg: SVGSVGElement, clientX: number, clientY: number) {
  const point = svgPoint(svg, clientX, clientY);
  return point ? toRoomLocal(point.x, point.y) : null;
}

function candleGlow(id: string, pos: DecorPos, shelf: boolean) {
  if (id === "candle" || id === "acorn-lamp") return candleGlowPoint(id, pos);
  if (!shelf) return { x: pos.x + 8.5, y: pos.y - 20 };
  return { x: pos.x + 1.45 * 8.5, y: pos.y - 1.45 * 20 };
}

function clearDragStyle(node: SVGElement | HTMLElement | null) {
  if (!node) return;
  node.style.transform = "";
  node.style.willChange = "";
}

type SlotHit = { shelfId: string; slotIndex: number; left: number; top: number; width: number; height: number };

function readSlotHits(svg: SVGSVGElement): SlotHit[] {
  return [...svg.querySelectorAll("[data-shelf][data-slot]")].map((slot) => {
    const box = (slot.querySelector("rect") ?? slot).getBoundingClientRect();
    return {
      shelfId: slot.getAttribute("data-shelf") || "",
      slotIndex: Number(slot.getAttribute("data-slot")),
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
    };
  });
}

function slotAtPoint(svg: SVGSVGElement | null, clientX: number, clientY: number, hits?: SlotHit[] | null): { shelfId: string; slotIndex: number } | null {
  if (!svg) return null;
  const stage = svg.getBoundingClientRect();
  if (clientX < stage.left || clientX > stage.right || clientY < stage.top || clientY > stage.bottom) return null;
  let best: { shelfId: string; slotIndex: number; dist: number; dx: number } | null = null;
  for (const slot of hits ?? readSlotHits(svg)) {
    const dx = Math.abs(clientX - (slot.left + slot.width / 2));
    const dist = Math.hypot(dx, clientY - (slot.top + slot.height / 2));
    if (!best || dist < best.dist - 0.4 || (Math.abs(dist - best.dist) <= 0.4 && dx < best.dx)) {
      best = { shelfId: slot.shelfId, slotIndex: slot.slotIndex, dist, dx };
    }
  }
  if (best && best.dist <= 42) return { shelfId: best.shelfId, slotIndex: best.slotIndex };
  return null;
}

function stackPads(room: RoomView, placed: BookView[], layout: DecorLayout, shape: string): StackPad[] {
  const pads: StackPad[] = [];
  if (room.trinkets.includes("stack")) {
    const pos = resolvePos(layout, "stack", defaultTrinketPos("stack", room.trinkets), shape);
    const height = realisticCutout("stack")?.height ?? 34;
    pads.push({ x: pos.x, y: pos.y, w: realisticCutout("stack")?.width ?? 48, top: pos.y - height + 4, bottom: pos.y });
  }
  const rows = room.shelves.filter((shelf) => shelf.kind === "row");
  for (const book of placed) {
    if (!book.placement?.stacked) continue;
    const rowIndex = rows.findIndex((shelf) => shelf.id === book.placement?.shelfId);
    const ledge = room.shelves.find((shelf) => shelf.id === book.placement?.shelfId && shelf.kind === "ledge");
    const slot = book.placement.slotIndex;
    const layers = 1 + (book.placement.stackIds?.length ?? 0);
    if (rowIndex >= 0) {
      const base = shelfBaseY(shape, "row", rowIndex);
      const width = rowSlotWidth(shape, rowIndex);
      const row = rows[rowIndex];
      const packed = packShelfSlots(row.slotCount, rowSlotX(shape, rowIndex, 0), rowSlotX(shape, rowIndex, row.slotCount - 1) + width, width, false, (index) => placed.find((item) => item.placement?.shelfId === row.id && item.placement.slotIndex === index));
      const spot = packed[slot] ?? { x: rowSlotX(shape, rowIndex, slot), w: width };
      const x = spot.x + spot.w / 2;
      const top = stackTop(base, layers);
      pads.push({ x, y: base, w: spot.w, top, bottom: base });
    } else if (ledge) {
      const width = ledgeSlotWidth(shape);
      const packed = packShelfSlots(ledge.slotCount, ledgeSlotX(shape, 0), ledgeSlotX(shape, ledge.slotCount - 1) + width, width, true, (index) => placed.find((item) => item.placement?.shelfId === ledge.id && item.placement.slotIndex === index));
      const spot = packed[slot] ?? { x: ledgeSlotX(shape, slot), w: width };
      const x = spot.x + spot.w / 2;
      const top = stackTop(shelfGeometry(shape).ledge, layers);
      pads.push({ x, y: shelfGeometry(shape).ledge, w: spot.w, top, bottom: shelfGeometry(shape).ledge });
    }
  }
  return pads;
}

export const RoomScene = memo(function RoomScene({
  room,
  books,
  interactive,
  moveMode,
  selectedId,
  selectedDecorId,
  onSelectBook,
  onSelectDecor,
  onMoveDecor,
  onDropSlot,
  onCancelDrag,
  onBookTap,
  ereaderCover,
  zoomable = true,
  paused = false,
}: Props) {
  const wall = wallColor(room.wall);
  const shelf = shelfTone(room.shelfStyle);
  const ink = room.wall === "ink" ? "#f4efe6" : "#1f1a17";
  const uid = room.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "room";
  const mode = lightingMode(room.lighting);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const lampGlowRef = useRef<SVGEllipseElement | null>(null);
  const candleGlowRef = useRef<SVGCircleElement | null>(null);
  const drag = useRef<DragState | null>(null);
  const decorDrag = useRef<{
    id: string;
    x: number;
    y: number;
    moved: boolean;
    pending?: boolean;
    pointerId?: number;
    holdTimer?: number;
    el: SVGGElement;
    glow: SVGElement | null;
  } | null>(null);
  const gapRef = useRef<{ shelfId: string; slot: number; since: number; open: boolean } | null>(null);
  const gapTimer = useRef(0);
  const slotHits = useRef<SlotHit[] | null>(null);
  const [photosReady, setPhotosReady] = useState(false);
  const [decorReady, setDecorReady] = useState(false);
  const [photoLimit, setPhotoLimit] = useState(0);
  const [heldId, setHeldId] = useState<string | null>(null);
  const pendingMove = useRef<{ x: number; y: number } | null>(null);
  const rafId = useRef(0);
  const suppressPlaceUntil = useRef(0);
  const byId = useMemo(() => new Map(books.map((book) => [book.itemId, book])), [books]);
  const placed = useMemo(() => books.filter((book) => book.placement?.roomId === room.id), [books, room.id]);
  const rows = room.shelves.filter((item) => item.kind === "row");
  const layout = room.decorLayout ?? {};
  const shape = room.shelfShape || "classic";
  const geom = shelfGeometry(shape);
  const plantPos = resolvePos(layout, "plant", PLANT_DEFAULT, shape);
  const lampPos = resolvePos(layout, "lamp", lampDefault(room.lamp), shape);
  const rugPos = resolvePos(layout, "rug", RUG_DEFAULT, shape);
  const windowPos = resolvePos(layout, "window", WINDOW_DEFAULT, shape);
  const plantElevated = plantPos.surface === "stack" || plantPos.surface === "top" || plantPos.surface === "row0" || plantPos.surface === "row1" || plantPos.surface === "ledge";
  const stacks = useMemo(() => stackPads(room, placed, layout, shape), [room, placed, layout, shape]);
  const gallery = room.gallery?.length ? room.gallery : room.art !== "none" ? [{ id: "art", art: room.art }] : [];
  const [petReact, setPetReact] = useState<string | null>(null);
  const glow = lampGlowCenter(room.lamp, lampPos);
  const candleId = room.trinkets.includes("candle") ? "candle" : room.trinkets.includes("black-tapers") ? "black-tapers" : room.trinkets.includes("acorn-lamp") ? "acorn-lamp" : null;
  const candlePos = candleId ? resolvePos(layout, candleId, defaultTrinketPos(candleId, room.trinkets), shape) : null;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const live = useRef({ interactive, moveMode, selectedId, selectedDecorId, room, candleId, stacks, placed, onSelectDecor, onMoveDecor, onDropSlot, onSelectBook, onCancelDrag, onBookTap });
  live.current = { interactive, moveMode, selectedId, selectedDecorId, room, candleId, stacks, placed, onSelectDecor, onMoveDecor, onDropSlot, onSelectBook, onCancelDrag, onBookTap };
  const releaseDrag = useRef<{ el: SVGGElement; glow: SVGElement | null } | null>(null);
  const renders = useRef(0);
  renders.current += 1;
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number; x: number; y: number; midX: number; midY: number } | null>(null);
  const pan = useRef<{ x: number; y: number; viewX: number; viewY: number; moved: boolean } | null>(null);
  const lastTap = useRef(0);
  const pinchUntil = useRef(0);
  const zoomAnim = useRef(0);
  const zoomed = view.zoom > 1.02;

  const animateView = useCallback((target: { zoom: number; x: number; y: number }) => {
    if (zoomAnim.current) cancelAnimationFrame(zoomAnim.current);
    const from = viewRef.current;
    const started = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 280);
      const ease = 1 - (1 - t) ** 3;
      setView(clampView(
        from.zoom + (target.zoom - from.zoom) * ease,
        from.x + (target.x - from.x) * ease,
        from.y + (target.y - from.y) * ease,
      ));
      if (t < 1) zoomAnim.current = requestAnimationFrame(tick);
      else zoomAnim.current = 0;
    };
    zoomAnim.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => () => {
    if (zoomAnim.current) cancelAnimationFrame(zoomAnim.current);
  }, []);

  useEffect(() => {
    const finish = (event: PointerEvent) => {
      const bookDrag = drag.current;
      const decor = decorDrag.current;
      if (bookDrag?.pending && bookDrag.pointerId === event.pointerId) {
        if (bookDrag.holdTimer) window.clearTimeout(bookDrag.holdTimer);
        drag.current = null;
        const book = live.current.placed.find((item) => item.itemId === bookDrag.id);
        if (!book) return;
        if (live.current.moveMode) live.current.onSelectBook?.(book);
        else live.current.onBookTap?.(book);
      }
      if (decor?.pending && decor.pointerId === event.pointerId) {
        if (decor.holdTimer) window.clearTimeout(decor.holdTimer);
        decorDrag.current = null;
        live.current.onSelectDecor?.(decor.id);
      }
    };
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, []);

  useEffect(() => {
    setPhotosReady(false);
    setDecorReady(false);
    setPhotoLimit(0);
    let stop = false;
    let timer = 0;
    const frame = requestAnimationFrame(() => {
      if (stop) return;
      setPhotosReady(true);
      setPhotoLimit(4);
      const step = () => {
        if (stop) return;
        startTransition(() => {
          setPhotoLimit((current) => {
            if (drag.current || pausedRef.current) {
              timer = window.setTimeout(step, 64);
              return current;
            }
            const next = current + 2;
            if (next < books.length + 8) timer = window.setTimeout(step, 64);
            else setDecorReady(true);
            return next;
          });
        });
      };
      timer = window.setTimeout(step, 0);
    });
    return () => {
      stop = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [room.id, books.length]);
  useLayoutEffect(() => {
    const gap = gapRef.current;
    const held = drag.current;
    if (!gap?.open || !held) return;
    previewGap(gap.shelfId, gap.slot, held.id);
  }, [photoLimit, photosReady, decorReady, heldId]);
  const selectDraggedBook = useCallback((book: BookView) => {
    live.current.onSelectBook?.(book);
  }, []);

  const bookAt = useCallback((shelfId: string, slot: number) => {
    return placed.find((book) => book.placement?.shelfId === shelfId && book.placement.slotIndex === slot);
  }, [placed]);

  function activate(book: BookView | undefined, shelfId: string, slot: number) {
    if (Date.now() < suppressPlaceUntil.current) return;
    if (moveMode) {
      if (selectedDecorId) return;
      if (selectedId) onDropSlot?.(shelfId, slot);
      else if (book) onSelectBook?.(book);
      return;
    }
    if (book) onBookTap?.(book);
  }

  function paintDecorDrag(clientX: number, clientY: number) {
    const current = decorDrag.current;
    const svg = svgRef.current;
    if (!current || !svg || current.pending) return;
    const dist = Math.hypot(clientX - current.x, clientY - current.y);
    if (dist > 6) current.moved = true;
    if (!current.moved) return;
    const start = svgPoint(svg, current.x, current.y);
    const now = svgPoint(svg, clientX, clientY);
    if (!start || !now) return;
    let dx = now.x - start.x;
    let dy = now.y - start.y;
    if (current.el.getAttribute("data-layer") === "wall" && current.id !== "window") {
      const originX = Number(current.el.getAttribute("data-decor-x"));
      const originY = Number(current.el.getAttribute("data-decor-y"));
      const size = {
        w: Number(current.el.getAttribute("data-decor-w")) || 78,
        h: Number(current.el.getAttribute("data-decor-h")) || 96,
      };
      const shape = live.current.room.shelfShape;
      const windowPos = live.current.room.windowView !== "none"
        ? {
          x: Number(svg.querySelector('[data-decor="window"]')?.getAttribute("data-decor-x")),
          y: Number(svg.querySelector('[data-decor="window"]')?.getAttribute("data-decor-y")),
        }
        : null;
      const cleared = separateFromWindow(
        clampWallArt(originX + dx, originY + dy, size, shape),
        size,
        windowPos && Number.isFinite(windowPos.x) ? windowPos : null,
        shape,
      );
      dx = cleared.x - originX;
      dy = cleared.y - originY;
    }
    const transform = `translate3d(${dx}px, ${dy}px, 0)`;
    current.el.style.transform = transform;
    current.el.style.willChange = "transform";
    if (current.glow) {
      current.glow.style.transform = transform;
      current.glow.style.willChange = "transform";
    }
  }

  function clearHeldBook() {
    svgRef.current?.querySelectorAll("[data-held]").forEach((node) => node.removeAttribute("data-held"));
  }

  function cancelGapTimer() {
    if (!gapTimer.current) return;
    window.clearTimeout(gapTimer.current);
    gapTimer.current = 0;
  }

  function clearGap() {
    cancelGapTimer();
    svgRef.current?.querySelectorAll("[data-gap-shift]").forEach((node) => {
      node.removeAttribute("data-gap-shift");
      node.removeAttribute("transform");
    });
    gapRef.current = null;
  }

  function slotBox(shelfId: string, slot: number) {
    const node = svgRef.current?.querySelector(`[data-shelf="${CSS.escape(shelfId)}"][data-slot="${slot}"] rect[fill="transparent"]`);
    if (!node) return null;
    return { x: Number(node.getAttribute("x")), y: Number(node.getAttribute("y")) };
  }

  function previewGap(shelfId: string, slot: number, movingId: string) {
    const svg = svgRef.current;
    const shelf = live.current.room.shelves.find((item) => item.id === shelfId);
    if (!svg || !shelf) return;
    const occupied = live.current.placed
      .filter((book) => book.placement?.shelfId === shelfId)
      .map((book) => ({ itemId: book.itemId, slotIndex: book.placement?.slotIndex ?? 0 }));
    const moves = planShelfInsert({ slotCount: shelf.slotCount, occupied, movingId, targetSlot: slot });
    svg.querySelectorAll("[data-gap-shift]").forEach((node) => {
      node.removeAttribute("data-gap-shift");
      node.removeAttribute("transform");
    });
    for (const move of moves) {
      if (move.itemId === movingId || move.slotIndex == null) continue;
      const book = live.current.placed.find((item) => item.itemId === move.itemId);
      const from = book?.placement ? slotBox(shelfId, book.placement.slotIndex) : null;
      const to = slotBox(shelfId, move.slotIndex);
      const group = svg.querySelector(`[data-shelf="${CSS.escape(shelfId)}"][data-book-id="${CSS.escape(move.itemId)}"]`);
      if (!from || !to || !group) continue;
      group.setAttribute("data-gap-shift", "true");
      group.setAttribute("transform", `translate(${to.x - from.x} 0)`);
    }
    gapRef.current = { shelfId, slot, since: performance.now(), open: true };
  }

  function paintBookDrag(clientX: number, clientY: number) {
    const current = drag.current;
    const ghost = ghostRef.current;
    if (!current || !ghost || current.pending || !current.armed) return;
    const dist = Math.hypot(clientX - current.x, clientY - current.y);
    if (dist > 8) current.moved = true;
    if (!current.moved) return;
    setHeldId(current.id);
    svgRef.current?.querySelector(`[data-book-id="${CSS.escape(current.id)}"]`)?.setAttribute("data-held", "true");
    const scroller = stageRef.current?.closest(".shelf-page") ?? document.scrollingElement;
    if (clientY < 72) {
      window.scrollBy(0, -18);
      if (scroller instanceof HTMLElement) scroller.scrollTop -= 18;
      slotHits.current = null;
    } else if (clientY > window.innerHeight - 72) {
      window.scrollBy(0, 18);
      if (scroller instanceof HTMLElement) scroller.scrollTop += 18;
      slotHits.current = null;
    }
    ghost.style.width = current.cover ? "42px" : "28px";
    ghost.style.height = current.cover ? "64px" : "68px";
    ghost.style.background = current.color || "#1f1a17";
    ghost.style.backgroundImage = current.cover ? `url("${current.cover}")` : "none";
    ghost.style.backgroundSize = "cover";
    ghost.style.opacity = "0.92";
    ghost.style.transform = `translate3d(${clientX - 16}px, ${clientY - 40}px, 0)`;
    if (svgRef.current && !slotHits.current) slotHits.current = readSlotHits(svgRef.current);
    const slot = slotAtPoint(svgRef.current, clientX, clientY, slotHits.current);
    const now = performance.now();
    if (!slot) {
      if (gapRef.current) clearGap();
      return;
    }
    const gap = gapRef.current;
    if (!gap || gap.shelfId !== slot.shelfId || gap.slot !== slot.slotIndex) {
      if (gap?.open) clearGap();
      else cancelGapTimer();
      gapRef.current = { shelfId: slot.shelfId, slot: slot.slotIndex, since: now, open: false };
      const movingId = current.id;
      gapTimer.current = window.setTimeout(() => {
        gapTimer.current = 0;
        const pending = gapRef.current;
        const held = drag.current;
        if (!pending || pending.open || !held?.moved) return;
        if (pending.shelfId !== slot.shelfId || pending.slot !== slot.slotIndex) return;
        previewGap(pending.shelfId, pending.slot, movingId);
      }, 160);
      return;
    }
    if (!gap.open && now - gap.since >= 160) previewGap(slot.shelfId, slot.slotIndex, current.id);
  }

  function flushMove() {
    rafId.current = 0;
    const pending = pendingMove.current;
    if (!pending) return;
    if (decorDrag.current) paintDecorDrag(pending.x, pending.y);
    else if (drag.current) paintBookDrag(pending.x, pending.y);
  }

  const beginDecor = useCallback((id: string, event: ReactPointerEvent<SVGGElement>) => {
    const state = live.current;
    if (!state.interactive || !state.moveMode) return;
    if (state.selectedId) state.onCancelDrag?.();
    event.stopPropagation();
    const el = event.currentTarget;
    const glowNode = id === "lamp" ? lampGlowRef.current : id === state.candleId ? candleGlowRef.current : null;
    const touch = event.pointerType === "touch" || event.pointerType === "pen";
    if (decorDrag.current?.holdTimer) window.clearTimeout(decorDrag.current.holdTimer);
    const next = {
      id,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      pending: touch,
      pointerId: event.pointerId,
      el,
      glow: glowNode,
      holdTimer: undefined as number | undefined,
    };
    decorDrag.current = next;
    suppressPlaceUntil.current = Date.now() + 80;
    const arm = () => {
      if (decorDrag.current !== next) return;
      next.pending = false;
      svgRef.current?.setPointerCapture(event.pointerId);
      el.style.willChange = "transform";
      if (glowNode) glowNode.style.willChange = "transform";
      stageRef.current?.classList.add("dragging");
    };
    if (touch) next.holdTimer = window.setTimeout(arm, 280);
    else arm();
  }, []);

  function endDecor(clientX: number, clientY: number) {
    const current = decorDrag.current;
    const state = live.current;
    decorDrag.current = null;
    pendingMove.current = null;
    if (rafId.current) {
      cancelAnimationFrame(rafId.current);
      rafId.current = 0;
    }
    stageRef.current?.classList.remove("dragging");
    if (!current) return;
    if (current.holdTimer) window.clearTimeout(current.holdTimer);
    if (current.pending || !current.moved) {
      clearDragStyle(current.el);
      clearDragStyle(current.glow);
      state.onSelectDecor?.(current.id);
      return;
    }
    const svg = svgRef.current;
    const stage = svg?.getBoundingClientRect();
    if (stage && (clientX < stage.left || clientX > stage.right || clientY < stage.top || clientY > stage.bottom)) {
      clearDragStyle(current.el);
      clearDragStyle(current.glow);
      return;
    }
    if (!svg) {
      clearDragStyle(current.el);
      clearDragStyle(current.glow);
      return;
    }
    const point = roomPoint(svg, clientX, clientY);
    const start = roomPoint(svg, current.x, current.y);
    if (!point || !start) {
      clearDragStyle(current.el);
      clearDragStyle(current.glow);
      return;
    }
    const originX = Number(current.el.getAttribute("data-decor-x"));
    const originY = Number(current.el.getAttribute("data-decor-y"));
    const nextX = Number.isFinite(originX) ? originX + (point.x - start.x) : point.x;
    const nextY = Number.isFinite(originY) ? originY + (point.y - start.y) : point.y;
    releaseDrag.current = { el: current.el, glow: current.glow };
    state.onMoveDecor?.(current.id, placeDecor(current.id, nextX, nextY, state.room, state.stacks, point));
    requestAnimationFrame(() => {
      const pending = releaseDrag.current;
      if (!pending) return;
      clearDragStyle(pending.el);
      clearDragStyle(pending.glow);
      releaseDrag.current = null;
    });
  }

  useLayoutEffect(() => {
    const gap = gapRef.current;
    const held = drag.current;
    if (gap?.open && held?.moved) previewGap(gap.shelfId, gap.slot, held.id);
    const pending = releaseDrag.current;
    if (pending) {
      clearDragStyle(pending.el);
      clearDragStyle(pending.glow);
      releaseDrag.current = null;
      return;
    }
    const current = decorDrag.current;
    const latest = pendingMove.current;
    if (current?.moved && latest) paintDecorDrag(latest.x, latest.y);
  });

  return (
    <div className="room-scene">
      {zoomable && (
        <div className={`shelf-zoom light-${mode}`} onPointerDown={(event) => event.stopPropagation()}>
          <button
            type="button"
            className="shelf-zoom-btn"
            aria-label={zoomed ? "Zoom out to the full room" : "Zoom in on the bookshelf"}
            onClick={() => animateView(zoomed ? { zoom: 1, x: 0, y: 0 } : shelfFocusView())}
          >
            <span aria-hidden="true">{zoomed ? "−" : "⌕"}</span>
            <span>{zoomed ? "1x" : "Focus shelf"}</span>
          </button>
          {zoomed && (
            <button type="button" className="shelf-zoom-btn" aria-label="Reset shelf zoom" onClick={() => animateView({ zoom: 1, x: 0, y: 0 })}>
              Reset
            </button>
          )}
        </div>
      )}
    <div ref={stageRef} className={`room-stage light-${mode}${moveMode ? " moving" : ""}${zoomed ? " zoomed" : ""}`} style={{ background: wall }} data-scene-renders={renders.current} data-shelf-zoom={view.zoom.toFixed(2)}>
      <svg
        ref={svgRef}
        viewBox={`${view.x} ${view.y} ${ROOM_WIDTH / view.zoom} ${ROOM_HEIGHT / view.zoom}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`${room.name} bookshelf`}
        onPointerDown={(event) => {
          if (!zoomable) return;
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          if (pointers.current.size === 2) {
            const [a, b] = [...pointers.current.values()];
            pinch.current = {
              dist: Math.hypot(a.x - b.x, a.y - b.y),
              zoom: viewRef.current.zoom,
              x: viewRef.current.x,
              y: viewRef.current.y,
              midX: (a.x + b.x) / 2,
              midY: (a.y + b.y) / 2,
            };
            pinchUntil.current = Date.now() + 450;
            pan.current = null;
            drag.current = null;
            return;
          }
          if (viewRef.current.zoom > 1.02 && !moveMode) {
            pan.current = { x: event.clientX, y: event.clientY, viewX: viewRef.current.x, viewY: viewRef.current.y, moved: false };
          }
        }}
        onPointerMove={(event) => {
          if (pointers.current.has(event.pointerId)) pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          if (pinch.current && pointers.current.size >= 2 && svgRef.current) {
            const [a, b] = [...pointers.current.values()];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            const nextZoom = Math.min(2.6, Math.max(1, pinch.current.zoom * (dist / Math.max(24, pinch.current.dist))));
            const svg = svgRef.current;
            const rect = svg.getBoundingClientRect();
            const midX = (a.x + b.x) / 2;
            const midY = (a.y + b.y) / 2;
            const startW = ROOM_WIDTH / pinch.current.zoom;
            const startH = ROOM_HEIGHT / pinch.current.zoom;
            const focusX = pinch.current.x + ((pinch.current.midX - rect.left) / Math.max(1, rect.width)) * startW;
            const focusY = pinch.current.y + ((pinch.current.midY - rect.top) / Math.max(1, rect.height)) * startH;
            const nextW = ROOM_WIDTH / nextZoom;
            const nextH = ROOM_HEIGHT / nextZoom;
            setView(clampView(
              nextZoom,
              focusX - ((midX - rect.left) / Math.max(1, rect.width)) * nextW,
              focusY - ((midY - rect.top) / Math.max(1, rect.height)) * nextH,
            ));
            return;
          }
          if (pan.current && viewRef.current.zoom > 1.02 && !moveMode && svgRef.current) {
            const dist = Math.hypot(event.clientX - pan.current.x, event.clientY - pan.current.y);
            if (dist > 7) pan.current.moved = true;
            if (pan.current.moved) {
              const ctm = svgRef.current.getScreenCTM();
              const scale = ctm?.a || 1;
              const next = clampView(
                viewRef.current.zoom,
                pan.current.viewX - (event.clientX - pan.current.x) / scale,
                pan.current.viewY - (event.clientY - pan.current.y) / scale,
              );
              viewRef.current = next;
              svgRef.current.setAttribute("viewBox", `${next.x} ${next.y} ${ROOM_WIDTH / next.zoom} ${ROOM_HEIGHT / next.zoom}`);
              if (drag.current) drag.current.moved = true;
              return;
            }
          }
          if (drag.current?.pending) {
            const dist = Math.hypot(event.clientX - drag.current.x, event.clientY - drag.current.y);
            if (dist > 10) {
              if (drag.current.holdTimer) window.clearTimeout(drag.current.holdTimer);
              drag.current = null;
            }
            return;
          }
          if (decorDrag.current?.pending) {
            const dist = Math.hypot(event.clientX - decorDrag.current.x, event.clientY - decorDrag.current.y);
            if (dist > 10) {
              if (decorDrag.current.holdTimer) window.clearTimeout(decorDrag.current.holdTimer);
              decorDrag.current = null;
            }
            return;
          }
          if (!decorDrag.current && !drag.current) return;
          pendingMove.current = { x: event.clientX, y: event.clientY };
          if (drag.current) paintBookDrag(event.clientX, event.clientY);
          else if (!rafId.current) rafId.current = requestAnimationFrame(flushMove);
        }}
        onPointerUp={(event) => {
          pointers.current.delete(event.pointerId);
          if (pointers.current.size < 2) {
            if (pinch.current) pinchUntil.current = Date.now() + 450;
            pinch.current = null;
          }
          const panned = Boolean(pan.current?.moved);
          if (panned) setView(viewRef.current);
          pan.current = null;
          if (Date.now() < pinchUntil.current) {
            drag.current = null;
            suppressPlaceUntil.current = Date.now() + 160;
            return;
          }
          if (panned && !moveMode) {
            drag.current = null;
            suppressPlaceUntil.current = Date.now() + 120;
            return;
          }
          if (zoomable && !moveMode && !panned) {
            const now = Date.now();
            if (now - lastTap.current < 280) {
              lastTap.current = 0;
              drag.current = null;
              suppressPlaceUntil.current = Date.now() + 160;
              animateView(viewRef.current.zoom > 1.05 ? { zoom: 1, x: 0, y: 0 } : shelfFocusView());
              return;
            }
            lastTap.current = now;
          }
          if (decorDrag.current) {
            if (pendingMove.current) paintDecorDrag(pendingMove.current.x, pendingMove.current.y);
            endDecor(event.clientX, event.clientY);
            return;
          }
          if (!drag.current) return;
          const current = drag.current;
          if (current.holdTimer) window.clearTimeout(current.holdTimer);
          drag.current = null;
          if (rafId.current) {
            cancelAnimationFrame(rafId.current);
            rafId.current = 0;
          }
          stageRef.current?.classList.remove("dragging");
          if (ghostRef.current) {
            ghostRef.current.style.opacity = "0";
            ghostRef.current.style.transform = "translate3d(-999px, -999px, 0)";
          }
          const openGap = gapRef.current?.open ? gapRef.current : null;
          clearGap();
          clearHeldBook();
          setHeldId(null);
          suppressPlaceUntil.current = Date.now() + 80;
          if (current.pending) {
            if (!moveMode) {
              const book = placed.find((item) => item.itemId === current.id);
              if (book) onBookTap?.(book);
            } else {
              const book = placed.find((item) => item.itemId === current.id);
              if (book) onSelectBook?.(book);
            }
            return;
          }
          if (current.moved) {
            const dropX = pendingMove.current?.x ?? event.clientX;
            const dropY = pendingMove.current?.y ?? event.clientY;
            if (svgRef.current) slotHits.current = readSlotHits(svgRef.current);
            const slot = openGap
              ? { shelfId: openGap.shelfId, slotIndex: openGap.slot }
              : slotAtPoint(svgRef.current, dropX, dropY, slotHits.current)
                ?? slotAtPoint(svgRef.current, event.clientX, event.clientY, slotHits.current);
            slotHits.current = null;
            if (slot && (slot.shelfId !== current.shelfId || slot.slotIndex !== current.slot)) {
              onDropSlot?.(slot.shelfId, slot.slotIndex);
            } else if (!slot) {
              onCancelDrag?.();
            }
          } else if (current.dropOnly) {
            onDropSlot?.(current.shelfId, current.slot);
          } else if (!moveMode) {
            const book = placed.find((item) => item.itemId === current.id);
            if (book) onBookTap?.(book);
          }
          pendingMove.current = null;
        }}
        onPointerCancel={(event) => {
          pointers.current.delete(event.pointerId);
          pinch.current = null;
          pan.current = null;
          if (decorDrag.current?.holdTimer) window.clearTimeout(decorDrag.current.holdTimer);
          if (drag.current?.holdTimer) window.clearTimeout(drag.current.holdTimer);
          if (decorDrag.current) {
            clearDragStyle(decorDrag.current.el);
            clearDragStyle(decorDrag.current.glow);
          }
          decorDrag.current = null;
          drag.current = null;
          slotHits.current = null;
          clearGap();
          clearHeldBook();
          setHeldId(null);
          pendingMove.current = null;
          if (rafId.current) {
            cancelAnimationFrame(rafId.current);
            rafId.current = 0;
          }
          stageRef.current?.classList.remove("dragging");
          if (ghostRef.current) ghostRef.current.style.opacity = "0";
        }}
        onClick={(event) => {
          if (!moveMode || !interactive) return;
          if (Date.now() < suppressPlaceUntil.current) return;
          if (!selectedDecorId) return;
          const point = svgRef.current ? roomPoint(svgRef.current, event.clientX, event.clientY) : null;
          if (!point) return;
          onMoveDecor?.(selectedDecorId, placeDecor(selectedDecorId, point.x, point.y, room, stacks, point));
          onSelectDecor?.(null);
        }}
      >
        <RoomDefs uid={uid} shelf={shelf} shelfStyle={room.shelfStyle} photos={decorReady} />
        <rect width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={wall} />
        <rect width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={`url(#${uid}-plaster)`} opacity={room.wall === "ink" ? 0.4 : 0.86} />
        <rect width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={wall} opacity={room.wall === "ink" ? 0.46 : 0.12} />
        <rect width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={`url(#${uid}-wall-wash)`} />
        <rect width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={`url(#${uid}-wall-side)`} />
        <ellipse cx={ROOM_WIDTH * 0.34} cy="120" rx="150" ry="90" fill="rgba(255,248,236,0.10)" />
        <g transform={`translate(${ROOM_ORIGIN_X} ${ROOM_ORIGIN_Y})`}>
        {room.windowView !== "none" && (
          <g
            data-layer="wall"
            data-decor="window"
            data-decor-x={windowPos.x}
            data-decor-y={windowPos.y}
            onPointerDown={(event) => beginDecor("window", event)}
            style={{ cursor: moveMode ? "grab" : undefined }}
          >
            <WindowArt uid={uid} view={room.windowView} lighting={room.lighting} ink={ink} x={windowPos.x} y={windowPos.y} />
            {moveMode && (
              <rect
                x={windowPos.x - 4}
                y={windowPos.y - 4}
                width={170}
                height={136}
                rx="6"
                fill={selectedDecorId === "window" ? "rgba(255,214,140,0.16)" : "transparent"}
                stroke={selectedDecorId === "window" ? "#c47a3a" : "rgba(140,74,50,0.55)"}
                strokeDasharray="3 2"
              />
            )}
          </g>
        )}
        {gallery.map((frame) => {
          const size = frameSize(frame.art, Boolean(frame.photo) || frame.art === "photo");
          const saved = resolvePos(layout, frame.id, frame.id === "art" ? ART_DEFAULT : frameDefault(frame.id), shape);
          const artPos = separateFromWindow(saved, size, room.windowView !== "none" ? windowPos : null, shape);
          return (
            <g
              key={frame.id}
              data-layer="wall"
              data-decor={frame.id}
              data-decor-x={artPos.x}
              data-decor-y={artPos.y}
              data-decor-w={size.w}
              data-decor-h={size.h}
              onPointerDown={(event) => beginDecor(frame.id, event)}
              style={{ cursor: moveMode ? "grab" : undefined }}
            >
              <FramedArt uid={`${uid}-${frame.id}`} art={frame.art} ink={ink} x={artPos.x} y={artPos.y} lighting={room.lighting} photo={frame.photo} />
              {moveMode && (
                <rect x={artPos.x - 4} y={artPos.y - 4} width={size.w + 8} height={size.h + 8} rx="4" fill={selectedDecorId === frame.id ? "rgba(255,214,140,0.16)" : "transparent"} stroke={selectedDecorId === frame.id ? "#c47a3a" : "rgba(140,74,50,0.55)"} strokeDasharray="3 2" />
              )}
            </g>
          );
        })}
        <g data-layer="shelf">
          <ShelfCase uid={uid} shelf={shelf} shelfStyle={room.shelfStyle} shelfShape={shape} />
        </g>
        {shape === "floating" && (
          <ShelfBoard uid={uid} y={geom.top} shelf={shelf} shelfStyle={room.shelfStyle} shelfShape={shape} />
        )}
        {room.lamp === "fairy" && (
          <g data-decor="lamp" data-decor-x={lampPos.x} data-decor-y={lampPos.y} onPointerDown={(event) => beginDecor("lamp", event)} style={{ cursor: moveMode ? "grab" : undefined }}>
            <LampArt uid={uid} kind="fairy" lighting={room.lighting} x={lampPos.x} y={lampPos.y} />
            {moveMode && <rect x={lampPos.x - 170} y={lampPos.y - 18} width={340} height={42} rx="6" fill={selectedDecorId === "lamp" ? "rgba(255,214,140,0.12)" : "transparent"} stroke={selectedDecorId === "lamp" ? "#c47a3a" : "rgba(140,74,50,0.45)"} strokeDasharray="3 2" />}
          </g>
        )}

        {rows.map((row, rowIndex) => {
          const base = shelfBaseY(shape, row.kind, rowIndex);
          const slotW = rowSlotWidth(shape, rowIndex);
          const packed = packShelfSlots(row.slotCount, rowSlotX(shape, rowIndex, 0), rowSlotX(shape, rowIndex, row.slotCount - 1) + slotW, slotW, false, (slot) => bookAt(row.id, slot));
          return (
            <g key={row.id}>
              <ShelfBoard uid={uid} y={base} shelf={shelf} shelfStyle={room.shelfStyle} shelfShape={shape} />
              {packed.map(({ slot, x, w }) => {
                const book = bookAt(row.id, slot);
                const lean = book ? spineLean(book, !bookAt(row.id, slot - 1), !bookAt(row.id, slot + 1)) : 0;
                return (
                  <g
                    key={`${row.id}-${slot}`}
                    data-shelf={row.id}
                    data-slot={slot}
                    data-book-id={book?.itemId ?? ""}
                    data-held={book && heldId === book.itemId ? "true" : undefined}
                    data-display-mode={book ? (book.placement?.stacked ? "stack" : displayOf(book)) : ""}
                    data-custom-spine={book?.customSpineImage ? "yes" : ""}
                    data-custom-edges={book?.customEdgesImage ? "yes" : ""}
                    data-custom-cover={book?.customCoverImage ? "yes" : ""}
                    onClick={() => activate(book, row.id, slot)}
                    style={{ cursor: "pointer", opacity: book && heldId === book.itemId ? 0 : undefined }}
                  >
                    <rect x={x} y={base - 98} width={w} height={98} fill="transparent" />
                    {book?.placement?.stacked ? (
                      <BookStack
                        uid={uid}
                        book={book}
                        companions={(book.placement.stackIds ?? []).map((id) => byId.get(id)).filter((item): item is BookView => Boolean(item))}
                        x={x}
                        slotWidth={w}
                        base={base}
                        selected={selectedId === book.itemId}
                        activeId={selectedId}
                        lighting={room.lighting}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={selectDraggedBook}
                        drag={drag}
                      photosReady={Boolean(book && photosReady && placed.findIndex((item) => item.itemId === book.itemId) < photoLimit)}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : book && displayOf(book) === "edges" ? (
                      <EdgesBook
                        uid={uid}
                        book={book}
                        x={x}
                        slotWidth={w}
                        base={base}
                        selected={selectedId === book.itemId}
                        activeId={selectedId}
                        lighting={room.lighting}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={selectDraggedBook}
                        drag={drag}
                      photosReady={Boolean(book && photosReady && placed.findIndex((item) => item.itemId === book.itemId) < photoLimit)}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : book && displayOf(book) === "face" ? (
                      <FaceBook
                        uid={uid}
                        book={book}
                        x={x}
                        y={base - 92}
                        width={Math.min(w - 2, 38)}
                        height={90}
                        selected={selectedId === book.itemId}
                        activeId={selectedId}
                        lighting={room.lighting}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={selectDraggedBook}
                        drag={drag}
                      photosReady={Boolean(book && photosReady && placed.findIndex((item) => item.itemId === book.itemId) < photoLimit)}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : book ? (
                      <SpineBook
                        uid={uid}
                        book={book}
                        x={x}
                        slotWidth={w}
                        base={base}
                        lean={lean}
                        selected={selectedId === book.itemId}
                        activeId={selectedId}
                        lighting={room.lighting}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={selectDraggedBook}
                        drag={drag}
                      photosReady={Boolean(book && photosReady && placed.findIndex((item) => item.itemId === book.itemId) < photoLimit)}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : null}
                    {moveMode && book && (
                      <rect x={x} y={base - 98} width={w} height={98} fill="none" stroke={selectedId === book.itemId ? "#c47a3a" : "rgba(140,74,50,0.4)"} strokeDasharray="3 2" pointerEvents="none" />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {room.shelves.filter((item) => item.kind === "ledge").map((ledge) => {
          const faceW0 = ledgeSlotWidth(shape);
          const packed = packShelfSlots(ledge.slotCount, ledgeSlotX(shape, 0), ledgeSlotX(shape, ledge.slotCount - 1) + faceW0, faceW0, true, (slot) => bookAt(ledge.id, slot));
          return (
          <g key={ledge.id}>
            <ShelfBoard uid={uid} y={geom.ledge} shelf={shelf} shelfStyle={room.shelfStyle} shelfShape={shape} />
            {packed.map(({ slot, x, w }) => {
              const book = bookAt(ledge.id, slot);
              const y = geom.ledge - 104;
              const faceW = w;
              const lean = book ? spineLean(book, !bookAt(ledge.id, slot - 1), !bookAt(ledge.id, slot + 1)) : 0;
              return (
                <g
                  key={`${ledge.id}-${slot}`}
                  data-shelf={ledge.id}
                  data-slot={slot}
                  data-book-id={book?.itemId ?? ""}
                  data-held={book && heldId === book.itemId ? "true" : undefined}
                  data-display-mode={book ? (book.placement?.stacked ? "stack" : displayOf(book)) : ""}
                  data-custom-spine={book?.customSpineImage ? "yes" : ""}
                  data-custom-edges={book?.customEdgesImage ? "yes" : ""}
                  data-custom-cover={book?.customCoverImage ? "yes" : ""}
                  onClick={() => activate(book, ledge.id, slot)}
                  style={{ cursor: "pointer", opacity: book && heldId === book.itemId ? 0 : undefined }}
                >
                  <rect x={x} y={y} width={faceW} height={104} fill="transparent" />
                  {book?.placement?.stacked ? (
                    <BookStack
                      uid={uid}
                      book={book}
                      companions={(book.placement.stackIds ?? []).map((id) => byId.get(id)).filter((item): item is BookView => Boolean(item))}
                      x={x}
                      slotWidth={faceW}
                      base={geom.ledge}
                      selected={selectedId === book.itemId}
                      activeId={selectedId}
                      lighting={room.lighting}
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={selectDraggedBook}
                      drag={drag}
                      photosReady={Boolean(book && photosReady && placed.findIndex((item) => item.itemId === book.itemId) < photoLimit)}
                      shelfId={ledge.id}
                      slot={slot}
                    />
                  ) : book && displayOf(book) === "edges" ? (
                    <EdgesBook
                      uid={uid}
                      book={book}
                      x={x}
                      slotWidth={faceW}
                      base={geom.ledge}
                      selected={selectedId === book.itemId}
                      activeId={selectedId}
                      lighting={room.lighting}
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={selectDraggedBook}
                      drag={drag}
                      photosReady={Boolean(book && photosReady && placed.findIndex((item) => item.itemId === book.itemId) < photoLimit)}
                      shelfId={ledge.id}
                      slot={slot}
                    />
                  ) : book && displayOf(book) === "spine" ? (
                    <SpineBook
                      uid={uid}
                      book={book}
                      x={x}
                      slotWidth={faceW}
                      base={geom.ledge}
                      lean={lean}
                      selected={selectedId === book.itemId}
                      activeId={selectedId}
                      lighting={room.lighting}
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={selectDraggedBook}
                      drag={drag}
                      photosReady={Boolean(book && photosReady && placed.findIndex((item) => item.itemId === book.itemId) < photoLimit)}
                      shelfId={ledge.id}
                      slot={slot}
                    />
                  ) : book ? (
                    <FaceBook
                      uid={uid}
                      book={book}
                      x={x}
                      y={y}
                      width={Math.min(70, faceW - 8)}
                      height={100}
                      selected={selectedId === book.itemId}
                      activeId={selectedId}
                      lighting={room.lighting}
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={selectDraggedBook}
                      drag={drag}
                      photosReady={Boolean(book && photosReady && placed.findIndex((item) => item.itemId === book.itemId) < photoLimit)}
                      shelfId={ledge.id}
                      slot={slot}
                    />
                  ) : null}
                  {moveMode && book && (
                    <rect x={x} y={y} width={faceW + 2} height={106} fill="none" stroke={selectedId === book.itemId ? "#c47a3a" : "rgba(140,74,50,0.4)"} strokeDasharray="3 2" pointerEvents="none" />
                  )}
                </g>
              );
            })}
          </g>
          );
        })}

        <rect x={ROOM_MIN_X} y="548" width={ROOM_WIDTH} height={FLOOR_BOTTOM - 548} fill={`url(#${uid}-floor)`} />
        <rect x={ROOM_MIN_X} y="548" width={ROOM_WIDTH} height={FLOOR_BOTTOM - 548} fill={`url(#${uid}-planks)`} opacity="0.78" />
        <rect x={ROOM_MIN_X} y="548" width={ROOM_WIDTH} height={FLOOR_BOTTOM - 548} fill={`url(#${uid}-floor-depth)`} />
        <rect x={ROOM_MIN_X} y="548" width={ROOM_WIDTH} height={FLOOR_BOTTOM - 548} fill={room.wall === "ink" ? "rgba(12,16,22,0.22)" : "rgba(80,48,20,0.06)"} />
        <rect x={ROOM_MIN_X} y="536" width={ROOM_WIDTH} height="10" fill={room.wall === "ink" ? "#2a2420" : "#efe6d6"} />
        <rect x={ROOM_MIN_X} y="536" width={ROOM_WIDTH} height="2.2" fill="rgba(255,248,236,0.35)" />
        <rect x={ROOM_MIN_X} y="544" width={ROOM_WIDTH} height="14" fill={room.shelfStyle === "steel" ? "#2a2420" : `url(#${uid}-woodtex)`} />
        <rect x={ROOM_MIN_X} y="544" width={ROOM_WIDTH} height="3" fill="rgba(255,236,200,0.32)" />
        <rect x={ROOM_MIN_X} y="554" width={ROOM_WIDTH} height="6" fill="rgba(28,16,8,0.38)" />
        <ellipse cx="195" cy="558" rx="196" ry="16" fill="rgba(16,10,6,0.42)" />
        {room.rug !== "none" && <ellipse cx={rugPos.x} cy={rugPos.y + 10} rx="138" ry="16" fill="rgba(28,16,8,0.12)" />}
        {room.lamp !== "fairy" && room.lamp !== "none" && <ellipse cx={lampPos.x} cy={lampPos.y + 2} rx="28" ry="7" fill="rgba(20,12,8,0.28)" />}
        {room.plants !== "none" && !plantElevated && <ellipse cx={plantPos.x} cy={plantPos.y + 2} rx="26" ry="7" fill="rgba(20,12,8,0.26)" />}
        {room.rug !== "none" && (
          <g data-decor="rug" data-decor-x={rugPos.x} data-decor-y={rugPos.y} onPointerDown={(event) => beginDecor("rug", event)} style={{ cursor: moveMode ? "grab" : undefined }}>
            <RugArt uid={uid} kind={room.rug} x={rugPos.x} y={rugPos.y} lighting={room.lighting} />
            {moveMode && <ellipse cx={rugPos.x} cy={rugPos.y} rx={168} ry={62} fill={selectedDecorId === "rug" ? "rgba(255,214,140,0.12)" : "transparent"} stroke={selectedDecorId === "rug" ? "#c47a3a" : "rgba(140,74,50,0.45)"} strokeDasharray="4 3" />}
          </g>
        )}
        <g>
          {room.lamp !== "fairy" && room.lamp !== "none" && (
            <g data-decor="lamp" data-decor-x={lampPos.x} data-decor-y={lampPos.y} onPointerDown={(event) => beginDecor("lamp", event)} style={{ cursor: moveMode ? "grab" : undefined }}>
              <LampArt uid={uid} kind={room.lamp} lighting={room.lighting} x={lampPos.x} y={lampPos.y} />
              {moveMode && <rect x={lampPos.x - (realisticCutout(room.lamp)?.width ?? (room.lamp === "brass" ? 78 : 28)) / 2 - 6} y={lampPos.y - (realisticCutout(room.lamp)?.height ?? 108) - 8} width={(realisticCutout(room.lamp)?.width ?? (room.lamp === "brass" ? 96 : 56)) + 12} height={(realisticCutout(room.lamp)?.height ?? 116) + 16} rx="6" fill={selectedDecorId === "lamp" ? "rgba(255,214,140,0.12)" : "transparent"} stroke={selectedDecorId === "lamp" ? "#c47a3a" : "rgba(140,74,50,0.5)"} strokeDasharray="3 2" />}
            </g>
          )}
          {room.plants !== "none" && !plantElevated && (
            <g data-decor="plant" data-decor-x={plantPos.x} data-decor-y={plantPos.y} data-decor-surface={plantPos.surface ?? "floor"} onPointerDown={(event) => beginDecor("plant", event)} style={{ cursor: moveMode ? "grab" : undefined }}>
              <PlantArt uid={uid} kind={room.plants} x={plantPos.x} y={plantPos.y} lighting={room.lighting} />
              {moveMode && <rect x={plantPos.x - (realisticCutout(room.plants)?.width ?? 56) / 2 - 6} y={plantPos.y - (realisticCutout(room.plants)?.height ?? 112) - 4} width={(realisticCutout(room.plants)?.width ?? 64) + 12} height={(realisticCutout(room.plants)?.height ?? 128) + 16} rx="8" fill={selectedDecorId === "plant" ? "rgba(255,214,140,0.12)" : "transparent"} stroke={selectedDecorId === "plant" ? "#c47a3a" : "rgba(140,74,50,0.5)"} strokeDasharray="3 2" />}
            </g>
          )}
        </g>
        <TrinketArt
          uid={uid}
          ids={room.trinkets}
          lighting={room.lighting}
          layout={layout}
          shelfShape={shape}
          moveMode={Boolean(moveMode && interactive)}
          selectedId={selectedDecorId}
          ereaderCase={room.ereaderCase}
          ereaderStickers={room.ereaderStickers}
          ereaderCover={ereaderCover ?? (() => {
            const reading = books.filter((book) => book.status === "reading");
            const current = reading.find((book) => book.format === "kindle") ?? reading[0];
            return current?.customCoverImage || shelfCoverSrc(current?.coverUrl || "");
          })()}
          onItemPointerDown={beginDecor}
          onItemTap={(id) => {
            setPetReact(id);
            window.setTimeout(() => setPetReact((current) => current === id ? null : current), 1400);
          }}
          reactId={petReact}
        />
        {room.plants !== "none" && plantElevated && (
          <g data-decor="plant" data-decor-x={plantPos.x} data-decor-y={plantPos.y} data-decor-surface={plantPos.surface ?? ""} onPointerDown={(event) => beginDecor("plant", event)} style={{ cursor: moveMode ? "grab" : undefined }}>
            <PlantArt uid={uid} kind={room.plants} x={plantPos.x} y={plantPos.y} lighting={room.lighting} />
            {moveMode && <rect x={plantPos.x - (realisticCutout(room.plants)?.width ?? 56) / 2 - 6} y={plantPos.y - (realisticCutout(room.plants)?.height ?? 112) - 4} width={(realisticCutout(room.plants)?.width ?? 64) + 12} height={(realisticCutout(room.plants)?.height ?? 128) + 16} rx="8" fill={selectedDecorId === "plant" ? "rgba(255,214,140,0.12)" : "transparent"} stroke={selectedDecorId === "plant" ? "#c47a3a" : "rgba(140,74,50,0.5)"} strokeDasharray="3 2" />}
          </g>
        )}
        <LightingWash uid={uid} lighting={room.lighting} />
        {room.fairyLights && <FairyCaseLights shape={shape} lighting={room.lighting} uid={uid} />}
        {(mode === "night" || mode === "golden") && room.lamp !== "none" && (
          <ellipse ref={lampGlowRef} data-lamp-glow="true" cx={glow.x} cy={glow.y} rx={mode === "night" ? 120 : 96} ry={mode === "night" ? 70 : 54} fill={`url(#${uid}-lamp-glow)`} opacity={mode === "night" ? 0.78 : 0.42} pointerEvents="none" />
        )}
        {(mode === "night" || mode === "golden") && candlePos && candleId && (
          <circle
            ref={candleGlowRef}
            data-candle-glow="true"
            cx={candleGlow(candleId, candlePos, isShelfTrinket(candleId)).x}
            cy={candleGlow(candleId, candlePos, isShelfTrinket(candleId)).y}
            r={mode === "night" ? 38 : 28}
            fill={`url(#${uid}-candle-glow)`}
            opacity={mode === "night" ? 0.55 : 0.32}
            pointerEvents="none"
          />
        )}
        {moveMode && (
          <g pointerEvents="none" opacity="0.7">
            <rect x={ROOM_MIN_X + 8} y="12" width={ROOM_WIDTH - 16} height="140" rx="8" fill="none" stroke="#f4e2b8" strokeDasharray="5 4" opacity="0.55" />
            {[geom.top, geom.row0, geom.row1, geom.ledge].map((y) => (
              <line key={y} x1="20" y1={y} x2="370" y2={y} stroke="#f6e2b0" strokeDasharray="4 4" strokeWidth="1.2" />
            ))}
            <rect x={ROOM_MIN_X + 12} y="556" width={ROOM_WIDTH - 24} height={FLOOR_BOTTOM - 568} rx="8" fill="rgba(244,226,184,0.08)" stroke="#f4e2b8" strokeDasharray="5 4" />
          </g>
        )}
        </g>
      </svg>
      <div ref={ghostRef} className="drag-ghost" style={{ opacity: 0, transform: "translate3d(-999px, -999px, 0)" }} />
    </div>
    </div>
  );
});
