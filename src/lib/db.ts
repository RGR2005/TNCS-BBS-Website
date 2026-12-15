import { join } from "node:path";

/**
 * The one data store for the admin panel and the public site.
 *
 * Online (Netlify) it is a Turso database, reached over HTTPS with
 * TURSO_DATABASE_URL and TURSO_AUTH_TOKEN. Without those, it is the SQLite
 * file data/quotes.db (or QUOTE_DB_PATH) on this machine. Both speak the same
 * SQL, so the queries elsewhere do not care which one is in use.
 *
 * Every call is async: `await getDb().prepare(sql).get(...)`.
 */

export type SqlValue = string | number | bigint | null | Uint8Array;

export type RunResult = { changes: number; lastInsertRowid: number };

export interface Statement {
  get(...params: SqlValue[]): Promise<unknown>;
  all(...params: SqlValue[]): Promise<unknown[]>;
  run(...params: SqlValue[]): Promise<RunResult>;
}

export interface Db {
  prepare(sql: string): Statement;
  /** Runs one or more statements separated by semicolons, with no parameters. */
  exec(sql: string): Promise<void>;
}

type Backend = {
  all(sql: string, params: SqlValue[]): Promise<Record<string, unknown>[]>;
  run(sql: string, params: SqlValue[]): Promise<RunResult>;
  exec(sql: string): Promise<void>;
};

let ready: Promise<Backend> | null = null;

function remoteSettings(): { url: string; authToken: string } | null {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (!url) return null;
  return {
    // The fetch-based client talks HTTPS; libsql:// is the same host.
    url: url.replace(/^libsql:\/\//, "https://"),
    authToken: process.env.TURSO_AUTH_TOKEN?.trim() ?? "",
  };
}

async function openRemote(settings: { url: string; authToken: string }): Promise<Backend> {
  const { createClient } = await import("@libsql/client/web");
  const client = createClient({ url: settings.url, authToken: settings.authToken });
  const rowsOf = (result: { columns: string[]; rows: ArrayLike<unknown>[] }) =>
    result.rows.map((row) =>
      Object.fromEntries(result.columns.map((column, index) => [column, row[index]]))
    );
  return {
    async all(sql, params) {
      return rowsOf(await client.execute({ sql, args: params }));
    },
    async run(sql, params) {
      const result = await client.execute({ sql, args: params });
      return {
        changes: result.rowsAffected,
        lastInsertRowid: Number(result.lastInsertRowid ?? 0),
      };
    },
    async exec(sql) {
      await client.executeMultiple(sql);
    },
  };
}

async function openLocal(): Promise<Backend> {
  if (process.env.BBS_HOST === "netlify") {
    throw new Error("TURSO_DATABASE_URL is not set: the online site needs its Turso database.");
  }
  const { DatabaseSync } = await import("node:sqlite");
  const { mkdirSync } = await import("node:fs");
  const { dirname } = await import("node:path");
  const path =
    process.env.QUOTE_DB_PATH || join(/*turbopackIgnore: true*/ process.cwd(), "data", "quotes.db");
  mkdirSync(/*turbopackIgnore: true*/ dirname(path), { recursive: true });
  const db = new DatabaseSync(/*turbopackIgnore: true*/ path);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  return {
    async all(sql, params) {
      return db.prepare(sql).all(...params) as Record<string, unknown>[];
    },
    async run(sql, params) {
      const result = db.prepare(sql).run(...params);
      return { changes: Number(result.changes), lastInsertRowid: Number(result.lastInsertRowid) };
    },
    async exec(sql) {
      db.exec(sql);
    },
  };
}

async function open(): Promise<Backend> {
  const remote = remoteSettings();
  const backend = remote ? await openRemote(remote) : await openLocal();
  await migrate(backend);
  return backend;
}

function backend(): Promise<Backend> {
  if (!ready) {
    ready = open().catch((error) => {
      // A failed open (network, bad token) is retried on the next query.
      ready = null;
      throw error;
    });
  }
  return ready;
}

const db: Db = {
  prepare(sql: string): Statement {
    return {
      async get(...params) {
        const rows = await (await backend()).all(sql, params);
        return rows[0];
      },
      async all(...params) {
        return (await backend()).all(sql, params);
      },
      async run(...params) {
        return (await backend()).run(sql, params);
      },
    };
  },
  async exec(sql: string) {
    await (await backend()).exec(sql);
  },
};

/** One shared handle; the connection opens and the schema is checked on first use. */
export function getDb(): Db {
  return db;
}

/** Where the data lives, for the settings screen. Never includes the token. */
export function dbPath(): string {
  const remote = remoteSettings();
  if (remote) return remote.url.replace(/^https:\/\//, "libsql://");
  return process.env.QUOTE_DB_PATH || "data/quotes.db";
}

const SCHEMA = `
    CREATE TABLE IF NOT EXISTS quote_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      company TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      scope TEXT NOT NULL,
      tonnage TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'owner',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      user_agent TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      at TEXT NOT NULL,
      ok INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS content (
      key TEXT PRIMARY KEY,
      draft TEXT NOT NULL DEFAULT '',
      published TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      published_at TEXT
    );

    CREATE TABLE IF NOT EXISTS content_revisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL,
      value TEXT NOT NULL DEFAULT '',
      actor TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS folders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER REFERENCES folders(id) ON DELETE CASCADE,
      cover_path TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      folder_id INTEGER REFERENCES folders(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      mime TEXT NOT NULL,
      bytes INTEGER NOT NULL,
      alt TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS enquiry_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_id INTEGER NOT NULL,
      author TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS brand_assets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slot TEXT NOT NULL DEFAULT 'extra',
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      mime TEXT NOT NULL,
      bytes INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_control (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      updated_by TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS section_layout (
      section_key TEXT PRIMARY KEY,
      label TEXT NOT NULL DEFAULT '',
      hidden INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS custom_sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      page TEXT NOT NULL,
      kind TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      hidden INTEGER NOT NULL DEFAULT 0,
      data TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS sample_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL UNIQUE,
      visitor_id TEXT NOT NULL,
      started_at TEXT NOT NULL,
      last_seen TEXT NOT NULL,
      entry_path TEXT NOT NULL DEFAULT '/',
      exit_path TEXT NOT NULL DEFAULT '/',
      pages INTEGER NOT NULL DEFAULT 1,
      seconds INTEGER NOT NULL DEFAULT 0,
      scroll INTEGER NOT NULL DEFAULT 0,
      referrer TEXT NOT NULL DEFAULT '',
      ref_host TEXT NOT NULL DEFAULT '',
      utm_source TEXT NOT NULL DEFAULT '',
      utm_medium TEXT NOT NULL DEFAULT '',
      utm_campaign TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      region TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      device TEXT NOT NULL DEFAULT 'desktop',
      browser TEXT NOT NULL DEFAULT '',
      os TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT '',
      timezone TEXT NOT NULL DEFAULT '',
      screen TEXT NOT NULL DEFAULT '',
      ip_hash TEXT NOT NULL DEFAULT '',
      ua TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS visit_pages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      path TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      entered_at TEXT NOT NULL,
      seconds INTEGER NOT NULL DEFAULT 0,
      scroll INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS visit_geo (
      ip_hash TEXT PRIMARY KEY,
      country TEXT NOT NULL DEFAULT '',
      region TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_brand_slot ON brand_assets(slot, visible, id DESC);
    CREATE INDEX IF NOT EXISTS idx_visits_started ON visits(started_at);
    CREATE INDEX IF NOT EXISTS idx_visits_seen ON visits(last_seen);
    CREATE INDEX IF NOT EXISTS idx_visits_visitor ON visits(visitor_id);
    CREATE INDEX IF NOT EXISTS idx_visit_pages_session ON visit_pages(session_id, id);
    CREATE INDEX IF NOT EXISTS idx_media_folder ON media(folder_id);
    CREATE INDEX IF NOT EXISTS idx_notes_quote ON enquiry_notes(quote_id);
    CREATE INDEX IF NOT EXISTS idx_attempts_email ON login_attempts(email, at);
    CREATE INDEX IF NOT EXISTS idx_revisions_key ON content_revisions(key, id DESC);
`;

/** Columns the tables gained after they were first created; added once when missing. */
const ADDED_COLUMNS: Array<[table: string, column: string, type: string]> = [
  // Enquiry workflow columns live on the existing lead table.
  ["quote_requests", "status", "TEXT NOT NULL DEFAULT 'new'"],
  ["quote_requests", "priority", "TEXT NOT NULL DEFAULT 'normal'"],
  ["quote_requests", "assignee", "TEXT NOT NULL DEFAULT ''"],
  ["quote_requests", "follow_up_at", "TEXT NOT NULL DEFAULT ''"],
  ["quote_requests", "location", "TEXT NOT NULL DEFAULT ''"],
  ["quote_requests", "needed_by", "TEXT NOT NULL DEFAULT ''"],
  ["quote_requests", "source", "TEXT NOT NULL DEFAULT 'website'"],
  ["quote_requests", "notified_at", "TEXT NOT NULL DEFAULT ''"],
  ["quote_requests", "notify_error", "TEXT NOT NULL DEFAULT ''"],
  // The file library carries client-facing details: a slug and blurb for the
  // public sample pages, and per-file captions with a published flag.
  ["folders", "slug", "TEXT NOT NULL DEFAULT ''"],
  ["folders", "description", "TEXT NOT NULL DEFAULT ''"],
  ["folders", "sort_order", "INTEGER NOT NULL DEFAULT 0"],
  ["folders", "published", "INTEGER NOT NULL DEFAULT 1"],
  ["folders", "category_id", "INTEGER NOT NULL DEFAULT 0"],
  ["media", "preview_path", "TEXT NOT NULL DEFAULT ''"],
  ["media", "title", "TEXT NOT NULL DEFAULT ''"],
  ["media", "description", "TEXT NOT NULL DEFAULT ''"],
  ["media", "sheet_no", "TEXT NOT NULL DEFAULT ''"],
  ["media", "sort_order", "INTEGER NOT NULL DEFAULT 0"],
  ["media", "published", "INTEGER NOT NULL DEFAULT 1"],
  // The section layout gained a per-device switch and an explicit order.
  ["section_layout", "hide_on", "TEXT NOT NULL DEFAULT ''"],
  ["section_layout", "position", "INTEGER NOT NULL DEFAULT -1"],
];

async function migrate(store: Backend): Promise<void> {
  await store.exec(SCHEMA);

  // One query lists every existing column, so a database that is already up to
  // date costs a single round trip here instead of one per column.
  const existing = await store.all(
    `SELECT m.name AS tbl, p.name AS col
     FROM sqlite_master m, pragma_table_info(m.name) p
     WHERE m.type = 'table'`,
    []
  );
  const have = new Set(existing.map((row) => `${row.tbl}.${row.col}`));
  for (const [table, column, type] of ADDED_COLUMNS) {
    if (!have.has(`${table}.${column}`)) {
      await store.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
    }
  }

  // The super admin role: the oldest account becomes the super admin when the
  // desk has none, so the control page is always reachable.
  await store.run(
    `UPDATE users SET role = 'super_admin'
     WHERE id = (SELECT MIN(id) FROM users)
       AND NOT EXISTS (SELECT 1 FROM users WHERE role = 'super_admin')`,
    []
  );
}

/**
 * Writes a complete, consistent SQLite copy of the store to `target` (a path
 * that does not exist yet). Locally that is SQLite's own VACUUM INTO; online
 * the schema and every row are copied out of Turso into a fresh file.
 */
export async function backupTo(target: string): Promise<void> {
  if (!remoteSettings()) {
    await getDb().prepare("VACUUM INTO ?").run(target);
    return;
  }
  const source = await backend();
  const { DatabaseSync } = await import("node:sqlite");
  const copy = new DatabaseSync(target);
  // A backup is a faithful copy: older rows may point at parents that were
  // deleted before foreign keys were enforced, and they must still be copied.
  copy.exec("PRAGMA foreign_keys = OFF");
  try {
    const schema = (await source.all(
      `SELECT type, name, sql FROM sqlite_master
       WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_litestream%'
       ORDER BY CASE type WHEN 'table' THEN 0 ELSE 1 END, name`,
      []
    )) as Array<{ type: string; name: string; sql: string }>;
    for (const item of schema.filter((entry) => entry.type === "table")) copy.exec(item.sql);

    const toValue = (value: unknown): SqlValue =>
      value instanceof ArrayBuffer ? new Uint8Array(value) : (value as SqlValue);
    for (const table of schema.filter((entry) => entry.type === "table")) {
      const rows = await source.all(`SELECT * FROM "${table.name}"`, []);
      if (!rows.length) continue;
      const columns = Object.keys(rows[0]);
      const insert = copy.prepare(
        `INSERT INTO "${table.name}" (${columns.map((column) => `"${column}"`).join(", ")})
         VALUES (${columns.map(() => "?").join(", ")})`
      );
      copy.exec("BEGIN");
      for (const row of rows) insert.run(...columns.map((column) => toValue(row[column])));
      copy.exec("COMMIT");
    }

    // AUTOINCREMENT counters, so new ids keep climbing after a restore.
    const sequences = (await source.all("SELECT name, seq FROM sqlite_sequence", []).catch(() => [])) as Array<{
      name: string;
      seq: number;
    }>;
    if (sequences.length) {
      copy.exec("DELETE FROM sqlite_sequence");
      const insert = copy.prepare("INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)");
      for (const row of sequences) insert.run(row.name, Number(row.seq));
    }

    for (const item of schema.filter((entry) => entry.type !== "table")) copy.exec(item.sql);
  } finally {
    copy.close();
  }
}

export async function logAudit(actor: string, action: string, detail = ""): Promise<void> {
  await getDb()
    .prepare("INSERT INTO audit_log (actor, action, detail, created_at) VALUES (?, ?, ?, ?)")
    .run(actor, action, detail, new Date().toISOString());
}
