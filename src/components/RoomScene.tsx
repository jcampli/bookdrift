"use client";

import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";
import type { BookView } from "@/lib/library";
import {
  ART_DEFAULT,
  PLANT_DEFAULT,
  RUG_DEFAULT,
  WINDOW_DEFAULT,
  clampWall,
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
import { TAB_COLORS, edgeFill, edgePattern } from "@/lib/flair";
import { hashString, readableInk, spineWidth } from "@/lib/palette";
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
  onBookTap?: (book: BookView) => void;
  ereaderCover?: string;
};

const MATERIALS = ["cloth", "linen", "matte", "leather", "foil"] as const;
const shelfSelection = { id: null as string | null };

function bookMetrics(book: BookView) {
  const hash = hashString(book.title + book.itemId);
  const width = Math.max(13, Math.min(30, spineWidth(book.pageCount) * 0.66));
  const height = 76 + (hash % 16);
  const material = MATERIALS[hash % MATERIALS.length];
  return { width, height, material, hash };
}

function bookEdge(book: BookView): string {
  return edgeFill(book.sprayedEdge, book.sprayedEdgeColor);
}

function displayOf(book: BookView): "spine" | "face" | "edges" {
  if (book.placement?.stacked) return "spine";
  return book.placement?.displayMode ?? (book.placement?.faceOut ? "face" : "spine");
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

function slotAtPoint(svg: SVGSVGElement | null, clientX: number, clientY: number): { shelfId: string; slotIndex: number } | null {
  if (!svg) return null;
  const point = roomPoint(svg, clientX, clientY);
  if (!point) return null;
  const slots = [...svg.querySelectorAll("[data-shelf][data-slot]")];
  for (const slot of slots) {
    const rect = slot.querySelector("rect");
    if (!rect) continue;
    const x = Number(rect.getAttribute("x"));
    const y = Number(rect.getAttribute("y"));
    const w = Number(rect.getAttribute("width"));
    const h = Number(rect.getAttribute("height"));
    if (point.x >= x && point.x <= x + w && point.y >= y && point.y <= y + h) {
      return { shelfId: slot.getAttribute("data-shelf") || "", slotIndex: Number(slot.getAttribute("data-slot")) };
    }
  }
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
      const x = rowSlotX(shape, rowIndex, slot) + width / 2;
      const top = base - 12 - layers * 11;
      pads.push({ x, y: base, w: width, top, bottom: base });
    } else if (ledge) {
      const width = ledgeSlotWidth(shape);
      const x = ledgeSlotX(shape, slot) + width / 2;
      const top = shelfGeometry(shape).ledge - 12 - layers * 11;
      pads.push({ x, y: shelfGeometry(shape).ledge, w: width, top, bottom: shelfGeometry(shape).ledge });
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
  onBookTap,
  ereaderCover,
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
  const drag = useRef<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean; dropOnly?: boolean } | null>(null);
  shelfSelection.id = selectedId ?? null;
  const decorDrag = useRef<{
    id: string;
    x: number;
    y: number;
    moved: boolean;
    el: SVGGElement;
    glow: SVGElement | null;
  } | null>(null);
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
  const live = useRef({ interactive, moveMode, selectedId, selectedDecorId, room, candleId, stacks, onSelectDecor, onMoveDecor, onDropSlot, onSelectBook });
  live.current = { interactive, moveMode, selectedId, selectedDecorId, room, candleId, stacks, onSelectDecor, onMoveDecor, onDropSlot, onSelectBook };
  const releaseDrag = useRef<{ el: SVGGElement; glow: SVGElement | null } | null>(null);
  const renders = useRef(0);
  renders.current += 1;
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
    if (!current || !svg) return;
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
      const clamped = clampWall(originX + dx, originY + dy, size);
      dx = clamped.x - originX;
      dy = clamped.y - originY;
    }
    const transform = `translate3d(${dx}px, ${dy}px, 0)`;
    current.el.style.transform = transform;
    current.el.style.willChange = "transform";
    if (current.glow) {
      current.glow.style.transform = transform;
      current.glow.style.willChange = "transform";
    }
  }

  function paintBookDrag(clientX: number, clientY: number) {
    const current = drag.current;
    const ghost = ghostRef.current;
    if (!current || !ghost) return;
    const dist = Math.hypot(clientX - current.x, clientY - current.y);
    if (dist > 8) current.moved = true;
    if (!current.moved) return;
    ghost.style.opacity = "0.72";
    ghost.style.transform = `translate3d(${clientX - 14}px, ${clientY - 36}px, 0)`;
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
    if (state.selectedId) {
      const slot = slotAtPoint(svgRef.current, event.clientX, event.clientY);
      if (slot) {
        event.stopPropagation();
        suppressPlaceUntil.current = Date.now() + 80;
        state.onDropSlot?.(slot.shelfId, slot.slotIndex);
      }
      return;
    }
    if (state.selectedDecorId && state.selectedDecorId !== id) return;
    event.stopPropagation();
    const el = event.currentTarget;
    svgRef.current?.setPointerCapture(event.pointerId);
    el.style.willChange = "transform";
    const glowNode = id === "lamp" ? lampGlowRef.current : id === state.candleId ? candleGlowRef.current : null;
    if (glowNode) glowNode.style.willChange = "transform";
    decorDrag.current = {
      id,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      el,
      glow: glowNode,
    };
    suppressPlaceUntil.current = Date.now() + 80;
    stageRef.current?.classList.add("dragging");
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
    if (!current.moved) {
      clearDragStyle(current.el);
      clearDragStyle(current.glow);
      state.onSelectDecor?.(current.id);
      return;
    }
    const svg = svgRef.current;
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
    <div ref={stageRef} className={`room-stage light-${mode}${moveMode ? " moving" : ""}`} style={{ background: wall }} data-scene-renders={renders.current}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${ROOM_WIDTH} ${ROOM_HEIGHT}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`${room.name} bookshelf`}
        onPointerMove={(event) => {
          if (!decorDrag.current && !drag.current) return;
          pendingMove.current = { x: event.clientX, y: event.clientY };
          if (!rafId.current) rafId.current = requestAnimationFrame(flushMove);
        }}
        onPointerUp={(event) => {
          if (decorDrag.current) {
            if (pendingMove.current) paintDecorDrag(pendingMove.current.x, pendingMove.current.y);
            endDecor(event.clientX, event.clientY);
            return;
          }
          if (!drag.current) return;
          const current = drag.current;
          drag.current = null;
          pendingMove.current = null;
          if (rafId.current) {
            cancelAnimationFrame(rafId.current);
            rafId.current = 0;
          }
          stageRef.current?.classList.remove("dragging");
          if (ghostRef.current) {
            ghostRef.current.style.opacity = "0";
            ghostRef.current.style.transform = "translate3d(-999px, -999px, 0)";
          }
          suppressPlaceUntil.current = Date.now() + 80;
          if (current.moved) {
            const node = document.elementFromPoint(event.clientX, event.clientY);
            const target = node?.closest("[data-shelf]") as HTMLElement | null;
            const slot = target?.dataset.shelf && target.dataset.slot
              ? { shelfId: target.dataset.shelf, slotIndex: Number(target.dataset.slot) }
              : slotAtPoint(svgRef.current, event.clientX, event.clientY);
            if (slot && (slot.shelfId !== current.shelfId || slot.slotIndex !== current.slot)) {
              onDropSlot?.(slot.shelfId, slot.slotIndex);
            }
          } else if (current.dropOnly) {
            onDropSlot?.(current.shelfId, current.slot);
          } else if (!moveMode) {
            const book = placed.find((item) => item.itemId === current.id);
            if (book) onBookTap?.(book);
          }
        }}
        onPointerCancel={() => {
          if (decorDrag.current) {
            clearDragStyle(decorDrag.current.el);
            clearDragStyle(decorDrag.current.glow);
          }
          decorDrag.current = null;
          drag.current = null;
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
        <RoomDefs uid={uid} shelf={shelf} shelfStyle={room.shelfStyle} />
        <rect width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={wall} />
        <rect width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={`url(#${uid}-plaster)`} opacity={room.wall === "ink" ? 0.22 : 0.5} />
        <rect width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={wall} opacity={room.wall === "ink" ? 0.62 : 0.34} />
        <rect width={ROOM_WIDTH} height={ROOM_HEIGHT} fill={`url(#${uid}-wall-wash)`} />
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
          const artPos = separateFromWindow(saved, size, room.windowView !== "none" ? windowPos : null);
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
          return (
            <g key={row.id}>
              <ShelfBoard uid={uid} y={base} shelf={shelf} shelfStyle={room.shelfStyle} shelfShape={shape} />
              {Array.from({ length: row.slotCount }).map((_, slot) => {
                const book = bookAt(row.id, slot);
                const x = rowSlotX(shape, rowIndex, slot);
                return (
                  <g
                    key={`${row.id}-${slot}`}
                    data-shelf={row.id}
                    data-slot={slot}
                    data-book-id={book?.itemId ?? ""}
                    data-display-mode={book ? (book.placement?.stacked ? "stack" : displayOf(book)) : ""}
                    data-custom-spine={book?.customSpineImage ? "yes" : ""}
                    data-custom-edges={book?.customEdgesImage ? "yes" : ""}
                    data-custom-cover={book?.customCoverImage ? "yes" : ""}
                    onClick={() => activate(book, row.id, slot)}
                    style={{ cursor: "pointer" }}
                  >
                    <rect x={x} y={base - 98} width={slotW} height={98} fill="transparent" />
                    {book?.placement?.stacked ? (
                      <BookStack
                        uid={uid}
                        book={book}
                        companions={(book.placement.stackIds ?? []).map((id) => byId.get(id)).filter((item): item is BookView => Boolean(item))}
                        x={x}
                        slotWidth={slotW}
                        base={base}
                        selected={selectedId === book.itemId}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={selectDraggedBook}
                        drag={drag}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : book && displayOf(book) === "edges" ? (
                      <EdgesBook
                        uid={uid}
                        book={book}
                        x={x}
                        slotWidth={slotW}
                        base={base}
                        selected={selectedId === book.itemId}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={selectDraggedBook}
                        drag={drag}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : book && displayOf(book) === "face" ? (
                      <FaceBook
                        uid={uid}
                        book={book}
                        x={x}
                        y={base - 92}
                        width={Math.min(slotW - 2, 38)}
                        height={90}
                        selected={selectedId === book.itemId}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={selectDraggedBook}
                        drag={drag}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : book ? (
                      <SpineBook
                        uid={uid}
                        book={book}
                        x={x}
                        slotWidth={slotW}
                        base={base}
                        selected={selectedId === book.itemId}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={selectDraggedBook}
                        drag={drag}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : null}
                    {moveMode && book && (
                      <rect x={x} y={base - 98} width={slotW} height={98} fill="none" stroke={selectedId === book.itemId ? "#c47a3a" : "rgba(140,74,50,0.4)"} strokeDasharray="3 2" pointerEvents="none" />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {room.shelves.filter((item) => item.kind === "ledge").map((ledge) => (
          <g key={ledge.id}>
            <ShelfBoard uid={uid} y={geom.ledge} shelf={shelf} shelfStyle={room.shelfStyle} shelfShape={shape} />
            {Array.from({ length: ledge.slotCount }).map((_, slot) => {
              const book = bookAt(ledge.id, slot);
              const x = ledgeSlotX(shape, slot);
              const y = geom.ledge - 104;
              const faceW = ledgeSlotWidth(shape);
              return (
                <g
                  key={`${ledge.id}-${slot}`}
                  data-shelf={ledge.id}
                  data-slot={slot}
                  data-book-id={book?.itemId ?? ""}
                  data-display-mode={book ? (book.placement?.stacked ? "stack" : displayOf(book)) : ""}
                  data-custom-spine={book?.customSpineImage ? "yes" : ""}
                  data-custom-edges={book?.customEdgesImage ? "yes" : ""}
                  data-custom-cover={book?.customCoverImage ? "yes" : ""}
                  onClick={() => activate(book, ledge.id, slot)}
                  style={{ cursor: "pointer" }}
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
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={selectDraggedBook}
                      drag={drag}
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
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={selectDraggedBook}
                      drag={drag}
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
                      selected={selectedId === book.itemId}
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={selectDraggedBook}
                      drag={drag}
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
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={selectDraggedBook}
                      drag={drag}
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
        ))}

        <rect x={ROOM_MIN_X} y="548" width={ROOM_WIDTH} height={FLOOR_BOTTOM - 548} fill={`url(#${uid}-floor)`} />
        <rect x={ROOM_MIN_X} y="548" width={ROOM_WIDTH} height={FLOOR_BOTTOM - 548} fill={room.wall === "ink" ? "rgba(12,16,22,0.28)" : "rgba(80,48,20,0.08)"} />
        <rect x={ROOM_MIN_X} y="544" width={ROOM_WIDTH} height="12" fill={room.shelfStyle === "steel" ? "#2a2420" : `url(#${uid}-woodtex)`} />
        <rect x={ROOM_MIN_X} y="544" width={ROOM_WIDTH} height="3" fill="rgba(255,236,200,0.28)" />
        <rect x={ROOM_MIN_X} y="553" width={ROOM_WIDTH} height="4" fill="rgba(28,16,8,0.32)" />
        <ellipse cx="195" cy="556" rx="186" ry="12" fill="rgba(20,12,8,0.34)" />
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
            return current?.customCoverImage || current?.coverUrl || "";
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
  );
});

function photoClipId(uid: string, itemId: string, kind: string): string {
  return `${uid}-${kind}-${itemId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

function sameBookArt(prev: BookView, next: BookView): boolean {
  return prev.itemId === next.itemId
    && prev.title === next.title
    && prev.coverUrl === next.coverUrl
    && prev.customSpineImage === next.customSpineImage
    && prev.customEdgesImage === next.customEdgesImage
    && prev.customCoverImage === next.customCoverImage
    && prev.sprayedEdge === next.sprayedEdge
    && prev.sprayedEdgeColor === next.sprayedEdgeColor
    && prev.pageTabs === next.pageTabs
    && prev.favoriteSeal === next.favoriteSeal
    && prev.format === next.format
    && prev.editionTag === next.editionTag
    && prev.pageCount === next.pageCount
    && (prev.palette[0] ?? "") === (next.palette[0] ?? "");
}

type ShelfBookProps = {
  uid: string;
  book: BookView;
  x: number;
  slotWidth?: number;
  base?: number;
  y?: number;
  width?: number;
  height?: number;
  selected: boolean;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: (book: BookView) => void;
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean; dropOnly?: boolean } | null>;
  shelfId: string;
  slot: number;
  companions?: BookView[];
};

function sameShelfBook(prev: ShelfBookProps, next: ShelfBookProps): boolean {
  if (!sameBookArt(prev.book, next.book)) return false;
  if ((prev.companions?.length ?? 0) !== (next.companions?.length ?? 0)) return false;
  if (prev.companions && next.companions) {
    for (let index = 0; index < prev.companions.length; index += 1) {
      if (!sameBookArt(prev.companions[index], next.companions[index])) return false;
    }
  }
  return prev.uid === next.uid
    && prev.x === next.x
    && prev.slotWidth === next.slotWidth
    && prev.base === next.base
    && prev.y === next.y
    && prev.width === next.width
    && prev.height === next.height
    && prev.selected === next.selected
    && prev.interactive === next.interactive
    && prev.moveMode === next.moveMode
    && prev.onSelect === next.onSelect
    && prev.drag === next.drag
    && prev.shelfId === next.shelfId
    && prev.slot === next.slot;
}

const SpineBook = memo(function SpineBook({
  uid, book, x, slotWidth = 40, base, selected, interactive, moveMode, onSelect, drag, shelfId, slot,
}: {
  uid: string;
  book: BookView;
  x: number;
  slotWidth?: number;
  base: number;
  selected: boolean;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: (book: BookView) => void;
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean; dropOnly?: boolean } | null>;
  shelfId: string;
  slot: number;
}) {
  const metrics = bookMetrics(book);
  const width = Math.min(metrics.width, Math.max(12, slotWidth - 4));
  const height = metrics.height;
  const material = metrics.material;
  const y = base - height;
  const left = x + (slotWidth - width) / 2;
  const fill = book.palette[0] ?? "#6d4c3d";
  const ink = material === "foil" ? "#f0d78c" : readableInk(fill);
  const spinePhoto = book.customSpineImage || "";
  const clipId = photoClipId(uid, book.itemId, "spine");
  return (
    <g
      onPointerDown={(event) => {
        if (!interactive) return;
        event.stopPropagation();
        event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
        const activeId = shelfSelection.id;
        if (moveMode && activeId && activeId !== book.itemId) {
          drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false, dropOnly: true };
          return;
        }
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false };
        onSelect(book);
      }}
    >
      <ellipse cx={left + width / 2 + 1} cy={base + 1.5} rx={width * 0.62} ry="2.4" fill="rgba(20,12,8,0.38)" />
      <rect x={left + 2.4} y={y + 3.2} width={width} height={height} rx="1.4" fill="rgba(20,12,8,0.32)" />
      <rect x={left} y={y - 2.2} width={width} height="3.2" rx="0.6" fill="#f3ead8" />
      <rect x={left + 0.4} y={y - 1.6} width={width - 0.8} height="1.1" fill="#fffaf0" opacity="0.7" />
      {spinePhoto ? (
        <>
          <clipPath id={clipId}>
            <rect x={left} y={y} width={width} height={height} rx="1.4" />
          </clipPath>
          <image data-copy-photo="spine" href={spinePhoto} x={left} y={y} width={width} height={height} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId})`} />
          <rect x={left} y={y} width={width} height={height} rx="1.4" fill={`url(#${uid}-spine-curve)`} />
          <rect x={left} y={y} width="2.2" height={height} fill="rgba(255,255,255,0.22)" />
          <rect x={left + width - 2.4} y={y} width="2.4" height={height} fill="rgba(20,12,8,0.22)" />
          <rect x={left} y={y} width={width} height="5" fill="rgba(255,248,236,0.16)" />
          <rect x={left} y={y + height - 6} width={width} height="6" fill="rgba(20,12,8,0.18)" />
          <rect x={left} y={y} width={width} height={height} rx="1.4" fill="none" stroke={selected ? "#8c4a32" : "rgba(0,0,0,0.18)"} strokeWidth={selected ? 2 : 0.8} />
        </>
      ) : (
        <>
          <rect x={left} y={y} width={width} height={height} rx="1.4" fill={fill} stroke={selected ? "#8c4a32" : "rgba(0,0,0,0.18)"} strokeWidth={selected ? 2 : 0.8} />
          <rect x={left} y={y} width={width} height={height} rx="1.4" fill={`url(#${uid}-weave)`} opacity={material === "leather" ? 0.18 : 0.34} />
          <rect x={left} y={y} width={width} height={height} rx="1.4" fill={`url(#${uid}-spine-curve)`} />
          {material === "linen" && Array.from({ length: 8 }).map((_, index) => (
            <line key={index} x1={left + 1} y1={y + 6 + index * 9} x2={left + width - 1} y2={y + 8 + index * 9} stroke="rgba(255,255,255,0.08)" />
          ))}
          {material === "leather" && <rect x={left} y={y} width={width} height={height} rx="1.4" fill="rgba(40,16,8,0.18)" />}
          {material === "foil" && <rect x={left + 2} y={y + 8} width={width - 4} height={height - 16} fill="none" stroke="#f0d78c" strokeOpacity="0.55" />}
          <rect x={left} y={y} width="1.5" height={height} fill="rgba(255,255,255,0.28)" />
          <rect x={left + 1.6} y={y + 1} width="1.1" height={height - 2} fill="rgba(20,12,8,0.28)" />
          <rect x={left + width - 3.2} y={y + 1.4} width="3.2" height={height - 2.2} fill={`url(#${uid}-page)`} />
          <rect x={left + width - 3.2} y={y + 1.4} width="0.7" height={height - 2.2} fill="rgba(255,255,255,0.35)" />
          {book.sprayedEdge !== "none" && (
            <rect x={left + 1} y={y} width={width - 2} height="3.2" fill={bookEdge(book)} />
          )}
          {(material === "cloth" || material === "leather") && (
            <>
              <rect x={left + 1} y={y + 10} width={width - 2} height="2.2" rx="0.6" fill="rgba(0,0,0,0.18)" />
              <rect x={left + 1} y={y + height - 14} width={width - 2} height="2.2" rx="0.6" fill="rgba(0,0,0,0.18)" />
            </>
          )}
          <rect x={left + 1} y={y + 8} width={width - 2} height={height - 16} fill={`url(#${uid}-foil-sheen)`} opacity={material === "foil" ? 0.55 : 0.18} />
          <text
            transform={`rotate(-90 ${left + width / 2} ${y + height / 2})`}
            x={left + width / 2}
            y={y + height / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={ink}
            fontSize="9.2"
            fontFamily="Georgia, serif"
          >
            {book.title.length > 16 ? `${book.title.slice(0, 15)}…` : book.title}
          </text>
        </>
      )}
      {book.pageTabs !== "none" && (TAB_COLORS[book.pageTabs] ?? []).slice(0, 3).map((color, index) => (
        <rect key={color} x={left + width - 1} y={y + 12 + index * 10} width="5" height="7" rx="1" fill={color} />
      ))}
      {book.favoriteSeal && (
        <g>
          <circle cx={left + width / 2} cy={y + 8} r="5.2" fill="#d4af37" stroke="#f7e7b0" />
          <text x={left + width / 2} y={y + 10.5} textAnchor="middle" fontSize="6" fill="#6d4c12">★</text>
        </g>
      )}
    </g>
  );
}, sameShelfBook);

const FaceBook = memo(function FaceBook({
  uid, book, x, y, width = 70, height = 100, selected, interactive, moveMode, onSelect, drag, shelfId, slot,
}: {
  uid: string;
  book: BookView;
  x: number;
  y: number;
  width?: number;
  height?: number;
  selected: boolean;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: (book: BookView) => void;
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean; dropOnly?: boolean } | null>;
  shelfId: string;
  slot: number;
}) {
  const edge = Math.max(8, Math.round(width * 0.16));
  const cover = book.customCoverImage || book.coverUrl;
  return (
    <g
      onPointerDown={(event) => {
        if (!interactive) return;
        event.stopPropagation();
        event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
        const activeId = shelfSelection.id;
        if (moveMode && activeId && activeId !== book.itemId) {
          drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false, dropOnly: true };
          return;
        }
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false };
        onSelect(book);
      }}
    >
      <ellipse cx={x + width / 2 + 4} cy={y + height + 4} rx={width * 0.48} ry="3.2" fill="rgba(20,12,8,0.36)" />
      <rect x={x + 7} y={y + 9} width={width + 4} height={height} fill="rgba(20,12,8,0.3)" />
      <polygon points={`${x + width},${y + 4} ${x + width + edge},${y + 10} ${x + width + edge},${y + height + 6} ${x + width},${y + height}`} fill={`url(#${uid}-page)`} />
      {book.sprayedEdge !== "none" && (
        <>
          <polygon points={`${x + width},${y + 4} ${x + width + edge},${y + 10} ${x + width + edge},${y + height + 6} ${x + width},${y + height}`} fill={bookEdge(book)} />
          <SprayedMarks book={book} x={x + width + 1} y={y + 12} w={Math.max(4, edge - 2)} h={height - 16} />
          <rect className="edge-shimmer" x={x + width + 1} y={y + 8} width={Math.max(3, edge - 2)} height={height - 4} fill="#fff6d2" />
        </>
      )}
      {cover ? (
        <image data-copy-photo={book.customCoverImage ? "cover" : undefined} href={cover} x={x} y={y} width={width} height={height} preserveAspectRatio="xMidYMid slice" />
      ) : (
        <rect x={x} y={y} width={width} height={height} fill={book.palette[0]} />
      )}
      {!cover && <rect x={x} y={y} width={width} height={height} fill={`url(#${uid}-weave)`} opacity="0.28" />}
      <rect x={x} y={y} width={width} height={height} fill={`url(#${uid}-sheen)`} />
      <rect x={x} y={y} width={width} height="18" fill="rgba(255,255,255,0.08)" />
      <rect x={x} y={y} width="3.2" height={height} fill="rgba(40,24,12,0.32)" />
      <rect x={x + 3.2} y={y} width="1.2" height={height} fill="rgba(255,255,255,0.2)" />
      {book.pageTabs !== "none" && (TAB_COLORS[book.pageTabs] ?? []).slice(0, 3).map((color, index) => (
        <rect key={color} x={x + width + 2} y={y + 18 + index * 12} width="7" height="8" rx="1" fill={color} />
      ))}
      {book.favoriteSeal && (
        <g>
          <circle cx={x + width - 12} cy={y + 12} r="8" fill="#d4af37" stroke="#f7e7b0" strokeWidth="1.2" />
          <text x={x + width - 12} y={y + 15} textAnchor="middle" fontSize="8" fill="#6d4c12">★</text>
        </g>
      )}
      {selected && <rect x={x} y={y} width={width + edge} height={height + 6} fill="none" stroke="#8c4a32" strokeWidth="3" />}
    </g>
  );
}, sameShelfBook);

const BookStack = memo(function BookStack({
  uid, book, companions, x, slotWidth = 40, base, selected, interactive, moveMode, onSelect, drag, shelfId, slot,
}: {
  uid: string;
  book: BookView;
  companions: BookView[];
  x: number;
  slotWidth?: number;
  base: number;
  selected: boolean;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: (book: BookView) => void;
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean; dropOnly?: boolean } | null>;
  shelfId: string;
  slot: number;
}) {
  const layers = [book, ...companions].slice(0, 4);
  const top = base - 12 - layers.length * 11;
  return (
    <g
      onPointerDown={(event) => {
        if (!interactive) return;
        event.stopPropagation();
        event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
        const activeId = shelfSelection.id;
        if (moveMode && activeId && activeId !== book.itemId) {
          drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false, dropOnly: true };
          return;
        }
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false };
        onSelect(book);
      }}
    >
      {layers.map((layer, index) => {
        const y = base - 12 - index * 11;
        const fill = layer.palette[0] ?? "#6d4c3d";
        return (
          <g key={layer.itemId}>
            <rect x={x + 1} y={y} width={slotWidth - 4} height={11} rx="1" fill={fill} />
            <rect x={x + 1} y={y} width={slotWidth - 4} height={11} rx="1" fill={`url(#${uid}-weave)`} opacity="0.28" />
            <rect x={x + slotWidth - 8} y={y + 1} width={5} height={9} fill={layer.sprayedEdge !== "none" ? bookEdge(layer) : "#f3ead8"} />
            {layer.sprayedEdge !== "none" && <rect className="edge-shimmer" x={x + slotWidth - 8} y={y + 1} width={5} height={9} fill="#fff6d2" />}
            <rect x={x + 2} y={y + 1} width={Math.max(8, slotWidth - 14)} height="1.4" fill="rgba(255,255,255,0.2)" />
            <text x={x + 4} y={y + 8.2} fontSize="6.2" fill={readableInk(fill)} fontFamily="Georgia, serif">
              {layer.title.length > 9 ? `${layer.title.slice(0, 8)}…` : layer.title}
            </text>
          </g>
        );
      })}
      {selected && <rect x={x} y={top - 8} width={slotWidth} height={base - top + 10} fill="none" stroke="#8c4a32" strokeWidth="2" />}
    </g>
  );
}, sameShelfBook);

function SprayedMarks({ book, x, y, w, h }: { book: BookView; x: number; y: number; w: number; h: number }) {
  const pattern = edgePattern(book.sprayedEdge);
  if (pattern === "starry") {
    return (
      <g>
        {[[0.22, 0.16], [0.68, 0.28], [0.38, 0.46], [0.74, 0.64], [0.28, 0.8], [0.55, 0.9]].map(([px, py], index) => (
          <circle key={index} cx={x + w * px} cy={y + h * py} r={index % 2 ? 1.5 : 2.1} fill="#f7f1e6" />
        ))}
      </g>
    );
  }
  if (pattern === "floral" || pattern === "gothic-roses" || pattern === "botanical-vines") {
    const petal = pattern === "gothic-roses" ? "#d7a0a8" : pattern === "botanical-vines" ? "#3f6b45" : "#c76b7a";
    return (
      <g>
        <path d={`M${x + w * 0.5} ${y + 2} C${x + w * 0.2} ${y + h * 0.3}, ${x + w * 0.8} ${y + h * 0.55}, ${x + w * 0.45} ${y + h - 2}`} stroke={pattern === "botanical-vines" ? "#3f6b45" : "#7d9a62"} strokeWidth="1.1" fill="none" />
        <circle cx={x + w * 0.35} cy={y + h * 0.28} r="3.1" fill={petal} />
        <circle cx={x + w * 0.68} cy={y + h * 0.58} r="3.2" fill={petal} />
        <circle cx={x + w * 0.4} cy={y + h * 0.78} r="2.6" fill={petal} />
      </g>
    );
  }
  if (pattern === "dragon-scales") {
    return (
      <g>
        {Array.from({ length: 5 }).map((_, index) => (
          <path key={index} d={`M${x} ${y + 6 + index * (h / 5)} q${w / 2} ${h / 10} ${w} 0`} stroke="#f0d78c" strokeWidth="0.8" fill="none" />
        ))}
      </g>
    );
  }
  if (pattern === "marbled-gold") {
    return <path d={`M${x + 1} ${y + 4} C${x + w} ${y + h * 0.25}, ${x} ${y + h * 0.5}, ${x + w - 1} ${y + h * 0.72} S${x + 1} ${y + h - 3}, ${x + w * 0.6} ${y + h}`} stroke="#c9a227" strokeWidth="1.2" fill="none" />;
  }
  if (pattern === "watercolor-sunset" || pattern === "crimson-ombre") {
    return <rect x={x} y={y} width={w} height={h} fill={pattern === "crimson-ombre" ? `url(#edge-crimson-fallback)` : "none"} opacity="0" />;
  }
  return null;
}

const EdgesBook = memo(function EdgesBook({
  uid, book, x, slotWidth = 40, base, selected, interactive, moveMode, onSelect, drag, shelfId, slot,
}: {
  uid: string;
  book: BookView;
  x: number;
  slotWidth?: number;
  base: number;
  selected: boolean;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: (book: BookView) => void;
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean; dropOnly?: boolean } | null>;
  shelfId: string;
  slot: number;
}) {
  const width = Math.min(40, Math.max(24, slotWidth - 2));
  const height = 82;
  const left = x + (slotWidth - width) / 2;
  const y = base - height;
  const board = book.palette[0] ?? "#6d4c3d";
  const pattern = edgePattern(book.sprayedEdge === "none" ? "gold" : book.sprayedEdge);
  const paint = book.sprayedEdge === "none" ? "#f3ead8" : bookEdge(book);
  const fill = pattern === "gold" ? `url(#${uid}-edge-gold)` : pattern === "crimson-ombre" ? `url(#${uid}-edge-crimson)` : pattern === "watercolor-sunset" ? `url(#${uid}-edge-sunset)` : paint;
  return (
    <g
      onPointerDown={(event) => {
        if (!interactive) return;
        event.stopPropagation();
        event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId);
        const activeId = shelfSelection.id;
        if (moveMode && activeId && activeId !== book.itemId) {
          drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false, dropOnly: true };
          return;
        }
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false };
        onSelect(book);
      }}
    >
      <ellipse cx={left + width / 2} cy={base + 1.5} rx={width * 0.55} ry="2.4" fill="rgba(20,12,8,0.38)" />
      <rect x={left + 2} y={y + 3} width={width} height={height} rx="1.2" fill="rgba(20,12,8,0.28)" />
      <rect x={left} y={y} width={width} height="7" rx="1" fill={board} />
      <rect x={left} y={y + height - 7} width={width} height="7" rx="1" fill={board} />
      <rect x={left + 2} y={y + 7} width={width - 4} height={height - 14} fill="#f4ead8" />
      {Array.from({ length: 9 }).map((_, index) => (
        <line key={index} x1={left + 3} y1={y + 10 + index * 7} x2={left + width - 3} y2={y + 10 + index * 7} stroke="#e0d2ba" strokeWidth="0.6" />
      ))}
      {book.customEdgesImage ? (
        <>
          <clipPath id={photoClipId(uid, book.itemId, "edges")}>
            <rect x={left + 3} y={y + 8} width={width - 6} height={height - 16} rx="0.6" />
          </clipPath>
          <image data-copy-photo="edges" href={book.customEdgesImage} x={left + 3} y={y + 8} width={width - 6} height={height - 16} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${photoClipId(uid, book.itemId, "edges")})`} />
          <rect x={left + 3} y={y + 8} width="2.2" height={height - 16} fill="rgba(20,12,8,0.22)" />
          <rect x={left + width - 5.2} y={y + 8} width="2.2" height={height - 16} fill="rgba(255,255,255,0.16)" />
          <rect x={left + 3} y={y + 8} width={width - 6} height="3" fill="rgba(20,12,8,0.16)" />
          <rect x={left + 3} y={y + height - 11} width={width - 6} height="3" fill="rgba(20,12,8,0.14)" />
        </>
      ) : (
        <>
          <rect x={left + 3} y={y + 8} width={width - 6} height={height - 16} rx="0.6" fill={fill} />
          <SprayedMarks book={book.sprayedEdge === "none" ? { ...book, sprayedEdge: "gold" } : book} x={left + 4} y={y + 10} w={width - 8} h={height - 20} />
          <rect className="edge-shimmer" x={left + 3} y={y + 8} width={width - 6} height={height - 16} fill="#fff8e0" />
        </>
      )}
      <rect x={left} y={y} width={width} height={height} rx="1.2" fill="none" stroke={selected ? "#8c4a32" : "rgba(40,24,12,0.35)"} strokeWidth={selected ? 2 : 0.8} />
      {book.editionTag && book.editionTag !== "standard" && (
        <rect x={left + 2} y={y + height - 5.5} width={width - 4} height="3.2" rx="0.6" fill="#d4af37" />
      )}
    </g>
  );
}, sameShelfBook);
