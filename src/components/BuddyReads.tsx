"use client";

import { useEffect, useState } from "react";
import { api } from "./api";
import { SafetyMenu } from "./SafetyMenu";

type BuddyNote = {
  id: string;
  userId: string;
  username?: string;
  displayName: string;
  body: string | null;
  locked: boolean;
  hint: string | null;
  progressPercent: number;
  page: number | null;
  chapter: number | null;
  parentId: string | null;
  reactions: { userId: string; emoji: string }[];
};

type BuddyRead = {
  id: string;
  title: string;
  bookTitle: string;
  hostId: string;
  joined: boolean;
  myProgress: number;
  myPage: number | null;
  myChapter: number | null;
  members: {
    userId: string;
    username: string;
    displayName: string;
    progressPercent: number;
    currentPage: number | null;
    currentChapter: number | null;
    finished: boolean;
  }[];
  notes: BuddyNote[];
};

type Invite = {
  id: string;
  readId: string;
  title: string;
  bookTitle: string;
  inviterName: string;
};

const REACTIONS = ["☕", "✨", "📖"];

function progressLine(member: BuddyRead["members"][number]) {
  const bits = [`${member.progressPercent}%`];
  if (member.currentPage != null) bits.push(`p. ${member.currentPage}`);
  if (member.currentChapter != null) bits.push(`ch. ${member.currentChapter}`);
  if (member.finished) bits.push("finished");
  return bits.join(" · ");
}

export function BuddyReads({ workId }: { workId?: string }) {
  const [reads, setReads] = useState<BuddyRead[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [friends, setFriends] = useState<{ username: string; displayName: string }[]>([]);
  const [active, setActive] = useState<BuddyRead | null>(null);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [chapter, setChapter] = useState("");
  const [page, setPage] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function reload(openId?: string) {
    const data = await api<{ reads: BuddyRead[]; invites: Invite[] }>("/api/buddy");
    setReads(data.reads);
    setInvites(data.invites);
    const nextId = openId ?? active?.id;
    if (nextId) {
      const detail = await api<{ read: BuddyRead }>(`/api/buddy?id=${nextId}`);
      setActive(detail.read);
    }
  }

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("buddy");
    reload(wanted ?? undefined).catch(() => undefined);
    api<{ friends: { username: string; displayName: string }[] }>("/api/buddy?friends=1")
      .then((data) => setFriends(data.friends))
      .catch(() => undefined);
  }, []);

  async function start() {
    if (!workId) return;
    const data = await api<{ read: BuddyRead }>("/api/buddy", {
      method: "POST",
      body: JSON.stringify({ action: "start", workId, name }),
    });
    setActive(data.read);
    setName("");
    await reload(data.read.id);
  }

  const roots = active?.notes.filter((item) => !item.parentId) ?? [];

  return (
    <div className="buddy-panel">
      <h2 className="serif">Buddy reads</h2>
      <p className="muted">Read together, and keep notes sealed until each reader reaches that chapter or page.</p>
      {message && <p className="muted">{message}</p>}
      {invites.map((invite) => (
        <div key={invite.id} className="card buddy-invite">
          <strong className="serif">{invite.title}</strong>
          <div className="muted">{invite.inviterName} invited you to read {invite.bookTitle}.</div>
          <div className="chip-row">
            <button className="btn" onClick={async () => {
              const data = await api<{ read: BuddyRead }>("/api/buddy", { method: "POST", body: JSON.stringify({ action: "accept", inviteId: invite.id }) });
              setActive(data.read);
              await reload(data.read.id);
            }}>Accept</button>
            <button className="chip" onClick={async () => {
              await api("/api/buddy", { method: "POST", body: JSON.stringify({ action: "decline", inviteId: invite.id }) });
              await reload();
            }}>Decline</button>
          </div>
        </div>
      ))}
      {workId && (
        <div className="buddy-start">
          <input className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Name this buddy read or book club" />
          <button className="chip" onClick={() => start().catch((error: Error) => setMessage(error.message))}>Start a buddy read</button>
        </div>
      )}
      <div className="buddy-list">
        {reads.map((read) => (
          <button key={read.id} className="card buddy-card" onClick={async () => {
            const detail = await api<{ read: BuddyRead }>(`/api/buddy?id=${read.id}`);
            setActive(detail.read);
          }}>
            <strong className="serif">{read.title}</strong>
            <div className="muted">{read.bookTitle} · {read.members.length} readers</div>
          </button>
        ))}
      </div>
      {active && (
        <div className="card buddy-detail">
          <strong className="serif">{active.title}</strong>
          <div className="muted">{active.bookTitle}</div>
          <div className="buddy-members">
            {active.members.map((member) => (
              <div key={member.userId}>
                <div className="muted">{member.displayName} · {progressLine(member)}</div>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${member.progressPercent}%` }} /></div>
              </div>
            ))}
          </div>
          {friends.some((friend) => !active.members.some((member) => member.username === friend.username)) && (
            <div className="buddy-invite-row">
              <p className="muted">Invite someone you follow</p>
              <div className="chip-row">
                {friends.filter((friend) => !active.members.some((member) => member.username === friend.username)).map((friend) => (
                  <button key={friend.username} className="chip" onClick={async () => {
                    try {
                      await api("/api/buddy", { method: "POST", body: JSON.stringify({ action: "invite", readId: active.id, username: friend.username }) });
                      setMessage(`Invite sent to ${friend.displayName}.`);
                    } catch (error) {
                      setMessage(error instanceof Error ? error.message : "Could not send that invite.");
                    }
                  }}>{friend.displayName}</button>
                ))}
              </div>
            </div>
          )}
          <div className="buddy-notes">
            {roots.map((item) => (
              <NoteCard
                key={item.id}
                note={item}
                replies={active.notes.filter((reply) => reply.parentId === item.id)}
                onReply={() => setReplyTo(item.id)}
                onReact={async (emoji) => {
                  const data = await api<{ read: BuddyRead }>("/api/buddy", {
                    method: "POST",
                    body: JSON.stringify({ action: "react", noteId: item.id, emoji, readId: active.id }),
                  });
                  setActive(data.read);
                }}
                onMessage={setMessage}
                onBlocked={() => reload(active.id).catch(() => undefined)}
              />
            ))}
          </div>
          {active.joined && (
            <div className="buddy-compose">
              <textarea className="field" rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder={replyTo ? "Write a reply" : "Leave a note for this chapter or page"} />
              <div className="page-row">
                <label>
                  <span className="muted">Chapter</span>
                  <input className="field" inputMode="numeric" value={chapter} onChange={(event) => setChapter(event.target.value)} placeholder={active.myChapter ? String(active.myChapter) : "12"} />
                </label>
                <label>
                  <span className="muted">Page</span>
                  <input className="field" inputMode="numeric" value={page} onChange={(event) => setPage(event.target.value)} placeholder={active.myPage ? String(active.myPage) : "Page"} />
                </label>
              </div>
              <button className="btn" onClick={async () => {
                try {
                  const data = await api<{ read: BuddyRead }>("/api/buddy", {
                    method: "POST",
                    body: JSON.stringify({
                      action: "note",
                      readId: active.id,
                      body: note,
                      chapter: chapter ? Number(chapter) : active.myChapter,
                      page: page ? Number(page) : active.myPage,
                      progressPercent: active.myProgress,
                      parentId: replyTo,
                    }),
                  });
                  setActive(data.read);
                  setNote("");
                  setReplyTo(null);
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : "Could not save that note.");
                }
              }}>{replyTo ? "Post reply" : "Seal note"}</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NoteCard({
  note,
  replies,
  onReply,
  onReact,
  onMessage,
  onBlocked,
}: {
  note: BuddyNote;
  replies: BuddyNote[];
  onReply: () => void;
  onReact: (emoji: string) => Promise<void>;
  onMessage: (message: string) => void;
  onBlocked: () => void;
}) {
  return (
    <div className={`card buddy-note ${note.locked ? "sealed" : ""}`}>
      <div className="reader-head">
        <div>
          <div className="muted">{note.displayName}{note.chapter ? ` · chapter ${note.chapter}` : note.page ? ` · p. ${note.page}` : ""}</div>
          {note.locked ? <div className="sealed-note">{note.hint}</div> : <div>{note.body}</div>}
        </div>
        {note.username && (
          <SafetyMenu username={note.username} userId={note.userId} targetType="buddy_note" targetId={note.id} onMessage={onMessage} onBlocked={onBlocked} />
        )}
      </div>
      {!note.locked && (
        <div className="chip-row">
          {REACTIONS.map((emoji) => (
            <button key={emoji} className="chip" onClick={() => onReact(emoji).catch(() => undefined)}>
              {emoji} {note.reactions.filter((reaction) => reaction.emoji === emoji).length || ""}
            </button>
          ))}
          <button className="chip" onClick={onReply}>Reply</button>
        </div>
      )}
      {replies.map((reply) => (
        <div key={reply.id} className={`buddy-reply ${reply.locked ? "sealed" : ""}`}>
          <div className="muted">{reply.displayName}</div>
          {reply.locked ? <div className="sealed-note">{reply.hint}</div> : <div>{reply.body}</div>}
        </div>
      ))}
    </div>
  );
}
