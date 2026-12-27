import { requireUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json } from "@/lib/http";
import { applyKindleImport, previewKindleImport } from "@/lib/kindle-apply";
import { decodeKindleUpload, parseKindleFile } from "@/lib/kindle-import";
import { markImported } from "@/lib/milestones";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "Attach a Kindle export." }, 400);
    if (file.size > 4_000_000) return json({ error: "That file is larger than 4 MB." }, 413);
    const text = decodeKindleUpload(Buffer.from(await file.arrayBuffer()));
    const parsed = parseKindleFile(file.name || "kindle.txt", text);
    if (!parsed.books.length && !parsed.clips.length) return json({ error: "No Kindle books or highlights found in that file." }, 400);
    const commit = String(form.get("commit") ?? "") === "1";
    const summary = commit ? await applyKindleImport(user.id, parsed) : await previewKindleImport(user.id, parsed);
    if (commit) await markImported(user.id);
    return json({ preview: !commit, summary });
  } catch (error) {
    return errorResponse(error);
  }
}
