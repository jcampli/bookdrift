import { asInt, newId, nowIso, query, queryOne } from "./db";

export type QuoteView = {
  id: string;
  itemId: string;
  body: string;
  page: number | null;
  createdAt: string;
};

export async function listQuotes(userId: string, itemId?: string): Promise<QuoteView[]> {
  const rows = itemId
    ? await query<{ id: string; library_item_id: string; body: string; page: number | null; created_at: string }>(
        "SELECT id, library_item_id, body, page, created_at FROM quotes WHERE user_id = ? AND library_item_id = ? ORDER BY created_at DESC",
        [userId, itemId],
      )
    : await query<{ id: string; library_item_id: string; body: string; page: number | null; created_at: string }>(
        "SELECT id, library_item_id, body, page, created_at FROM quotes WHERE user_id = ? ORDER BY created_at DESC",
        [userId],
      );
  return rows.map((row) => ({
    id: row.id,
    itemId: row.library_item_id,
    body: row.body,
    page: row.page == null ? null : asInt(row.page),
    createdAt: row.created_at,
  }));
}

export async function addQuote(userId: string, itemId: string, body: string, page: number | null): Promise<QuoteView> {
  const item = await queryOne<{ id: string }>("SELECT id FROM library_items WHERE id = ? AND user_id = ?", [itemId, userId]);
  if (!item) {
    const error = new Error("Book not found");
    (error as Error & { status: number }).status = 404;
    throw error;
  }
  const text = body.trim().slice(0, 500);
  if (!text) {
    const error = new Error("Write the quote first.");
    (error as Error & { status: number }).status = 400;
    throw error;
  }
  const id = newId();
  const stamp = nowIso();
  const pageValue = page == null || !Number.isFinite(page) ? null : Math.max(1, Math.round(page));
  await query(
    "INSERT INTO quotes (id, user_id, library_item_id, body, page, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [id, userId, itemId, text, pageValue, stamp],
  );
  return { id, itemId, body: text, page: pageValue, createdAt: stamp };
}

export async function deleteQuote(userId: string, quoteId: string): Promise<void> {
  await query("DELETE FROM quotes WHERE id = ? AND user_id = ?", [quoteId, userId]);
}
