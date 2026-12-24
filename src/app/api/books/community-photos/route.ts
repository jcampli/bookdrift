import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import {
  applyCommunityPhoto,
  applyCopyPhoto,
  bookPhotoKeys,
  cleanImageData,
  isPhotoKind,
  keysForBook,
  listCommunityPhotos,
  publishCommunityPhoto,
  type PhotoKind,
} from "@/lib/community-photos";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";
import { getLibraryItem } from "@/lib/library";

export async function GET(request: Request) {
  try {
    await ensureReady();
    const user = await requireUser();
    const url = new URL(request.url);
    const kindParam = url.searchParams.get("kind");
    const kind = isPhotoKind(kindParam) ? kindParam : null;
    const itemId = url.searchParams.get("itemId");
    let keys = bookPhotoKeys({
      isbn13: url.searchParams.get("isbn"),
      olKey: url.searchParams.get("olKey"),
      workId: url.searchParams.get("workId"),
      title: url.searchParams.get("title"),
      author: url.searchParams.get("author"),
    });
    if (itemId) keys = (await keysForBook(user.id, itemId)).keys;
    const photos = await listCommunityPhotos(user.id, keys, kind);
    return json({ photos });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{
      itemId?: string;
      kind?: string;
      imageData?: string;
      share?: boolean;
      editionLabel?: string;
      communityPhotoId?: string;
      remove?: boolean;
    }>(request);
    const itemId = body.itemId?.trim() ?? "";
    if (!itemId) return json({ error: "Choose a book." }, 400);

    if (body.communityPhotoId) {
      const book = await applyCommunityPhoto(user.id, itemId, body.communityPhotoId);
      return json({ book });
    }

    if (!isPhotoKind(body.kind)) return json({ error: "Choose a spine, sprayed edge, or cover photo." }, 400);
    const kind = body.kind as PhotoKind;
    if (body.remove) {
      const book = await applyCopyPhoto(user.id, itemId, kind, "");
      return json({ book });
    }

    const imageData = cleanImageData(body.imageData ?? "");
    const { keys } = await keysForBook(user.id, itemId);
    const book = await applyCopyPhoto(user.id, itemId, kind, imageData);
    let communityPhotoId: string | null = null;
    if (body.share !== false) {
      communityPhotoId = await publishCommunityPhoto({
        userId: user.id,
        keys,
        kind,
        imageData,
        editionLabel: body.editionLabel,
      });
    }
    return json({ book: (await getLibraryItem(user.id, itemId)) ?? book, communityPhotoId });
  } catch (error) {
    return errorResponse(error);
  }
}
