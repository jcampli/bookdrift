import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { query } from "@/lib/db";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{
      displayName?: string;
      bio?: string;
      profilePublic?: boolean;
      notifyReleaseDay?: boolean;
      notifyWeeklyDigest?: boolean;
      yearlyGoal?: number;
      ratingScale?: string;
    }>(request);
    const goal = body.yearlyGoal === undefined ? null : Math.max(1, Math.min(365, Math.round(body.yearlyGoal)));
    await query(
      `UPDATE users SET
        display_name = COALESCE(?, display_name),
        bio = COALESCE(?, bio),
        profile_public = COALESCE(?, profile_public),
        notify_release_day = COALESCE(?, notify_release_day),
        notify_weekly_digest = COALESCE(?, notify_weekly_digest),
        yearly_goal = COALESCE(?, yearly_goal),
        rating_scale = COALESCE(?, rating_scale)
       WHERE id = ?`,
      [
        body.displayName?.trim().slice(0, 40) ?? null,
        body.bio?.slice(0, 280) ?? null,
        body.profilePublic === undefined ? null : body.profilePublic ? 1 : 0,
        body.notifyReleaseDay === undefined ? null : body.notifyReleaseDay ? 1 : 0,
        body.notifyWeeklyDigest === undefined ? null : body.notifyWeeklyDigest ? 1 : 0,
        goal,
        body.ratingScale === "decimal" || body.ratingScale === "half" ? body.ratingScale : null,
        user.id,
      ],
    );
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
