"use client";

import { useEffect, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { closeupViews, defaultCloseupView, type CloseupView } from "@/lib/closeup-view";
import { readCloseupFrame, writeCloseupFrame } from "@/lib/closeup-cache";
import { shelfCoverSrc } from "@/lib/cover-url";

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

function paint(canvas: HTMLCanvasElement, source: CanvasImageSource, width: number, height: number) {
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(source, 0, 0);
}

function loadPreview(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

let closeupWorker: Worker | null = null;
let closeupJob = 0;

function workerRender(book: BookView, view: CloseupView): Promise<ImageBitmap> {
  if (!closeupWorker) {
    closeupWorker = new Worker("/closeup-worker.js");
  }
  const worker = closeupWorker;
  const id = ++closeupJob;
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      worker.removeEventListener("message", onMessage);
      reject(new Error("Close-up worker timed out"));
    }, 45000);
    function onMessage(event: MessageEvent<{ id: number; bitmap?: ImageBitmap; error?: string }>) {
      if (event.data.id !== id) return;
      window.clearTimeout(timer);
      worker.removeEventListener("message", onMessage);
      if (event.data.bitmap) resolve(event.data.bitmap);
      else reject(new Error(event.data.error || "Close-up worker failed"));
    }
    worker.addEventListener("message", onMessage);
    worker.postMessage({
      id,
      view,
      book: {
        title: book.title,
        authors: book.authors,
        format: book.format,
        isbn13: book.isbn13,
        coverUrl: book.coverUrl,
        customCoverImage: book.customCoverImage,
        customSpineImage: book.customSpineImage,
        customEdgesImage: book.customEdgesImage,
        sprayedEdge: book.sprayedEdge,
        sprayedEdgeColor: book.sprayedEdgeColor,
        palette: book.palette,
        editionTag: book.editionTag,
      },
    });
  });
}

async function renderOffThread(book: BookView, view: CloseupView): Promise<HTMLCanvasElement> {
  const scratch = document.createElement("canvas");
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") {
    const { renderCloseup } = await import("@/lib/book-closeup-render");
    await renderCloseup(scratch, book, view);
    return scratch;
  }
  try {
    const bitmap = await workerRender(book, view);
    paint(scratch, bitmap, bitmap.width, bitmap.height);
    bitmap.close();
    return scratch;
  } catch (error) {
    if (error instanceof Error && error.message === "Close-up worker timed out") throw error;
    const { renderCloseup } = await import("@/lib/book-closeup-render");
    await renderCloseup(scratch, book, view);
    return scratch;
  }
}

export function BookCloseupPhoto({ book }: { book: BookView }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<CloseupView>(() => defaultCloseupView(book));
  const [ready, setReady] = useState(false);
  const [photoReady, setPhotoReady] = useState(false);
  const views = closeupViews(book);
  const previewSrc = book.customCoverImage || shelfCoverSrc(book.coverUrl || "");

  useEffect(() => {
    setView(defaultCloseupView(book));
  }, [book.itemId, book.format, book.editionTag]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const key = frameKey(book, view);
    setReady(false);
    setPhotoReady(false);

    const cached = frameCache.get(key);
    if (cached) {
      paint(canvas, cached, cached.width, cached.height);
      canvas.dataset.stage = "photo";
      setReady(true);
      setPhotoReady(true);
      return;
    }

    const previewSrc = book.customCoverImage || shelfCoverSrc(book.coverUrl || "");
    void loadPreview(previewSrc).then((image) => {
      if (cancelled || !canvasRef.current || !image || frameCache.has(key)) return;
      paint(canvasRef.current, image, image.naturalWidth, image.naturalHeight);
      canvasRef.current.dataset.stage = "preview";
      setReady(true);
    });

    void readCloseupFrame(key).then(async (blob) => {
      if (cancelled || !blob || !canvasRef.current) return;
      const bitmap = await createImageBitmap(blob);
      if (cancelled || !canvasRef.current) {
        bitmap.close();
        return;
      }
      const scratch = document.createElement("canvas");
      paint(scratch, bitmap, bitmap.width, bitmap.height);
      bitmap.close();
      frameCache.set(key, scratch);
      paint(canvasRef.current, scratch, scratch.width, scratch.height);
      canvasRef.current.dataset.stage = "photo";
      setReady(true);
      setPhotoReady(true);
    });

    const timer = window.setTimeout(() => {
      void renderOffThread(book, view)
        .then((scratch) => {
          if (cancelled || !canvasRef.current) return;
          frameCache.set(key, scratch);
          paint(canvasRef.current, scratch, scratch.width, scratch.height);
          canvasRef.current.dataset.stage = "photo";
          setReady(true);
          setPhotoReady(true);
          scratch.toBlob((blob) => {
            if (blob) void writeCloseupFrame(key, blob);
          }, "image/webp", 0.86);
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
        {previewSrc && !photoReady ? <img className="book-closeup-preview" src={previewSrc} alt="" decoding="async" /> : null}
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
