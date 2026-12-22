"use client";

import { useMemo, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { readableInk, spineWidth } from "@/lib/palette";
import { shelfTone, wallColor } from "@/lib/room-types";
import type { RoomView } from "@/lib/shelves";
import { FramedArt, LampArt, PlantArt, ShelfBoard, TrinketArt, WindowArt } from "./room-art";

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

function shelfBase(kind: string, rowIndex: number): number {
  if (kind === "ledge") return SHELF_Y.ledge;
  return rowIndex === 0 ? SHELF_Y.row0 : SHELF_Y.row1;
}

export function RoomScene({ room, books, interactive, moveMode, selectedId, onSelectBook, onDropSlot, onBookTap }: Props) {
  const wall = wallColor(room.wall);
  const shelf = shelfTone(room.shelfStyle);
  const ink = room.wall === "ink" ? "#f4efe6" : "#1f1a17";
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
        <defs>
          <linearGradient id="wall-wash" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <rect width="390" height="640" fill={wall} />
        <rect width="390" height="640" fill="url(#wall-wash)" />
        <WindowArt view={room.windowView} lighting={room.lighting} ink={ink} />
        <FramedArt art={room.art} ink={ink} />
        {room.lamp === "fairy" && <LampArt kind="fairy" />}

        {rows.map((row, rowIndex) => {
          const base = shelfBase(row.kind, rowIndex);
          return (
            <g key={row.id}>
              <ShelfBoard y={base} color={shelf.color} edge={shelf.edge} />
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
                        <rect x={x + (36 - width) / 2 + 1.5} y={y + 2} width={width} height={height} rx="2" fill="rgba(40,28,18,0.18)" />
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
                        <rect x={x + (36 - width) / 2} y={y} width="2" height={height} fill="rgba(255,255,255,0.22)" />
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
            <ShelfBoard y={SHELF_Y.ledge} color={shelf.color} edge={shelf.edge} />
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
                      <rect x={x + 3} y={y + 4} width={68} height={92} fill="rgba(40,28,18,0.18)" />
                      {book.coverUrl ? (
                        <image href={book.coverUrl} x={x} y={y} width={68} height={92} preserveAspectRatio="xMidYMid slice" />
                      ) : (
                        <rect x={x} y={y} width={68} height={92} fill={book.palette[0]} />
                      )}
                      {book.loved && (
                        <path d={`M${x + 60} ${y - 2} c-2.4 -3.2 -6.4 -0.8 -4.8 2.4 l4.8 4.8 l4.8 -4.8 c1.6 -3.2 -2.4 -5.6 -4.8 -2.4 z`} fill="#8c4a32" stroke="#f7f1e6" strokeWidth="1" />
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
        <rect x="0" y="556" width="390" height="10" fill="rgba(80,50,20,0.08)" />
        {room.rug !== "none" && (
          <ellipse cx="195" cy="598" rx="118" ry="24" fill={room.rug === "kilim" ? "#8c4a32" : room.rug === "linen" ? "#d9cbb3" : "#cbb79a"} opacity="0.9" />
        )}
        <g transform="translate(0 72)">
          {room.lamp !== "fairy" && <LampArt kind={room.lamp} />}
          <PlantArt kind={room.plants} />
        </g>
        <TrinketArt ids={room.trinkets} />
        <rect width="390" height="640" fill={lightingWash(room.lighting)} pointerEvents="none" />
      </svg>
      {ghost && <div className="drag-ghost" style={{ left: ghost.x - 14, top: ghost.y - 36 }} />}
    </div>
  );
}
