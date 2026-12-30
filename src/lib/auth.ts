import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { newId, nowIso, query, queryOne, asInt, asString } from "./db";
import { hashPassword, verifyPassword } from "./password";

export const SESSION_COOKIE = "bookdrift_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  profilePublic: boolean;
  notifyReleaseDay: boolean;
  notifyWeeklyDigest: boolean;
  yearlyGoal: number;
  readingStreak: number;
  lastReadOn: string | null;
  onboardingComplete: boolean;
  ratingScale: "half" | "decimal";
};

type UserRow = {
  id: string;
  email: string;
  username: string;
  display_name: string;
  bio: string;
  profile_public: number;
  notify_release_day: number;
  notify_weekly_digest: number;
  yearly_goal: number | null;
  reading_streak: number | null;
  last_read_on: string | null;
  password_hash: string;
  onboarding_complete?: number | null;
  rating_scale?: string | null;
};

function mapUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    displayName: row.display_name,
    bio: row.bio,
    profilePublic: asInt(row.profile_public) === 1,
    notifyReleaseDay: asInt(row.notify_release_day) === 1,
    notifyWeeklyDigest: asInt(row.notify_weekly_digest) === 1,
    yearlyGoal: asInt(row.yearly_goal, 30) || 30,
    readingStreak: asInt(row.reading_streak),
    lastReadOn: row.last_read_on,
    onboardingComplete: asInt(row.onboarding_complete, 1) === 1,
    ratingScale: row.rating_scale === "decimal" ? "decimal" : "half",
  };
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function validUsername(value: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(value);
}

export function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 120;
}

export async function createUser(input: {
  email: string;
  username: string;
  displayName: string;
  password: string;
  bio?: string;
  profilePublic?: boolean;
}): Promise<SessionUser> {
  const id = newId();
  const passwordHash = await hashPassword(input.password);
  await query(
    `INSERT INTO users (id, email, username, display_name, password_hash, bio, profile_public, notify_release_day, notify_weekly_digest, onboarding_complete, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, 0, ?)`,
    [
      id,
      input.email.toLowerCase(),
      input.username,
      input.displayName,
      passwordHash,
      input.bio ?? "",
      input.profilePublic === false ? 0 : 1,
      nowIso(),
    ],
  );
  const row = await queryOne<UserRow>("SELECT * FROM users WHERE id = ?", [id]);
  if (!row) throw new Error("Could not create account");
  return mapUser(row);
}

export async function findUserByLogin(login: string): Promise<UserRow | null> {
  const value = login.trim().toLowerCase();
  return queryOne<UserRow>("SELECT * FROM users WHERE email = ? OR username = ?", [value, value]);
}

export async function userByUsername(username: string): Promise<SessionUser | null> {
  const row = await queryOne<UserRow>("SELECT * FROM users WHERE username = ?", [username.trim().toLowerCase()]);
  return row ? mapUser(row) : null;
}

export async function authenticate(login: string, password: string): Promise<SessionUser | null> {
  const row = await findUserByLogin(login);
  if (!row) return null;
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;
  return mapUser(row);
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await query(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
    [newId(), userId, hashToken(token), expires, nowIso()],
  );
  return token;
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return;
  await query("DELETE FROM sessions WHERE token_hash = ?", [hashToken(token)]);
}

export async function userFromToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  const row = await queryOne<UserRow & { expires_at: string }>(
    `SELECT users.*, sessions.expires_at FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = ?`,
    [hashToken(token)],
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await query("DELETE FROM sessions WHERE token_hash = ?", [hashToken(token)]);
    return null;
  }
  return mapUser(row);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  return userFromToken(jar.get(SESSION_COOKIE)?.value);
}

export function sessionCookie(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function clearSessionCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    const error = new Error("Sign in required");
    (error as Error & { status: number }).status = 401;
    throw error;
  }
  return user;
}

export function publicUser(row: {
  username: string;
  display_name: string;
  bio: string;
  profile_public: number;
}): { username: string; displayName: string; bio: string; profilePublic: boolean } {
  return {
    username: asString(row.username),
    displayName: asString(row.display_name),
    bio: asString(row.bio),
    profilePublic: asInt(row.profile_public) === 1,
  };
}
