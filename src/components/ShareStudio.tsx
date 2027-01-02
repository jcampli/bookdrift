"use client";

import { useEffect, useMemo, useState } from "react";
import type { BookView } from "@/lib/library";
import { api } from "./api";

type Stats = {
  year: number;
  month: string;
  displayName: string;
  username: string;
  yearlyGoal: number;
  finishedThisYear: number;
  averageRating: number | null;
  topBook: { title: string; rating: number; coverUrl: string } | null;
  monthFinished: number;
  monthAverage: number | null;
  monthTop: { title: string; rating: number; coverUrl: string } | null;
  monthMinutes: number;
  ownedCount: number;
  readingCount: number;
  streak: number;
  topMood: string | null;
  totalBooks: number;
  totalPages: number;
  totalMinutes: number;
  yearMinutes: number;
};

type Kind = "shelf" | "reading" | "wrap" | "wrapped";

export function ShareStudio({
  books,
  roomName,
  initialKind = "shelf",
  onClose,
}: {
  books: BookView[];
  roomName?: string;
  initialKind?: Kind;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<Kind>(initialKind);
  const [stats, setStats] = useState<Stats | null>(null);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const reading = useMemo(() => books.find((book) => book.status === "reading") ?? books[0], [books]);

  useEffect(() => {
    api<{ stats: Stats }>("/api/stats").then((data) => setStats(data.stats)).catch((error: Error) => setMessage(error.message));
  }, []);

  useEffect(() => {
    if (!stats) return;
    drawCard(kind, books, stats, reading, roomName).then(setPreview).catch((error: Error) => setMessage(error.message));
  }, [kind, books, stats, reading, roomName]);

  async function download() {
    if (!preview) return;
    const link = document.createElement("a");
    link.href = preview;
    link.download = `bookdrift-${kind}.png`;
    link.click();
  }

  async function share() {
    if (!preview) return;
    const blob = await (await fetch(preview)).blob();
    const file = new File([blob], `bookdrift-${kind}.png`, { type: "image/png" });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "Bookdrift", text: "From my shelf" });
      return;
    }
    await download();
    setMessage("Saved the card. Share it from your photos.");
  }

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet share-studio">
        <div className="sheet-head"><h2 className="serif">Share Card</h2><button className="chip" onClick={onClose}>Close</button></div>
        <div className="chip-row">
          <button className={`chip ${kind === "shelf" ? "on" : ""}`} onClick={() => setKind("shelf")}>My Shelf</button>
          <button className={`chip ${kind === "reading" ? "on" : ""}`} onClick={() => setKind("reading")}>Currently Reading</button>
          <button className={`chip ${kind === "wrap" ? "on" : ""}`} onClick={() => setKind("wrap")}>Monthly Wrap-Up</button>
          <button className={`chip ${kind === "wrapped" ? "on" : ""}`} onClick={() => setKind("wrapped")}>Bookdrift Wrapped</button>
        </div>
        {preview ? <img className="share-preview" src={preview} alt="Share card preview" /> : <p className="muted">Drawing the card…</p>}
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <button className="btn" onClick={download}>Download</button>
          <button className="btn secondary" onClick={share}>Share</button>
        </div>
        {message && <p className="muted">{message}</p>}
      </div>
    </>
  );
}

async function coverImage(url: string): Promise<HTMLImageElement | null> {
  if (!url) return null;
  try {
    const src = url.startsWith("http") ? `/api/cover.webp?size=close&url=${encodeURIComponent(url)}` : url;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = src;
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

async function drawCard(kind: Kind, books: BookView[], stats: Stats, reading: BookView | undefined, roomName?: string): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const wash = ctx.createLinearGradient(0, 0, 0, 1920);
  wash.addColorStop(0, "#f6efe3");
  wash.addColorStop(1, "#e7d3b8");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = "#1f1a17";
  ctx.font = "64px Georgia, serif";
  ctx.fillText("Bookdrift", 80, 140);
  ctx.font = "32px Georgia, serif";
  ctx.fillStyle = "#6f675e";
  ctx.fillText(`@${stats.username}`, 80, 190);

  if (kind === "shelf") {
    ctx.fillStyle = "#1f1a17";
    ctx.font = "52px Georgia, serif";
    ctx.fillText(roomName || "My Shelf", 80, 280);
    const placed = books.filter((book) => book.placement).slice(0, 8);
    for (const [index, book] of placed.entries()) {
      const x = 80 + (index % 4) * 230;
      const y = 340 + Math.floor(index / 4) * 420;
      const image = await coverImage(book.coverUrl);
      ctx.fillStyle = "#d9cbb3";
      ctx.fillRect(x + 10, y + 16, 190, 280);
      if (image) ctx.drawImage(image, x, y, 190, 280);
      else {
        ctx.fillStyle = book.palette[0] ?? "#6d4c3d";
        ctx.fillRect(x, y, 190, 280);
      }
      ctx.fillStyle = "#1f1a17";
      ctx.font = "26px Georgia, serif";
      wrapText(ctx, book.title, x, y + 320, 190, 30);
    }
    ctx.fillStyle = "#1f1a17";
    ctx.font = "34px Georgia, serif";
    ctx.fillText(`${stats.ownedCount} kept  ·  ${stats.finishedThisYear} finished in ${stats.year}`, 80, 1760);
    ctx.fillText(`${stats.streak}-day reading streak`, 80, 1810);
  }

  if (kind === "reading") {
    const book = reading;
    ctx.fillStyle = "#1f1a17";
    ctx.font = "48px Georgia, serif";
    ctx.fillText("Currently Reading", 80, 280);
    if (book) {
      const image = await coverImage(book.coverUrl);
      if (image) ctx.drawImage(image, 290, 340, 500, 740);
      else {
        ctx.fillStyle = book.palette[0] ?? "#6d4c3d";
        ctx.fillRect(290, 340, 500, 740);
      }
      ctx.fillStyle = "#1f1a17";
      ctx.font = "46px Georgia, serif";
      wrapText(ctx, book.title, 80, 1160, 920, 54);
      ctx.font = "32px Georgia, serif";
      ctx.fillStyle = "#6f675e";
      ctx.fillText(book.authors.join(", "), 80, 1280);
      ctx.fillStyle = "#efe4d4";
      roundRect(ctx, 80, 1340, 920, 28, 14);
      ctx.fill();
      ctx.fillStyle = "#8c4a32";
      roundRect(ctx, 80, 1340, Math.max(28, 920 * (book.progressPercent / 100)), 28, 14);
      ctx.fill();
      ctx.fillStyle = "#1f1a17";
      ctx.font = "32px Georgia, serif";
      ctx.fillText(`${book.progressPercent}% read`, 80, 1420);
      ctx.font = "28px Georgia, serif";
      ctx.fillStyle = "#6f675e";
      ctx.fillText(book.tropes.join("  ·  ") || "A quiet reading hour", 80, 1480);
    }
  }

  if (kind === "wrap") {
    ctx.fillStyle = "#1f1a17";
    ctx.font = "52px Georgia, serif";
    ctx.fillText("Monthly Wrap-Up", 80, 280);
    ctx.font = "36px Georgia, serif";
    ctx.fillStyle = "#6f675e";
    ctx.fillText(stats.month, 80, 340);
    const rows = [
      [`${stats.monthFinished}`, "books finished"],
      [stats.monthAverage == null ? "—" : `${stats.monthAverage}`, "average rating"],
      [`${stats.monthMinutes}`, "minutes read"],
    ];
    rows.forEach((row, index) => {
      const y = 460 + index * 220;
      ctx.fillStyle = "#fbf8f3";
      roundRect(ctx, 80, y, 920, 180, 28);
      ctx.fill();
      ctx.fillStyle = "#8c4a32";
      ctx.font = "72px Georgia, serif";
      ctx.fillText(row[0], 120, y + 110);
      ctx.fillStyle = "#1f1a17";
      ctx.font = "36px Georgia, serif";
      ctx.fillText(row[1], 360, y + 108);
    });
    ctx.fillStyle = "#1f1a17";
    ctx.font = "34px Georgia, serif";
    ctx.fillText(stats.monthTop ? `Top book: ${stats.monthTop.title}` : "A month of pages, still unfolding.", 80, 1760);
  }

  if (kind === "wrapped") {
    ctx.fillStyle = "#1f1a17";
    ctx.font = "52px Georgia, serif";
    ctx.fillText("Bookdrift Wrapped", 80, 280);
    ctx.font = "32px Georgia, serif";
    ctx.fillStyle = "#6f675e";
    ctx.fillText(String(stats.year), 80, 330);
    const mins = stats.totalMinutes || stats.yearMinutes || 0;
    const readingTime = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
    const rows = [
      [`${stats.totalBooks}`, "books finished"],
      [`${stats.totalPages}`, "pages read"],
      [stats.topMood || "A quiet shelf", "top mood"],
      [stats.topBook ? stats.topBook.title : "Still choosing", "highest-rated favorite"],
      [readingTime, "reading time"],
    ];
    rows.forEach((row, index) => {
      const y = 400 + index * 230;
      ctx.fillStyle = "#fbf8f3";
      roundRect(ctx, 80, y, 920, 190, 28);
      ctx.fill();
      ctx.fillStyle = "#8c4a32";
      ctx.font = "56px Georgia, serif";
      wrapText(ctx, row[0], 120, y + 100, 840, 60);
      ctx.fillStyle = "#1f1a17";
      ctx.font = "32px Georgia, serif";
      ctx.fillText(row[1], 120, y + 155);
    });
  }

  ctx.fillStyle = "#6f675e";
  ctx.font = "26px Georgia, serif";
  ctx.fillText("Made on Bookdrift", 80, 1860);
  return canvas.toDataURL("image/png");
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(" ");
  let line = "";
  let cursor = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth) {
      ctx.fillText(line, x, cursor);
      line = word;
      cursor += lineHeight;
    } else line = next;
  }
  if (line) ctx.fillText(line, x, cursor);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
