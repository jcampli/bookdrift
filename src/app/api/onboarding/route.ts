import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { query, queryOne } from "@/lib/db";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { LIGHTING, SHELVES, WINDOWS } from "@/lib/rooms";
import { listRooms, updateRoom } from "@/lib/shelves";

const SHELF_IDS = new Set(SHELVES.map((item) => item.id));
const LIGHTING_IDS = new Set(LIGHTING.map((item) => item.id));
const FREE_WINDOW_IDS = new Set(WINDOWS.filter((item) => !("pack" in item && item.pack)).map((item) => item.id));

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    if (user.onboardingComplete) {
      return json({ error: "Your first room is already set up." }, 409);
    }
    const body = await readJson<{
      displayName?: string;
      roomName?: string;
      shelfStyle?: string;
      lighting?: string;
      windowView?: string;
      fairyLights?: boolean;
    }>(request);
    const displayName = (body.displayName ?? "").trim().slice(0, 40);
    const roomName = (body.roomName ?? "").trim().slice(0, 40);
    const shelfStyle = body.shelfStyle ?? "";
    const lighting = body.lighting ?? "";
    const windowView = body.windowView ?? "";
    if (displayName.length < 1 || roomName.length < 1) {
      return json({ error: "Add your name and a name for your first room." }, 400);
    }
    if (!SHELF_IDS.has(shelfStyle) || !LIGHTING_IDS.has(lighting) || !FREE_WINDOW_IDS.has(windowView)) {
      return json({ error: "Choose a shelf, lighting, and a free window view." }, 400);
    }
    const room = await queryOne<{ id: string }>(
      "SELECT id FROM rooms WHERE user_id = ? ORDER BY sort_order, created_at LIMIT 1",
      [user.id],
    );
    if (!room) return json({ error: "Your first room is not ready yet." }, 400);
    await query("UPDATE users SET display_name = ? WHERE id = ?", [displayName, user.id]);
    await updateRoom(user.id, room.id, {
      name: roomName,
      shelfStyle,
      lighting,
      windowView,
      fairyLights: Boolean(body.fairyLights),
    });
    await query("UPDATE users SET onboarding_complete = 1 WHERE id = ?", [user.id]);
    return json({
      ok: true,
      user: { ...user, displayName, onboardingComplete: true },
      rooms: await listRooms(user.id),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
