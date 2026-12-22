"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoomScene } from "./RoomScene";
import { api } from "./api";
import type { BookView } from "@/lib/library";
import type { RoomView } from "@/lib/shelves";
import { SafetyMenu } from "./SafetyMenu";

export function PublicProfile({ username }: { username: string }) {
  const [data, setData] = useState<{ profile: { displayName: string; bio: string; username: string }; rooms: RoomView[]; books: BookView[]; quotes?: { body: string; page: number | null }[]; following?: boolean; self?: boolean; social?: { roomId: string; likes: number; liked: boolean; bookmarked: boolean }[] } | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [roomId, setRoomId] = useState<string | null>(null);

  useEffect(() => {
    api<{ profile: { displayName: string; bio: string; username: string }; rooms: RoomView[]; books: BookView[]; quotes?: { body: string; page: number | null }[]; following?: boolean; self?: boolean; social?: { roomId: string; likes: number; liked: boolean; bookmarked: boolean }[] }>(`/api/profile/${username}`)
      .then((payload) => {
        setData(payload);
        setRoomId(payload.rooms[0]?.id ?? null);
      })
      .catch((err: Error) => setError(err.message));
  }, [username]);

  const room = data?.rooms.find((item) => item.id === roomId) ?? data?.rooms[0];

  return (
    <div className="app-shell">
      <main className="main" style={{ paddingTop: "calc(24px + env(safe-area-inset-top))" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Link href="/" className="brand" style={{ textDecoration: "none" }}>Bookdrift</Link>
          <Link href="/login">Sign in</Link>
        </div>
        {error && <p>{error}</p>}
        {data && (
          <>
            <div className="reader-head">
              <h1 className="serif">{data.profile.displayName}</h1>
              {!data.self && (
                <SafetyMenu
                  username={data.profile.username}
                  targetType="profile"
                  targetId={data.profile.username}
                  onMessage={setMessage}
                  onBlocked={() => setError("This room is unavailable.")}
                />
              )}
            </div>
            <p className="muted">@{data.profile.username}</p>
            <p>{data.profile.bio}</p>
            {!data.self && (
              <button className="chip" onClick={async () => {
                try {
                  await api("/api/social", { method: "POST", body: JSON.stringify({ action: data.following ? "unfollow" : "follow", username: data.profile.username }) });
                  const payload = await api<typeof data>(`/api/profile/${username}`);
                  setData(payload);
                } catch {
                  setMessage("Sign in to follow this reader.");
                }
              }}>{data.following ? "Unfollow" : "Follow"}</button>
            )}
            <div style={{ display: "flex", gap: 8, overflowX: "auto", marginBottom: 10 }}>
              {data.rooms.map((item) => (
                <button key={item.id} className={`chip ${item.id === room?.id ? "on" : ""}`} onClick={() => setRoomId(item.id)}>{item.name}</button>
              ))}
            </div>
            {room && (
              <div className="room-preview">
                <RoomScene
                  room={room}
                  books={data.books}
                  onBookTap={async (book) => {
                    try {
                      await api("/api/library", { method: "POST", body: JSON.stringify({ workId: book.workId, editionId: book.editionId, status: "want_to_read" }) });
                      setMessage(`Added ${book.title} to your TBR.`);
                    } catch {
                      setMessage("Sign in to add this book to your shelf.");
                    }
                  }}
                />
              </div>
            )}
            {room && data.social && (
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button className="chip" onClick={async () => {
                  try {
                    await api("/api/social", { method: "POST", body: JSON.stringify({ action: "like", roomId: room.id }) });
                    setData(await api(`/api/profile/${username}`));
                  } catch {
                    setMessage("Sign in to like this room.");
                  }
                }}>{data.social.find((item) => item.roomId === room.id)?.liked ? "Liked" : "Like"} · {data.social.find((item) => item.roomId === room.id)?.likes ?? 0}</button>
                <button className="chip" onClick={async () => {
                  try {
                    await api("/api/social", { method: "POST", body: JSON.stringify({ action: "bookmark", roomId: room.id }) });
                    setData(await api(`/api/profile/${username}`));
                  } catch {
                    setMessage("Sign in to save this room.");
                  }
                }}>{data.social.find((item) => item.roomId === room.id)?.bookmarked ? "Saved" : "Bookmark"}</button>
              </div>
            )}
            {data.quotes?.[0] && <p className="muted">“{data.quotes[0].body}”{data.quotes[0].page ? ` · p. ${data.quotes[0].page}` : ""}</p>}
            {message && <p className="muted">{message}</p>}
          </>
        )}
      </main>
    </div>
  );
}
