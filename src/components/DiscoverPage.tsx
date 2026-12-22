"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppChrome } from "./AppChrome";
import { RoomScene } from "./RoomScene";
import { api } from "./api";
import type { BookView } from "@/lib/library";
import type { RoomView } from "@/lib/shelves";

type DiscoverData = {
  lists: { slug: string; title: string; vibe: string; description: string; books: { workId: string; title: string; authors: string[]; coverUrl: string }[] }[];
  rooms: { username: string; displayName: string; bio: string; room: RoomView | null; books: BookView[]; quotes?: { body: string; page: number | null }[] }[];
  recommendations: { workId: string; title: string; authors: string[]; coverUrl: string; reason: string }[];
};

export function DiscoverPage() {
  const [data, setData] = useState<DiscoverData | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<DiscoverData>("/api/discover").then(setData).catch((error: Error) => setMessage(error.message));
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 3200);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function add(workId: string, title: string) {
    await api("/api/library", { method: "POST", body: JSON.stringify({ workId, status: "want_to_read" }) });
    setMessage(`Added ${title} to your TBR.`);
  }

  return (
    <AppChrome>
      <h1 className="serif" style={{ fontWeight: 500 }}>Explore</h1>
      {message && <div className="toast" role="status">{message}</div>}
      <section>
        <h2 className="serif">Rooms to wander</h2>
        {data?.rooms.map((reader) => (
          <div key={reader.username} className="card" style={{ padding: 12, marginBottom: 12 }}>
            <Link href={`/u/${reader.username}`} className="serif" style={{ fontSize: 22, textDecoration: "none" }}>{reader.displayName}</Link>
            <p className="muted">{reader.room?.name ? `${reader.room.name} · ` : ""}{reader.bio}</p>
            {reader.room && <RoomScene room={reader.room} books={reader.books} onBookTap={(book) => add(book.workId, book.title)} />}
            {reader.quotes?.[0] && <p className="muted">“{reader.quotes[0].body}”</p>}
            <p className="muted">Tap a book to add it to your TBR.</p>
          </div>
        ))}
      </section>

      <section style={{ marginTop: 22 }}>
        <h2 className="serif">Recommend from my shelf</h2>
        <div style={{ display: "grid", gap: 8 }}>
          {data?.recommendations.map((item) => (
            <div key={item.workId} className="card" style={{ display: "flex", gap: 10, padding: 10 }}>
              {item.coverUrl && <img src={item.coverUrl} alt="" width={42} height={64} style={{ objectFit: "cover" }} />}
              <div style={{ flex: 1 }}>
                <strong className="serif">{item.title}</strong>
                <div className="muted">{item.reason}</div>
              </div>
              <button className="btn" onClick={() => add(item.workId, item.title)}>Add to TBR</button>
            </div>
          ))}
          {data && data.recommendations.length === 0 && <p className="muted">Rate or finish a few books to tune recommendations.</p>}
        </div>
      </section>

      <section style={{ marginTop: 22 }}>
        <h2 className="serif">Editorial lists</h2>
        {data?.lists.map((list) => (
          <div key={list.slug} style={{ marginBottom: 16 }}>
            <strong className="serif">{list.title}</strong>
            <div className="muted">{list.vibe}</div>
            <div style={{ display: "flex", gap: 10, overflowX: "auto", padding: "8px 0" }}>
              {list.books.map((book) => (
                <button key={book.workId} onClick={() => add(book.workId, book.title)} style={{ width: 92, border: 0, background: "transparent", textAlign: "left" }}>
                  {book.coverUrl && <img src={book.coverUrl} alt="" width={92} height={138} style={{ objectFit: "cover", borderRadius: 4 }} />}
                  <div className="serif" style={{ fontSize: 13 }}>{book.title}</div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

    </AppChrome>
  );
}
