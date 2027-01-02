"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppChrome } from "./AppChrome";
import { RoomScene } from "./RoomScene";
import { api } from "./api";
import type { BookView } from "@/lib/library";
import { shelfCoverSrc } from "@/lib/cover-url";
import type { RoomView } from "@/lib/shelves";
import { BuddyReads } from "./BuddyReads";
import { SafetyMenu } from "./SafetyMenu";

type DiscoverData = {
  lists: { slug: string; title: string; vibe: string; description: string; books: { workId: string; title: string; authors: string[]; coverUrl: string }[] }[];
  rooms: { username: string; displayName: string; bio: string; following: boolean; self: boolean; room: RoomView | null; books: BookView[]; quotes?: { body: string; page: number | null }[]; likes: number; liked: boolean; bookmarked: boolean }[];
  recommendations: { workId: string; title: string; authors: string[]; coverUrl: string; reason: string; reasonLocked?: boolean }[];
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
      <h1 className="serif page-title">Explore</h1>
      <p className="muted page-lead">Rooms from readers you can wander through.</p>
      {message && <div className="toast" role="status">{message}</div>}
      <div className="segmented" role="group" aria-label="Room filter" style={{ marginBottom: 16 }}>
        <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>All</button>
        <button className={filter === "following" ? "on" : ""} onClick={() => setFilter("following")}>Following</button>
        <button className={filter === "saved" ? "on" : ""} onClick={() => setFilter("saved")}>Saved</button>
      </div>
      <section>
        <h2 className="serif">Rooms to wander</h2>
        {data?.rooms.filter((reader) => filter === "following" ? reader.following : filter === "saved" ? reader.bookmarked : true).map((reader) => (
          <div key={reader.username} className="card" style={{ padding: 12, marginBottom: 12 }}>
            <div className="reader-head">
              <Link href={`/u/${reader.username}`} className="serif" style={{ fontSize: 22, textDecoration: "none" }}>{reader.displayName}</Link>
              {!reader.self && (
                <SafetyMenu
                  username={reader.username}
                  targetType="room"
                  targetId={reader.room?.id}
                  onMessage={setMessage}
                  onBlocked={() => reload().catch(() => undefined)}
                />
              )}
            </div>
            <p className="muted">{reader.room?.name ? `${reader.room.name} · ` : ""}{reader.bio}</p>
            {!reader.self && (
              <button className="chip" onClick={async () => {
                await api("/api/social", { method: "POST", body: JSON.stringify({ action: reader.following ? "unfollow" : "follow", username: reader.username }) });
                await reload();
              }}>{reader.following ? "Unfollow" : "Follow"}</button>
            )}
            {reader.room && (
              <div className="room-actions">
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
            {reader.room && (
              <div className="room-preview">
                <RoomScene room={reader.room} books={reader.books} onBookTap={(book) => add(book.workId, book.title)} />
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
        <h2 className="serif">For You</h2>
        <p className="muted">Picks from your ratings, favorite authors, moods, and series.</p>
        <div style={{ display: "grid", gap: 8 }}>
          {data?.recommendations.map((item) => (
            <div key={item.workId} className="card" style={{ display: "flex", gap: 10, padding: 10 }}>
              {item.coverUrl && <img src={shelfCoverSrc(item.coverUrl)} alt="" width={42} height={64} loading="lazy" decoding="async" style={{ objectFit: "cover" }} />}
              <div style={{ flex: 1 }}>
                <strong className="serif">{item.title}</strong>
                <div className="muted">{item.reasonLocked ? "Bookdrift+ shows why this was picked." : item.reason}</div>
              </div>
              <button className="btn" onClick={() => add(item.workId, item.title)}>Add to TBR</button>
            </div>
          ))}
          {data && data.recommendations.length === 0 && <p className="muted">Rate or finish a few books to tune For You.</p>}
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
                  {book.coverUrl && <img src={shelfCoverSrc(book.coverUrl)} alt="" width={92} height={138} loading="lazy" decoding="async" style={{ objectFit: "cover", borderRadius: 4 }} />}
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
