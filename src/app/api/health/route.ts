import { ensureReady } from "@/lib/boot";
import { json } from "@/lib/http";

export async function GET() {
  await ensureReady();
  return json({ ok: true });
}
