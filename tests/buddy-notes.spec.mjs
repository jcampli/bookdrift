import assert from "node:assert/strict";

const base = process.env.BASE || "http://127.0.0.1:3271";

function account(label) {
  const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const username = `b${stamp}`.slice(0, 20);
  return {
    email: `${username}@example.com`,
    username,
    displayName: label,
    password: "password1",
  };
}

async function call(path, { method = "GET", body, cookie } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: base,
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  const setCookie = response.headers.get("set-cookie") ?? "";
  return { status: response.status, data, cookie: setCookie.split(";")[0] || cookie };
}

async function signUp(user) {
  const result = await call("/api/auth/signup", {
    method: "POST",
    body: { ...user, acceptedTerms: true },
  });
  assert.equal(result.status, 200, result.data.error || "signup failed");
  return result.cookie;
}

async function addBook(cookie) {
  const search = await call("/api/search?q=Circe", { cookie });
  const hit = search.data.hits?.[0];
  assert.ok(hit, "search returned a book");
  const added = await call("/api/library", {
    method: "POST",
    cookie,
    body: { hit, status: "reading" },
  });
  assert.equal(added.status, 200, added.data.error || "add book failed");
  return added.data.book;
}

const host = account("Host");
const guest = account("Guest");
const hostCookie = await signUp(host);
const guestCookie = await signUp(guest);

const follow = await call("/api/social", {
  method: "POST",
  cookie: hostCookie,
  body: { action: "follow", username: guest.username },
});
assert.equal(follow.status, 200, follow.data.error || "follow failed");

const stranger = account("Stranger");
const strangerCookie = await signUp(stranger);

const hostBook = await addBook(hostCookie);
const guestBook = await addBook(guestCookie);
await call(`/api/library/${hostBook.itemId}`, {
  method: "PATCH",
  cookie: hostCookie,
  body: { currentChapter: 12, currentPage: 200, status: "reading" },
});
await call(`/api/library/${guestBook.itemId}`, {
  method: "PATCH",
  cookie: guestCookie,
  body: { currentChapter: 3, currentPage: 40, status: "reading" },
});

const started = await call("/api/buddy", {
  method: "POST",
  cookie: hostCookie,
  body: { action: "start", workId: hostBook.workId, name: "Thursday Circe" },
});
assert.equal(started.status, 200, started.data.error || "start failed");
assert.equal(started.data.read.title, "Thursday Circe");

const notFollowed = await call("/api/buddy", {
  method: "POST",
  cookie: hostCookie,
  body: { action: "invite", readId: started.data.read.id, username: stranger.username },
});
assert.equal(notFollowed.status, 403);

const invited = await call("/api/buddy", {
  method: "POST",
  cookie: hostCookie,
  body: { action: "invite", readId: started.data.read.id, username: guest.username },
});
assert.equal(invited.status, 200, invited.data.error || "invite failed");

const guestInbox = await call("/api/buddy", { cookie: guestCookie });
assert.equal(guestInbox.data.invites.length, 1);
const notices = await call("/api/notifications", { cookie: guestCookie });
assert.ok(notices.data.notifications.some((item) => item.kind === "buddy_invite"));

const blockedDetail = await call(`/api/buddy?id=${started.data.read.id}`, { cookie: guestCookie });
assert.equal(blockedDetail.status, 403);

const declinedInvite = guestInbox.data.invites[0].id;
const accepted = await call("/api/buddy", {
  method: "POST",
  cookie: guestCookie,
  body: { action: "accept", inviteId: declinedInvite },
});
assert.equal(accepted.status, 200, accepted.data.error || "accept failed");
assert.equal(accepted.data.read.members.length, 2);

const note = await call("/api/buddy", {
  method: "POST",
  cookie: hostCookie,
  body: {
    action: "note",
    readId: started.data.read.id,
    body: "The last conversation changes the opening.",
    chapter: 12,
    page: 200,
  },
});
assert.equal(note.status, 200, note.data.error || "note failed");
const hostNote = note.data.read.notes.find((item) => item.body);
assert.equal(hostNote.body, "The last conversation changes the opening.");

const lockedView = await call(`/api/buddy?id=${started.data.read.id}`, { cookie: guestCookie });
assert.equal(lockedView.status, 200);
const lockedNote = lockedView.data.read.notes[0];
assert.equal(lockedNote.locked, true);
assert.equal(lockedNote.body, null);
assert.equal(lockedNote.hint, "A note is waiting at chapter 12");
assert.equal(JSON.stringify(lockedView.data).includes("The last conversation changes the opening."), false);

const reactLocked = await call("/api/buddy", {
  method: "POST",
  cookie: guestCookie,
  body: { action: "react", noteId: lockedNote.id, emoji: "☕", readId: started.data.read.id },
});
assert.equal(reactLocked.status, 403);

await call(`/api/library/${guestBook.itemId}`, {
  method: "PATCH",
  cookie: guestCookie,
  body: { currentChapter: 12, currentPage: 200 },
});
const unlockedView = await call(`/api/buddy?id=${started.data.read.id}`, { cookie: guestCookie });
const unlockedNote = unlockedView.data.read.notes[0];
assert.equal(unlockedNote.locked, false);
assert.equal(unlockedNote.body, "The last conversation changes the opening.");

const finished = await call(`/api/library/${hostBook.itemId}`, {
  method: "PATCH",
  cookie: hostCookie,
  body: { status: "finished" },
});
assert.equal(finished.status, 200, finished.data.error || "finish failed");
const guestNotices = await call("/api/notifications", { cookie: guestCookie });
assert.ok(guestNotices.data.notifications.some((item) => item.kind === "buddy_finish"));

const other = account("Other");
const otherCookie = await signUp(other);
await call("/api/social", { method: "POST", cookie: hostCookie, body: { action: "follow", username: other.username } });
await call("/api/buddy", {
  method: "POST",
  cookie: hostCookie,
  body: { action: "invite", readId: started.data.read.id, username: other.username },
});
const otherInbox = await call("/api/buddy", { cookie: otherCookie });
const declined = await call("/api/buddy", {
  method: "POST",
  cookie: otherCookie,
  body: { action: "decline", inviteId: otherInbox.data.invites[0].id },
});
assert.equal(declined.status, 200);
const afterDecline = await call(`/api/buddy?id=${started.data.read.id}`, { cookie: otherCookie });
assert.equal(afterDecline.status, 403);

console.log("buddy invite and note lock passed");
