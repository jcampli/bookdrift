import { requireUser } from "@/lib/auth";
import { bingoState, stampBingo } from "@/lib/bingo";
import { ensureReady } from "@/lib/boot";
import { assertSameOrigin, errorResponse, json, readJson } from "@/lib/http";

export async function GET() {
  try {
    await ensureReady();
    const user = await requireUser();
    return json(await bingoState(user.id));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    await ensureReady();
    const user = await requireUser();
    const body = await readJson<{ squareId?: string; bookItemId?: string }>(request);
    return json(await stampBingo(user.id, body.squareId ?? "", body.bookItemId ?? ""));
  } catch (error) {
    return errorResponse(error);
  }
}
