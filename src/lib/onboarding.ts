import type { SessionUser } from "./auth";
import { asInt, query, queryOne } from "./db";

export async function userHasRoom(userId: string): Promise<boolean> {
  const row = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM rooms WHERE user_id = ?", [userId]);
  return asInt(row?.n) > 0;
}

export async function firstRoomId(userId: string): Promise<string | null> {
  const room = await queryOne<{ id: string }>(
    "SELECT id FROM rooms WHERE user_id = ? ORDER BY sort_order, created_at LIMIT 1",
    [userId],
  );
  return room?.id ?? null;
}

/** A room is the source of truth. Accounts that already have one are marked complete. */
export async function repairOnboarding(user: SessionUser): Promise<SessionUser & { hasRoom: boolean }> {
  const hasRoom = await userHasRoom(user.id);
  if (hasRoom && !user.onboardingComplete) {
    await query("UPDATE users SET onboarding_complete = 1 WHERE id = ?", [user.id]);
    return { ...user, onboardingComplete: true, hasRoom: true };
  }
  return { ...user, hasRoom };
}
