import { getSessionUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { errorResponse, json } from "@/lib/http";

export async function GET() {
  try {
    await ensureReady();
    const user = await getSessionUser();
    return json({ user });
  } catch (error) {
    return errorResponse(error);
  }
}
