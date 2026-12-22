import type { Metadata } from "next";
import { PublicProfile } from "@/components/PublicProfile";
import { ensureReady } from "@/lib/boot";
import { asInt, queryOne } from "@/lib/db";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  await ensureReady();
  const user = await queryOne<{ display_name: string; bio: string; profile_public: number }>(
    "SELECT display_name, bio, profile_public FROM users WHERE username = ?",
    [username.toLowerCase()],
  );
  if (!user || asInt(user.profile_public) !== 1) return { title: "Private room · Bookdrift" };
  return {
    title: `${user.display_name} · Bookdrift`,
    description: user.bio || `${user.display_name}'s reading room on Bookdrift.`,
  };
}

export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <PublicProfile username={username} />;
}
