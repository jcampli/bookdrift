"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { closeupViews, defaultCloseupView, type CloseupView } from "@/lib/closeup-view";
import { readCloseupFrame, writeCloseupFrame } from "@/lib/closeup-cache";
import { shelfCoverSrc } from "@/lib/cover-url";

const frameCache = new Map<string, HTMLCanvasElement>();

export function frameKey(book: BookView, view: CloseupView) {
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
    book.sprayedEdgeColor || "#c9a227",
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
const blobWaiters = new Map<number, (blob: Blob | null) => void>();

export function warmCloseupWorker() {
  if (typeof Worker === "undefined" || closeupWorker) return;
  closeupWorker = new Worker("/closeup-worker.js");
  closeupWorker.addEventListener("message", (event: MessageEvent<{ id?: number; blob?: Blob | null; cache?: boolean }>) => {
    if (!event.data.cache || event.data.id == null) return;
    blobWaiters.get(event.data.id)?.(event.data.blob ?? null);
    blobWaiters.delete(event.data.id);
  });
  closeupWorker.postMessage({ warm: true });
}

function workerRender(book: BookView, view: CloseupView, quality: "shelf" | "close", cover?: ImageBitmap | null): Promise<{ bitmap: ImageBitmap; blob: Promise<Blob | null> }> {
  warmCloseupWorker();
  if (!closeupWorker) throw new Error("Close-up worker unavailable");
  const worker = closeupWorker;
  const id = ++closeupJob;
  const blob = new Promise<Blob | null>((resolve) => {
    blobWaiters.set(id, resolve);
    window.setTimeout(() => {
      if (!blobWaiters.has(id)) return;
      blobWaiters.delete(id);
      resolve(null);
    }, 8000);
  });
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      worker.removeEventListener("message", onMessage);
      reject(new Error("Close-up worker timed out"));
    }, 45000);
    function onMessage(event: MessageEvent<{ id: number; bitmap?: ImageBitmap; blob?: Blob | null; cache?: boolean; error?: string }>) {
      if (event.data.id !== id) return;
      if (event.data.bitmap) {
        window.clearTimeout(timer);
        worker.removeEventListener("message", onMessage);
        resolve({ bitmap: event.data.bitmap, blob });
        return;
      }
      if (event.data.cache) return;
      window.clearTimeout(timer);
      worker.removeEventListener("message", onMessage);
      reject(new Error(event.data.error || "Close-up worker failed"));
    }
    worker.addEventListener("message", onMessage);
    worker.postMessage({
      id,
      view,
      quality,
      cover: cover ?? undefined,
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
    }, cover ? { transfer: [cover] } : undefined);
  });
}

async function shelfCoverBitmap(book: BookView): Promise<ImageBitmap | null> {
  const src = book.customCoverImage || book.coverUrl || "";
  if (!src || typeof createImageBitmap !== "function") return null;
  const url = src.startsWith("data:") || src.startsWith("/") || src.startsWith("blob:")
    ? src
    : `/api/cover.webp?size=shelf&url=${encodeURIComponent(shelfCoverSrc(src))}`;
  try {
    const response = await fetch(url, { credentials: "omit" });
    if (!response.ok) return null;
    return await createImageBitmap(await response.blob());
  } catch {
    return null;
  }
}

async function renderOffThread(book: BookView, view: CloseupView, quality: "shelf" | "close"): Promise<{ canvas: HTMLCanvasElement; blob: Promise<Blob | null> | Blob | null }> {
  const scratch = document.createElement("canvas");
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") {
    const { renderCloseup } = await import("@/lib/book-closeup-render");
    await renderCloseup(scratch, book, view, quality);
    return { canvas: scratch, blob: null };
  }
  try {
    const cover = quality === "shelf" ? await shelfCoverBitmap(book) : null;
    const rendered = await workerRender(book, view, quality, cover);
    paint(scratch, rendered.bitmap, rendered.bitmap.width, rendered.bitmap.height);
    rendered.bitmap.close();
    return { canvas: scratch, blob: rendered.blob };
  } catch (error) {
    if (error instanceof Error && error.message === "Close-up worker timed out") throw error;
    if (quality === "shelf") {
      try {
        const rendered = await workerRender(book, view, quality, null);
        paint(scratch, rendered.bitmap, rendered.bitmap.width, rendered.bitmap.height);
        rendered.bitmap.close();
        return { canvas: scratch, blob: rendered.blob };
      } catch {
        // Fall through to the main-thread renderer if the worker cannot take the cover.
      }
    }
    const { renderCloseup } = await import("@/lib/book-closeup-render");
    await renderCloseup(scratch, book, view, quality);
    return { canvas: scratch, blob: null };
  }
}

function rememberFrame(key: string, scratch: HTMLCanvasElement, blob: Promise<Blob | null> | Blob | null) {
  frameCache.set(key, scratch);
  void Promise.resolve(blob).then((ready) => {
    if (ready) {
      void writeCloseupFrame(key, ready);
      return;
    }
    const save = () => {
      scratch.toBlob((next) => {
        if (next) void writeCloseupFrame(key, next);
      }, "image/webp", 0.84);
    };
    window.setTimeout(save, 0);
  });
}

const primed = new Map<string, Promise<{ canvas: HTMLCanvasElement; blob: Promise<Blob | null> | Blob | null }>>();

function shelfRender(book: BookView, view: CloseupView) {
  const key = frameKey(book, view);
  const cached = frameCache.get(key);
  if (cached) return Promise.resolve({ canvas: cached, blob: null });
  const pending = primed.get(key);
  if (pending) return pending;
  const next = renderOffThread(book, view, "shelf").then((rendered) => {
    frameCache.set(key, rendered.canvas);
    primed.delete(key);
    return rendered;
  }, (error) => {
    primed.delete(key);
    throw error;
  });
  primed.set(key, next);
  return next;
}

export function primeCloseupPhoto(book: BookView) {
  warmCloseupWorker();
  void shelfRender(book, defaultCloseupView(book));
}

export function BookCloseupPhoto({ book, onPhoto }: { book: BookView; onPhoto?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<CloseupView>(() => defaultCloseupView(book));
  const [ready, setReady] = useState(false);
  const [photoReady, setPhotoReady] = useState(false);
  const views = closeupViews(book);
  const previewSrc = book.customCoverImage || shelfCoverSrc(book.coverUrl || "");

  useEffect(() => {
    setView(defaultCloseupView(book));
  }, [book.itemId, book.format, book.editionTag]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const cached = frameCache.get(frameKey(book, view));
    if (!canvas || !cached) return;
    paint(canvas, cached, cached.width, cached.height);
    canvas.dataset.stage = "photo";
    canvas.classList.add("ready");
  }, [book, view]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const key = frameKey(book, view);
    setReady(false);
    setPhotoReady(false);

    const showPhoto = (source: HTMLCanvasElement) => {
      if (cancelled || !canvasRef.current) return;
      paint(canvasRef.current, source, source.width, source.height);
      canvasRef.current.dataset.stage = "photo";
      setReady(true);
      setPhotoReady(true);
      onPhoto?.();
    };

    const upgrade = (fallback: HTMLCanvasElement, blob: Promise<Blob | null> | Blob | null) => {
      const needsLarge = !book.customCoverImage && Boolean(book.coverUrl || book.isbn13);
      if (!needsLarge) {
        rememberFrame(key, fallback, blob);
        return;
      }
      window.setTimeout(() => {
        if (cancelled) return;
        void renderOffThread(book, view, "close")
          .then((large) => {
            if (cancelled || !canvasRef.current) return;
            rememberFrame(key, large.canvas, large.blob);
            paint(canvasRef.current, large.canvas, large.canvas.width, large.canvas.height);
            canvasRef.current.dataset.stage = "photo";
          })
          .catch(() => {
            rememberFrame(key, fallback, blob);
          });
      }, 1600);
    };

    const cached = frameCache.get(key);
    if (cached) {
      showPhoto(cached);
      upgrade(cached, null);
      return () => {
        cancelled = true;
      };
    }

    const previewSrc = book.customCoverImage || shelfCoverSrc(book.coverUrl || "");
    void loadPreview(previewSrc).then((image) => {
      if (cancelled || !canvasRef.current || !image || frameCache.has(key)) return;
      paint(canvasRef.current, image, image.naturalWidth, image.naturalHeight);
      canvasRef.current.dataset.stage = "preview";
      setReady(true);
    });

    void readCloseupFrame(key).then(async (blob) => {
      if (cancelled || !blob || !canvasRef.current || canvasRef.current.dataset.stage === "photo") return;
      const bitmap = await createImageBitmap(blob);
      if (cancelled || !canvasRef.current || canvasRef.current.dataset.stage === "photo") {
        bitmap.close();
        return;
      }
      const scratch = document.createElement("canvas");
      paint(scratch, bitmap, bitmap.width, bitmap.height);
      bitmap.close();
      frameCache.set(key, scratch);
      showPhoto(scratch);
    });

    void shelfRender(book, view)
      .then((rendered) => {
        showPhoto(rendered.canvas);
        rememberFrame(key, rendered.canvas, rendered.blob);
        upgrade(rendered.canvas, rendered.blob);
      })
      .catch(() => {
        void renderOffThread(book, view, "close")
          .then((rendered) => {
            if (cancelled || !canvasRef.current) return;
            rememberFrame(key, rendered.canvas, rendered.blob);
            showPhoto(rendered.canvas);
          })
          .catch(() => {
            if (!cancelled) setReady(true);
          });
      });

    return () => {
      cancelled = true;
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
