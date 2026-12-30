"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import type { WidgetSnapshot } from "@/lib/widget-snapshot";
import { shelfCoverSrc } from "@/lib/cover-url";

function Cover({ url, title }: { url: string; title: string }) {
  if (url) return <img src={shelfCoverSrc(url)} alt="" loading="lazy" decoding="async" />;
  return <span className="widget-cover-fallback">{title.slice(0, 1)}</span>;
}

export function WidgetPreview() {
  const [snapshot, setSnapshot] = useState<WidgetSnapshot | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<{ snapshot: WidgetSnapshot }>("/api/widget")
      .then((data) => setSnapshot(data.snapshot))
      .catch((error: Error) => setMessage(error.message));
  }, []);

  const current = snapshot?.current;

  return (
    <main className="widget-preview-page">
      <h1 className="serif page-title">Home Screen widget</h1>
      <p className="muted page-lead">A preview of the iPhone widget. The signed WidgetKit build reads the same Currently Reading snapshot.</p>
      {message && <p>{message}</p>}
      <div className="widget-preview-row">
        <section className="widget-frame small" aria-label="Small widget">
          {current ? (
            <>
              <Cover url={current.coverUrl} title={current.title} />
              <strong>{current.title}</strong>
              <i style={{ width: `${current.progress}%` }} />
              <span>{current.progress}%</span>
            </>
          ) : <p>Nothing open</p>}
        </section>
        <section className="widget-frame medium" aria-label="Medium widget">
          {current ? (
            <>
              <Cover url={current.coverUrl} title={current.title} />
              <div>
                <em>Currently Reading</em>
                <strong>{current.title}</strong>
                <span>{current.author}</span>
                <i style={{ width: `${current.progress}%` }} />
                <span>{current.progress}% read</span>
                <div className="widget-shelf">
                  {snapshot?.shelf.map((book) => <Cover key={book.itemId} url={book.coverUrl} title={book.title} />)}
                </div>
              </div>
            </>
          ) : <p>Nothing open</p>}
        </section>
      </div>
      <section className="widget-frame large" aria-label="Large widget">
        {current ? (
          <>
            <Cover url={current.coverUrl} title={current.title} />
            <div>
              <em>Currently Reading</em>
              <strong>{current.title}</strong>
              <span>{current.author}</span>
              <i style={{ width: `${current.progress}%` }} />
              <span>{current.progress}% read</span>
              <div className="widget-shelf">
                {snapshot?.shelf.map((book) => <Cover key={book.itemId} url={book.coverUrl} title={book.title} />)}
              </div>
            </div>
          </>
        ) : <p>Nothing open</p>}
      </section>
    </main>
  );
}
