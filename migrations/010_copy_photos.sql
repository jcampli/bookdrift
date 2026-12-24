ALTER TABLE library_items ADD COLUMN custom_spine_image TEXT NOT NULL DEFAULT '';
ALTER TABLE library_items ADD COLUMN custom_edges_image TEXT NOT NULL DEFAULT '';
ALTER TABLE library_items ADD COLUMN custom_cover_image TEXT NOT NULL DEFAULT '';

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
