import { getSessionUser } from "@/lib/auth";
import { ensureReady } from "@/lib/boot";
import { errorResponse, json } from "@/lib/http";
import { repairOnboarding } from "@/lib/onboarding";

export async function GET() {
  try {
    await ensureReady();
    const session = await getSessionUser();
    const user = session ? await repairOnboarding(session) : null;
    return json({ user });
  } catch (error) {
    return errorResponse(error);
  }
}
