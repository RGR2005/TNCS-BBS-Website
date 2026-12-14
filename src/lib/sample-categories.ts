import { getDb, logAudit } from "@/lib/db";
import { slugify } from "@/lib/media";

export type SampleCategory = {
  id: number;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  published: boolean;
};

type Row = Record<string, string | number | null>;

/**
 * The three families a detailing package is read in. They seed once, then the
 * admin panel owns them: name, blurb, order and whether they appear at all.
 */
const SEED: Array<{ slug: string; name: string; description: string }> = [
  {
    slug: "rebar-detailing",
    name: "Rebar detailing",
    description:
      "Placing drawings, sections, lap details and bar marks for footings, slabs, beams and columns — the sheets a fixing team works from.",
  },
  {
    slug: "estimation-detailing",
    name: "Estimation detailing",
    description:
      "Take-off and quantity sheets: bar lists, cut lengths and weights by member, issued so a package can be priced before it is detailed.",
  },
  {
    slug: "bar-bending-schedules",
    name: "Bar bending schedules",
    description:
      "Cutting and bending lists with bar marks, shape codes, lengths and weights — the schedule the workshop bends from.",
  },
];

function toCategory(row: Row): SampleCategory {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description ?? ""),
    sortOrder: Number(row.sort_order ?? 0),
    published: Number(row.published ?? 1) === 1,
  };
}

const SEED_MARKER = "sample_categories.seeded";

/**
 * Seeds the three families once. The marker row matters: without it, deleting
 * every category emptied the table and the next page load put the seeds back,
 * quietly moving unassigned folders into "Rebar detailing".
 */
function ensureSeeded(): void {
  const db = getDb();
  const marked = db.prepare("SELECT value FROM settings WHERE key = ?").get(SEED_MARKER);
  if (marked) return;
  const now = new Date().toISOString();
  const row = db.prepare("SELECT COUNT(*) AS n FROM sample_categories").get() as { n: number };
  if (Number(row.n) === 0) {
    const insert = db.prepare(
      "INSERT INTO sample_categories (slug, name, description, sort_order, published, created_at) VALUES (?, ?, ?, ?, 1, ?)"
    );
    SEED.forEach((category, index) => {
      insert.run(category.slug, category.name, category.description, index, now);
    });
    const first = db.prepare("SELECT id FROM sample_categories WHERE slug = 'rebar-detailing'").get() as
      | { id: number }
      | undefined;
    if (first) db.prepare("UPDATE folders SET category_id = ? WHERE category_id = 0").run(first.id);
  }
  db.prepare(
    "INSERT INTO settings (key, value, updated_at) VALUES (?, '1', ?) ON CONFLICT(key) DO UPDATE SET value = '1', updated_at = excluded.updated_at"
  ).run(SEED_MARKER, now);
}

export function listCategories(): SampleCategory[] {
  ensureSeeded();
  const rows = getDb()
    .prepare("SELECT * FROM sample_categories ORDER BY sort_order ASC, name COLLATE NOCASE ASC")
    .all() as Row[];
  return rows.map(toCategory);
}

export function getCategory(id: number): SampleCategory | null {
  return listCategories().find((category) => category.id === id) ?? null;
}

export function getCategoryBySlug(slug: string): SampleCategory | null {
  return listCategories().find((category) => category.slug === slug) ?? null;
}

function uniqueSlug(db: ReturnType<typeof getDb>, name: string): string {
  const base = slugify(name) || "category";
  let slug = base;
  let n = 2;
  const taken = db.prepare("SELECT 1 FROM sample_categories WHERE slug = ?");
  while (taken.get(slug)) slug = `${base}-${n++}`;
  return slug;
}

export function createCategory(
  input: { name: string; description: string },
  actor: string
): number {
  const db = getDb();
  ensureSeeded();
  const name = input.name.trim().slice(0, 60) || "Untitled category";
  const description = input.description.trim().slice(0, 400);
  const max = db.prepare("SELECT COALESCE(MAX(sort_order), -1) AS n FROM sample_categories").get() as {
    n: number;
  };
  const result = db
    .prepare(
      "INSERT INTO sample_categories (slug, name, description, sort_order, published, created_at) VALUES (?, ?, ?, ?, 1, ?)"
    )
    .run(uniqueSlug(db, name), name, description, Number(max.n) + 1, new Date().toISOString());
  logAudit(actor, "sample-category.create", name);
  return Number(result.lastInsertRowid);
}

export type CategoryPatch = {
  name?: string;
  description?: string;
  sortOrder?: number;
  published?: boolean;
};

export function updateCategory(id: number, patch: CategoryPatch, actor: string): void {
  const sets: string[] = [];
  const values: Array<string | number> = [];
  if (patch.name !== undefined) {
    const name = patch.name.trim().slice(0, 60);
    if (name) {
      sets.push("name = ?");
      values.push(name);
    }
  }
  if (patch.description !== undefined) {
    sets.push("description = ?");
    values.push(patch.description.trim().slice(0, 400));
  }
  if (patch.sortOrder !== undefined) {
    sets.push("sort_order = ?");
    values.push(patch.sortOrder);
  }
  if (patch.published !== undefined) {
    sets.push("published = ?");
    values.push(patch.published ? 1 : 0);
  }
  if (!sets.length) return;
  values.push(id);
  getDb().prepare(`UPDATE sample_categories SET ${sets.join(", ")} WHERE id = ?`).run(...values);
  logAudit(actor, "sample-category.update", String(id));
}

export function deleteCategory(id: number, actor: string): void {
  const db = getDb();
  db.prepare("UPDATE folders SET category_id = 0 WHERE category_id = ?").run(id);
  db.prepare("DELETE FROM sample_categories WHERE id = ?").run(id);
  logAudit(actor, "sample-category.delete", String(id));
}

export function setFolderCategory(folderId: number, categoryId: number | null, actor: string): void {
  getDb()
    .prepare("UPDATE folders SET category_id = ? WHERE id = ?")
    .run(categoryId && categoryId > 0 ? categoryId : 0, folderId);
  logAudit(actor, "folder.category", `${folderId} → ${categoryId ?? 0}`);
}

/**
 * Swaps a category with its neighbour in the running order, so the arrow
 * buttons in the library manager reorder without renumbering the whole list.
 */
export function moveCategory(id: number, direction: -1 | 1, actor: string): void {
  const categories = listCategories();
  const index = categories.findIndex((category) => category.id === id);
  const neighbour = categories[index + direction];
  if (index === -1 || !neighbour) return;
  const db = getDb();
  const current = categories[index];
  db.prepare("UPDATE sample_categories SET sort_order = ? WHERE id = ?").run(
    neighbour.sortOrder,
    current.id
  );
  db.prepare("UPDATE sample_categories SET sort_order = ? WHERE id = ?").run(
    current.sortOrder,
    neighbour.id
  );
  // Two equal sort_order values can arrive from older saves; normalise the run.
  const ordered = listCategories();
  const equal = new Set(ordered.map((category) => category.sortOrder)).size !== ordered.length;
  if (equal) {
    const update = db.prepare("UPDATE sample_categories SET sort_order = ? WHERE id = ?");
    ordered.forEach((category, position) => update.run(position, category.id));
  }
  logAudit(actor, "sample-category.move", `${current.name} ${direction === -1 ? "up" : "down"}`);
}
