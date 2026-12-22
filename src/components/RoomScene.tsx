"use client";

import { useMemo, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { readableInk, spineWidth } from "@/lib/palette";
import { shelfTone, wallColor } from "@/lib/room-types";
import type { RoomView } from "@/lib/shelves";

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

function lightingWash(lighting: string): string {
  if (lighting === "golden") return "rgba(232, 168, 92, 0.16)";
  if (lighting === "evening") return "rgba(18, 24, 40, 0.28)";
  return "rgba(255, 248, 230, 0.04)";
}

function windowScene(view: string, lighting: string): { sky: string; land: string } {
  if (view === "sea") return { sky: lighting === "evening" ? "#1d2a44" : "#9eb7c9", land: "#6f8ea3" };
  if (view === "garden") return { sky: lighting === "evening" ? "#243044" : "#c5d5c8", land: "#6d8568" };
  if (view === "city") return { sky: lighting === "golden" ? "#e7b27a" : lighting === "evening" ? "#1c2433" : "#d5dde4", land: "#8d8478" };
  return { sky: "transparent", land: "transparent" };
}

function shelfBase(kind: string, rowIndex: number): number {
  if (kind === "ledge") return SHELF_Y.ledge;
  return rowIndex === 0 ? SHELF_Y.row0 : SHELF_Y.row1;
}

export function RoomScene({ room, books, interactive, moveMode, selectedId, onSelectBook, onDropSlot, onBookTap }: Props) {
  const wall = wallColor(room.wall);
  const shelf = shelfTone(room.shelfStyle);
  const ink = room.wall === "ink" ? "#f4efe6" : "#1f1a17";
  const scene = windowScene(room.windowView, room.lighting);
  const drag = useRef<{ id: string; x: number; y: number; shelfId: string; slot: number } | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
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
    <div className="room-stage" style={{ background: wall }}>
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
        <rect width="390" height="640" fill={wall} />
        {room.windowView !== "none" && (
          <g>
            <rect x="128" y="28" width="150" height="112" rx="3" fill={scene.sky} stroke={ink} strokeOpacity="0.22" />
            <rect x="128" y="104" width="150" height="36" fill={scene.land} />
            <line x1="203" y1="28" x2="203" y2="140" stroke={ink} strokeOpacity="0.22" />
            <line x1="128" y1="84" x2="278" y2="84" stroke={ink} strokeOpacity="0.22" />
          </g>
        )}
        {room.art !== "none" && (
          <g>
            <rect x="28" y="42" width="64" height="80" fill="#f7f1e6" stroke={ink} strokeOpacity="0.28" />
            {room.art === "abstract" && <circle cx="60" cy="82" r="16" fill="#8c4a32" />}
            {room.art === "botanical" && <path d="M60 108 C42 82, 48 58, 60 48 C72 58, 78 82, 60 108" fill="#5f6f5a" />}
            {room.art === "portrait" && (
              <g>
                <ellipse cx="60" cy="74" rx="12" ry="15" fill="#c4a484" />
                <path d="M42 108 C46 90, 74 90, 78 108" fill="#8c4a32" />
              </g>
            )}
          </g>
        )}

        {rows.map((row, rowIndex) => {
          const base = shelfBase(row.kind, rowIndex);
          return (
            <g key={row.id}>
              <rect x="22" y={base} width="346" height="9" rx="2" fill={shelf.color} stroke={shelf.edge} />
              {Array.from({ length: row.slotCount }).map((_, slot) => {
                const book = bookAt(row.id, slot);
                const width = book ? spineWidth(book.pageCount) * 0.72 : 22;
                const x = 30 + slot * 42;
                const height = 78;
                const y = base - height;
                const fill = book?.palette[0] ?? "transparent";
                return (
                  <g
                    key={`${row.id}-${slot}`}
                    data-shelf={row.id}
                    data-slot={slot}
                    onClick={() => activate(book, row.id, slot)}
                    style={{ cursor: "pointer" }}
                  >
                    <rect x={x} y={y} width={36} height={height} fill="transparent" />
                    {book && (
                      <g
                        onPointerDown={(event) => {
                          if (!interactive || moveMode) return;
                          drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId: row.id, slot };
                          onSelectBook?.(book);
                        }}
                      >
                        <rect
                          x={x + (36 - width) / 2}
                          y={y}
                          width={width}
                          height={height}
                          rx="2"
                          fill={fill}
                          stroke={selectedId === book.itemId ? "#8c4a32" : "rgba(0,0,0,0.15)"}
                          strokeWidth={selectedId === book.itemId ? 2 : 1}
                        />
                        <text
                          transform={`rotate(-90 ${x + 18} ${y + height / 2})`}
                          x={x + 18}
                          y={y + height / 2}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill={readableInk(fill)}
                          fontSize="9"
                          fontFamily="Georgia, serif"
                        >
                          {book.title.length > 14 ? `${book.title.slice(0, 13)}…` : book.title}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {room.shelves.filter((item) => item.kind === "ledge").map((ledge) => (
          <g key={ledge.id}>
            <rect x="22" y={SHELF_Y.ledge} width="346" height="10" rx="2" fill={shelf.color} stroke={shelf.edge} />
            {Array.from({ length: ledge.slotCount }).map((_, slot) => {
              const book = bookAt(ledge.id, slot);
              const x = 36 + slot * 84;
              const y = SHELF_Y.ledge - 92;
              return (
                <g
                  key={`${ledge.id}-${slot}`}
                  data-shelf={ledge.id}
                  data-slot={slot}
                  onClick={() => activate(book, ledge.id, slot)}
                  style={{ cursor: "pointer" }}
                >
                  <rect x={x} y={y} width={68} height={92} fill="transparent" />
                  {book && (
                    <g
                      onPointerDown={(event) => {
                        if (!interactive || moveMode) return;
                        drag.current = { id: book.itemId, x: event.clientX, y: event.clientY, shelfId: ledge.id, slot };
                        onSelectBook?.(book);
                      }}
                    >
                      {book.coverUrl ? (
                        <image href={book.coverUrl} x={x} y={y} width={68} height={92} preserveAspectRatio="xMidYMid slice" />
                      ) : (
                        <rect x={x} y={y} width={68} height={92} fill={book.palette[0]} />
                      )}
                      {selectedId === book.itemId && <rect x={x} y={y} width={68} height={92} fill="none" stroke="#8c4a32" strokeWidth="3" />}
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        ))}

        <rect x="0" y="556" width="390" height="84" fill={room.wall === "ink" ? "#1c2126" : "#e4d8c4"} />
        {room.rug !== "none" && (
          <ellipse cx="195" cy="598" rx="118" ry="24" fill={room.rug === "kilim" ? "#8c4a32" : room.rug === "linen" ? "#d9cbb3" : "#cbb79a"} opacity="0.9" />
        )}
        {room.lamp === "brass" && <path d="M338 500 C338 468, 312 458, 300 482" stroke="#b08948" strokeWidth="4" fill="none" />}
        {room.lamp === "paper" && <ellipse cx="328" cy="486" rx="14" ry="18" fill="#f3e6c8" stroke="#c4a574" />}
        {room.lamp === "ceramic" && <rect x="318" y="486" width="20" height="34" rx="6" fill="#d9c2a3" />}
        {room.plants === "olive" && <g><rect x="18" y="538" width="10" height="22" fill="#8c4a32" /><circle cx="23" cy="530" r="12" fill="#5f6f5a" /></g>}
        {room.plants === "fern" && <g><rect x="18" y="542" width="8" height="18" fill="#8c4a32" /><path d="M22 542 C8 528, 12 514, 22 522 C32 514, 36 528, 22 542" fill="#4f6b4a" /></g>}
        {room.plants === "snake" && <g><rect x="16" y="540" width="12" height="20" fill="#c4a574" /><path d="M20 540 L16 512 L24 540 M26 540 L30 518 L22 540" stroke="#3f5a3c" strokeWidth="3" fill="none" /></g>}
        {room.trinkets.includes("vase") && <rect x="300" y="500" width="14" height="26" rx="4" fill="#d7cfc2" />}
        {room.trinkets.includes("candle") && <rect x="286" y="508" width="8" height="18" fill="#f0e2c4" />}
        {room.trinkets.includes("bust") && <ellipse cx="352" cy="508" rx="9" ry="12" fill="#efe6d6" />}
        {room.trinkets.includes("winter") && <circle cx="70" cy="512" r="6" fill="#dfe7ea" />}
        <rect width="390" height="640" fill={lightingWash(room.lighting)} pointerEvents="none" />
      </svg>
      {ghost && <div className="drag-ghost" style={{ left: ghost.x - 14, top: ghost.y - 36 }} />}
    </div>
  );
}
