import { getSessionUser, requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, clientIp, errorResponse, json, rateLimit, readJson } from "@/lib/http";
import {
  addOverride,
  createManualRelease,
  followName,
  listFollows,
  listReleasesForUser,
  syncFollowedAuthors,
  unwatchRelease,
  watchRelease,
} from "@/lib/releases";

export async function GET() {
  try {
    await ensureReady();
    const user = await getSessionUser();
    const releases = await listReleasesForUser(user?.id ?? null);
    const follows = user ? await listFollows(user.id) : [];
    return json({ releases, follows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    if (!rateLimit(`release:${user.id}:${clientIp(request)}`, 40, 15 * 60 * 1000)) {
      return json({ error: "Too many release updates. Try again in a few minutes." }, 429);
    }
    const body = await readJson<{
      action?: string;
      releaseId?: string;
      kind?: "author" | "series";
      name?: string;
      releaseDate?: string;
      note?: string;
      scope?: "personal" | "community";
      title?: string;
      authors?: string;
      series?: string;
    }>(request);

    if (body.action === "watch" && body.releaseId) await watchRelease(user.id, body.releaseId);
    else if (body.action === "unwatch" && body.releaseId) await unwatchRelease(user.id, body.releaseId);
    else if (body.action === "follow" && body.name) await followName(user.id, body.kind === "series" ? "series" : "author", body.name);
    else if (body.action === "override" && body.releaseId && body.releaseDate) {
      await addOverride({
        userId: user.id,
        releaseId: body.releaseId,
        releaseDate: body.releaseDate,
        note: body.note ?? "",
        scope: body.scope === "community" ? "community" : "personal",
      });
    } else if (body.action === "manual" && body.title && body.releaseDate) {
      const id = await createManualRelease({
        title: body.title,
        authors: (body.authors ?? "").split(",").map((part) => part.trim()).filter(Boolean),
        series: body.series ?? "",
        releaseDate: body.releaseDate,
      });
      await watchRelease(user.id, id);
    } else if (body.action === "sync") {
      const added = await syncFollowedAuthors(user.id);
      return json({ added, releases: await listReleasesForUser(user.id), follows: await listFollows(user.id) });
    } else {
      return json({ error: "Unknown release action." }, 400);
    }

    return json({ releases: await listReleasesForUser(user.id), follows: await listFollows(user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
