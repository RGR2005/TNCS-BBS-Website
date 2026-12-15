import { cache } from "react";
import { getDb, logAudit, type Db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { MAX_COPY } from "@/lib/copy-limits";
import { services } from "@/lib/services";
import { STATIC_EXPORT } from "@/lib/static-mode";

export type Copy = Record<string, string>;

export type ContentPage = {
  id: string;
  label: string;
  path: string;
  note: string;
};

/**
 * Every public screen, in the order the editor lists them. The lines
 * themselves are read from the rendered page, so a page only needs an entry
 * here for its name and route — never a field inventory.
 */
export const CONTENT_PAGES: ContentPage[] = [
  {
    id: "home",
    label: "Home",
    path: "/",
    note: "Hero, the three services, the studio introduction, drawing samples, the six-stage process, standards, four questions and the closing action.",
  },
  {
    id: "about",
    label: "Who we are",
    path: "/about",
    note: "Overview, who the work is for, the US and Canadian markets, the six-stage roadmap and how a package is checked.",
  },
  {
    id: "services",
    label: "Services",
    path: "/services",
    note: "The two detailed services, the revisions section and what the studio does not offer.",
  },
  ...services.map((service) => ({
    id: `services-${service.slug}`,
    label: `Service · ${service.title}`,
    path: `/services/${service.slug}`,
    note: service.short,
  })),
  {
    id: "samples",
    label: "Drawing samples",
    path: "/samples",
    note: "The demonstration set: categories of sample sheets. The headings are editable here; the folders and files come from the Files screen.",
  },
  {
    id: "contact",
    label: "Contact",
    path: "/contact",
    note: "The enquiry form, what happens next and the four questions.",
  },
  {
    id: "standards",
    label: "Standards",
    path: "/standards",
    note: "The references the work is drawn to and what each one does — and does not — govern.",
  },
];

/**
 * Keys are dotted and stable: "about.story.p1", "hero.ctaPrimary". The original
 * pattern was lower case only, which silently rejected every camelCase key the
 * pages already use, so those lines could never be saved from the editor.
 */
const KEY_SHAPE = /^[a-zA-Z0-9][a-zA-Z0-9.\-_]{1,120}$/;

type Row = { key: string; published: string; draft: string };

async function rows(): Promise<Row[]> {
  return (await getDb()
    .prepare("SELECT key, published, draft FROM content")
    .all()) as Row[];
}

async function readPublished(): Promise<Copy> {
  const out: Copy = {};
  for (const row of await rows()) if (row.published) out[row.key] = row.published;
  return out;
}

async function readDraft(): Promise<Copy> {
  const out: Copy = {};
  for (const row of await rows()) {
    const value = row.draft || row.published;
    if (value) out[row.key] = value;
  }
  return out;
}

export const getContent = cache(async (): Promise<Copy> => readPublished());

export const getDraftContent = cache(async (): Promise<Copy> => readDraft());

/** Reads the store without the request cache, for writes that must return fresh values. */
export async function draftContent(): Promise<Copy> {
  return readDraft();
}

/**
 * Content for a public page. `?edit=1` serves the draft to a signed-in admin
 * only, so a preview can show exactly what is being edited.
 */
export async function getEditContent(edit?: string): Promise<Copy> {
  if (!STATIC_EXPORT && edit === "1" && (await currentUser())) return getDraftContent();
  return getContent();
}

export async function pendingChanges(): Promise<number> {
  const row = (await getDb()
    .prepare("SELECT COUNT(*) AS n FROM content WHERE draft <> published")
    .get()) as { n: number };
  return Number(row.n);
}

/** The lines whose draft differs from the live copy, for the review drawer. */
export async function pendingKeys(): Promise<string[]> {
  return (
    (await getDb()
      .prepare("SELECT key FROM content WHERE draft <> published ORDER BY key")
      .all()) as Array<{ key: string }>
  ).map((row) => row.key);
}

/** The live copy, read fresh; the editor diffs drafts against it. */
export async function publishedContent(): Promise<Copy> {
  return readPublished();
}

export async function lastPublishedAt(): Promise<string | null> {
  const row = (await getDb()
    .prepare("SELECT MAX(published_at) AS at FROM content")
    .get()) as { at: string | null };
  return row.at ?? null;
}

export type Revision = { id: number; value: string; actor: string; at: string };

/** Keys from the client are untrusted; the SQL below is parameterised either way. */
function uniqueKeys(keys: string[]): string[] {
  return [...new Set(keys.filter((key) => typeof key === "string" && KEY_SHAPE.test(key)))];
}

function placeholders(count: number): string {
  return Array.from({ length: count }, () => "?").join(",");
}

/** Keeps the last 50 saved values per line: enough to walk back a session. */
async function pruneRevisions(store: Db, key: string): Promise<void> {
  await store
    .prepare(
      `DELETE FROM content_revisions
       WHERE key = ?
         AND id NOT IN (
           SELECT id FROM content_revisions WHERE key = ? ORDER BY id DESC LIMIT 50
         )`
    )
    .run(key, key);
}

/**
 * Drop lines entirely so the page falls back to its own source — used when a
 * Setting that feeds a line is deliberately cleared. The editor's writer
 * keeps the published text for an empty value by design, so removal is a
 * separate operation.
 */
export async function removeLines(keys: string[]): Promise<void> {
  const store = getDb();
  const del = store.prepare("DELETE FROM content WHERE key = ?");
  for (const key of keys) await del.run(key);
}

/**
 * One line, written once. Every real change appends a revision so the drawer
 * can show earlier values and restore one.
 */
async function writeLine(
  store: Db,
  key: string,
  value: string,
  actor: string,
  now: string
): Promise<string> {
  const existing = (await store
    .prepare("SELECT draft, published FROM content WHERE key = ?")
    .get(key)) as { draft: string; published: string } | undefined;
  const published = existing?.published ?? "";
  const next = value || published;
  const before = existing?.draft || published;

  await store
    .prepare(
      `INSERT INTO content (key, draft, published, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET draft = excluded.draft, updated_at = excluded.updated_at`
    )
    .run(key, next, published, now);

  if (next !== before) {
    await store
      .prepare(
        "INSERT INTO content_revisions (key, value, actor, created_at) VALUES (?, ?, ?, ?)"
      )
      .run(key, next, actor, now);
    await pruneRevisions(store, key);
  }
  return next;
}

/**
 * Writes the given lines as drafts. Any dotted key is accepted: the editor
 * discovers keys from the rendered page, so new copy needs no server change.
 */
export async function saveDraft(
  values: Copy,
  actor: string
): Promise<{ errors: string[]; stored: Copy }> {
  const store = getDb();
  const now = new Date().toISOString();
  const errors: string[] = [];
  const stored: Copy = {};

  for (const [key, raw] of Object.entries(values)) {
    if (!KEY_SHAPE.test(key)) {
      errors.push(`"${key.slice(0, 40)}" is not a valid line key.`);
      continue;
    }
    const value = String(raw ?? "").trim();
    if (value.length > MAX_COPY) {
      errors.push(`"${key}": keep it under ${MAX_COPY} characters.`);
      continue;
    }
    stored[key] = await writeLine(store, key, value, actor, now);
  }

  const count = Object.keys(stored).length;
  if (count) await logAudit(actor, "content.draft", `${count} line${count === 1 ? "" : "s"}`);
  return { errors, stored };
}

/**
 * Publishes every changed line, or only `keys` when the drawer publishes a
 * selection. Returns the keys that actually moved.
 */
export async function publishDraft(actor: string, keys?: string[]): Promise<string[]> {
  const store = getDb();
  const now = new Date().toISOString();
  const list = keys ? uniqueKeys(keys) : null;
  if (list && list.length === 0) return [];

  const where = list
    ? `draft <> published AND key IN (${placeholders(list.length)})`
    : "draft <> published";
  const args = list ?? [];
  const changed = (await store
    .prepare(`SELECT key FROM content WHERE ${where}`)
    .all(...args)) as Array<{ key: string }>;
  if (!changed.length) return [];

  await store
    .prepare(`UPDATE content SET published = draft, published_at = ? WHERE ${where}`)
    .run(now, ...args);
  await logAudit(
    actor,
    list ? "content.publish.lines" : "content.publish",
    changed.map((row) => row.key).join(",").slice(0, 500)
  );
  return changed.map((row) => row.key);
}

/**
 * Drops drafts back to the published copy — all of them, or only `keys` when a
 * single line is reverted.
 */
export async function discardDraft(actor: string, keys?: string[]): Promise<string[]> {
  const store = getDb();
  const list = keys ? uniqueKeys(keys) : null;
  if (list && list.length === 0) return [];

  const where = list
    ? `draft <> published AND key IN (${placeholders(list.length)})`
    : "draft <> published";
  const args = list ?? [];
  const changed = (await store
    .prepare(`SELECT key FROM content WHERE ${where}`)
    .all(...args)) as Array<{ key: string }>;
  if (!changed.length) return [];

  await store.prepare(`UPDATE content SET draft = published WHERE ${where}`).run(...args);
  await logAudit(
    actor,
    list ? "content.discard.lines" : "content.discard",
    changed.map((row) => row.key).join(",").slice(0, 500)
  );
  return changed.map((row) => row.key);
}

/** Earlier saved values for one line, newest first. */
export async function revisionsFor(key: string, limit = 8): Promise<Revision[]> {
  if (!KEY_SHAPE.test(key)) return [];
  const found = (await getDb()
    .prepare(
      `SELECT id, value, actor, created_at AS at
       FROM content_revisions WHERE key = ? ORDER BY id DESC LIMIT ?`
    )
    .all(key, limit)) as Revision[];
  return found.map((row) => ({
    id: Number(row.id),
    value: String(row.value),
    actor: String(row.actor),
    at: String(row.at),
  }));
}

/** Puts one earlier value back into the draft; publishing stays the editor's call. */
export async function restoreRevision(key: string, id: number, actor: string): Promise<string | null> {
  if (!KEY_SHAPE.test(key)) return null;
  const row = (await getDb()
    .prepare("SELECT value FROM content_revisions WHERE id = ? AND key = ?")
    .get(id, key)) as { value: string } | undefined;
  if (!row) return null;
  return writeLine(getDb(), key, row.value, actor, new Date().toISOString());
}
