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
