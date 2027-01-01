import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { query } from "@/lib/db";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { firstRoomId, repairOnboarding } from "@/lib/onboarding";
import { LIGHTING, SHELVES, WINDOWS } from "@/lib/rooms";
import { createRoomFromTemplate, listRooms, updateRoom } from "@/lib/shelves";

const SHELF_IDS = new Set(SHELVES.map((item) => item.id));
const LIGHTING_IDS = new Set(LIGHTING.map((item) => item.id));
const FREE_WINDOW_IDS = new Set(WINDOWS.filter((item) => !("pack" in item && item.pack)).map((item) => item.id));

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const session = await requireUser();
    const user = await repairOnboarding(session);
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
    const valid = displayName.length >= 1
      && roomName.length >= 1
      && SHELF_IDS.has(shelfStyle)
      && LIGHTING_IDS.has(lighting)
      && FREE_WINDOW_IDS.has(windowView);

    let roomId = await firstRoomId(user.id);
    if (!valid) {
      if (roomId || user.onboardingComplete) {
        await query("UPDATE users SET onboarding_complete = 1 WHERE id = ?", [user.id]);
        return json({
          ok: true,
          user: { ...user, onboardingComplete: true, hasRoom: Boolean(roomId) },
          rooms: await listRooms(user.id),
        });
      }
      if (displayName.length < 1 || roomName.length < 1) {
        return json({ error: "Add your name and a name for your first room." }, 400);
      }
      return json({ error: "Choose a shelf, lighting, and a free window view." }, 400);
    }

    if (!roomId) {
      roomId = await createRoomFromTemplate(user.id, roomName, "sunlit-loft");
    }
    await query("UPDATE users SET display_name = ? WHERE id = ?", [displayName, user.id]);
    await updateRoom(user.id, roomId, {
      name: roomName,
      shelfStyle,
      lighting,
      windowView,
      fairyLights: Boolean(body.fairyLights),
    });
    await query("UPDATE users SET onboarding_complete = 1 WHERE id = ?", [user.id]);
    return json({
      ok: true,
      user: { ...user, displayName, onboardingComplete: true, hasRoom: true },
      rooms: await listRooms(user.id),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
