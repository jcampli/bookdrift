"use client";

import { memo, useCallback, useLayoutEffect, useMemo, useRef, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";
import type { BookView } from "@/lib/library";
import {
  ART_DEFAULT,
  PLANT_DEFAULT,
  RUG_DEFAULT,
  defaultTrinketPos,
  isShelfTrinket,
  lampDefault,
  lampGlowCenter,
  placeDecor,
  resolvePos,
  type DecorLayout,
  type DecorPos,
} from "@/lib/decor-layout";
import { EDGE_COLORS, TAB_COLORS } from "@/lib/flair";
import { hashString, readableInk, spineWidth } from "@/lib/palette";
import { lightingMode, shelfTone, wallColor } from "@/lib/room-types";
import { candleGlowPoint, realisticCutout } from "@/lib/realistic";
import { ledgeSlotWidth, ledgeSlotX, rowSlotWidth, rowSlotX, shelfBaseY, shelfGeometry } from "@/lib/shelf-geometry";
import type { RoomView } from "@/lib/shelves";
import { FramedArt, LampArt, LightingWash, PlantArt, RoomDefs, RugArt, ShelfBoard, ShelfCase, TrinketArt, WindowArt } from "./room-art";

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
};

const MATERIALS = ["cloth", "linen", "matte", "leather", "foil"] as const;

function bookMetrics(book: BookView) {
  const hash = hashString(book.title + book.itemId);
  const width = Math.max(13, Math.min(30, spineWidth(book.pageCount) * 0.66));
  const height = 76 + (hash % 16);
  const material = MATERIALS[hash % MATERIALS.length];
  return { width, height, material, hash };
}

function edgeFill(kind: string): string {
  return EDGE_COLORS[kind]?.[0] ?? "#f3ead8";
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
  const drag = useRef<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean } | null>(null);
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
  const artPos = resolvePos(layout, "art", ART_DEFAULT, shape);
  const glow = lampGlowCenter(room.lamp, lampPos);
  const candleId = room.trinkets.includes("candle") ? "candle" : room.trinkets.includes("black-tapers") ? "black-tapers" : room.trinkets.includes("acorn-lamp") ? "acorn-lamp" : null;
  const candlePos = candleId ? resolvePos(layout, candleId, defaultTrinketPos(candleId, room.trinkets), shape) : null;
  const live = useRef({ interactive, moveMode, selectedDecorId, room, candleId, onSelectDecor, onMoveDecor, onDropSlot, onSelectBook });
  live.current = { interactive, moveMode, selectedDecorId, room, candleId, onSelectDecor, onMoveDecor, onDropSlot, onSelectBook };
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
    const dx = now.x - start.x;
    const dy = now.y - start.y;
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
    const point = svgPoint(svg, clientX, clientY);
    if (!point) {
      clearDragStyle(current.el);
      clearDragStyle(current.glow);
      return;
    }
    releaseDrag.current = { el: current.el, glow: current.glow };
    state.onMoveDecor?.(current.id, placeDecor(current.id, point.x, point.y, state.room));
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
        viewBox="0 0 390 640"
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
          if (current.moved) {
            const node = document.elementFromPoint(event.clientX, event.clientY);
            const target = node?.closest("[data-shelf]") as HTMLElement | null;
            if (target?.dataset.shelf && target.dataset.slot) onDropSlot?.(target.dataset.shelf, Number(target.dataset.slot));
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
          const point = svgRef.current ? svgPoint(svgRef.current, event.clientX, event.clientY) : null;
          if (!point) return;
          onMoveDecor?.(selectedDecorId, placeDecor(selectedDecorId, point.x, point.y, room));
          onSelectDecor?.(null);
        }}
      >
        <RoomDefs uid={uid} shelf={shelf} shelfStyle={room.shelfStyle} />
        <rect width="390" height="640" fill={wall} />
        <rect width="390" height="640" fill={`url(#${uid}-plaster)`} opacity={room.wall === "ink" ? 0.22 : 0.5} />
        <rect width="390" height="640" fill={wall} opacity={room.wall === "ink" ? 0.62 : 0.34} />
        <rect width="390" height="640" fill={`url(#${uid}-wall-wash)`} />
        <WindowArt uid={uid} view={room.windowView} lighting={room.lighting} ink={ink} />
        {room.art !== "none" && (
          <g
            data-decor="art"
            data-decor-x={artPos.x}
            data-decor-y={artPos.y}
            onPointerDown={(event) => beginDecor("art", event)}
            style={{ cursor: moveMode ? "grab" : undefined }}
          >
            <FramedArt uid={uid} art={room.art} ink={ink} x={artPos.x} y={artPos.y} lighting={room.lighting} />
            {moveMode && (
              <rect x={artPos.x - 4} y={artPos.y - 4} width={realisticCutout(room.art)?.width ? (realisticCutout(room.art)?.width ?? 78) + 8 : 86} height={(realisticCutout(room.art)?.height ?? 96) + 8} rx="4" fill={selectedDecorId === "art" ? "rgba(255,214,140,0.16)" : "transparent"} stroke={selectedDecorId === "art" ? "#c47a3a" : "rgba(140,74,50,0.55)"} strokeDasharray="3 2" />
            )}
          </g>
        )}
        <ShelfCase uid={uid} shelf={shelf} shelfStyle={room.shelfStyle} shelfShape={shape} />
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
                  onClick={() => activate(book, ledge.id, slot)}
                  style={{ cursor: "pointer" }}
                >
                  <rect x={x} y={y} width={faceW} height={104} fill="transparent" />
                  {book && (
                    <FaceBook
                      uid={uid}
                      book={book}
                      x={x}
                      y={y}
                      selected={selectedId === book.itemId}
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={selectDraggedBook}
                      drag={drag}
                      shelfId={ledge.id}
                      slot={slot}
                    />
                  )}
                  {moveMode && book && (
                    <rect x={x} y={y} width={faceW + 2} height={106} fill="none" stroke={selectedId === book.itemId ? "#c47a3a" : "rgba(140,74,50,0.4)"} strokeDasharray="3 2" pointerEvents="none" />
                  )}
                </g>
              );
            })}
          </g>
        ))}

        <rect x="0" y="548" width="390" height="92" fill={`url(#${uid}-floor)`} />
        <rect x="0" y="548" width="390" height="92" fill={room.wall === "ink" ? "rgba(12,16,22,0.28)" : "rgba(80,48,20,0.08)"} />
        <rect x="0" y="544" width="390" height="12" fill={room.shelfStyle === "steel" ? "#2a2420" : `url(#${uid}-woodtex)`} />
        <rect x="0" y="544" width="390" height="3" fill="rgba(255,236,200,0.28)" />
        <rect x="0" y="553" width="390" height="4" fill="rgba(28,16,8,0.32)" />
        <ellipse cx="195" cy="556" rx="186" ry="12" fill="rgba(20,12,8,0.34)" />
        {room.rug !== "none" && (
          <g data-decor="rug" data-decor-x={rugPos.x} data-decor-y={rugPos.y} onPointerDown={(event) => beginDecor("rug", event)} style={{ cursor: moveMode ? "grab" : undefined }}>
            <RugArt uid={uid} kind={room.rug} x={rugPos.x} y={rugPos.y} lighting={room.lighting} />
            {moveMode && <ellipse cx={rugPos.x} cy={rugPos.y} rx={room.rug === "wool" ? 118 : 122} ry={room.rug === "wool" ? 36 : 28} fill={selectedDecorId === "rug" ? "rgba(255,214,140,0.12)" : "transparent"} stroke={selectedDecorId === "rug" ? "#c47a3a" : "rgba(140,74,50,0.45)"} strokeDasharray="4 3" />}
          </g>
        )}
        <g>
          {room.lamp !== "fairy" && room.lamp !== "none" && (
            <g data-decor="lamp" data-decor-x={lampPos.x} data-decor-y={lampPos.y} onPointerDown={(event) => beginDecor("lamp", event)} style={{ cursor: moveMode ? "grab" : undefined }}>
              <LampArt uid={uid} kind={room.lamp} lighting={room.lighting} x={lampPos.x} y={lampPos.y} />
              {moveMode && <rect x={lampPos.x - (realisticCutout(room.lamp)?.width ?? (room.lamp === "brass" ? 78 : 28)) / 2 - 6} y={lampPos.y - (realisticCutout(room.lamp)?.height ?? 108) - 8} width={(realisticCutout(room.lamp)?.width ?? (room.lamp === "brass" ? 96 : 56)) + 12} height={(realisticCutout(room.lamp)?.height ?? 116) + 16} rx="6" fill={selectedDecorId === "lamp" ? "rgba(255,214,140,0.12)" : "transparent"} stroke={selectedDecorId === "lamp" ? "#c47a3a" : "rgba(140,74,50,0.5)"} strokeDasharray="3 2" />}
            </g>
          )}
          {room.plants !== "none" && (
            <g data-decor="plant" data-decor-x={plantPos.x} data-decor-y={plantPos.y} onPointerDown={(event) => beginDecor("plant", event)} style={{ cursor: moveMode ? "grab" : undefined }}>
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
          onItemPointerDown={beginDecor}
        />
        <LightingWash uid={uid} lighting={room.lighting} />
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
            <rect x="8" y="12" width="374" height="140" rx="8" fill="none" stroke="#f4e2b8" strokeDasharray="5 4" opacity="0.55" />
            {[geom.top, geom.row0, geom.row1, geom.ledge].map((y) => (
              <line key={y} x1="20" y1={y} x2="370" y2={y} stroke="#f6e2b0" strokeDasharray="4 4" strokeWidth="1.2" />
            ))}
            <rect x="12" y="556" width="366" height="72" rx="8" fill="rgba(244,226,184,0.08)" stroke="#f4e2b8" strokeDasharray="5 4" />
          </g>
        )}
      </svg>
      <div ref={ghostRef} className="drag-ghost" style={{ opacity: 0, transform: "translate3d(-999px, -999px, 0)" }} />
    </div>
  );
});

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
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean } | null>;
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
  return (
    <g
      onPointerDown={(event) => {
        if (!interactive || moveMode) return;
        event.stopPropagation();
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false };
        onSelect(book);
      }}
    >
      <ellipse cx={left + width / 2 + 1} cy={base + 1.5} rx={width * 0.62} ry="2.4" fill="rgba(20,12,8,0.38)" />
      <rect x={left + 2.4} y={y + 3.2} width={width} height={height} rx="1.4" fill="rgba(20,12,8,0.32)" />
      <rect x={left} y={y - 2.2} width={width} height="3.2" rx="0.6" fill="#f3ead8" />
      <rect x={left + 0.4} y={y - 1.6} width={width - 0.8} height="1.1" fill="#fffaf0" opacity="0.7" />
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
        <rect x={left + 1} y={y} width={width - 2} height="3.2" fill={edgeFill(book.sprayedEdge)} />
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
});

const FaceBook = memo(function FaceBook({
  uid, book, x, y, selected, interactive, moveMode, onSelect, drag, shelfId, slot,
}: {
  uid: string;
  book: BookView;
  x: number;
  y: number;
  selected: boolean;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: (book: BookView) => void;
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean } | null>;
  shelfId: string;
  slot: number;
}) {
  return (
    <g
      onPointerDown={(event) => {
        if (!interactive || moveMode) return;
        event.stopPropagation();
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false };
        onSelect(book);
      }}
    >
      <ellipse cx={x + 38} cy={y + 104} rx="34" ry="3.2" fill="rgba(20,12,8,0.36)" />
      <rect x={x + 7} y={y + 9} width={74} height={100} fill="rgba(20,12,8,0.3)" />
      <polygon points={`${x + 70},${y + 4} ${x + 80},${y + 10} ${x + 80},${y + 106} ${x + 70},${y + 100}`} fill={`url(#${uid}-page)`} />
      <polygon points={`${x + 70},${y + 4} ${x + 80},${y + 10} ${x + 80},${y + 106} ${x + 70},${y + 100}`} fill={`url(#${uid}-weave)`} opacity="0.2" />
      {book.sprayedEdge !== "none" && (
        <polygon points={`${x + 70},${y + 4} ${x + 80},${y + 10} ${x + 80},${y + 16} ${x + 70},${y + 10}`} fill={edgeFill(book.sprayedEdge)} />
      )}
      {book.coverUrl ? (
        <image href={book.coverUrl} x={x} y={y} width={70} height={100} preserveAspectRatio="xMidYMid slice" />
      ) : (
        <rect x={x} y={y} width={70} height={100} fill={book.palette[0]} />
      )}
      {!book.coverUrl && <rect x={x} y={y} width={70} height={100} fill={`url(#${uid}-weave)`} opacity="0.28" />}
      <rect x={x} y={y} width={70} height={100} fill={`url(#${uid}-sheen)`} />
      <rect x={x} y={y} width={70} height="18" fill="rgba(255,255,255,0.08)" />
      <rect x={x} y={y} width="3.2" height="100" fill="rgba(40,24,12,0.32)" />
      <rect x={x + 3.2} y={y} width="1.2" height="100" fill="rgba(255,255,255,0.2)" />
      {book.pageTabs !== "none" && (TAB_COLORS[book.pageTabs] ?? []).slice(0, 3).map((color, index) => (
        <rect key={color} x={x + 72} y={y + 18 + index * 12} width="7" height="8" rx="1" fill={color} />
      ))}
      {book.favoriteSeal && (
        <g>
          <circle cx={x + 58} cy={y + 12} r="8" fill="#d4af37" stroke="#f7e7b0" strokeWidth="1.2" />
          <text x={x + 58} y={y + 15} textAnchor="middle" fontSize="8" fill="#6d4c12">★</text>
        </g>
      )}
      {selected && <rect x={x} y={y} width={80} height={106} fill="none" stroke="#8c4a32" strokeWidth="3" />}
    </g>
  );
});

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
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number; moved: boolean } | null>;
  shelfId: string;
  slot: number;
}) {
  const layers = [book, ...companions].slice(0, 3);
  const top = base - 10 - layers.length * 8;
  return (
    <g
      onPointerDown={(event) => {
        if (!interactive || moveMode) return;
        event.stopPropagation();
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot, moved: false };
        onSelect(book);
      }}
    >
      {layers.map((layer, index) => {
        const y = base - 10 - index * 8;
        return (
          <g key={layer.itemId}>
            <rect x={x + 1} y={y} width={slotWidth - 4} height={8} rx="1" fill={layer.palette[0] ?? "#6d4c3d"} />
            <rect x={x + 1} y={y} width={slotWidth - 4} height={8} rx="1" fill={`url(#${uid}-weave)`} opacity="0.28" />
            <rect x={x + slotWidth - 6} y={y + 1} width={3} height={6} fill={layer.sprayedEdge !== "none" ? edgeFill(layer.sprayedEdge) : "#f3ead8"} />
            <rect x={x + 2} y={y + 1} width={30} height="1.4" fill="rgba(255,255,255,0.2)" />
          </g>
        );
      })}
      {selected && <rect x={x} y={top - 8} width={slotWidth} height={base - top + 10} fill="none" stroke="#8c4a32" strokeWidth="2" />}
    </g>
  );
});
