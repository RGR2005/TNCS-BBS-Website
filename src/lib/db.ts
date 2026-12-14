import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const DB_PATH = resolve(process.env.QUOTE_DB_PATH ?? "data/quotes.db");

let db: DatabaseSync | null = null;

/**
 * One connection for the whole server process. The admin panel and the public
 * quote endpoint share the same file, so both go through here.
 */
export function getDb(): DatabaseSync {
  if (db) return db;
  mkdirSync(dirname(DB_PATH), { recursive: true });
  const opened = new DatabaseSync(DB_PATH);
  opened.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  migrate(opened);
  db = opened;
  return db;
}

export function dbPath(): string {
  return DB_PATH;
}

function migrate(store: DatabaseSync): void {
  store.exec(`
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
  `);

  // Enquiry workflow columns live on the existing lead table; add them once.
  addColumn(store, "quote_requests", "status", "TEXT NOT NULL DEFAULT 'new'");
  addColumn(store, "quote_requests", "priority", "TEXT NOT NULL DEFAULT 'normal'");
  addColumn(store, "quote_requests", "assignee", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "quote_requests", "follow_up_at", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "quote_requests", "location", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "quote_requests", "needed_by", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "quote_requests", "source", "TEXT NOT NULL DEFAULT 'website'");
  addColumn(store, "quote_requests", "notified_at", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "quote_requests", "notify_error", "TEXT NOT NULL DEFAULT ''");

  // The file library carries client-facing details that the folder tables
  // gained later: a slug and blurb for the public sample pages, and per-file
  // captions with a published flag.
  addColumn(store, "folders", "slug", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "folders", "description", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "folders", "sort_order", "INTEGER NOT NULL DEFAULT 0");
  addColumn(store, "folders", "published", "INTEGER NOT NULL DEFAULT 1");
  addColumn(store, "folders", "category_id", "INTEGER NOT NULL DEFAULT 0");
  addColumn(store, "media", "preview_path", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "media", "title", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "media", "description", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "media", "sheet_no", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "media", "sort_order", "INTEGER NOT NULL DEFAULT 0");
  addColumn(store, "media", "published", "INTEGER NOT NULL DEFAULT 1");

  // The section layout gained a per-device switch and an explicit order.
  addColumn(store, "section_layout", "hide_on", "TEXT NOT NULL DEFAULT ''");
  addColumn(store, "section_layout", "position", "INTEGER NOT NULL DEFAULT -1");

  // The super admin role: the oldest account becomes the super admin when the
  // desk has none, so the control page is always reachable.
  store
    .prepare(
      `UPDATE users SET role = 'super_admin'
       WHERE id = (SELECT MIN(id) FROM users)
         AND NOT EXISTS (SELECT 1 FROM users WHERE role = 'super_admin')`
    )
    .run();
}

function addColumn(store: DatabaseSync, table: string, column: string, type: string): void {
  const columns = store.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (columns.some((c) => c.name === column)) return;
  store.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
}

export function logAudit(actor: string, action: string, detail = ""): void {
  getDb()
    .prepare("INSERT INTO audit_log (actor, action, detail, created_at) VALUES (?, ?, ?, ?)")
    .run(actor, action, detail, new Date().toISOString());
}
