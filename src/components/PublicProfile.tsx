"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoomScene } from "./RoomScene";
import { api } from "./api";
import type { BookView } from "@/lib/library";
import type { RoomView } from "@/lib/shelves";

export function PublicProfile({ username }: { username: string }) {
  const [data, setData] = useState<{ profile: { displayName: string; bio: string; username: string }; rooms: RoomView[]; books: BookView[]; quotes?: { body: string; page: number | null }[] } | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [roomId, setRoomId] = useState<string | null>(null);

  useEffect(() => {
    api<{ profile: { displayName: string; bio: string; username: string }; rooms: RoomView[]; books: BookView[]; quotes?: { body: string; page: number | null }[] }>(`/api/profile/${username}`)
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
            <h1 className="serif">{data.profile.displayName}</h1>
            <p className="muted">@{data.profile.username}</p>
            <p>{data.profile.bio}</p>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", marginBottom: 10 }}>
              {data.rooms.map((item) => (
                <button key={item.id} className={`chip ${item.id === room?.id ? "on" : ""}`} onClick={() => setRoomId(item.id)}>{item.name}</button>
              ))}
            </div>
            {room && (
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
            )}
            {data.quotes?.[0] && <p className="muted">“{data.quotes[0].body}”{data.quotes[0].page ? ` · p. ${data.quotes[0].page}` : ""}</p>}
            {message && <p className="muted">{message}</p>}
          </>
        )}
      </main>
    </div>
  );
}
