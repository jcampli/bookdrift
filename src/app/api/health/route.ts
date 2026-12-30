import { ensureReady } from "@/lib/boot";
import { databaseKind } from "@/lib/db";
import { json } from "@/lib/http";

export async function GET() {
  const started = Date.now();
  await ensureReady();
  return json(
    { ok: true, db: databaseKind() },
    200,
    { "Cache-Control": "no-store", "Server-Timing": `health;dur=${Date.now() - started}` },
  );
}
