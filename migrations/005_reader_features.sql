ALTER TABLE library_items ADD COLUMN dnf_page INTEGER;
ALTER TABLE library_items ADD COLUMN dnf_reason TEXT NOT NULL DEFAULT '';
ALTER TABLE library_items ADD COLUMN reread_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE library_items ADD COLUMN reread_dates TEXT NOT NULL DEFAULT '[]';
ALTER TABLE library_items ADD COLUMN format TEXT NOT NULL DEFAULT 'hardcover';
ALTER TABLE library_items ADD COLUMN loaned_to TEXT NOT NULL DEFAULT '';
ALTER TABLE library_items ADD COLUMN loaned_at TEXT;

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
