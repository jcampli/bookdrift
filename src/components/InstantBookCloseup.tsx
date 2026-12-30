"use client";

import { useEffect, useState, type ComponentType } from "react";
import type { BookView } from "@/lib/library";
import { shelfCoverSrc } from "@/lib/cover-url";

type PhotoProps = { book: BookView; onPhoto?: () => void };

export function InstantBookCloseup({ book, onClose, onPhoto }: { book: BookView; onClose: () => void; onPhoto?: () => void }) {
  const cover = book.customCoverImage || shelfCoverSrc(book.coverUrl || "");
  const [Photo, setPhoto] = useState<ComponentType<PhotoProps> | null>(null);

  useEffect(() => {
    let stop = false;
    void import("./BookCloseupPhoto").then((mod) => {
      mod.primeCloseupPhoto(book);
      if (!stop) setPhoto(() => mod.BookCloseupPhoto);
    });
    return () => {
      stop = true;
    };
  }, [book.itemId]);

  return (
    <>
      <div className="backdrop book-backdrop" onClick={onClose} />
      <div className="sheet book-closeup" role="dialog" aria-label={book.title} data-closeup-shell="instant">
        <div className="sheet-head">
          <h2 className="serif">{book.title}</h2>
          <button className="chip" onClick={onClose}>Close</button>
        </div>
        <p className="muted">{book.authors.join(", ")}</p>
        {Photo ? <Photo book={book} onPhoto={onPhoto} /> : (
          <div className="book-closeup-photo">
            <div className="book-closeup-stage">
              {cover ? (
                <img className="book-closeup-preview" src={cover} alt="" decoding="async" />
              ) : (
                <div className="book-closeup-fallback serif" style={{ background: book.palette[0] || "#6d6258" }}>{book.title}</div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
