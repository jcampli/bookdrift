"use client";

import type { BookView } from "@/lib/library";
import { shelfCoverSrc } from "@/lib/cover-url";

export function InstantBookCloseup({ book, onClose }: { book: BookView; onClose: () => void }) {
  const cover = book.customCoverImage || shelfCoverSrc(book.coverUrl || "");
  return (
    <>
      <div className="backdrop book-backdrop" onClick={onClose} />
      <div className="sheet book-closeup" role="dialog" aria-label={book.title} data-closeup-shell="instant">
        <div className="sheet-head">
          <h2 className="serif">{book.title}</h2>
          <button className="chip" onClick={onClose}>Close</button>
        </div>
        <p className="muted">{book.authors.join(", ")}</p>
        <div className="book-closeup-photo">
          <div className="book-closeup-stage">
            {cover ? (
              <img className="book-closeup-preview" src={cover} alt="" decoding="async" />
            ) : (
              <div className="book-closeup-fallback serif" style={{ background: book.palette[0] || "#6d6258" }}>{book.title}</div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
