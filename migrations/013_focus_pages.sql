-- SQLite ignores a duplicate column only when this file has not been applied.
-- Existing databases also receive the column from the startup ensure step.
ALTER TABLE reading_sessions ADD COLUMN pages_read INTEGER NOT NULL DEFAULT 0;
