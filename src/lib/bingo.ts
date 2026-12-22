import { nowIso, query, queryOne } from "./db";
import { refreshUnlocks } from "./milestones";

export const BINGO_SQUARES = [
  { id: "winter", prompt: "Set in winter" },
  { id: "blue-cover", prompt: "Blue cover" },
  { id: "owned-unread", prompt: "Owned unread" },
  { id: "five-star", prompt: "5-star favorite" },
  { id: "under-300", prompt: "Under 300 pages" },
  { id: "fantasy-scifi", prompt: "Fantasy or Sci-Fi" },
  { id: "buddy-read", prompt: "Buddy read" },
  { id: "new-author", prompt: "New-to-me author" },
  { id: "cozy-30", prompt: "30 min in Cozy Read" },
] as const;

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export type BingoSquare = {
  id: string;
  prompt: string;
  bookItemId: string | null;
  bookTitle: string | null;
  completedAt: string | null;
};

export async function bingoState(userId: string) {
  const rows = await query<{ square_id: string; book_item_id: string | null; completed_at: string; title: string | null }>(
    `SELECT bingo_progress.square_id, bingo_progress.book_item_id, bingo_progress.completed_at, works.title
     FROM bingo_progress
     LEFT JOIN library_items ON library_items.id = bingo_progress.book_item_id
     LEFT JOIN works ON works.id = library_items.work_id
     WHERE bingo_progress.user_id = ?`,
    [userId],
  );
  const done = new Map(rows.map((row) => [row.square_id, row]));
  const squares: BingoSquare[] = BINGO_SQUARES.map((square) => {
    const row = done.get(square.id);
    return {
      id: square.id,
      prompt: square.prompt,
      bookItemId: row?.book_item_id ?? null,
      bookTitle: row?.title ?? null,
      completedAt: row?.completed_at ?? null,
    };
  });
  const complete = squares.map((square) => Boolean(square.completedAt));
  const lines = LINES.filter((line) => line.every((index) => complete[index])).length;
  return {
    title: "Winter Reading Bingo",
    squares,
    lines,
    rewards: {
      goldenWaxSeal: lines >= 1,
      crystalSnowLantern: lines >= 1,
    },
  };
}

export async function stampBingo(userId: string, squareId: string, bookItemId: string) {
  if (!BINGO_SQUARES.some((square) => square.id === squareId)) {
    const error = new Error("Unknown bingo square");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const book = await queryOne<{ id: string }>("SELECT id FROM library_items WHERE id = ? AND user_id = ?", [bookItemId, userId]);
  if (!book) {
    const error = new Error("Choose a book from your library.");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  await query(
    `INSERT INTO bingo_progress (user_id, square_id, book_item_id, completed_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, square_id) DO UPDATE SET book_item_id = excluded.book_item_id, completed_at = excluded.completed_at`,
    [userId, squareId, bookItemId, nowIso()],
  );
  await refreshUnlocks(userId);
  return bingoState(userId);
}
