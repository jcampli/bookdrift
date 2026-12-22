import { CATALOG, CURATED, UPCOMING, coverForIsbn } from "./catalog";
import { newId, nowIso, query, queryOne } from "./db";
import { hashPassword } from "./password";
import { fallbackPalette } from "./palette";
import { createRoomFromTemplate } from "./shelves";
import { refreshUnlocks } from "./milestones";

const DEMO_PASSWORD = "read-with-bookdrift";

type ReaderSeed = {
  email: string;
  username: string;
  displayName: string;
  bio: string;
  templateId: string;
  roomName: string;
  books: { key: string; status: string; rating: number | null; place: boolean; faceOut?: boolean }[];
  follows: string[];
  watches: string[];
};

const READERS: ReaderSeed[] = [
  {
    email: "demo@bookdrift.local",
    username: "demo",
    displayName: "Demo Reader",
    bio: "A sample shelf for trying Bookdrift. Rearrange anything.",
    templateId: "sunlit-loft",
    roomName: "Favorites",
    books: [
      { key: "piranesi", status: "finished", rating: 5, place: true, faceOut: true },
      { key: "klara", status: "finished", rating: 5, place: true, faceOut: true },
      { key: "circe", status: "reading", rating: 4, place: true },
      { key: "tomorrow", status: "finished", rating: 4, place: true },
      { key: "hail-mary", status: "want_to_read", rating: null, place: true },
      { key: "night-circus", status: "finished", rating: 5, place: true },
      { key: "sweetgrass", status: "reading", rating: null, place: false },
      { key: "babel", status: "want_to_read", rating: null, place: false },
    ],
    follows: ["Susanna Clarke", "Kazuo Ishiguro"],
    watches: ["Miss Lambert Steps Aboard Danger", "Modern Classic"],
  },
  {
    email: "elena@bookdrift.local",
    username: "elena-vasquez",
    displayName: "Elena Vasquez",
    bio: "Literary fiction, myth, and one chair by the window.",
    templateId: "birch-alcove",
    roomName: "Window shelf",
    books: [
      { key: "beloved", status: "finished", rating: 5, place: true, faceOut: true },
      { key: "pachinko", status: "finished", rating: 5, place: true, faceOut: true },
      { key: "achilles", status: "finished", rating: 5, place: true },
      { key: "normal-people", status: "finished", rating: 4, place: true },
      { key: "cloud-cuckoo", status: "reading", rating: null, place: true },
      { key: "gatsby", status: "finished", rating: 4, place: true },
      { key: "handmaid", status: "want_to_read", rating: null, place: true },
    ],
    follows: ["Madeline Miller", "Min Jin Lee"],
    watches: ["In One Brief Moment All Eternity"],
  },
  {
    email: "jonah@bookdrift.local",
    username: "jonah-reed",
    displayName: "Jonah Reed",
    bio: "Science fiction after dark, spines out.",
    templateId: "evening-corner",
    roomName: "Night shelf",
    books: [
      { key: "left-hand", status: "finished", rating: 5, place: true, faceOut: true },
      { key: "dune", status: "finished", rating: 5, place: true },
      { key: "kindred", status: "finished", rating: 5, place: true },
      { key: "parable", status: "finished", rating: 4, place: true },
      { key: "station-eleven", status: "finished", rating: 5, place: true, faceOut: true },
      { key: "sea-tranquility", status: "reading", rating: null, place: true },
      { key: "hail-mary", status: "finished", rating: 4, place: true },
      { key: "1984", status: "want_to_read", rating: null, place: false },
    ],
    follows: ["Octavia E. Butler", "Emily St. John Mandel"],
    watches: ["The Moth Reborn"],
  },
  {
    email: "priya@bookdrift.local",
    username: "priya-shah",
    displayName: "Priya Shah",
    bio: "Essays, cozy mysteries, and a fern that keeps winning.",
    templateId: "minimal-studio",
    roomName: "Studio wall",
    books: [
      { key: "educated", status: "finished", rating: 5, place: true, faceOut: true },
      { key: "sweetgrass", status: "finished", rating: 5, place: true },
      { key: "thursday", status: "finished", rating: 4, place: true, faceOut: true },
      { key: "cerulean", status: "finished", rating: 5, place: true },
      { key: "chemistry", status: "reading", rating: null, place: true },
      { key: "atomic", status: "finished", rating: 3, place: true },
      { key: "sapiens", status: "want_to_read", rating: null, place: false },
    ],
    follows: ["Richard Osman", "Robin Wall Kimmerer"],
    watches: ["Brothers and Sisters"],
  },
];

async function ensureCatalog(): Promise<Map<string, { workId: string; editionId: string }>> {
  const map = new Map<string, { workId: string; editionId: string }>();
  for (const book of CATALOG) {
    const existing = await queryOne<{ id: string; work_id: string }>("SELECT id, work_id FROM editions WHERE isbn13 = ?", [book.isbn13]);
    if (existing) {
      map.set(book.key, { workId: existing.work_id, editionId: existing.id });
      continue;
    }
    const workId = newId();
    const editionId = newId();
    await query(
      `INSERT INTO works (id, title, subtitle, authors, subjects, description, first_publish_year, ol_key, created_at)
       VALUES (?, ?, '', ?, ?, ?, ?, NULL, ?)`,
      [workId, book.title, JSON.stringify(book.authors), JSON.stringify(book.subjects), book.description, book.year, nowIso()],
    );
    await query(
      `INSERT INTO editions (id, work_id, isbn13, isbn10, publisher, published_date, page_count, cover_url, format, language, palette)
       VALUES (?, ?, ?, NULL, ?, ?, ?, ?, 'Paperback', 'en', ?)`,
      [
        editionId,
        workId,
        book.isbn13,
        book.publisher,
        String(book.year),
        book.pages,
        coverForIsbn(book.isbn13),
        JSON.stringify(fallbackPalette(`${book.title}|${book.authors.join(",")}`)),
      ],
    );
    map.set(book.key, { workId, editionId });
  }
  return map;
}

async function ensureReleases(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (const release of UPCOMING) {
    const existing = await queryOne<{ id: string }>("SELECT id FROM releases WHERE title = ?", [release.title]);
    if (existing) {
      map.set(release.title, existing.id);
      continue;
    }
    const id = newId();
    await query(
      `INSERT INTO releases (id, title, authors, series, release_date, cover_url, source, work_id, isbn13, created_at)
       VALUES (?, ?, ?, ?, ?, '', 'seed', NULL, NULL, ?)`,
      [id, release.title, JSON.stringify(release.authors), release.series, release.date, nowIso()],
    );
    map.set(release.title, id);
  }
  return map;
}

async function ensureLists(catalog: Map<string, { workId: string; editionId: string }>): Promise<void> {
  for (const [index, list] of CURATED.entries()) {
    const existing = await queryOne<{ id: string }>("SELECT id FROM curated_lists WHERE slug = ?", [list.slug]);
    const listId = existing?.id ?? newId();
    if (!existing) {
      await query(
        "INSERT INTO curated_lists (id, slug, title, vibe, description, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
        [listId, list.slug, list.title, list.vibe, list.description, index],
      );
    }
    for (const [itemIndex, key] of list.keys.entries()) {
      const entry = catalog.get(key);
      if (!entry) continue;
      await query(
        `INSERT INTO curated_list_items (list_id, work_id, sort_order) VALUES (?, ?, ?)
         ON CONFLICT(list_id, work_id) DO NOTHING`,
        [listId, entry.workId, itemIndex],
      );
    }
  }
}

async function placeOnRoom(userId: string, roomId: string, itemId: string, faceOut: boolean, slotCursor: { ledge: number; row: number }): Promise<void> {
  const shelves = await query<{ id: string; kind: string; slot_count: number }>(
    "SELECT id, kind, slot_count FROM shelves WHERE room_id = ? ORDER BY sort_order",
    [roomId],
  );
  const ledge = shelves.find((shelf) => shelf.kind === "ledge");
  const rows = shelves.filter((shelf) => shelf.kind === "row");
  if (faceOut && ledge && slotCursor.ledge < ledge.slot_count) {
    await query(
      "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out) VALUES (?, ?, ?, ?, ?, 1)",
      [newId(), userId, itemId, ledge.id, slotCursor.ledge],
    );
    slotCursor.ledge += 1;
    return;
  }
  const row = rows[Math.floor(slotCursor.row / 8)] ?? rows[0];
  if (!row) return;
  const slot = slotCursor.row % row.slot_count;
  await query(
    "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out) VALUES (?, ?, ?, ?, ?, 0)",
    [newId(), userId, itemId, row.id, slot],
  );
  slotCursor.row += 1;
}

export async function seedIfNeeded(): Promise<void> {
  const catalog = await ensureCatalog();
  const releases = await ensureReleases();
  await ensureLists(catalog);

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  for (const reader of READERS) {
    const existing = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = ?", [reader.username]);
    if (existing) continue;
    const userId = newId();
    await query(
      `INSERT INTO users (id, email, username, display_name, password_hash, bio, profile_public, notify_release_day, notify_weekly_digest, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 1, 1, ?)`,
      [userId, reader.email, reader.username, reader.displayName, passwordHash, reader.bio, nowIso()],
    );
    const roomId = await createRoomFromTemplate(userId, reader.roomName, reader.templateId);
    await createRoomFromTemplate(userId, "Current reads", reader.templateId === "evening-corner" ? "sunlit-loft" : "evening-corner");
    const cursor = { ledge: 0, row: 0 };
    for (const book of reader.books) {
      const entry = catalog.get(book.key);
      if (!entry) continue;
      const itemId = newId();
      const stamp = nowIso();
      await query(
        `INSERT INTO library_items (id, user_id, work_id, edition_id, status, rating, progress, notes, custom_shelves, created_at, updated_at, finished_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, '', '[]', ?, ?, ?)`,
        [
          itemId,
          userId,
          entry.workId,
          entry.editionId,
          book.status,
          book.rating,
          book.status === "finished" ? 100 : book.status === "reading" ? 42 : 0,
          stamp,
          stamp,
          book.status === "finished" ? stamp : null,
        ],
      );
      if (book.place) await placeOnRoom(userId, roomId, itemId, Boolean(book.faceOut), cursor);
    }
    for (const name of reader.follows) {
      await query(
        "INSERT INTO follows (id, user_id, kind, name, external_id, created_at) VALUES (?, ?, 'author', ?, '', ?)",
        [newId(), userId, name, nowIso()],
      );
    }
    for (const title of reader.watches) {
      const releaseId = releases.get(title);
      if (!releaseId) continue;
      await query("INSERT INTO watches (id, user_id, release_id, created_at) VALUES (?, ?, ?, ?)", [
        newId(),
        userId,
        releaseId,
        nowIso(),
      ]);
    }
    await refreshUnlocks(userId);
  }
}

export { DEMO_PASSWORD };
