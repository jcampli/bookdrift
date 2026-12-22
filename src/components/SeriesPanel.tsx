"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import type { BookView } from "@/lib/library";

type SeriesGroup = {
  name: string;
  total: number;
  owned: number;
  finished: number;
  missing: number[];
  books: BookView[];
};

type Alert = { id: string; title: string; series: string; releaseDate: string; authors: string[] };

export function SeriesPanel({ onClose, onOpenBook }: { onClose?: () => void; onOpenBook?: (book: BookView) => void }) {
  const [series, setSeries] = useState<SeriesGroup[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    api<{ series: SeriesGroup[]; alerts: Alert[] }>("/api/series").then((data) => {
      setSeries(data.series);
      setAlerts(data.alerts);
    }).catch(() => undefined);
  }, []);

  return (
    <div>
      {onClose && <div className="sheet-head"><h2 className="serif">Series Progress</h2><button className="chip" onClick={onClose}>Close</button></div>}
      {!onClose && <h1 className="serif" style={{ fontWeight: 500 }}>Series Progress</h1>}
      {alerts.length > 0 && (
        <div className="card" style={{ padding: 12, marginBottom: 12 }}>
          <strong>Upcoming sequels & author releases</strong>
          {alerts.map((alert) => (
            <div key={alert.id} style={{ marginTop: 8 }}>
              <div className="serif">{alert.title}</div>
              <div className="muted">{alert.authors.join(", ")}{alert.series ? ` · ${alert.series}` : ""} · {alert.releaseDate}</div>
            </div>
          ))}
        </div>
      )}
      {series.map((group) => (
        <div key={group.name} className="card" style={{ padding: 12, marginBottom: 10 }}>
          <strong className="serif">{group.name}</strong>
          <div className="badge" style={{ marginLeft: 8 }}>{group.owned} of {group.total} owned</div>
          {group.missing.length > 0 && <p className="muted">Missing {group.missing.map((n) => `#${n}`).join(", ")}</p>}
          <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
            {group.books.map((book) => (
              <button key={book.itemId} className="chip" style={{ textAlign: "left" }} onClick={() => onOpenBook?.(book)}>
                #{book.seriesNumber ?? "?"} {book.title}{book.status === "finished" ? " · finished" : ""}
              </button>
            ))}
          </div>
        </div>
      ))}
      {!series.length && <p className="muted">Add a series name on a book to track the set.</p>}
    </div>
  );
}
