CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  profile_public INTEGER NOT NULL DEFAULT 1,
  notify_release_day INTEGER NOT NULL DEFAULT 1,
  notify_weekly_digest INTEGER NOT NULL DEFAULT 1,
  yearly_goal INTEGER NOT NULL DEFAULT 30,
  reading_streak INTEGER NOT NULL DEFAULT 0,
  last_read_on TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS works (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  authors TEXT NOT NULL,
  subjects TEXT NOT NULL DEFAULT '[]',
  description TEXT NOT NULL DEFAULT '',
  first_publish_year INTEGER,
  ol_key TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS editions (
  id TEXT PRIMARY KEY,
  work_id TEXT NOT NULL,
  isbn13 TEXT,
  isbn10 TEXT,
  publisher TEXT NOT NULL DEFAULT '',
  published_date TEXT NOT NULL DEFAULT '',
  page_count INTEGER,
  cover_url TEXT NOT NULL DEFAULT '',
  format TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en',
  palette TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS library_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  work_id TEXT NOT NULL,
  edition_id TEXT,
  status TEXT NOT NULL DEFAULT 'want_to_read',
  rating INTEGER,
  stars REAL,
  progress INTEGER NOT NULL DEFAULT 0,
  current_page INTEGER,
  total_pages INTEGER,
  started_at TEXT,
  owned INTEGER NOT NULL DEFAULT 0,
  loved INTEGER NOT NULL DEFAULT 0,
  sprayed_edge TEXT NOT NULL DEFAULT 'none',
  page_tabs TEXT NOT NULL DEFAULT 'none',
  favorite_seal INTEGER NOT NULL DEFAULT 0,
  tropes TEXT NOT NULL DEFAULT '[]',
  reflection TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  custom_shelves TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  finished_at TEXT,
  UNIQUE (user_id, work_id)
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  template_id TEXT NOT NULL,
  wall TEXT NOT NULL,
  window_view TEXT NOT NULL,
  lighting TEXT NOT NULL,
  shelf_style TEXT NOT NULL,
  rug TEXT NOT NULL,
  lamp TEXT NOT NULL,
  plants TEXT NOT NULL,
  art TEXT NOT NULL,
  trinkets TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shelves (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  slot_count INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS placements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  library_item_id TEXT NOT NULL UNIQUE,
  shelf_id TEXT NOT NULL,
  slot_index INTEGER NOT NULL,
  face_out INTEGER NOT NULL DEFAULT 0,
  stacked INTEGER NOT NULL DEFAULT 0,
  stack_ids TEXT NOT NULL DEFAULT '[]',
  UNIQUE (shelf_id, slot_index)
);

CREATE TABLE IF NOT EXISTS follows (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  external_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE (user_id, kind, name)
);

CREATE TABLE IF NOT EXISTS releases (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  authors TEXT NOT NULL,
  series TEXT NOT NULL DEFAULT '',
  release_date TEXT NOT NULL,
  cover_url TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'seed',
  work_id TEXT,
  isbn13 TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS watches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  release_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, release_id)
);

CREATE TABLE IF NOT EXISTS release_overrides (
  id TEXT PRIMARY KEY,
  release_id TEXT NOT NULL,
  user_id TEXT,
  release_date TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  scope TEXT NOT NULL DEFAULT 'personal',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS unlocks (
  user_id TEXT NOT NULL,
  trinket_id TEXT NOT NULL,
  unlocked_at TEXT NOT NULL,
  PRIMARY KEY (user_id, trinket_id)
);

CREATE TABLE IF NOT EXISTS curated_lists (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  vibe TEXT NOT NULL,
  description TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS curated_list_items (
  list_id TEXT NOT NULL,
  work_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (list_id, work_id)
);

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

CREATE TABLE IF NOT EXISTS book_cache (
  cache_key TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  fetched_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_library_user ON library_items (user_id);
CREATE INDEX IF NOT EXISTS idx_rooms_user ON rooms (user_id);
CREATE INDEX IF NOT EXISTS idx_shelves_room ON shelves (room_id);
CREATE INDEX IF NOT EXISTS idx_placements_shelf ON placements (shelf_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_editions_work ON editions (work_id);
CREATE INDEX IF NOT EXISTS idx_editions_isbn ON editions (isbn13);
CREATE INDEX IF NOT EXISTS idx_releases_date ON releases (release_date);
CREATE INDEX IF NOT EXISTS idx_watches_user ON watches (user_id);
CREATE INDEX IF NOT EXISTS idx_follows_user ON follows (user_id);
