"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppChrome } from "./AppChrome";
import { RoomScene } from "./RoomScene";
import { api } from "./api";
import type { BookView } from "@/lib/library";
import type { RoomView } from "@/lib/shelves";
import { BuddyReads } from "./BuddyReads";

type DiscoverData = {
  lists: { slug: string; title: string; vibe: string; description: string; books: { workId: string; title: string; authors: string[]; coverUrl: string }[] }[];
  rooms: { username: string; displayName: string; bio: string; following: boolean; self: boolean; room: RoomView | null; books: BookView[]; quotes?: { body: string; page: number | null }[]; likes: number; liked: boolean; bookmarked: boolean }[];
  recommendations: { workId: string; title: string; authors: string[]; coverUrl: string; reason: string }[];
};

export function DiscoverPage() {
  const [data, setData] = useState<DiscoverData | null>(null);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState<"all" | "following" | "saved">("all");

  async function reload() {
    setData(await api<DiscoverData>("/api/discover"));
  }

  useEffect(() => {
    reload().catch((error: Error) => setMessage(error.message));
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
      <div className="chip-row">
        <button className={`chip ${filter === "all" ? "on" : ""}`} onClick={() => setFilter("all")}>All rooms</button>
        <button className={`chip ${filter === "following" ? "on" : ""}`} onClick={() => setFilter("following")}>Following</button>
        <button className={`chip ${filter === "saved" ? "on" : ""}`} onClick={() => setFilter("saved")}>Saved Rooms</button>
      </div>
      <section>
        <h2 className="serif">Rooms to wander</h2>
        {data?.rooms.filter((reader) => filter === "following" ? reader.following : filter === "saved" ? reader.bookmarked : true).map((reader) => (
          <div key={reader.username} className="card" style={{ padding: 12, marginBottom: 12 }}>
            <Link href={`/u/${reader.username}`} className="serif" style={{ fontSize: 22, textDecoration: "none" }}>{reader.displayName}</Link>
            <p className="muted">{reader.room?.name ? `${reader.room.name} · ` : ""}{reader.bio}</p>
            {!reader.self && (
              <button className="chip" onClick={async () => {
                await api("/api/social", { method: "POST", body: JSON.stringify({ action: reader.following ? "unfollow" : "follow", username: reader.username }) });
                await reload();
              }}>{reader.following ? "Unfollow" : "Follow"}</button>
            )}
            {reader.room && <RoomScene room={reader.room} books={reader.books} onBookTap={(book) => add(book.workId, book.title)} />}
            {reader.room && (
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button className="chip" onClick={async () => {
                  await api("/api/social", { method: "POST", body: JSON.stringify({ action: "like", roomId: reader.room?.id }) });
                  await reload();
                }}>{reader.liked ? "Liked" : "Like"} · {reader.likes}</button>
                <button className="chip" onClick={async () => {
                  await api("/api/social", { method: "POST", body: JSON.stringify({ action: "bookmark", roomId: reader.room?.id }) });
                  await reload();
                }}>{reader.bookmarked ? "Saved" : "Bookmark"}</button>
              </div>
            )}
            {reader.quotes?.[0] && <p className="muted">“{reader.quotes[0].body}”</p>}
            <p className="muted">Tap a book to add it to your TBR.</p>
          </div>
        ))}
      </section>
      <section style={{ marginTop: 22 }}>
        <BuddyReads />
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
