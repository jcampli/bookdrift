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
  ]) {
    await client.query(`ALTER TABLE library_items ADD COLUMN IF NOT EXISTS ${column[0]} ${column[1]}`);
  }
  for (const column of [
    ["yearly_goal", "INTEGER NOT NULL DEFAULT 30"],
    ["reading_streak", "INTEGER NOT NULL DEFAULT 0"],
    ["last_read_on", "TEXT"],
  ]) {
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS ${column[0]} ${column[1]}`);
  }
  for (const column of [
    ["stacked", "INTEGER NOT NULL DEFAULT 0"],
    ["stack_ids", "TEXT NOT NULL DEFAULT '[]'"],
  ]) {
    await client.query(`ALTER TABLE placements ADD COLUMN IF NOT EXISTS ${column[0]} ${column[1]}`);
  }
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
  `);
} finally {
  await client.end();
}
