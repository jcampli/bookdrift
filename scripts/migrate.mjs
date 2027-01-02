import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL?.trim() ?? "";
const files = (await readdir("migrations").catch(() => []))
  .filter((file) => file.endsWith(".sql"))
  .sort();

if (url === "" || files.length === 0 || !(url.startsWith("postgres://") || url.startsWith("postgresql://"))) {
  console.log("migrate: nothing to do");
  process.exit(0);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url });
await client.connect();
try {
  await client.query("set lock_timeout = '60s'");
  await client.query("select pg_advisory_lock(7272741)");
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((row) => row.name));
  for (const file of files.filter((name) => !done.has(name))) {
    await client.query("begin");
    try {
      await client.query(await readFile(`migrations/${file}`, "utf8"));
      await client.query("insert into schema_migrations (name) values ($1)", [file]);
      await client.query("commit");
      console.log(`migrate: applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
  for (const column of [
    ["current_page", "INTEGER"],
    ["total_pages", "INTEGER"],
    ["started_at", "TEXT"],
    ["owned", "INTEGER NOT NULL DEFAULT 0"],
    ["loved", "INTEGER NOT NULL DEFAULT 0"],
    ["stars", "REAL"],
    ["sprayed_edge", "TEXT NOT NULL DEFAULT 'none'"],
    ["page_tabs", "TEXT NOT NULL DEFAULT 'none'"],
    ["favorite_seal", "INTEGER NOT NULL DEFAULT 0"],
    ["tropes", "TEXT NOT NULL DEFAULT '[]'"],
    ["reflection", "TEXT NOT NULL DEFAULT ''"],
    ["series_name", "TEXT NOT NULL DEFAULT ''"],
    ["series_number", "INTEGER"],
    ["series_total", "INTEGER"],
    ["dnf_page", "INTEGER"],
    ["dnf_reason", "TEXT NOT NULL DEFAULT ''"],
    ["reread_count", "INTEGER NOT NULL DEFAULT 0"],
    ["reread_dates", "TEXT NOT NULL DEFAULT '[]'"],
    ["format", "TEXT NOT NULL DEFAULT 'hardcover'"],
    ["loaned_to", "TEXT NOT NULL DEFAULT ''"],
    ["loaned_at", "TEXT"],
    ["edition_tag", "TEXT NOT NULL DEFAULT 'standard'"],
    ["sprayed_edge_color", "TEXT NOT NULL DEFAULT ''"],
    ["custom_spine_image", "TEXT NOT NULL DEFAULT ''"],
    ["custom_edges_image", "TEXT NOT NULL DEFAULT ''"],
    ["custom_cover_image", "TEXT NOT NULL DEFAULT ''"],
    ["asin", "TEXT NOT NULL DEFAULT ''"],
    ["current_chapter", "INTEGER"],
  ]) {
    await client.query(`ALTER TABLE library_items ADD COLUMN IF NOT EXISTS ${column[0]} ${column[1]}`);
  }
  for (const column of [
    ["yearly_goal", "INTEGER NOT NULL DEFAULT 30"],
    ["reading_streak", "INTEGER NOT NULL DEFAULT 0"],
    ["last_read_on", "TEXT"],
    ["plan", "TEXT NOT NULL DEFAULT 'free'"],
    ["decor_packs", "TEXT NOT NULL DEFAULT '[]'"],
    ["password_hash", "TEXT NOT NULL DEFAULT ''"],
    ["onboarding_complete", "INTEGER NOT NULL DEFAULT 1"],
    ["rating_scale", "TEXT NOT NULL DEFAULT 'half'"],
  ]) {
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS ${column[0]} ${column[1]}`);
  }
  for (const column of [
    ["stacked", "INTEGER NOT NULL DEFAULT 0"],
    ["stack_ids", "TEXT NOT NULL DEFAULT '[]'"],
    ["display_mode", "TEXT NOT NULL DEFAULT 'spine'"],
  ]) {
    await client.query(`ALTER TABLE placements ADD COLUMN IF NOT EXISTS ${column[0]} ${column[1]}`);
  }
  await client.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS decor_layout TEXT NOT NULL DEFAULT '{}'`);
  await client.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS shelf_shape TEXT NOT NULL DEFAULT 'classic'`);
  await client.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS gallery TEXT NOT NULL DEFAULT '[]'`);
  await client.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS fairy_lights INTEGER NOT NULL DEFAULT 0`);
  await client.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS ereader_case TEXT NOT NULL DEFAULT 'black'`);
  await client.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS ereader_stickers TEXT NOT NULL DEFAULT '[]'`);
  await client.query(`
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
    ALTER TABLE reading_sessions ADD COLUMN IF NOT EXISTS pages_read INTEGER NOT NULL DEFAULT 0;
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
    ALTER TABLE buddy_read_notes ADD COLUMN IF NOT EXISTS chapter INTEGER;
    ALTER TABLE buddy_read_notes ADD COLUMN IF NOT EXISTS parent_id TEXT;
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
  `);
} finally {
  await client.end();
}
