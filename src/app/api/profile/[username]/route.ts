import { ensureReady } from "@/lib/boot";
import { asInt, queryOne } from "@/lib/db";
import { errorResponse, json } from "@/lib/http";
import { listLibrary, tourBook } from "@/lib/library";
import { listQuotes } from "@/lib/quotes";
import { listRooms } from "@/lib/shelves";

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
    return json({
      profile: { username: user.username, displayName: user.display_name, bio: user.bio },
      rooms: await listRooms(user.id),
      books: (await listLibrary(user.id)).map(tourBook),
      quotes: await listQuotes(user.id),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
