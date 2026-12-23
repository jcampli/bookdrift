CREATE TABLE IF NOT EXISTS billing_customers (
  user_id TEXT PRIMARY KEY,
  revenuecat_app_user_id TEXT NOT NULL,
  plus_active INTEGER NOT NULL DEFAULT 0,
  plus_status TEXT NOT NULL DEFAULT 'inactive',
  plus_product_id TEXT NOT NULL DEFAULT '',
  plus_expires_at TEXT,
  packs TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS billing_events (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL UNIQUE,
  user_id TEXT,
  event_type TEXT NOT NULL,
  product_id TEXT NOT NULL DEFAULT '',
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_billing_events_user ON billing_events (user_id);
