import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, logAudit } from "@/lib/db";

export const SESSION_COOKIE = "bbs_admin";
const SESSION_HOURS = 8;
const REMEMBER_HOURS = 24 * 30;
const MAX_ATTEMPTS = 8;
const ATTEMPT_WINDOW_MINUTES = 15;

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function userCount(): Promise<number> {
  const row = (await getDb().prepare("SELECT COUNT(*) AS n FROM users").get()) as { n: number };
  return Number(row.n);
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  role?: string;
}): Promise<AdminUser> {
  const email = input.email.trim().toLowerCase();
  const created = new Date().toISOString();
  const result = await getDb()
    .prepare(
      `INSERT INTO users (name, email, role, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(input.name.trim(), email, input.role ?? "owner", hashPassword(input.password), created);
  await logAudit(email, "user.create", `role=${input.role ?? "owner"}`);
  return { id: Number(result.lastInsertRowid), name: input.name.trim(), email, role: input.role ?? "owner" };
}

export type IssuedSession = { token: string; expires: Date };

/**
 * Writes the session row and returns the raw token, so a route handler can put
 * it on its own response cookie: a native form POST must not depend on the
 * server-action cookie jar.
 */
export async function issueSession(
  user: AdminUser,
  options: { remember?: boolean; userAgent?: string } = {}
): Promise<IssuedSession> {
  const token = randomBytes(32).toString("base64url");
  const hours = options.remember ? REMEMBER_HOURS : SESSION_HOURS;
  const now = new Date();
  const expires = new Date(now.getTime() + hours * 3600 * 1000);

  await getDb()
    .prepare(
      `INSERT INTO sessions (token_hash, user_id, created_at, expires_at, user_agent)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(hashToken(token), user.id, now.toISOString(), expires.toISOString(), options.userAgent ?? "");

  return { token, expires };
}

export async function revokeSession(token: string): Promise<void> {
  await getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}

/** Changes one password and ends every other session, keeping this browser signed in. */
export async function setPassword(
  userId: number,
  password: string,
  actor: string,
  keepToken?: string
): Promise<void> {
  const db = getDb();
  await db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), userId);
  if (keepToken) {
    await db
      .prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?")
      .run(userId, hashToken(keepToken));
  } else {
    await db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  }
  await logAudit(actor, "user.password", `user=${userId}`);
}

export async function currentSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function currentUser(): Promise<AdminUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = (await getDb()
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(hashToken(token))) as
    | { id: number; name: string; email: string; role: string; expires_at: string }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
    return null;
  }
  return { id: Number(row.id), name: row.name, email: row.email, role: row.role };
}

export async function requireUser(): Promise<AdminUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function signIn(email: string, password: string): Promise<AdminUser | null> {
  const row = (await getDb()
    .prepare("SELECT id, name, email, role, password_hash FROM users WHERE email = ?")
    .get(email.trim().toLowerCase())) as
    | { id: number; name: string; email: string; role: string; password_hash: string }
    | undefined;
  if (!row) return null;
  if (!verifyPassword(password, row.password_hash)) return null;
  return { id: Number(row.id), name: row.name, email: row.email, role: row.role };
}

export async function attemptsBlocked(email: string): Promise<boolean> {
  const since = new Date(Date.now() - ATTEMPT_WINDOW_MINUTES * 60 * 1000).toISOString();
  const row = (await getDb()
    .prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE email = ? AND ok = 0 AND at > ?")
    .get(email.trim().toLowerCase(), since)) as { n: number };
  return Number(row.n) >= MAX_ATTEMPTS;
}

export async function recordAttempt(email: string, ok: boolean): Promise<void> {
  await getDb()
    .prepare("INSERT INTO login_attempts (email, at, ok) VALUES (?, ?, ?)")
    .run(email.trim().toLowerCase(), new Date().toISOString(), ok ? 1 : 0);
}

export function isSuperAdmin(user: Pick<AdminUser, "role"> | null): boolean {
  return user?.role === "super_admin";
}

export async function requireSuperAdmin(): Promise<AdminUser> {
  const user = await requireUser();
  if (!isSuperAdmin(user)) redirect("/admin");
  return user;
}

export type DeskUser = AdminUser & { created_at: string; sessions: number };

export async function listUsers(): Promise<DeskUser[]> {
  const rows = (await getDb()
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.created_at, COUNT(s.token_hash) AS sessions
       FROM users u LEFT JOIN sessions s ON s.user_id = u.id AND s.expires_at > ?
       GROUP BY u.id ORDER BY u.id`
    )
    .all(new Date().toISOString())) as DeskUser[];
  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role),
    created_at: String(row.created_at),
    sessions: Number(row.sessions),
  }));
}

export async function countSuperAdmins(): Promise<number> {
  const row = (await getDb()
    .prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'super_admin'")
    .get()) as { n: number };
  return Number(row.n);
}

export async function setRole(userId: number, role: "super_admin" | "owner", actor: string): Promise<void> {
  await getDb().prepare("UPDATE users SET role = ? WHERE id = ?").run(role, userId);
  await logAudit(actor, "user.role", `user=${userId} role=${role}`);
}

export async function revokeUserSessions(userId: number, actor: string): Promise<void> {
  await getDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  await logAudit(actor, "user.signout", `user=${userId}`);
}

export async function revokeOtherSessions(keepUserId: number, actor: string): Promise<void> {
  await getDb().prepare("DELETE FROM sessions WHERE user_id <> ?").run(keepUserId);
  await logAudit(actor, "user.signout-others", `kept=${keepUserId}`);
}

export async function revokeNonSuperSessions(): Promise<void> {
  await getDb()
    .prepare(
      `DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE role <> 'super_admin')`
    )
    .run();
}

export type DeskSession = {
  id: number;
  userId: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
  expires_at: string;
  user_agent: string;
  current: boolean;
};

/** Every live session across the desk, newest first, with this browser marked. */
export async function listSessions(currentToken?: string): Promise<DeskSession[]> {
  const currentHash = currentToken ? hashToken(currentToken) : "";
  const rows = (await getDb()
    .prepare(
      `SELECT s.rowid AS id, u.id AS userId, u.name, u.email, u.role,
              s.created_at, s.expires_at, s.user_agent, s.token_hash
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.expires_at > ?
       ORDER BY s.created_at DESC`
    )
    .all(new Date().toISOString())) as (Omit<DeskSession, "current"> & { token_hash: string })[];
  return rows.map(({ token_hash, ...rest }) => ({
    ...rest,
    id: Number(rest.id),
    userId: Number(rest.userId),
    current: currentHash !== "" && token_hash === currentHash,
  }));
}

export async function revokeSessionRow(id: number, actor: string): Promise<void> {
  await getDb().prepare("DELETE FROM sessions WHERE rowid = ?").run(id);
  await logAudit(actor, "user.session-revoke", `session=${id}`);
}

export async function deleteUser(id: number, actor: string): Promise<void> {
  const db = getDb();
  await db.prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
  await db.prepare("DELETE FROM users WHERE id = ?").run(id);
  await logAudit(actor, "user.delete", `user=${id}`);
}
