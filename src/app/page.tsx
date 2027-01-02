import { redirect } from "next/navigation";
import { RoomPage } from "@/components/RoomPage";
import { getSessionUser } from "@/lib/auth";
import { billingState } from "@/lib/billing-state";
import { ensureReady } from "@/lib/boot";
import { listLibrary } from "@/lib/library";
import { listUnlocks } from "@/lib/milestones";
import { repairOnboarding } from "@/lib/onboarding";
import { listRooms } from "@/lib/shelves";

export default async function Page() {
  await ensureReady();
  const session = await getSessionUser();
  if (!session) redirect("/login");
  const user = await repairOnboarding(session);
  const [rooms, books, trinkets, billing] = await Promise.all([
    listRooms(user.id),
    listLibrary(user.id),
    listUnlocks(user.id),
    billingState(user.id),
  ]);
  return (
    <RoomPage
      initialShelf={{ rooms, books, trinkets, billing }}
      initialAuthed
      initialOnboarding={rooms.length === 0}
      initialDisplayName={user.displayName}
      initialUserId={user.id}
    />
  );
}
