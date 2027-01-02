import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import pg from "pg";

type Row = Record<string, unknown>;

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const usePostgres = databaseUrl.startsWith("postgres://") || databaseUrl.startsWith("postgresql://");
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";

const globalCache = globalThis as unknown as {
  bookdriftSqlite?: Database.Database;
  bookdriftPool?: pg.Pool;
  bookdriftReady?: Promise<void>;
};

function sqlitePath(): string {
  if (process.env.SQLITE_PATH?.trim()) return process.env.SQLITE_PATH.trim();
  return path.join(process.cwd(), "data", "bookdrift.db");
}

function toPg(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}

function getSqlite(): Database.Database {
  if (!globalCache.bookdriftSqlite) {
    const file = sqlitePath();
    mkdirSync(path.dirname(file), { recursive: true });
    const db = new Database(file);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    globalCache.bookdriftSqlite = db;
  }
  return globalCache.bookdriftSqlite;
}

function getPool(): pg.Pool {
  if (!globalCache.bookdriftPool) {
    globalCache.bookdriftPool = new pg.Pool({ connectionString: databaseUrl, max: 5 });
  }
  return globalCache.bookdriftPool;
}

function migrationFiles(): string[] {
  const dir = path.join(process.cwd(), "migrations");
  return readdirSync(dir)
    .filter((file) => file.endsWith(".sql"))
    .sort()
    .map((file) => path.join(dir, file));
}

async function applyMigrations(): Promise<void> {
  const building =
    process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
  if (published && !usePostgres && !building) {
    throw new Error("DATABASE_URL is not set");
  }

  if (usePostgres) {
    const pool = getPool();
    await pool.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())",
    );
    const done = new Set(
      (await pool.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map((row) => row.name),
    );
    for (const file of migrationFiles()) {
      const name = path.basename(file);
      if (done.has(name)) continue;
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(readFileSync(file, "utf8"));
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
    await ensurePostgresLibraryColumns();
    return;
  }

  if (published && building) return;

  const db = getSqlite();
  db.exec("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)");
  const done = new Set(
    (db.prepare("SELECT name FROM schema_migrations").all() as { name: string }[]).map((row) => row.name),
  );
  for (const file of migrationFiles()) {
    const name = path.basename(file);
    if (done.has(name)) continue;
    const sql = readFileSync(file, "utf8");
    const apply = db.transaction(() => {
      db.exec(sql);
      db.prepare("INSERT INTO schema_migrations (name) VALUES (?)").run(name);
    });
    apply();
  }
  ensureSqliteLibraryColumns(db);
}

const LIBRARY_COLUMNS: { name: string; sqlite: string; postgres: string }[] = [
  { name: "current_page", sqlite: "INTEGER", postgres: "INTEGER" },
  { name: "total_pages", sqlite: "INTEGER", postgres: "INTEGER" },
  { name: "started_at", sqlite: "TEXT", postgres: "TEXT" },
  { name: "owned", sqlite: "INTEGER NOT NULL DEFAULT 0", postgres: "INTEGER NOT NULL DEFAULT 0" },
  { name: "loved", sqlite: "INTEGER NOT NULL DEFAULT 0", postgres: "INTEGER NOT NULL DEFAULT 0" },
  { name: "stars", sqlite: "REAL", postgres: "REAL" },
  { name: "sprayed_edge", sqlite: "TEXT NOT NULL DEFAULT 'none'", postgres: "TEXT NOT NULL DEFAULT 'none'" },
  { name: "page_tabs", sqlite: "TEXT NOT NULL DEFAULT 'none'", postgres: "TEXT NOT NULL DEFAULT 'none'" },
  { name: "favorite_seal", sqlite: "INTEGER NOT NULL DEFAULT 0", postgres: "INTEGER NOT NULL DEFAULT 0" },
  { name: "tropes", sqlite: "TEXT NOT NULL DEFAULT '[]'", postgres: "TEXT NOT NULL DEFAULT '[]'" },
  { name: "reflection", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "series_name", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "series_number", sqlite: "INTEGER", postgres: "INTEGER" },
  { name: "series_total", sqlite: "INTEGER", postgres: "INTEGER" },
  { name: "dnf_page", sqlite: "INTEGER", postgres: "INTEGER" },
  { name: "dnf_reason", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "reread_count", sqlite: "INTEGER NOT NULL DEFAULT 0", postgres: "INTEGER NOT NULL DEFAULT 0" },
  { name: "reread_dates", sqlite: "TEXT NOT NULL DEFAULT '[]'", postgres: "TEXT NOT NULL DEFAULT '[]'" },
  { name: "format", sqlite: "TEXT NOT NULL DEFAULT 'hardcover'", postgres: "TEXT NOT NULL DEFAULT 'hardcover'" },
  { name: "loaned_to", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "loaned_at", sqlite: "TEXT", postgres: "TEXT" },
  { name: "edition_tag", sqlite: "TEXT NOT NULL DEFAULT 'standard'", postgres: "TEXT NOT NULL DEFAULT 'standard'" },
  { name: "sprayed_edge_color", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "custom_spine_image", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "custom_edges_image", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "custom_cover_image", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "asin", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "current_chapter", sqlite: "INTEGER", postgres: "INTEGER" },
];

const USER_COLUMNS: { name: string; sqlite: string; postgres: string }[] = [
  { name: "yearly_goal", sqlite: "INTEGER NOT NULL DEFAULT 30", postgres: "INTEGER NOT NULL DEFAULT 30" },
  { name: "reading_streak", sqlite: "INTEGER NOT NULL DEFAULT 0", postgres: "INTEGER NOT NULL DEFAULT 0" },
  { name: "last_read_on", sqlite: "TEXT", postgres: "TEXT" },
  { name: "plan", sqlite: "TEXT NOT NULL DEFAULT 'free'", postgres: "TEXT NOT NULL DEFAULT 'free'" },
  { name: "decor_packs", sqlite: "TEXT NOT NULL DEFAULT '[]'", postgres: "TEXT NOT NULL DEFAULT '[]'" },
  { name: "password_hash", sqlite: "TEXT NOT NULL DEFAULT ''", postgres: "TEXT NOT NULL DEFAULT ''" },
  { name: "onboarding_complete", sqlite: "INTEGER NOT NULL DEFAULT 1", postgres: "INTEGER NOT NULL DEFAULT 1" },
  { name: "rating_scale", sqlite: "TEXT NOT NULL DEFAULT 'half'", postgres: "TEXT NOT NULL DEFAULT 'half'" },
];

const PLACEMENT_COLUMNS: { name: string; sqlite: string; postgres: string }[] = [
  { name: "stacked", sqlite: "INTEGER NOT NULL DEFAULT 0", postgres: "INTEGER NOT NULL DEFAULT 0" },
  { name: "stack_ids", sqlite: "TEXT NOT NULL DEFAULT '[]'", postgres: "TEXT NOT NULL DEFAULT '[]'" },
  { name: "display_mode", sqlite: "TEXT NOT NULL DEFAULT 'spine'", postgres: "TEXT NOT NULL DEFAULT 'spine'" },
];

const ROOM_COLUMNS: { name: string; sqlite: string; postgres: string }[] = [
  { name: "decor_layout", sqlite: "TEXT NOT NULL DEFAULT '{}'", postgres: "TEXT NOT NULL DEFAULT '{}'" },
  { name: "shelf_shape", sqlite: "TEXT NOT NULL DEFAULT 'classic'", postgres: "TEXT NOT NULL DEFAULT 'classic'" },
  { name: "gallery", sqlite: "TEXT NOT NULL DEFAULT '[]'", postgres: "TEXT NOT NULL DEFAULT '[]'" },
  { name: "fairy_lights", sqlite: "INTEGER NOT NULL DEFAULT 0", postgres: "INTEGER NOT NULL DEFAULT 0" },
  { name: "ereader_case", sqlite: "TEXT NOT NULL DEFAULT 'black'", postgres: "TEXT NOT NULL DEFAULT 'black'" },
  { name: "ereader_stickers", sqlite: "TEXT NOT NULL DEFAULT '[]'", postgres: "TEXT NOT NULL DEFAULT '[]'" },
];

const EXTRA_TABLES = `
CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  library_item_id TEXT NOT NULL,
  body TEXT NOT NULL,
  page INTEGER,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reading_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  library_item_id TEXT,
  minutes INTEGER NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reader_follows (
  follower_id TEXT NOT NULL,
  followee_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (follower_id, followee_id)
);
CREATE TABLE IF NOT EXISTS room_likes (
  user_id TEXT NOT NULL,
  room_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, room_id)
);
CREATE TABLE IF NOT EXISTS room_bookmarks (
  user_id TEXT NOT NULL,
  room_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, room_id)
);
CREATE TABLE IF NOT EXISTS buddy_reads (
  id TEXT PRIMARY KEY,
  work_id TEXT NOT NULL,
  host_id TEXT NOT NULL,
  title TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS buddy_read_members (
  buddy_read_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  joined_at TEXT NOT NULL,
  PRIMARY KEY (buddy_read_id, user_id)
);
CREATE TABLE IF NOT EXISTS buddy_read_notes (
  id TEXT PRIMARY KEY,
  buddy_read_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  body TEXT NOT NULL,
  progress_percent INTEGER NOT NULL DEFAULT 0,
  page INTEGER,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reading_playlists (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  book_item_id TEXT,
  title TEXT NOT NULL,
  provider TEXT NOT NULL,
  url TEXT NOT NULL,
  embed_url TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reading_playlists_user ON reading_playlists (user_id);
CREATE INDEX IF NOT EXISTS idx_reading_playlists_book ON reading_playlists (book_item_id);
CREATE TABLE IF NOT EXISTS bingo_progress (
  user_id TEXT NOT NULL,
  square_id TEXT NOT NULL,
  book_item_id TEXT,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (user_id, square_id)
);
CREATE TABLE IF NOT EXISTS book_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  book_item_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_book_notes_item ON book_notes (user_id, book_item_id);
CREATE INDEX IF NOT EXISTS idx_bingo_progress_user ON bingo_progress (user_id);
CREATE TABLE IF NOT EXISTS user_reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_user_reports_target ON user_reports (target_user_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_reporter ON user_reports (reporter_id);
CREATE TABLE IF NOT EXISTS user_blocks (
  blocker_id TEXT NOT NULL,
  blocked_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON user_blocks (blocked_id);
CREATE TABLE IF NOT EXISTS community_book_photos (
  id TEXT PRIMARY KEY,
  book_key TEXT NOT NULL,
  kind TEXT NOT NULL,
  image_data TEXT NOT NULL,
  edition_label TEXT NOT NULL DEFAULT '',
  uploader_user_id TEXT NOT NULL,
  uses_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_community_book_photos_key ON community_book_photos (book_key, kind);
CREATE INDEX IF NOT EXISTS idx_community_book_photos_uploader ON community_book_photos (uploader_user_id);
CREATE TABLE IF NOT EXISTS buddy_read_invites (
  id TEXT PRIMARY KEY,
  buddy_read_id TEXT NOT NULL,
  inviter_id TEXT NOT NULL,
  invitee_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  UNIQUE (buddy_read_id, invitee_id)
);
CREATE TABLE IF NOT EXISTS buddy_read_reactions (
  note_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  emoji TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (note_id, user_id)
);
CREATE TABLE IF NOT EXISTS app_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  href TEXT NOT NULL DEFAULT '',
  read_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_app_notifications_user ON app_notifications (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_buddy_read_invites_invitee ON buddy_read_invites (invitee_id, status);
`;

function ensureSqliteLibraryColumns(db: Database.Database): void {
  const existing = new Set(
    (db.prepare("PRAGMA table_info(library_items)").all() as { name: string }[]).map((column) => column.name),
  );
  if (!existing.size) return;
  const addedOwned = !existing.has("owned");
  for (const column of LIBRARY_COLUMNS) {
    if (!existing.has(column.name)) db.exec(`ALTER TABLE library_items ADD COLUMN ${column.name} ${column.sqlite}`);
  }
  if (addedOwned) {
    db.exec(`UPDATE library_items SET owned = 1 WHERE status = 'finished' AND owned = 0`);
    db.exec(`UPDATE library_items SET loved = 1 WHERE rating >= 5 AND loved = 0`);
  }
  db.exec(`UPDATE library_items SET total_pages = (
    SELECT editions.page_count FROM editions WHERE editions.id = library_items.edition_id
  ) WHERE total_pages IS NULL`);
  db.exec(`UPDATE library_items SET current_page = CAST(ROUND(progress * COALESCE(total_pages, 0) / 100.0) AS INTEGER)
    WHERE current_page IS NULL AND total_pages IS NOT NULL AND progress > 0`);
  addSqliteColumns(db, "users", USER_COLUMNS);
  addSqliteColumns(db, "placements", PLACEMENT_COLUMNS);
  addSqliteColumns(db, "rooms", ROOM_COLUMNS);
  db.exec(EXTRA_TABLES);
  db.exec(`UPDATE library_items SET stars = rating WHERE stars IS NULL AND rating IS NOT NULL`);
  const sessionColumns = new Set(
    (db.prepare("PRAGMA table_info(reading_sessions)").all() as { name: string }[]).map((column) => column.name),
  );
  if (sessionColumns.size && !sessionColumns.has("pages_read")) {
    db.exec("ALTER TABLE reading_sessions ADD COLUMN pages_read INTEGER NOT NULL DEFAULT 0");
  }
  const noteColumns = new Set(
    (db.prepare("PRAGMA table_info(buddy_read_notes)").all() as { name: string }[]).map((column) => column.name),
  );
  if (noteColumns.size && !noteColumns.has("chapter")) db.exec("ALTER TABLE buddy_read_notes ADD COLUMN chapter INTEGER");
  if (noteColumns.size && !noteColumns.has("parent_id")) db.exec("ALTER TABLE buddy_read_notes ADD COLUMN parent_id TEXT");
}

function addSqliteColumns(db: Database.Database, table: string, columns: { name: string; sqlite: string }[]): void {
  const existing = new Set(
    (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((column) => column.name),
  );
  if (!existing.size) return;
  for (const column of columns) {
    if (!existing.has(column.name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column.name} ${column.sqlite}`);
  }
}

async function ensurePostgresLibraryColumns(): Promise<void> {
  const pool = getPool();
  const existing = new Set(
    (await pool.query<{ column_name: string }>(
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'library_items'",
    )).rows.map((row) => row.column_name),
  );
  const addedOwned = existing.size > 0 && !existing.has("owned");
  for (const column of LIBRARY_COLUMNS) {
    await pool.query(`ALTER TABLE library_items ADD COLUMN IF NOT EXISTS ${column.name} ${column.postgres}`);
  }
  if (addedOwned) {
    await pool.query(`UPDATE library_items SET owned = 1 WHERE status = 'finished' AND owned = 0`);
    await pool.query(`UPDATE library_items SET loved = 1 WHERE rating >= 5 AND loved = 0`);
  }
  for (const column of USER_COLUMNS) {
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS ${column.name} ${column.postgres}`);
  }
  for (const column of PLACEMENT_COLUMNS) {
    await pool.query(`ALTER TABLE placements ADD COLUMN IF NOT EXISTS ${column.name} ${column.postgres}`);
  }
  for (const column of ROOM_COLUMNS) {
    await pool.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS ${column.name} ${column.postgres}`);
  }
  await pool.query(EXTRA_TABLES);
  await pool.query(`UPDATE library_items SET stars = rating WHERE stars IS NULL AND rating IS NOT NULL`);
  await pool.query("ALTER TABLE reading_sessions ADD COLUMN IF NOT EXISTS pages_read INTEGER NOT NULL DEFAULT 0");
  await pool.query("ALTER TABLE buddy_read_notes ADD COLUMN IF NOT EXISTS chapter INTEGER");
  await pool.query("ALTER TABLE buddy_read_notes ADD COLUMN IF NOT EXISTS parent_id TEXT");
}

export async function ready(): Promise<void> {
  if (!globalCache.bookdriftReady) {
    globalCache.bookdriftReady = applyMigrations().catch((error: unknown) => {
      globalCache.bookdriftReady = undefined;
      throw error;
    });
  }
  await globalCache.bookdriftReady;
}

export async function query<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  if (usePostgres) {
    const result = await getPool().query(toPg(sql), params);
    return result.rows as T[];
  }
  const statement = getSqlite().prepare(sql);
  if (statement.reader) {
    return statement.all(...params) as T[];
  }
  statement.run(...params);
  return [];
}

export async function queryOne<T = Row>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function exec(sql: string): Promise<void> {
  await ready();
  if (usePostgres) {
    await getPool().query(sql);
    return;
  }
  getSqlite().exec(sql);
}

export function databaseKind(): "postgres" | "sqlite" {
  return usePostgres ? "postgres" : "sqlite";
}

export function newId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function asInt(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || value.trim() === "") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
