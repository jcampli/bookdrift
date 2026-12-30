"use client";

import { useEffect, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { closeupViews, defaultCloseupView, renderCloseup, type CloseupView } from "@/lib/book-closeup-render";

const frameCache = new Map<string, HTMLCanvasElement>();

function frameKey(book: BookView, view: CloseupView) {
  return [
    book.itemId,
    view,
    book.title,
    book.format,
    book.coverUrl,
    book.customCoverImage,
    book.customSpineImage,
    book.customEdgesImage,
    book.sprayedEdge,
    book.sprayedEdgeColor,
    book.editionTag,
    book.palette.join(","),
  ].join("|");
}

function paint(canvas: HTMLCanvasElement, source: HTMLCanvasElement) {
  canvas.width = source.width;
  canvas.height = source.height;
  canvas.getContext("2d")?.drawImage(source, 0, 0);
}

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
    const key = frameKey(book, view);
    const cached = frameCache.get(key);
    if (cached) {
      paint(canvas, cached);
      setReady(true);
      return;
    }

    // Let the sheet paint first, then do the heavy pixel pass.
    const timer = window.setTimeout(() => {
      const scratch = document.createElement("canvas");
      renderCloseup(scratch, book, view)
        .then(() => {
          if (cancelled || !canvasRef.current) return;
          frameCache.set(key, scratch);
          paint(canvasRef.current, scratch);
          setReady(true);
        })
        .catch(() => {
          if (!cancelled) setReady(true);
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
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
