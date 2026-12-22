"use client";

import { useEffect, useState } from "react";
import type { BookView } from "@/lib/library";
import { api } from "./api";
import { haptic } from "@/lib/native";

type Square = {
  id: string;
  prompt: string;
  bookItemId: string | null;
  bookTitle: string | null;
  completedAt: string | null;
};

type BingoState = {
  title: string;
  squares: Square[];
  lines: number;
  rewards: { goldenWaxSeal: boolean; crystalSnowLantern: boolean };
};

export function ReadingBingo({
  books,
  onClose,
}: {
  books: BookView[];
  onClose: () => void;
}) {
  const [state, setState] = useState<BingoState | null>(null);
  const [picked, setPicked] = useState<Square | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<BingoState>("/api/bingo").then(setState).catch((error: Error) => setMessage(error.message));
  }, []);

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet">
        <div className="sheet-head"><h2 className="serif">Reading Bingo</h2><button className="chip" onClick={onClose}>Close</button></div>
        <p className="muted">Winter Reading Bingo. Tap a square, choose a book, and stamp it.</p>
        {message && <p className="muted">{message}</p>}
        <div className="bingo-board">
          {state?.squares.map((square) => (
            <button key={square.id} className={`bingo-square ${square.completedAt ? "done" : ""}`} onClick={() => setPicked(square)}>
              <span>{square.prompt}</span>
              {square.completedAt && <i className="wax-stamp" aria-hidden="true">✓</i>}
              {square.bookTitle && <small>{square.bookTitle}</small>}
            </button>
          ))}
        </div>
        {state && state.lines > 0 && (
          <p className="muted">A line is complete. Golden Wax Seal and Crystal Snow Lantern are unlocked for the shelf.</p>
        )}
        {picked && (
          <div style={{ marginTop: 12 }}>
            <p className="muted">Stamp “{picked.prompt}” with</p>
            <div className="more-list">
              {books.map((book) => (
                <button key={book.itemId} className="more-row" onClick={async () => {
                  const next = await api<BingoState>("/api/bingo", { method: "POST", body: JSON.stringify({ squareId: picked.id, bookItemId: book.itemId }) });
                  void haptic("success");
                  setState(next);
                  setPicked(null);
                }}>
                  <span>{book.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
