"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { isSafeEmbedUrl, parsePlaylistUrl, providerLabel, type PlaylistProvider } from "@/lib/playlist-url";

export type ReadingPlaylist = {
  id: string;
  bookItemId: string | null;
  title: string;
  provider: PlaylistProvider;
  url: string;
  embedUrl: string;
  createdAt: string;
};

export function ReadingPlaylists({
  bookItemId,
  compact,
  dark,
}: {
  bookItemId?: string | null;
  compact?: boolean;
  dark?: boolean;
}) {
  const [playlists, setPlaylists] = useState<ReadingPlaylist[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [attach, setAttach] = useState(Boolean(bookItemId));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function reload(preferId?: string) {
    const query = bookItemId ? `?bookItemId=${encodeURIComponent(bookItemId)}` : "";
    const data = await api<{ playlists: ReadingPlaylist[] }>(`/api/playlists${query}`);
    setPlaylists(data.playlists);
    setSelectedId((current) => preferId ?? current ?? data.playlists[0]?.id ?? null);
  }

  useEffect(() => {
    reload().catch((error: Error) => setMessage(error.message));
  }, [bookItemId]);

  const selected = useMemo(
    () => playlists.find((playlist) => playlist.id === selectedId) ?? playlists[0] ?? null,
    [playlists, selectedId],
  );

  async function save() {
    setBusy(true);
    setMessage("");
    try {
      parsePlaylistUrl(url);
      const data = await api<{ playlist: ReadingPlaylist }>("/api/playlists", {
        method: "POST",
        body: JSON.stringify({
          url,
          title,
          bookItemId: attach && bookItemId ? bookItemId : null,
        }),
      });
      setUrl("");
      setTitle("");
      await reload(data.playlist.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save that playlist.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    await api("/api/playlists", { method: "DELETE", body: JSON.stringify({ id }) });
    if (selectedId === id) setSelectedId(null);
    await reload();
  }

  return (
    <section className={`playlist-panel ${dark ? "dark" : ""} ${compact ? "compact" : ""}`}>
      <div className="playlist-head">
        <strong className="serif">Reading Playlists</strong>
        <span className="muted">Spotify or Apple Music</span>
      </div>
      {playlists.length > 0 && (
        <div className="chip-row">
          {playlists.map((playlist) => (
            <button
              key={playlist.id}
              className={`chip ${selected?.id === playlist.id ? "on" : ""}`}
              onClick={() => setSelectedId(playlist.id)}
            >
              {playlist.title}
            </button>
          ))}
        </div>
      )}
      {selected && isSafeEmbedUrl(selected.embedUrl) && (
        <div className="playlist-player">
          <iframe
            className={selected.provider === "apple_music" ? "apple" : "spotify"}
            title={selected.title}
            src={selected.embedUrl}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <div className="playlist-actions">
            <a className="chip" href={selected.url} target="_blank" rel="noreferrer">
              Open in {providerLabel(selected.provider)}
            </a>
            <button className="chip" onClick={() => remove(selected.id)}>Remove</button>
            {selected.bookItemId && <span className="muted">Saved for this book</span>}
          </div>
        </div>
      )}
      <label className="muted">Paste a share link</label>
      <input
        className="field"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        placeholder="https://open.spotify.com/playlist/… or https://music.apple.com/…"
        inputMode="url"
        autoCapitalize="off"
        autoCorrect="off"
      />
      <input
        className="field"
        style={{ marginTop: 8 }}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder='Label, e.g. "Fantasy Night Reading"'
      />
      {bookItemId && (
        <label className="playlist-attach">
          <input type="checkbox" checked={attach} onChange={(event) => setAttach(event.target.checked)} />
          Attach to this book
        </label>
      )}
      <button className="btn" style={{ marginTop: 8 }} disabled={busy || !url.trim()} onClick={save}>
        Save playlist
      </button>
      <p className="muted" style={{ marginTop: 8 }}>
        Paste any Spotify or Apple Music share link. On iPhone, Open in Spotify or Apple Music keeps full playback going while Cozy Read rain and the timer stay on.
      </p>
      {message && <p className="muted">{message}</p>}
    </section>
  );
}
