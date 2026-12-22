import { ensureReady } from "@/lib/boot";
import { databaseKind } from "@/lib/db";
import { json } from "@/lib/http";

export async function GET() {
  await ensureReady();
  return json({ ok: true, db: databaseKind() });
}
