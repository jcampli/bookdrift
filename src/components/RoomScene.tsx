"use client";

import { useMemo, useRef, useState, type MutableRefObject } from "react";
import type { BookView } from "@/lib/library";
import { EDGE_COLORS, TAB_COLORS } from "@/lib/flair";
import { hashString, readableInk, spineWidth } from "@/lib/palette";
import { lightingMode, shelfTone, wallColor } from "@/lib/room-types";
import type { RoomView } from "@/lib/shelves";
import { CandleArt, FramedArt, LampArt, LightingWash, MugArt, PlantArt, RoomDefs, ShelfBoard, ShelfCase, TrinketArt, WindowArt } from "./room-art";

type Props = {
  room: RoomView;
  books: BookView[];
  interactive?: boolean;
  moveMode?: boolean;
  selectedId?: string | null;
  onSelectBook?: (book: BookView) => void;
  onDropSlot?: (shelfId: string, slotIndex: number) => void;
  onBookTap?: (book: BookView) => void;
};

const SHELF_Y = { row0: 292, row1: 404, ledge: 528 };
const MATERIALS = ["cloth", "linen", "matte", "leather", "foil"] as const;

function shelfBase(kind: string, rowIndex: number): number {
  if (kind === "ledge") return SHELF_Y.ledge;
  return rowIndex === 0 ? SHELF_Y.row0 : SHELF_Y.row1;
}

function bookMetrics(book: BookView) {
  const hash = hashString(book.title + book.itemId);
  const width = Math.max(12, Math.min(28, spineWidth(book.pageCount) * 0.62));
  const height = 70 + (hash % 16);
  const material = MATERIALS[hash % MATERIALS.length];
  return { width, height, material, hash };
}

function edgeFill(kind: string): string {
  return EDGE_COLORS[kind]?.[0] ?? "#f3ead8";
}

export function RoomScene({ room, books, interactive, moveMode, selectedId, onSelectBook, onDropSlot, onBookTap }: Props) {
  const wall = wallColor(room.wall);
  const shelf = shelfTone(room.shelfStyle);
  const ink = room.wall === "ink" ? "#f4efe6" : "#1f1a17";
  const uid = room.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "room";
  const mode = lightingMode(room.lighting);
  const drag = useRef<{ id: string; x: number; y: number; shelfId: string; slot: number } | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const byId = useMemo(() => new Map(books.map((book) => [book.itemId, book])), [books]);
  const placed = useMemo(() => books.filter((book) => book.placement?.roomId === room.id), [books, room.id]);
  const rows = room.shelves.filter((item) => item.kind === "row");

  function bookAt(shelfId: string, slot: number) {
    return placed.find((book) => book.placement?.shelfId === shelfId && book.placement.slotIndex === slot);
  }

  function activate(book: BookView | undefined, shelfId: string, slot: number) {
    if (moveMode) {
      if (selectedId) onDropSlot?.(shelfId, slot);
      else if (book) onSelectBook?.(book);
      return;
    }
    if (book) onBookTap?.(book);
  }

  return (
    <div className={`room-stage light-${mode}`} style={{ background: wall }}>
      <svg
        viewBox="0 0 390 640"
        width="100%"
        height="100%"
        role="img"
        aria-label={`${room.name} bookshelf`}
        onPointerMove={(event) => {
          if (!drag.current) return;
          const dist = Math.hypot(event.clientX - drag.current.x, event.clientY - drag.current.y);
          if (dist > 8) setGhost({ x: event.clientX, y: event.clientY });
        }}
        onPointerUp={(event) => {
          if (!drag.current) return;
          if (ghost) {
            const node = document.elementFromPoint(event.clientX, event.clientY);
            const target = node?.closest("[data-shelf]") as HTMLElement | null;
            if (target?.dataset.shelf && target.dataset.slot) onDropSlot?.(target.dataset.shelf, Number(target.dataset.slot));
          }
          drag.current = null;
          setGhost(null);
        }}
      >
        <RoomDefs uid={uid} shelf={shelf} />
        <rect width="390" height="640" fill={wall} />
        <rect width="390" height="640" fill={`url(#${uid}-wall-wash)`} />
        <WindowArt uid={uid} view={room.windowView} lighting={room.lighting} ink={ink} />
        <FramedArt uid={uid} art={room.art} ink={ink} />
        <ShelfCase uid={uid} shelf={shelf} />
        {room.lamp === "fairy" && <LampArt uid={uid} kind="fairy" lighting={room.lighting} />}

        {rows.map((row, rowIndex) => {
          const base = shelfBase(row.kind, rowIndex);
          return (
            <g key={row.id}>
              <ShelfBoard uid={uid} y={base} shelf={shelf} />
              {Array.from({ length: row.slotCount }).map((_, slot) => {
                const book = bookAt(row.id, slot);
                const x = 30 + slot * 42;
                return (
                  <g
                    key={`${row.id}-${slot}`}
                    data-shelf={row.id}
                    data-slot={slot}
                    onClick={() => activate(book, row.id, slot)}
                    style={{ cursor: "pointer" }}
                  >
                    <rect x={x} y={base - 92} width={38} height={92} fill="transparent" />
                    {book?.placement?.stacked ? (
                      <BookStack
                        uid={uid}
                        book={book}
                        companions={(book.placement.stackIds ?? []).map((id) => byId.get(id)).filter((item): item is BookView => Boolean(item))}
                        x={x}
                        base={base}
                        selected={selectedId === book.itemId}
                        hold={room.trinkets.includes("mug") ? "mug" : room.trinkets.includes("candle") ? "candle" : null}
                        lighting={room.lighting}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={() => {
                          if (!interactive || moveMode) return;
                          onSelectBook?.(book);
                        }}
                        drag={drag}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : book ? (
                      <SpineBook
                        uid={uid}
                        book={book}
                        x={x}
                        base={base}
                        selected={selectedId === book.itemId}
                        interactive={interactive}
                        moveMode={moveMode}
                        onSelect={() => onSelectBook?.(book)}
                        drag={drag}
                        shelfId={row.id}
                        slot={slot}
                      />
                    ) : null}
                  </g>
                );
              })}
            </g>
          );
        })}

        {room.shelves.filter((item) => item.kind === "ledge").map((ledge) => (
          <g key={ledge.id}>
            <ShelfBoard uid={uid} y={SHELF_Y.ledge} shelf={shelf} />
            {Array.from({ length: ledge.slotCount }).map((_, slot) => {
              const book = bookAt(ledge.id, slot);
              const x = 36 + slot * 84;
              const y = SHELF_Y.ledge - 96;
              return (
                <g
                  key={`${ledge.id}-${slot}`}
                  data-shelf={ledge.id}
                  data-slot={slot}
                  onClick={() => activate(book, ledge.id, slot)}
                  style={{ cursor: "pointer" }}
                >
                  <rect x={x} y={y} width={72} height={96} fill="transparent" />
                  {book && (
                    <FaceBook
                      uid={uid}
                      book={book}
                      x={x}
                      y={y}
                      selected={selectedId === book.itemId}
                      interactive={interactive}
                      moveMode={moveMode}
                      onSelect={() => onSelectBook?.(book)}
                      drag={drag}
                      shelfId={ledge.id}
                      slot={slot}
                    />
                  )}
                </g>
              );
            })}
          </g>
        ))}

        <rect x="0" y="556" width="390" height="84" fill={room.wall === "ink" ? "#1c2126" : "#d9cbb3"} />
        <rect x="0" y="556" width="390" height="12" fill="rgba(80,50,20,0.12)" />
        {room.rug !== "none" && (
          <ellipse cx="195" cy="598" rx="118" ry="24" fill={room.rug === "kilim" ? "#8c4a32" : room.rug === "linen" ? "#d9cbb3" : "#cbb79a"} opacity="0.92" />
        )}
        <g>
          {room.lamp !== "fairy" && <LampArt uid={uid} kind={room.lamp} lighting={room.lighting} />}
          <PlantArt kind={room.plants} />
        </g>
        <TrinketArt uid={uid} ids={room.trinkets} lighting={room.lighting} />
        <LightingWash uid={uid} lighting={room.lighting} />
        {mode === "night" && room.lamp !== "none" && (
          <ellipse cx={room.lamp === "brass" ? 300 : 332} cy="470" rx="120" ry="70" fill={`url(#${uid}-lamp-glow)`} opacity="0.7" pointerEvents="none" />
        )}
        {mode === "night" && room.trinkets.includes("candle") && (
          <circle cx="318" cy="268" r="36" fill={`url(#${uid}-candle-glow)`} opacity="0.4" pointerEvents="none" />
        )}
      </svg>
      {ghost && <div className="drag-ghost" style={{ left: ghost.x - 14, top: ghost.y - 36 }} />}
    </div>
  );
}

function SpineBook({
  uid, book, x, base, selected, interactive, moveMode, onSelect, drag, shelfId, slot,
}: {
  uid: string;
  book: BookView;
  x: number;
  base: number;
  selected: boolean;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: () => void;
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number } | null>;
  shelfId: string;
  slot: number;
}) {
  const { width, height, material } = bookMetrics(book);
  const y = base - height;
  const left = x + (36 - width) / 2;
  const fill = book.palette[0] ?? "#6d4c3d";
  const ink = material === "foil" ? "#f0d78c" : readableInk(fill);
  return (
    <g
      filter={`url(#${uid}-ao)`}
      onPointerDown={(event) => {
        if (!interactive || moveMode) return;
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot };
        onSelect();
      }}
    >
      <rect x={left + 2} y={y + 3} width={width} height={height} rx="1.5" fill="rgba(20,12,8,0.28)" />
      <rect x={left} y={y} width={width} height={height} rx="1.5" fill={fill} stroke={selected ? "#8c4a32" : "rgba(0,0,0,0.18)"} strokeWidth={selected ? 2 : 0.8} />
      {material === "linen" && Array.from({ length: 8 }).map((_, index) => (
        <line key={index} x1={left + 1} y1={y + 6 + index * 9} x2={left + width - 1} y2={y + 8 + index * 9} stroke="rgba(255,255,255,0.08)" />
      ))}
      {material === "leather" && <rect x={left} y={y} width={width} height={height} rx="1.5" fill="rgba(40,16,8,0.18)" />}
      {material === "foil" && <rect x={left + 2} y={y + 8} width={width - 4} height={height - 16} fill="none" stroke="#f0d78c" strokeOpacity="0.55" />}
      <rect x={left} y={y} width="2.2" height={height} fill="rgba(255,255,255,0.22)" />
      <rect x={left + width - 2.4} y={y + 2} width="2.2" height={height - 3} fill={`url(#${uid}-page)`} />
      {book.sprayedEdge !== "none" && (
        <rect x={left + 1} y={y} width={width - 2} height="3.2" fill={edgeFill(book.sprayedEdge)} />
      )}
      {(material === "cloth" || material === "leather") && (
        <>
          <rect x={left + 1} y={y + 10} width={width - 2} height="2.2" rx="0.6" fill="rgba(0,0,0,0.18)" />
          <rect x={left + 1} y={y + height - 14} width={width - 2} height="2.2" rx="0.6" fill="rgba(0,0,0,0.18)" />
        </>
      )}
      <text
        transform={`rotate(-90 ${left + width / 2} ${y + height / 2})`}
        x={left + width / 2}
        y={y + height / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={ink}
        fontSize="8.5"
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
}

function FaceBook({
  uid, book, x, y, selected, interactive, moveMode, onSelect, drag, shelfId, slot,
}: {
  uid: string;
  book: BookView;
  x: number;
  y: number;
  selected: boolean;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: () => void;
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number } | null>;
  shelfId: string;
  slot: number;
}) {
  return (
    <g
      filter={`url(#${uid}-ao)`}
      onPointerDown={(event) => {
        if (!interactive || moveMode) return;
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot };
        onSelect();
      }}
    >
      <rect x={x + 6} y={y + 8} width={68} height={92} fill="rgba(20,12,8,0.28)" />
      <polygon points={`${x + 64},${y + 4} ${x + 74},${y + 10} ${x + 74},${y + 98} ${x + 64},${y + 92}`} fill={`url(#${uid}-page)`} />
      {book.sprayedEdge !== "none" && (
        <polygon points={`${x + 64},${y + 4} ${x + 74},${y + 10} ${x + 74},${y + 16} ${x + 64},${y + 10}`} fill={edgeFill(book.sprayedEdge)} />
      )}
      {book.coverUrl ? (
        <image href={book.coverUrl} x={x} y={y} width={64} height={92} preserveAspectRatio="xMidYMid slice" />
      ) : (
        <rect x={x} y={y} width={64} height={92} fill={book.palette[0]} />
      )}
      <rect x={x} y={y} width={64} height={92} fill={`url(#${uid}-sheen)`} />
      <rect x={x} y={y} width="3" height="92" fill="rgba(40,24,12,0.28)" />
      <rect x={x + 3} y={y} width="1.2" height="92" fill="rgba(255,255,255,0.18)" />
      {book.pageTabs !== "none" && (TAB_COLORS[book.pageTabs] ?? []).slice(0, 3).map((color, index) => (
        <rect key={color} x={x + 66} y={y + 18 + index * 12} width="7" height="8" rx="1" fill={color} />
      ))}
      {book.favoriteSeal && (
        <g>
          <circle cx={x + 54} cy={y + 12} r="8" fill="#d4af37" stroke="#f7e7b0" strokeWidth="1.2" />
          <text x={x + 54} y={y + 15} textAnchor="middle" fontSize="8" fill="#6d4c12">★</text>
        </g>
      )}
      {selected && <rect x={x} y={y} width={74} height={98} fill="none" stroke="#8c4a32" strokeWidth="3" />}
    </g>
  );
}

function BookStack({
  uid, book, companions, x, base, selected, hold, lighting, interactive, moveMode, onSelect, drag, shelfId, slot,
}: {
  uid: string;
  book: BookView;
  companions: BookView[];
  x: number;
  base: number;
  selected: boolean;
  hold: "mug" | "candle" | null;
  lighting: string;
  interactive?: boolean;
  moveMode?: boolean;
  onSelect: () => void;
  drag: MutableRefObject<{ id: string; x: number; y: number; shelfId: string; slot: number } | null>;
  shelfId: string;
  slot: number;
}) {
  const layers = [book, ...companions].slice(0, 3);
  const top = base - 10 - layers.length * 8;
  return (
    <g
      filter={`url(#${uid}-ao)`}
      onPointerDown={(event) => {
        if (!interactive || moveMode) return;
        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId, slot };
        onSelect();
      }}
    >
      {layers.map((layer, index) => {
        const y = base - 10 - index * 8;
        return (
          <g key={layer.itemId}>
            <rect x={x + 1} y={y} width={34} height={8} rx="1" fill={layer.palette[0] ?? "#6d4c3d"} />
            <rect x={x + 32} y={y + 1} width={3} height={6} fill={layer.sprayedEdge !== "none" ? edgeFill(layer.sprayedEdge) : "#f3ead8"} />
            <rect x={x + 2} y={y + 1} width={28} height="1.4" fill="rgba(255,255,255,0.2)" />
          </g>
        );
      })}
      {hold === "mug" && <MugArt x={x + 6} y={top + 8} />}
      {hold === "candle" && <CandleArt uid={uid} x={x + 8} y={top + 8} lighting={lighting} />}
      {selected && <rect x={x} y={top - 8} width={38} height={base - top + 10} fill="none" stroke="#8c4a32" strokeWidth="2" />}
    </g>
  );
}
