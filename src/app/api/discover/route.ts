import { getSessionUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { query } from "@/lib/db";
import { errorResponse, json } from "@/lib/http";
import { listLibrary, tourBook } from "@/lib/library";
import { listQuotes } from "@/lib/quotes";
import { recommender } from "@/lib/recommend";
import { listRooms } from "@/lib/shelves";
import { followingIds, roomSocial } from "@/lib/social";
import { openBuddyReads } from "@/lib/buddy";
import { blockedIds } from "@/lib/moderation";
import { billingState } from "@/lib/billing-state";
import { FREE_REASON_LIMIT } from "@/lib/plus-extras";

export async function GET() {
  try {
    await ensureReady();
    const user = await getSessionUser();
    const lists = await query<{ id: string; slug: string; title: string; vibe: string; description: string }>(
      "SELECT id, slug, title, vibe, description FROM curated_lists ORDER BY sort_order",
    );
    const detailed = [];
    for (const list of lists) {
      const books = await query<{ id: string; title: string; authors: string; cover_url: string | null }>(
        `SELECT works.id, works.title, works.authors, editions.cover_url
         FROM curated_list_items
         JOIN works ON works.id = curated_list_items.work_id
         LEFT JOIN editions ON editions.work_id = works.id
         WHERE curated_list_items.list_id = ?
         ORDER BY curated_list_items.sort_order`,
        [list.id],
      );
      const seen = new Set<string>();
      detailed.push({
        ...list,
        books: books.filter((book) => {
          if (seen.has(book.id)) return false;
          seen.add(book.id);
          return true;
        }).map((book) => ({
          workId: book.id,
          title: book.title,
          authors: JSON.parse(book.authors) as string[],
          coverUrl: book.cover_url ?? "",
        })),
      });
    }

    const readers = await query<{ id: string; username: string; display_name: string; bio: string }>(
      "SELECT id, username, display_name, bio FROM users WHERE profile_public = 1 ORDER BY display_name",
    );
    const following = user ? await followingIds(user.id) : new Set<string>();
    const blocked = user ? await blockedIds(user.id) : new Set<string>();
    const rooms = [];
    for (const reader of readers) {
      if (blocked.has(reader.id)) continue;
      const readerRooms = await listRooms(reader.id);
      const books = await listLibrary(reader.id);
      const quotes = await listQuotes(reader.id);
      const room = readerRooms[0] ?? null;
      const social = room ? await roomSocial(room.id, user?.id) : { likes: 0, liked: false, bookmarked: false };
      rooms.push({
        userId: reader.id,
        username: reader.username,
        displayName: reader.display_name,
        bio: reader.bio,
        following: following.has(reader.id),
        self: user?.id === reader.id,
        room,
        books: books.filter((book) => book.placement || books.some((other) => other.placement?.stackIds.includes(book.itemId))).map(tourBook),
        quotes: quotes.slice(0, 4),
        ...social,
      });
    }

    const recommendations = user ? await recommender.recommend(user.id) : [];
    const plus = user ? (await billingState(user.id)).plus : false;
    const forYou = recommendations.map((item, index) => {
      if (plus || index < FREE_REASON_LIMIT) return item;
      return { ...item, reason: "", reasonLocked: true };
    });
    return json({ lists: detailed, rooms, recommendations: forYou, buddyReads: user ? await openBuddyReads(user.id) : [] });
  } catch (error) {
    return errorResponse(error);
  }
}
