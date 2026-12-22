import { randomBytes } from "node:crypto";
import { CATALOG, CURATED, UPCOMING, coverForIsbn } from "./catalog";
import { newId, nowIso, query, queryOne } from "./db";
import { hashPassword } from "./password";
import { fallbackPalette } from "./palette";
import { createRoomFromTemplate } from "./shelves";
import { refreshUnlocks } from "./milestones";

const DEMO_SEED = "stage2-v2";

type SeedBook = {
  key: string;
  status: string;
  rating: number | null;
  owned: boolean;
  loved: boolean;
  place: boolean;
  faceOut?: boolean;
  progress: number;
};

type ReaderSeed = {
  email: string;
  username: string;
  displayName: string;
  bio: string;
  templateId: string;
  roomName: string;
  windowView: string;
  art: string;
  plants: string;
  lamp: string;
  trinkets: string[];
  books: SeedBook[];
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
    roomName: "Owned & loved",
    windowView: "golden-hour",
    art: "botanical",
    plants: "monstera",
    lamp: "brass",
    trinkets: ["stack", "mug", "candle", "cat", "bookends", "globe"],
    books: [
      { key: "piranesi", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "klara", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "tomorrow", status: "finished", rating: 4, owned: true, loved: false, place: true, faceOut: true, progress: 100 },
      { key: "night-circus", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "educated", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "pride", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "moscow", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "hobbit", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "left-hand", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "dune", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "beloved", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "achilles", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "station-eleven", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "thursday", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "cerulean", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "gatsby", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "addie", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "good-omens", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "neverwhere", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "lincoln", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "circe", status: "reading", rating: 4, owned: true, loved: false, place: false, progress: 38 },
      { key: "sweetgrass", status: "reading", rating: null, owned: true, loved: false, place: false, progress: 74 },
      { key: "babel", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0 },
      { key: "hail-mary", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0 },
      { key: "name-wind", status: "want_to_read", rating: null, owned: true, loved: false, place: false, progress: 0 },
      { key: "mexican-gothic", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0 },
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
    windowView: "morning-garden",
    art: "literary",
    plants: "pothos",
    lamp: "ceramic",
    trinkets: ["stack", "mug", "hourglass", "vinyl"],
    books: [
      { key: "beloved", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "pachinko", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "achilles", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "normal-people", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "gatsby", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "cloud-cuckoo", status: "reading", rating: null, owned: true, loved: false, place: false, progress: 38 },
      { key: "handmaid", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0 },
      { key: "goldfinch", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0 },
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
    windowView: "rainy-twilight",
    art: "starry",
    plants: "dried",
    lamp: "fairy",
    trinkets: ["candle", "globe", "cat", "bookends"],
    books: [
      { key: "left-hand", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "dune", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "kindred", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "parable", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "station-eleven", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "hail-mary", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100 },
      { key: "sea-tranquility", status: "reading", rating: null, owned: true, loved: false, place: false, progress: 74 },
      { key: "1984", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0 },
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
    windowView: "city-dusk",
    art: "abstract",
    plants: "succulent",
    lamp: "ceramic",
    trinkets: ["mug", "stack", "vinyl", "candle"],
    books: [
      { key: "educated", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "sweetgrass", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100 },
      { key: "thursday", status: "finished", rating: 4, owned: true, loved: false, place: true, faceOut: true, progress: 100 },
      { key: "cerulean", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100 },
      { key: "atomic", status: "finished", rating: 3, owned: true, loved: false, place: true, progress: 100 },
      { key: "chemistry", status: "reading", rating: null, owned: true, loved: false, place: false, progress: 38 },
      { key: "sapiens", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0 },
      { key: "midnight-library", status: "want_to_read", rating: null, owned: true, loved: false, place: false, progress: 0 },
    ],
    follows: ["Richard Osman", "Robin Wall Kimmerer"],
    watches: ["Brothers and Sisters"],
  },
];

async function ensureCatalog(): Promise<Map<string, { workId: string; editionId: string; pages: number }>> {
  const map = new Map<string, { workId: string; editionId: string; pages: number }>();
  for (const book of CATALOG) {
    const existing = await queryOne<{ id: string; work_id: string }>("SELECT id, work_id FROM editions WHERE isbn13 = ?", [book.isbn13]);
    if (existing) {
      map.set(book.key, { workId: existing.work_id, editionId: existing.id, pages: book.pages });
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
    map.set(book.key, { workId, editionId, pages: book.pages });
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

async function ensureLists(catalog: Map<string, { workId: string; editionId: string; pages: number }>): Promise<void> {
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

async function writeBook(userId: string, entry: { workId: string; editionId: string; pages: number }, book: SeedBook): Promise<string> {
  const existing = await queryOne<{ id: string }>(
    "SELECT id FROM library_items WHERE user_id = ? AND work_id = ?",
    [userId, entry.workId],
  );
  const stamp = nowIso();
  const currentPage = book.progress > 0 ? Math.round((book.progress / 100) * entry.pages) : null;
  if (existing) {
    await query(
      `UPDATE library_items SET status = ?, rating = ?, progress = ?, current_page = ?, total_pages = ?, started_at = ?, owned = ?, loved = ?, finished_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        book.status,
        book.rating,
        book.progress,
        currentPage,
        entry.pages,
        book.status === "reading" || book.status === "finished" ? stamp : null,
        book.owned ? 1 : 0,
        book.loved ? 1 : 0,
        book.status === "finished" ? stamp : null,
        stamp,
        existing.id,
      ],
    );
    return existing.id;
  }
  const itemId = newId();
  await query(
    `INSERT INTO library_items (id, user_id, work_id, edition_id, status, rating, progress, current_page, total_pages, started_at, owned, loved, notes, custom_shelves, created_at, updated_at, finished_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '[]', ?, ?, ?)`,
    [
      itemId,
      userId,
      entry.workId,
      entry.editionId,
      book.status,
      book.rating,
      book.progress,
      currentPage,
      entry.pages,
      book.status === "reading" || book.status === "finished" ? stamp : null,
      book.owned ? 1 : 0,
      book.loved ? 1 : 0,
      stamp,
      stamp,
      book.status === "finished" ? stamp : null,
    ],
  );
  return itemId;
}

async function dressRoom(userId: string, reader: ReaderSeed): Promise<string> {
  const room = await queryOne<{ id: string }>(
    "SELECT id FROM rooms WHERE user_id = ? ORDER BY sort_order, created_at LIMIT 1",
    [userId],
  );
  const roomId = room?.id ?? (await createRoomFromTemplate(userId, reader.roomName, reader.templateId));
  await query(
    `UPDATE rooms SET name = ?, window_view = ?, art = ?, plants = ?, lamp = ?, trinkets = ? WHERE id = ?`,
    [reader.roomName, reader.windowView, reader.art, reader.plants, reader.lamp, JSON.stringify(reader.trinkets), roomId],
  );
  return roomId;
}

async function applyReaderShelf(userId: string, reader: ReaderSeed, catalog: Map<string, { workId: string; editionId: string; pages: number }>): Promise<void> {
  const roomId = await dressRoom(userId, reader);
  await query("DELETE FROM placements WHERE user_id = ?", [userId]);
  const cursor = { ledge: 0, row: 0 };
  for (const book of reader.books) {
    const entry = catalog.get(book.key);
    if (!entry) continue;
    const itemId = await writeBook(userId, entry, book);
    if (book.place && (book.owned || book.loved)) await placeOnRoom(userId, roomId, itemId, Boolean(book.faceOut), cursor);
  }
  await refreshUnlocks(userId);
}

export async function seedIfNeeded(): Promise<void> {
  const catalog = await ensureCatalog();
  const releases = await ensureReleases();
  await ensureLists(catalog);

  for (const reader of READERS) {
    const existing = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = ?", [reader.username]);
    if (existing) continue;
    const userId = newId();
    const passwordHash = await hashPassword(randomBytes(24).toString("hex"));
    await query(
      `INSERT INTO users (id, email, username, display_name, password_hash, bio, profile_public, notify_release_day, notify_weekly_digest, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 1, 1, ?)`,
      [userId, reader.email, reader.username, reader.displayName, passwordHash, reader.bio, nowIso()],
    );
    await createRoomFromTemplate(userId, reader.roomName, reader.templateId);
    await createRoomFromTemplate(userId, "Reading nook", reader.templateId === "evening-corner" ? "sunlit-loft" : "evening-corner");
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
  }

  const mark = await queryOne<{ value: string }>("SELECT value FROM meta WHERE key = ?", ["demo_seed"]);
  if (mark?.value === DEMO_SEED) return;
  for (const reader of READERS) {
    const user = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = ?", [reader.username]);
    if (!user) continue;
    await applyReaderShelf(user.id, reader, catalog);
  }
  await query(
    "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    ["demo_seed", DEMO_SEED],
  );
}
