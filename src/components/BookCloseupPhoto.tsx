"use client";

import { useEffect, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { closeupViews, defaultCloseupView, renderCloseup, type CloseupView } from "@/lib/book-closeup-render";

export function BookCloseupPhoto({ book }: { book: BookView }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<CloseupView>(() => defaultCloseupView(book));
  const [ready, setReady] = useState(false);
  const views = closeupViews(book);

  useEffect(() => {
    setView(defaultCloseupView(book));
  }, [book.itemId, book.format, book.editionTag]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    setReady(false);
    const scratch = document.createElement("canvas");
    renderCloseup(scratch, book, view)
      .then(() => {
        if (cancelled || !canvasRef.current) return;
        canvasRef.current.width = scratch.width;
        canvasRef.current.height = scratch.height;
        const ctx = canvasRef.current.getContext("2d");
        ctx?.drawImage(scratch, 0, 0);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [book.itemId, book.title, book.authors, book.format, book.isbn13, book.coverUrl, book.customCoverImage, book.customSpineImage, book.customEdgesImage, book.sprayedEdge, book.sprayedEdgeColor, book.editionTag, book.palette, view]);

  return (
    <div className="book-closeup-photo">
      <div className="book-closeup-stage">
        <canvas ref={canvasRef} className={ready ? "ready" : ""} aria-label={`${book.title} close-up`} />
      </div>
      {views.length > 1 && (
        <div className="chip-row book-closeup-angles" role="group" aria-label="Book angle">
          {views.map((item) => (
            <button key={item.id} className={`chip ${view === item.id ? "on" : ""}`} onClick={() => setView(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
