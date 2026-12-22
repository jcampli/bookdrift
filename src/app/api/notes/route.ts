import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { addNote, deleteNote, listNotes } from "@/lib/notes";

export async function GET(request: Request) {
  try {
    await ensureReady();
    const user = await requireUser();
    const itemId = new URL(request.url).searchParams.get("itemId") ?? "";
    if (!itemId) return json({ error: "Choose a book." }, 400);
    return json({ notes: await listNotes(user.id, itemId) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ itemId?: string; kind?: string; name?: string; note?: string }>(request);
    const note = await addNote(user.id, {
      bookItemId: body.itemId ?? "",
      kind: body.kind ?? "",
      name: body.name ?? "",
      note: body.note ?? "",
    });
    return json({ note });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const id = new URL(request.url).searchParams.get("id") ?? "";
    if (!id) return json({ error: "Choose a note to remove." }, 400);
    await deleteNote(user.id, id);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
