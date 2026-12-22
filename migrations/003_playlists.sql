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
