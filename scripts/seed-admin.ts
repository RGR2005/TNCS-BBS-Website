import { randomBytes, scryptSync } from "node:crypto";
import { getDb, logAudit } from "../src/lib/db.ts";

const email = (process.env.ADMIN_EMAIL ?? "admin@bbs.com").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? "admin";
const name = process.env.ADMIN_NAME ?? "BBS Admin";

function hashPassword(value: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(value, salt, 64).toString("hex")}`;
}

const db = getDb();
const existing = (await db.prepare("SELECT id FROM users WHERE email = ?").get(email)) as
  | { id: number }
  | undefined;

if (existing) {
  await db
    .prepare("UPDATE users SET name = ?, role = 'owner', password_hash = ? WHERE id = ?")
    .run(name, hashPassword(password), existing.id);
  await db.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id);
  console.log(`Updated owner ${email} (id ${existing.id}).`);
} else {
  const created = new Date().toISOString();
  const result = await db
    .prepare(
      `INSERT INTO users (name, email, role, password_hash, created_at)
       VALUES (?, ?, 'owner', ?, ?)`
    )
    .run(name, email, hashPassword(password), created);
  console.log(`Created owner ${email} (id ${Number(result.lastInsertRowid)}).`);
}

await logAudit(email, "user.seed", "scripts/seed-admin.ts");
console.log(`Sign in at /admin/login with ${email}.`);
