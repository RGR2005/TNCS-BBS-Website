import { currentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

/**
 * Everything editable, as one readable JSON file: copy lines, layout, built
 * sections, sample catalogue, media rows and settings. Password hashes and any
 * stored credential are left out on purpose — this file is meant to be moved
 * between machines and kept around, so it must not carry secrets.
 */

const TABLES = [
  "content",
  "content_revisions",
  "settings",
  "section_layout",
  "custom_sections",
  "sample_categories",
  "folders",
  "media",
  "brand_assets",
  "site_control",
  "quote_requests",
  "enquiry_notes",
] as const;

const SECRET = /(pass|secret|token|key|smtp|resend|credential|auth)/i;

export async function GET(): Promise<Response> {
  const user = await currentUser();
  if (!user) return new Response("Not found", { status: 404 });

  const db = getDb();
  const dump: Record<string, unknown[]> = {};

  for (const table of TABLES) {
    const rows = (await db.prepare(`SELECT * FROM ${table}`).all()) as Record<string, unknown>[];
    dump[table] = rows.map((row) => {
      const clean: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(row)) {
        if (SECRET.test(key)) continue;
        clean[key] = value;
      }
      return clean;
    });
  }

  dump.users = (await db.prepare("SELECT id, name, email, role, created_at FROM users").all()) ?? [];

  const body = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      exportedBy: user.email,
      note: "Copy lines, layout, built sections, catalogue, media and settings. No passwords, no mail credentials.",
      tables: dump,
    },
    null,
    2
  );

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="bbs-content-${stamp}.json"`,
      "cache-control": "no-store",
    },
  });
}
