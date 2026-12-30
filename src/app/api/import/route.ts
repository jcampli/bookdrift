import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { parseLibraryCsv } from "@/lib/csv";
import { isSqliteExport, parseKoboSqlite } from "@/lib/kobo";
import { assertSameOrigin, errorResponse, json } from "@/lib/http";
import { addToLibrary, updateLibraryItem, upsertWork } from "@/lib/library";
import { markImported } from "@/lib/milestones";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "Attach a CSV or Kobo export." }, 400);
    if (file.size > 40_000_000) return json({ error: "That file is larger than 40 MB." }, 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const parsed = isSqliteExport(bytes) ? parseKoboSqlite(bytes) : parseLibraryCsv(new TextDecoder().decode(bytes));
    if (!parsed.books.length) return json({ error: "No books found in that file." }, 400);
    let imported = 0;
    for (const book of parsed.books) {
      const ids = await upsertWork({
        title: book.title,
        authors: book.authors,
        year: book.year,
        isbn13: book.isbn13,
        publisher: book.publisher,
        pageCount: book.pages,
      });
      const item = await addToLibrary(user.id, ids.workId, ids.editionId, book.status);
      await updateLibraryItem(user.id, item.itemId, {
        status: book.status,
        rating: book.rating,
        notes: book.notes,
        customShelves: book.shelves,
        progress: book.status === "finished" ? 100 : book.progress ?? undefined,
        totalPages: book.pages,
        owned: book.status === "finished" || book.status === "reading" ? true : undefined,
      });
      imported += 1;
    }
    await markImported(user.id);
    return json({ imported, skipped: parsed.skipped, format: parsed.format });
  } catch (error) {
    return errorResponse(error);
  }
}
