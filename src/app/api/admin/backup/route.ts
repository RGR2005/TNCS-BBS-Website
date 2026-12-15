import { readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { currentUser } from "@/lib/auth";
import { backupTo } from "@/lib/db";

export const runtime = "nodejs";

/**
 * A consistent copy of the whole database as one SQLite file: taken with
 * SQLite's own `VACUUM INTO` on this machine, or copied out of Turso online.
 * It contains the admin accounts (hashed) and the saved mail credentials, which
 * is why it is only ever sent to a signed-in session.
 */
export async function GET(): Promise<Response> {
  const user = await currentUser();
  if (!user) return new Response("Not found", { status: 404 });

  const target = join(tmpdir(), `bbs-backup-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
  try {
    await backupTo(target);
    const file = await readFile(target);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    return new Response(new Uint8Array(file), {
      headers: {
        "content-type": "application/vnd.sqlite3",
        "content-disposition": `attachment; filename="bbs-backup-${stamp}.db"`,
        "content-length": String(file.byteLength),
        "cache-control": "no-store",
      },
    });
  } finally {
    await unlink(target).catch(() => {});
  }
}
