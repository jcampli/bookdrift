import { randomBytes } from "node:crypto";
import { CATALOG, CURATED, UPCOMING, coverForIsbn } from "./catalog";
import { newId, nowIso, query, queryOne } from "./db";
import { hashPassword } from "./password";
import { fallbackPalette } from "./palette";
import { createRoomFromTemplate } from "./shelves";
import { refreshUnlocks } from "./milestones";

const DEMO_SEED = "realistic-v7";

type SeedBook = {
  key: string;
  status: string;
  rating: number | null;
  owned: boolean;
  loved: boolean;
  place: boolean;
  faceOut?: boolean;
  displayMode?: "spine" | "face" | "edges";
  editionTag?: string;
  progress: number;
  sprayedEdge?: string;
  pageTabs?: string;
  favoriteSeal?: boolean;
  tropes?: string[];
  quote?: string;
  quotePage?: number;
  seriesName?: string;
  seriesNumber?: number;
  seriesTotal?: number;
};

type ReaderSeed = {
  email: string;
  username: string;
  displayName: string;
  bio: string;
  templateId: string;
  roomName: string;
  wall: string;
  shelfStyle: string;
  lighting: string;
  rug: string;
  windowView: string;
  art: string;
  plants: string;
  lamp: string;
  trinkets: string[];
  gallery?: { id: string; art: string }[];
  fairyLights?: boolean;
  decorLayout?: Record<string, { x: number; y: number; surface: string }>;
  yearlyGoal: number;
  streak: number;
  books: SeedBook[];
  follows: string[];
  watches: string[];
};

const READERS: ReaderSeed[] = [
  {
    email: "demo@bookdrift.local",
    username: "demo",
    displayName: "Demo Reader",
    bio: "A walnut shelf for trying Bookdrift. Rearrange anything.",
    templateId: "sunlit-loft",
    roomName: "Walnut Reading Loft",
    wall: "plaster",
    shelfStyle: "walnut",
    lighting: "day",
    rug: "wool",
    windowView: "rainy-city",
    art: "botanical",
    plants: "monstera",
    lamp: "brass",
    trinkets: ["stack", "mug", "candle", "bookends", "hourglass", "cat", "dog", "corgi", "sleeping-dog", "shelf-fern", "ereader-stand"],
    gallery: [
      { id: "art", art: "botanical" },
      { id: "frame-2", art: "library" },
      { id: "frame-3", art: "moon" },
      { id: "frame-4", art: "starry" },
    ],
    fairyLights: true,
    decorLayout: {
      art: { x: -78, y: 42, surface: "wall" },
      "frame-2": { x: 318, y: 36, surface: "wall" },
      "frame-3": { x: -80, y: 176, surface: "wall" },
      "frame-4": { x: 402, y: 176, surface: "wall" },
      stack: { x: 168, y: 414, surface: "row1" },
      "shelf-fern": { x: 168, y: 384, surface: "stack" },
      window: { x: 122, y: 18, surface: "wall" },
      candle: { x: 214, y: 414, surface: "row1" },
      "ereader-stand": { x: 292, y: 298, surface: "row0" },
      plant: { x: -42, y: 708, surface: "floor" },
      lamp: { x: 430, y: 728, surface: "floor" },
      dog: { x: -18, y: 772, surface: "floor" },
      corgi: { x: 408, y: 752, surface: "floor" },
      "sleeping-dog": { x: 188, y: 748, surface: "floor" },
      rug: { x: 195, y: 700, surface: "floor" },
    },
    yearlyGoal: 30,
    streak: 4,
    books: [
      { key: "piranesi", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100, sprayedEdge: "gold", pageTabs: "pastel", favoriteSeal: true, tropes: ["Atmospheric", "Plot Twist"], quote: "The beauty of the House is immeasurable; its kindness infinite.", quotePage: 14 },
      { key: "klara", status: "finished", rating: 4.5, owned: true, loved: true, place: true, faceOut: true, progress: 100, sprayedEdge: "marble", tropes: ["Atmospheric", "Speculative"] },
      { key: "tomorrow", status: "finished", rating: 4, owned: true, loved: false, place: true, faceOut: true, progress: 100, sprayedEdge: "emerald", pageTabs: "earth", tropes: ["Found Family"] },
      { key: "night-circus", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100, sprayedEdge: "galaxy", favoriteSeal: true, tropes: ["Atmospheric", "Slow Burn"] },
      { key: "educated", status: "finished", rating: 4.5, owned: true, loved: true, place: true, displayMode: "edges", editionTag: "special_edition", progress: 100, sprayedEdge: "gold", tropes: ["Tearjerker"] },
      { key: "pride", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100, pageTabs: "pastel", tropes: ["Enemies to Lovers", "Slow Burn"] },
      { key: "moscow", status: "finished", rating: 5, owned: true, loved: true, place: true, displayMode: "edges", editionTag: "fairyloot", progress: 100, sprayedEdge: "crimson-ombre", favoriteSeal: true, tropes: ["Atmospheric"] },
      { key: "hobbit", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100, tropes: ["Found Family", "Fast-Paced"], seriesName: "Middle-earth", seriesNumber: 1, seriesTotal: 4 },
      { key: "left-hand", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100, sprayedEdge: "galaxy", tropes: ["Speculative"], seriesName: "Hainish Cycle", seriesNumber: 1, seriesTotal: 6 },
      { key: "dune", status: "finished", rating: 4.5, owned: true, loved: true, place: true, displayMode: "edges", editionTag: "signed", progress: 100, sprayedEdge: "starry", tropes: ["Speculative", "Plot Twist"], seriesName: "Dune", seriesNumber: 1, seriesTotal: 6 },
      { key: "beloved", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100, sprayedEdge: "crimson", tropes: ["Atmospheric", "Tearjerker"] },
      { key: "achilles", status: "finished", rating: 4.5, owned: true, loved: false, place: true, progress: 100, pageTabs: "berry", tropes: ["Tearjerker", "Slow Burn"] },
      { key: "station-eleven", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100, tropes: ["Atmospheric", "Speculative"] },
      { key: "cerulean", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100, tropes: ["Cozy", "Found Family"] },
      { key: "good-omens", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100, tropes: ["Fast-Paced"] },
      { key: "circe", status: "reading", rating: 4.5, owned: true, loved: false, place: false, progress: 38, tropes: ["Atmospheric", "Slow Burn"], quote: "I thought once that gods are the opposite of death, but I see now they are more dead than anything, for they are unchanging.", quotePage: 121 },
      { key: "sweetgrass", status: "reading", rating: null, owned: true, loved: false, place: false, progress: 74, tropes: ["Cozy"] },
      { key: "babel", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0, tropes: ["Dark Academia"] },
      { key: "hail-mary", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0, tropes: ["Fast-Paced", "Speculative"] },
      { key: "name-wind", status: "want_to_read", rating: null, owned: true, loved: false, place: false, progress: 0, tropes: ["Atmospheric"], seriesName: "The Kingkiller Chronicle", seriesNumber: 1, seriesTotal: 3 },
    ],
    follows: ["Susanna Clarke", "Kazuo Ishiguro"],
    watches: ["Miss Lambert Steps Aboard Danger", "Modern Classic"],
  },
  {
    email: "elena@bookdrift.local",
    username: "elena-vasquez",
    displayName: "Elena Vasquez",
    bio: "Walnut shelves, rainy windows, and annotated cloth spines.",
    templateId: "evening-corner",
    roomName: "Dark Academia Study",
    wall: "ink",
    shelfStyle: "walnut",
    lighting: "night",
    rug: "wool",
    windowView: "rainy-twilight",
    art: "starry",
    plants: "dried",
    lamp: "brass",
    trinkets: ["candle", "bookends", "stack", "mug", "hourglass"],
    yearlyGoal: 24,
    streak: 6,
    books: [
      { key: "beloved", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100, sprayedEdge: "crimson", favoriteSeal: true, tropes: ["Atmospheric", "Tearjerker"], quote: "Freeing yourself was one thing, claiming ownership of that freed self was another.", quotePage: 95 },
      { key: "pachinko", status: "finished", rating: 4.5, owned: true, loved: true, place: true, faceOut: true, progress: 100, sprayedEdge: "gold", pageTabs: "earth", tropes: ["Tearjerker"] },
      { key: "achilles", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100, sprayedEdge: "gold", favoriteSeal: true, tropes: ["Slow Burn", "Tearjerker"] },
      { key: "normal-people", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100, pageTabs: "berry", tropes: ["Slow Burn"] },
      { key: "gatsby", status: "finished", rating: 4.5, owned: true, loved: false, place: true, progress: 100, sprayedEdge: "emerald", tropes: ["Atmospheric", "Dark Academia"] },
      { key: "babel", status: "finished", rating: 4.5, owned: true, loved: true, place: true, progress: 100, sprayedEdge: "marble", pageTabs: "autumn", tropes: ["Dark Academia", "Plot Twist"] },
      { key: "mexican-gothic", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100, tropes: ["Atmospheric", "Dark Academia"] },
      { key: "cloud-cuckoo", status: "reading", rating: 4, owned: true, loved: false, place: false, progress: 42, tropes: ["Atmospheric"] },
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
    bio: "Honey oak, trailing plants, and golden-hour pages.",
    templateId: "sunlit-loft",
    roomName: "Sunlit Botanical Loft",
    wall: "sage",
    shelfStyle: "oak",
    lighting: "golden",
    rug: "wool",
    windowView: "golden-hour",
    art: "botanical",
    plants: "monstera",
    lamp: "brass",
    trinkets: ["mug", "candle", "bookends", "stack", "hourglass", "cat"],
    yearlyGoal: 20,
    streak: 3,
    books: [
      { key: "sweetgrass", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100, sprayedEdge: "botanical", favoriteSeal: true, pageTabs: "earth", tropes: ["Cozy"], quote: "All flourishing is mutual.", quotePage: 20 },
      { key: "cerulean", status: "finished", rating: 4.5, owned: true, loved: true, place: true, faceOut: true, progress: 100, sprayedEdge: "emerald", tropes: ["Cozy", "Found Family"] },
      { key: "kindred", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100, sprayedEdge: "crimson", tropes: ["Speculative", "Plot Twist"] },
      { key: "parable", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100, tropes: ["Speculative"] },
      { key: "pachinko", status: "finished", rating: 4.5, owned: true, loved: true, place: true, faceOut: true, progress: 100, pageTabs: "pastel", tropes: ["Tearjerker"] },
      { key: "hobbit", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100, tropes: ["Found Family"] },
      { key: "circe", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100, sprayedEdge: "gold", tropes: ["Atmospheric"] },
      { key: "sea-tranquility", status: "reading", rating: 4, owned: true, loved: false, place: false, progress: 61, tropes: ["Atmospheric", "Speculative"] },
      { key: "1984", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0 },
    ],
    follows: ["Octavia E. Butler", "Emily St. John Mandel"],
    watches: ["The Moth Reborn"],
  },
  {
    email: "priya@bookdrift.local",
    username: "priya-shah",
    displayName: "Priya Shah",
    bio: "Garland, a snow globe, and mysteries for long evenings.",
    templateId: "birch-alcove",
    roomName: "Cozy Holiday Nook",
    wall: "clay",
    shelfStyle: "espresso",
    lighting: "night",
    rug: "wool",
    windowView: "morning-garden",
    art: "coastal",
    plants: "pothos",
    lamp: "fairy",
    trinkets: ["garland", "snowglobe", "candle", "mug", "stack", "bookends"],
    yearlyGoal: 18,
    streak: 8,
    books: [
      { key: "thursday", status: "finished", rating: 4.5, owned: true, loved: true, place: true, faceOut: true, progress: 100, sprayedEdge: "crimson", pageTabs: "autumn", tropes: ["Cozy"], quote: "The Thursday Murder Club.", quotePage: 1 },
      { key: "cerulean", status: "finished", rating: 5, owned: true, loved: true, place: true, faceOut: true, progress: 100, sprayedEdge: "botanical", favoriteSeal: true, tropes: ["Cozy", "Found Family"] },
      { key: "midnight-library", status: "finished", rating: 4, owned: true, loved: false, place: true, faceOut: true, progress: 100, tropes: ["Atmospheric"] },
      { key: "educated", status: "finished", rating: 4.5, owned: true, loved: true, place: true, progress: 100, sprayedEdge: "gold", tropes: ["Tearjerker"] },
      { key: "good-omens", status: "finished", rating: 5, owned: true, loved: true, place: true, progress: 100, tropes: ["Fast-Paced"] },
      { key: "beach-read", status: "finished", rating: 4, owned: true, loved: false, place: true, progress: 100, pageTabs: "berry", tropes: ["Slow Burn"] },
      { key: "chemistry", status: "reading", rating: 4, owned: true, loved: false, place: false, progress: 55, tropes: ["Atmospheric"] },
      { key: "sapiens", status: "want_to_read", rating: null, owned: false, loved: false, place: false, progress: 0 },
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

async function placeOnRoom(userId: string, roomId: string, itemId: string, faceOut: boolean, slotCursor: { ledge: number; row: number }, displayMode?: "spine" | "face" | "edges"): Promise<void> {
  const shelves = await query<{ id: string; kind: string; slot_count: number }>(
    "SELECT id, kind, slot_count FROM shelves WHERE room_id = ? ORDER BY sort_order",
    [roomId],
  );
  const ledge = shelves.find((shelf) => shelf.kind === "ledge");
  const rows = shelves.filter((shelf) => shelf.kind === "row");
  const mode = displayMode ?? (faceOut ? "face" : "spine");
  if (faceOut && !displayMode && ledge && slotCursor.ledge < ledge.slot_count) {
    await query(
      "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out, display_mode) VALUES (?, ?, ?, ?, ?, 1, 'face')",
      [newId(), userId, itemId, ledge.id, slotCursor.ledge],
    );
    slotCursor.ledge += 1;
    return;
  }
  const row = rows[Math.floor(slotCursor.row / 8)] ?? rows[0];
  if (!row) return;
  const slot = slotCursor.row % row.slot_count;
  await query(
    "INSERT INTO placements (id, user_id, library_item_id, shelf_id, slot_index, face_out, display_mode) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [newId(), userId, itemId, row.id, slot, mode === "face" ? 1 : 0, mode],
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
      `UPDATE library_items SET status = ?, rating = ?, stars = ?, progress = ?, current_page = ?, total_pages = ?, started_at = ?, owned = ?, loved = ?, sprayed_edge = ?, edition_tag = ?, page_tabs = ?, favorite_seal = ?, tropes = ?, finished_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        book.status,
        book.rating == null ? null : Math.floor(book.rating),
        book.rating,
        book.progress,
        currentPage,
        entry.pages,
        book.status === "reading" || book.status === "finished" ? stamp : null,
        book.owned ? 1 : 0,
        book.loved ? 1 : 0,
        book.sprayedEdge ?? "none",
        book.editionTag ?? "standard",
        book.pageTabs ?? "none",
        book.favoriteSeal ? 1 : 0,
        JSON.stringify(book.tropes ?? []),
        book.status === "finished" ? stamp : null,
        stamp,
        existing.id,
      ],
    );
    await writeQuote(userId, existing.id, book);
    await writeSeries(existing.id, book);
    return existing.id;
  }
  const itemId = newId();
  await query(
    `INSERT INTO library_items (id, user_id, work_id, edition_id, status, rating, stars, progress, current_page, total_pages, started_at, owned, loved, sprayed_edge, edition_tag, page_tabs, favorite_seal, tropes, notes, custom_shelves, created_at, updated_at, finished_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '[]', ?, ?, ?)`,
    [
      itemId,
      userId,
      entry.workId,
      entry.editionId,
      book.status,
      book.rating == null ? null : Math.floor(book.rating),
      book.rating,
      book.progress,
      currentPage,
      entry.pages,
      book.status === "reading" || book.status === "finished" ? stamp : null,
      book.owned ? 1 : 0,
      book.loved ? 1 : 0,
      book.sprayedEdge ?? "none",
      book.editionTag ?? "standard",
      book.pageTabs ?? "none",
      book.favoriteSeal ? 1 : 0,
      JSON.stringify(book.tropes ?? []),
      stamp,
      stamp,
      book.status === "finished" ? stamp : null,
    ],
  );
  await writeQuote(userId, itemId, book);
  await writeSeries(itemId, book);
  return itemId;
}

async function writeSeries(itemId: string, book: SeedBook): Promise<void> {
  await query(
    "UPDATE library_items SET series_name = ?, series_number = ?, series_total = ? WHERE id = ?",
    [book.seriesName ?? "", book.seriesNumber ?? null, book.seriesTotal ?? null, itemId],
  );
}

async function writeQuote(userId: string, itemId: string, book: SeedBook): Promise<void> {
  await query("DELETE FROM quotes WHERE user_id = ? AND library_item_id = ?", [userId, itemId]);
  if (!book.quote) return;
  await query(
    "INSERT INTO quotes (id, user_id, library_item_id, body, page, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [newId(), userId, itemId, book.quote, book.quotePage ?? null, nowIso()],
  );
}

async function dressRoom(userId: string, reader: ReaderSeed): Promise<string> {
  const room = await queryOne<{ id: string }>(
    "SELECT id FROM rooms WHERE user_id = ? ORDER BY sort_order, created_at LIMIT 1",
    [userId],
  );
  const roomId = room?.id ?? (await createRoomFromTemplate(userId, reader.roomName, reader.templateId));
  await query(
    `UPDATE rooms SET name = ?, template_id = ?, wall = ?, window_view = ?, lighting = ?, shelf_style = ?, rug = ?, art = ?, plants = ?, lamp = ?, trinkets = ?, decor_layout = ?, gallery = ?, fairy_lights = ? WHERE id = ?`,
    [reader.roomName, reader.templateId, reader.wall, reader.windowView, reader.lighting, reader.shelfStyle, reader.rug, reader.art, reader.plants, reader.lamp, JSON.stringify(reader.trinkets), JSON.stringify(reader.decorLayout ?? {}), JSON.stringify(reader.gallery ?? (reader.art !== "none" ? [{ id: "art", art: reader.art }] : [])), reader.fairyLights ? 1 : 0, roomId],
  );
  return roomId;
}

async function applyReaderShelf(userId: string, reader: ReaderSeed, catalog: Map<string, { workId: string; editionId: string; pages: number }>): Promise<void> {
  const roomId = await dressRoom(userId, reader);
  await query("DELETE FROM placements WHERE user_id = ?", [userId]);
  const keep = new Set(reader.books.map((book) => catalog.get(book.key)?.workId).filter((id): id is string => Boolean(id)));
  const extras = await query<{ id: string; work_id: string }>("SELECT id, work_id FROM library_items WHERE user_id = ?", [userId]);
  for (const extra of extras) {
    if (!keep.has(extra.work_id)) {
      await query("DELETE FROM quotes WHERE library_item_id = ?", [extra.id]);
      await query("UPDATE reading_playlists SET book_item_id = NULL WHERE book_item_id = ?", [extra.id]);
      await query("DELETE FROM library_items WHERE id = ?", [extra.id]);
    }
  }
  const cursor = { ledge: 0, row: 0 };
  for (const book of reader.books) {
    const entry = catalog.get(book.key);
    if (!entry) continue;
    const itemId = await writeBook(userId, entry, book);
    if (book.place && (book.owned || book.loved)) await placeOnRoom(userId, roomId, itemId, Boolean(book.faceOut), cursor, book.displayMode);
  }
  const rowPrimary = await queryOne<{ library_item_id: string }>(
    `SELECT placements.library_item_id
     FROM placements JOIN shelves ON shelves.id = placements.shelf_id
     WHERE placements.user_id = ? AND shelves.kind = 'row' AND shelves.room_id = ? AND COALESCE(placements.display_mode, 'spine') != 'edges'
     ORDER BY placements.slot_index LIMIT 1`,
    [userId, roomId],
  );
  const companions = await query<{ id: string }>(
    `SELECT library_items.id
     FROM library_items
     LEFT JOIN placements ON placements.library_item_id = library_items.id
     WHERE library_items.user_id = ? AND placements.id IS NULL AND (library_items.owned = 1 OR library_items.loved = 1)
     ORDER BY library_items.created_at LIMIT 3`,
    [userId],
  );
  if (rowPrimary && companions.length) {
    await query("UPDATE placements SET stacked = 1, stack_ids = ? WHERE library_item_id = ?", [
      JSON.stringify(companions.map((row) => row.id)),
      rowPrimary.library_item_id,
    ]);
  }
  await query(
    "UPDATE users SET bio = ?, yearly_goal = ?, reading_streak = ?, last_read_on = ? WHERE id = ?",
    [reader.bio, reader.yearlyGoal, reader.streak, nowIso().slice(0, 10), userId],
  );
  await query(
    "UPDATE rooms SET name = ? WHERE user_id = ? AND sort_order = 1",
    ["Reading nook", userId],
  );
  await query("DELETE FROM reading_sessions WHERE user_id = ?", [userId]);
  const stamp = nowIso();
  await query(
    "INSERT INTO reading_sessions (id, user_id, library_item_id, minutes, started_at, ended_at) VALUES (?, ?, NULL, ?, ?, ?)",
    [newId(), userId, 46, stamp, stamp],
  );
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
  if (mark?.value === DEMO_SEED) {
    await seedPlaylists(catalog);
    await ensureDemoReaderFeatures();
    return;
  }
  for (const reader of READERS) {
    const user = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = ?", [reader.username]);
    if (!user) continue;
    await applyReaderShelf(user.id, reader, catalog);
  }
  await seedSocial(catalog);
  await seedPlaylists(catalog);
  await query(
    "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    ["demo_seed", DEMO_SEED],
  );
  await ensureDemoReaderFeatures();
}

async function ensureDemoReaderFeatures(): Promise<void> {
  const demo = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = 'demo'");
  if (!demo) return;
  const piranesi = await queryOne<{ id: string }>(
    `SELECT library_items.id
     FROM library_items
     JOIN works ON works.id = library_items.work_id
     WHERE library_items.user_id = ? AND works.title = 'Piranesi'`,
    [demo.id],
  );
  if (piranesi) {
    const existing = await queryOne<{ id: string }>("SELECT id FROM book_notes WHERE user_id = ? AND book_item_id = ?", [demo.id, piranesi.id]);
    if (!existing) {
      const stamp = nowIso();
      const samples = [
        ["character", "Piranesi", "The caretaker of the House, who measures its tides and keeps a careful journal."],
        ["character", "The Other", "A quiet visitor who leaves notes and seems to know a world beyond the House."],
        ["world", "The House", "An infinite hall of statues, clouds, and tides, with drowned lower halls and a distant Upper Hall."],
      ] as const;
      for (const [kind, name, note] of samples) {
        await query(
          "INSERT INTO book_notes (id, user_id, book_item_id, kind, name, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [newId(), demo.id, piranesi.id, kind, name, note, stamp],
        );
      }
    }
    await query("UPDATE library_items SET format = 'special_edition' WHERE id = ? AND format = 'hardcover'", [piranesi.id]);
  }
  await query(
    `UPDATE library_items SET format = 'kindle'
     WHERE user_id = ? AND format = 'hardcover' AND work_id = (SELECT id FROM works WHERE title = 'Circe' LIMIT 1)`,
    [demo.id],
  );
  await query(
    `UPDATE library_items SET format = 'paperback'
     WHERE user_id = ? AND format = 'hardcover' AND work_id = (SELECT id FROM works WHERE title = 'Braiding Sweetgrass' LIMIT 1)`,
    [demo.id],
  );
}

async function seedPlaylists(catalog: Map<string, { workId: string; editionId: string; pages: number }>): Promise<void> {
  const demo = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = 'demo'");
  if (!demo) return;
  const existing = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM reading_playlists WHERE user_id = ?", [demo.id]);
  if (Number(existing?.n ?? 0) > 0) return;
  const circeWork = catalog.get("circe")?.workId;
  const circe = circeWork
    ? await queryOne<{ id: string }>("SELECT id FROM library_items WHERE user_id = ? AND work_id = ?", [demo.id, circeWork])
    : null;
  const stamp = nowIso();
  const seeds = [
    {
      title: "Rainy Lo-Fi",
      bookItemId: null as string | null,
      provider: "spotify",
      url: "https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn",
      embedUrl: "https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0",
    },
    {
      title: "Fantasy Night Reading",
      bookItemId: circe?.id ?? null,
      provider: "apple_music",
      url: "https://music.apple.com/us/playlist/chillhop-cozy-reading-session-instrumental-beats-for/pl.2acea366de9441139b3cc33e997fe786",
      embedUrl: "https://embed.music.apple.com/us/playlist/chillhop-cozy-reading-session-instrumental-beats-for/pl.2acea366de9441139b3cc33e997fe786",
    },
  ];
  for (const seed of seeds) {
    await query(
      `INSERT INTO reading_playlists (id, user_id, book_item_id, title, provider, url, embed_url, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), demo.id, seed.bookItemId, seed.title, seed.provider, seed.url, seed.embedUrl, stamp],
    );
  }
}

async function seedSocial(catalog: Map<string, { workId: string; editionId: string; pages: number }>): Promise<void> {
  const demo = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = 'demo'");
  const elena = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = 'elena-vasquez'");
  const jonah = await queryOne<{ id: string }>("SELECT id FROM users WHERE username = 'jonah-reed'");
  if (!demo || !elena || !jonah) return;
  const stamp = nowIso();
  await query("INSERT INTO reader_follows (follower_id, followee_id, created_at) VALUES (?, ?, ?) ON CONFLICT(follower_id, followee_id) DO NOTHING", [demo.id, elena.id, stamp]);
  await query("INSERT INTO reader_follows (follower_id, followee_id, created_at) VALUES (?, ?, ?) ON CONFLICT(follower_id, followee_id) DO NOTHING", [demo.id, jonah.id, stamp]);
  const elenaRoom = await queryOne<{ id: string }>("SELECT id FROM rooms WHERE user_id = ? ORDER BY sort_order LIMIT 1", [elena.id]);
  const demoRoom = await queryOne<{ id: string }>("SELECT id FROM rooms WHERE user_id = ? ORDER BY sort_order LIMIT 1", [demo.id]);
  if (elenaRoom) {
    await query("INSERT INTO room_likes (user_id, room_id, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id, room_id) DO NOTHING", [demo.id, elenaRoom.id, stamp]);
    await query("INSERT INTO room_bookmarks (user_id, room_id, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id, room_id) DO NOTHING", [demo.id, elenaRoom.id, stamp]);
  }
  if (demoRoom) {
    await query("INSERT INTO room_likes (user_id, room_id, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id, room_id) DO NOTHING", [elena.id, demoRoom.id, stamp]);
    await query("INSERT INTO room_likes (user_id, room_id, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id, room_id) DO NOTHING", [jonah.id, demoRoom.id, stamp]);
  }
  await ensureBuddy(catalog.get("circe")?.workId, demo.id, [demo.id, elena.id], "Circe", [
    { userId: demo.id, body: "The island feels kinder than I expected.", progress: 20, page: 78 },
    { userId: elena.id, body: "Wait until the last conversation with Hermes.", progress: 72, page: 280 },
  ]);
  await ensureBuddy(catalog.get("sea-tranquility")?.workId, jonah.id, [demo.id, jonah.id], "Sea of Tranquility", [
    { userId: jonah.id, body: "The first timeline shift is quiet and lovely.", progress: 40, page: 102 },
    { userId: jonah.id, body: "The last movement changes how the opening reads.", progress: 88, page: 224 },
  ]);
}

async function ensureBuddy(
  workId: string | undefined,
  hostId: string,
  memberIds: string[],
  title: string,
  notes: { userId: string; body: string; progress: number; page: number }[],
): Promise<void> {
  if (!workId) return;
  let read = await queryOne<{ id: string }>("SELECT id FROM buddy_reads WHERE work_id = ? AND host_id = ?", [workId, hostId]);
  if (!read) {
    const id = newId();
    await query("INSERT INTO buddy_reads (id, work_id, host_id, title, created_at) VALUES (?, ?, ?, ?, ?)", [id, workId, hostId, title, nowIso()]);
    read = { id };
  }
  for (const memberId of memberIds) {
    await query(
      "INSERT INTO buddy_read_members (buddy_read_id, user_id, joined_at) VALUES (?, ?, ?) ON CONFLICT(buddy_read_id, user_id) DO NOTHING",
      [read.id, memberId, nowIso()],
    );
  }
  const existingNotes = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM buddy_read_notes WHERE buddy_read_id = ?", [read.id]);
  if (Number(existingNotes?.n ?? 0) > 0) return;
  for (const note of notes) {
    await query(
      "INSERT INTO buddy_read_notes (id, buddy_read_id, user_id, body, progress_percent, page, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [newId(), read.id, note.userId, note.body, note.progress, note.page, nowIso()],
    );
  }
}
