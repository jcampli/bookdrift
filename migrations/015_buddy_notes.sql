-- SQLite applies this once. Startup ensure also adds the columns on older databases.
ALTER TABLE library_items ADD COLUMN current_chapter INTEGER;
ALTER TABLE buddy_read_notes ADD COLUMN chapter INTEGER;
ALTER TABLE buddy_read_notes ADD COLUMN parent_id TEXT;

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
