import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { addPlaylist, deletePlaylist, listPlaylists } from "@/lib/playlists";

export async function GET(request: Request) {
  try {
    await ensureReady();
    const user = await requireUser();
    const bookItemId = new URL(request.url).searchParams.get("bookItemId");
    return json({ playlists: await listPlaylists(user.id, bookItemId) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ url?: string; title?: string; bookItemId?: string | null }>(request);
    const playlist = await addPlaylist(user.id, {
      url: body.url ?? "",
      title: body.title,
      bookItemId: body.bookItemId,
    });
    return json({ playlist });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    let id = new URL(request.url).searchParams.get("id") || "";
    if (!id) {
      const body = await readJson<{ id?: string }>(request);
      id = body.id ?? "";
    }
    if (!id) return json({ error: "Choose a playlist to remove." }, 400);
    await deletePlaylist(user.id, id);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
