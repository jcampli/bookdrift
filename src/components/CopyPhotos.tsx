"use client";

import { useEffect, useRef, useState } from "react";
import type { BookView } from "@/lib/library";
import { compressBookPhoto, type CopyPhotoKind } from "@/lib/book-photo";
import { api } from "./api";

type CommunityPhoto = {
  id: string;
  kind: CopyPhotoKind;
  imageData: string;
  editionLabel: string;
  uploaderUserId: string;
  usesCount: number;
};

const KINDS: { id: CopyPhotoKind; label: string; button: string }[] = [
  { id: "spine", label: "Spine Photo", button: "Spine Photo" },
  { id: "edges", label: "Sprayed Edge Photo", button: "Sprayed Edge Photo" },
  { id: "cover", label: "Cover Photo", button: "Cover Photo" },
];

function currentImage(book: BookView, kind: CopyPhotoKind): string {
  if (kind === "edges") return book.customEdgesImage || "";
  if (kind === "cover") return book.customCoverImage || "";
  return book.customSpineImage || "";
}

export function CopyPhotos({
  book,
  onSaved,
}: {
  book: BookView;
  onSaved: (book: BookView) => Promise<void> | void;
}) {
  const [kind, setKind] = useState<CopyPhotoKind>("spine");
  const [share, setShare] = useState(true);
  const [photos, setPhotos] = useState<CommunityPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [viewerId, setViewerId] = useState("");
  const inputs = useRef<Record<CopyPhotoKind, HTMLInputElement | null>>({ spine: null, edges: null, cover: null });

  async function loadCommunity() {
    const data = await api<{ photos: CommunityPhoto[] }>(`/api/books/community-photos?itemId=${encodeURIComponent(book.itemId)}`);
    setPhotos(data.photos);
  }

  useEffect(() => {
    void loadCommunity().catch(() => setPhotos([]));
    void api<{ user: { id: string } | null }>("/api/auth/me").then((data) => setViewerId(data.user?.id ?? "")).catch(() => undefined);
  }, [book.itemId, book.customSpineImage, book.customEdgesImage, book.customCoverImage]);

  async function upload(file: File, nextKind: CopyPhotoKind) {
    setBusy(true);
    setMessage("");
    try {
      const imageData = await compressBookPhoto(file, nextKind);
      const data = await api<{ book: BookView }>("/api/books/community-photos", {
        method: "POST",
        body: JSON.stringify({
          itemId: book.itemId,
          kind: nextKind,
          imageData,
          share,
          editionLabel: book.editionTag && book.editionTag !== "standard" ? book.editionTag : "",
        }),
      });
      await onSaved(data.book);
      await loadCommunity();
      setMessage(share ? "Photo saved and shared with other readers." : "Photo saved for your copy.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save that photo.");
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto() {
    setBusy(true);
    setMessage("");
    try {
      const data = await api<{ book: BookView }>("/api/books/community-photos", {
        method: "POST",
        body: JSON.stringify({ itemId: book.itemId, kind, remove: true }),
      });
      await onSaved(data.book);
      setMessage("Photo removed. The generated art is back.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove that photo.");
    } finally {
      setBusy(false);
    }
  }

  async function applyCommunity(photo: CommunityPhoto) {
    setBusy(true);
    setMessage("");
    try {
      const data = await api<{ book: BookView }>("/api/books/community-photos", {
        method: "POST",
        body: JSON.stringify({ itemId: book.itemId, communityPhotoId: photo.id }),
      });
      setKind(photo.kind);
      await onSaved(data.book);
      setMessage("Community photo applied to your copy.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not apply that photo.");
    } finally {
      setBusy(false);
    }
  }

  async function reportPhoto(photo: CommunityPhoto) {
    try {
      await api("/api/moderation", {
        method: "POST",
        body: JSON.stringify({
          action: "report",
          userId: photo.uploaderUserId,
          targetType: "community_photo",
          targetId: photo.id,
          reason: "inappropriate",
        }),
      });
      setMessage("Report sent. Thank you for helping keep Bookdrift kind.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sign in to report this photo.");
    }
  }

  const preview = currentImage(book, kind);

  return (
    <div className="copy-photos" style={{ marginTop: 12 }}>
      <p className="muted">Real Copy Photos</p>
      <p className="muted">Photograph your own spine, sprayed edges, or cover. Share it so other readers with this book can apply it in one tap.</p>
      <div className="chip-row" role="tablist" aria-label="Real copy photos">
        {KINDS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={kind === item.id}
            className={`chip ${kind === item.id ? "on" : ""}`}
            onClick={() => setKind(item.id)}
          >
            {item.button}
          </button>
        ))}
      </div>
      <div className="toolbar-row" style={{ marginTop: 8 }}>
        {preview ? <img className="copy-photo-preview" src={preview} alt="" /> : <span className="muted">No photo yet for this side.</span>}
        <button className="quiet-btn" disabled={busy} onClick={() => inputs.current[kind]?.click()}>
          {preview ? `Replace ${KINDS.find((item) => item.id === kind)?.label}` : `Add ${KINDS.find((item) => item.id === kind)?.label}`}
        </button>
        {preview && <button className="chip" disabled={busy} onClick={() => void removePhoto()}>Remove photo</button>}
      </div>
      {KINDS.map((item) => (
        <input
          key={item.id}
          ref={(node) => { inputs.current[item.id] = node; }}
          data-photo-kind={item.id}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void upload(file, item.id);
          }}
        />
      ))}
      <label className="toolbar-row" style={{ marginTop: 8 }}>
        <input type="checkbox" checked={share} onChange={(event) => setShare(event.target.checked)} />
        <span>Share photo with other readers</span>
      </label>
      {photos.length > 0 && (
        <>
          <p className="muted" style={{ marginTop: 10 }}>Community Photos</p>
          <div className="community-photos" aria-label="Community Photos">
            {photos.map((photo) => (
              <div key={photo.id} className="community-photo">
                <button type="button" className="community-photo" disabled={busy} onClick={() => void applyCommunity(photo)} aria-label={`Apply community ${photo.kind} photo`}>
                  <img src={photo.imageData} alt="" />
                </button>
                <div className="muted" style={{ fontSize: 11 }}>{photo.kind === "edges" ? "Edges" : photo.kind === "cover" ? "Cover" : "Spine"}{photo.editionLabel ? ` · ${photo.editionLabel}` : ""}</div>
                {photo.uploaderUserId !== viewerId && (
                  <button type="button" className="quiet-btn" style={{ fontSize: 11, padding: "2px 0" }} onClick={() => void reportPhoto(photo)}>Report</button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
      {message && <p className="muted">{message}</p>}
    </div>
  );
}
