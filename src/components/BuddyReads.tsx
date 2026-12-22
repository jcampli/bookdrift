"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { SafetyMenu } from "./SafetyMenu";

type BuddyNote = {
  id: string;
  userId: string;
  username?: string;
  displayName: string;
  body: string;
  progressPercent: number;
  page: number | null;
  spoiler: boolean;
};

type BuddyRead = {
  id: string;
  title: string;
  joined: boolean;
  myProgress: number;
  members: { userId: string; displayName: string; progressPercent: number }[];
  notes: BuddyNote[];
};

export function BuddyReads({ workId }: { workId?: string }) {
  const [reads, setReads] = useState<BuddyRead[]>([]);
  const [open, setOpen] = useState<{ id: string; title: string }[]>([]);
  const [active, setActive] = useState<BuddyRead | null>(null);
  const [note, setNote] = useState("");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState("");

  async function reload() {
    const data = await api<{ reads: BuddyRead[]; open: { id: string; title: string }[] }>("/api/buddy");
    setReads(data.reads);
    setOpen(data.open);
    if (active) {
      const detail = await api<{ read: BuddyRead }>(`/api/buddy?id=${active.id}`);
      setActive(detail.read);
    }
  }

  useEffect(() => {
    reload().catch(() => undefined);
  }, []);

  async function start() {
    if (!workId) return;
    const data = await api<{ read: BuddyRead }>("/api/buddy", { method: "POST", body: JSON.stringify({ action: "start", workId }) });
    setActive(data.read);
    await reload();
  }

  return (
    <div>
      <h2 className="serif">Buddy Reads</h2>
      {message && <p className="muted">{message}</p>}
      {workId && <button className="chip" onClick={start}>Start a buddy read</button>}
      <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
        {reads.map((read) => (
          <button key={read.id} className="card" style={{ textAlign: "left", padding: 10 }} onClick={async () => {
            const detail = await api<{ read: BuddyRead }>(`/api/buddy?id=${read.id}`);
            setActive(detail.read);
          }}>
            <strong className="serif">{read.title}</strong>
            <div className="muted">{read.members.length} readers</div>
          </button>
        ))}
        {open.filter((item) => !reads.some((read) => read.id === item.id)).map((item) => (
          <button key={item.id} className="chip" onClick={async () => {
            const data = await api<{ read: BuddyRead }>("/api/buddy", { method: "POST", body: JSON.stringify({ action: "join", readId: item.id }) });
            setActive(data.read);
            await reload();
          }}>Join {item.title}</button>
        ))}
      </div>
      {active && (
        <div className="card" style={{ padding: 12, marginTop: 12 }}>
          <strong className="serif">{active.title}</strong>
          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            {active.members.map((member) => (
              <div key={member.userId}>
                <div className="muted">{member.displayName} · {member.progressPercent}%</div>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${member.progressPercent}%` }} /></div>
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
            {active.notes.map((item) => {
              const hidden = item.spoiler && !revealed[item.id];
              return (
                <div key={item.id} className="card" style={{ textAlign: "left", padding: 10 }}>
                  <div className="reader-head">
                    <button className="note-open" onClick={() => hidden && setRevealed((current) => ({ ...current, [item.id]: true }))}>
                      <div className="muted">{item.displayName} · {item.progressPercent}%{item.page ? ` · p. ${item.page}` : ""}</div>
                      <div className={hidden ? "spoiler-note" : ""}>{hidden ? "Spoiler ahead of your place" : item.body}</div>
                      {hidden && <div className="muted">Reveal spoiler</div>}
                    </button>
                    {item.username && (
                      <SafetyMenu
                        username={item.username}
                        userId={item.userId}
                        targetType="buddy_note"
                        targetId={item.id}
                        onMessage={setMessage}
                        onBlocked={() => reload().catch(() => undefined)}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {active.joined && (
            <>
              <textarea className="field" style={{ marginTop: 8 }} rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Check in without spoilers past your page" />
              <button className="btn" style={{ marginTop: 8 }} onClick={async () => {
                const data = await api<{ read: BuddyRead }>("/api/buddy", { method: "POST", body: JSON.stringify({ action: "note", readId: active.id, body: note, progressPercent: active.myProgress }) });
                setActive(data.read);
                setNote("");
              }}>Post check-in</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
