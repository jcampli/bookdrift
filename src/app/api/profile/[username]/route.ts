import { getSessionUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { asInt, queryOne } from "@/lib/db";
import { errorResponse, json } from "@/lib/http";
import { listLibrary, tourBook } from "@/lib/library";
import { listQuotes } from "@/lib/quotes";
import { listRooms } from "@/lib/shelves";
import { followingIds, roomSocial } from "@/lib/social";
import { isBlocked } from "@/lib/moderation";

export async function GET(_request: Request, context: { params: Promise<{ username: string }> }) {
  try {
    await ensureReady();
    const { username } = await context.params;
    const user = await queryOne<{
      id: string;
      username: string;
      display_name: string;
      bio: string;
      profile_public: number;
    }>("SELECT id, username, display_name, bio, profile_public FROM users WHERE username = ?", [username.toLowerCase()]);
    if (!user || asInt(user.profile_public) !== 1) return json({ error: "This room is private." }, 404);
    const viewer = await getSessionUser();
    if (viewer && (await isBlocked(viewer.id, user.id))) return json({ error: "This room is unavailable." }, 404);
    const rooms = await listRooms(user.id);
    const social = [];
    for (const room of rooms) social.push({ roomId: room.id, ...(await roomSocial(room.id, viewer?.id)) });
    const following = viewer ? (await followingIds(viewer.id)).has(user.id) : false;
    return json({
      profile: { username: user.username, displayName: user.display_name, bio: user.bio },
      rooms,
      books: (await listLibrary(user.id)).map(tourBook),
      quotes: await listQuotes(user.id),
      following,
      self: viewer?.id === user.id,
      social,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
