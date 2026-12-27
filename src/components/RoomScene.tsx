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
import { BookStack, EdgesBook, FaceBook, SpineBook, stackTop } from "./shelf-books";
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

function displayOf(book: BookView): "spine" | "face" | "edges" {
  if (book.placement?.stacked) return "spine";
  return book.placement?.displayMode ?? (book.placement?.faceOut ? "face" : "spine");
}

function spineLean(book: BookView, gapLeft: boolean, gapRight: boolean): number {
  const hash = book.itemId.charCodeAt(0) + book.itemId.charCodeAt(book.itemId.length - 1);
  const swing = gapLeft || gapRight ? 2.1 : 0.7;
  return ((hash % 5) - 2) * swing * 0.55;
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
      const top = stackTop(base, layers);
      pads.push({ x, y: base, w: width, top, bottom: base });
    } else if (ledge) {
      const width = ledgeSlotWidth(shape);
      const x = ledgeSlotX(shape, slot) + width / 2;
      const top = stackTop(shelfGeometry(shape).ledge, layers);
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
                const lean = book ? spineLean(book, !bookAt(row.id, slot - 1), !bookAt(row.id, slot + 1)) : 0;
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
                        activeId={selectedId}
                        lighting={room.lighting}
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
                        activeId={selectedId}
                        lighting={room.lighting}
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
                        activeId={selectedId}
                        lighting={room.lighting}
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
                        lean={lean}
                        selected={selectedId === book.itemId}
                        activeId={selectedId}
                        lighting={room.lighting}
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
              const lean = book ? spineLean(book, !bookAt(ledge.id, slot - 1), !bookAt(ledge.id, slot + 1)) : 0;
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
                      activeId={selectedId}
                      lighting={room.lighting}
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
                      activeId={selectedId}
                      lighting={room.lighting}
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
                      lean={lean}
                      selected={selectedId === book.itemId}
                      activeId={selectedId}
                      lighting={room.lighting}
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
                      activeId={selectedId}
                      lighting={room.lighting}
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
        <rect x={ROOM_MIN_X} y="548" width={ROOM_WIDTH} height={FLOOR_BOTTOM - 548} fill={`url(#${uid}-planks)`} opacity="0.78" />
        <rect x={ROOM_MIN_X} y="548" width={ROOM_WIDTH} height={FLOOR_BOTTOM - 548} fill={`url(#${uid}-floor-depth)`} />
        <rect x={ROOM_MIN_X} y="548" width={ROOM_WIDTH} height={FLOOR_BOTTOM - 548} fill={room.wall === "ink" ? "rgba(12,16,22,0.22)" : "rgba(80,48,20,0.06)"} />
        <rect x={ROOM_MIN_X} y="536" width={ROOM_WIDTH} height="10" fill={room.wall === "ink" ? "#2a2420" : "#efe6d6"} />
        <rect x={ROOM_MIN_X} y="536" width={ROOM_WIDTH} height="2.2" fill="rgba(255,248,236,0.35)" />
        <rect x={ROOM_MIN_X} y="544" width={ROOM_WIDTH} height="14" fill={room.shelfStyle === "steel" ? "#2a2420" : `url(#${uid}-woodtex)`} />
        <rect x={ROOM_MIN_X} y="544" width={ROOM_WIDTH} height="3" fill="rgba(255,236,200,0.32)" />
        <rect x={ROOM_MIN_X} y="554" width={ROOM_WIDTH} height="6" fill="rgba(28,16,8,0.38)" />
        <ellipse cx="195" cy="558" rx="196" ry="16" fill="rgba(16,10,6,0.42)" />
        {room.rug !== "none" && <ellipse cx={rugPos.x} cy={rugPos.y + 8} rx="150" ry="28" fill="rgba(20,12,8,0.22)" />}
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
