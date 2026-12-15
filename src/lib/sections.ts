/**
 * Section layout for the public pages.
 *
 * A section is named by the first editable line inside it (`home.stats.eyebrow`,
 * `about.eyebrow`), because that key already travels with the markup. The server
 * can therefore hide a section with one CSS rule, and the page itself never has
 * to know the store exists. The same rule applies in the editor frame and on the
 * live site, so a removed section is gone on the first paint.
 *
 * Two more rules ride along with that one: `hide_on` takes a block off a single
 * device, and `position` moves a block by making `#main` a flex column and giving
 * the block an `order`. A block with no stored position keeps `order: 999`, so a
 * page nobody has reordered renders exactly as it was written.
 */
import { cache } from "react";
import { getDb, logAudit } from "@/lib/db";

/** `""` means every device; the others hide the block on that size only. */
export type HideOn = "" | "phone" | "desktop";

export type SectionRow = {
  key: string;
  label: string;
  hidden: boolean;
  hideOn: HideOn;
  /** Stored place on the page; -1 means "leave it where the markup put it". */
  position: number;
};

/** A copy key or section name: letters, digits, dot, dash, underscore. */
const SAFE = /^[a-z0-9][a-z0-9._-]{0,79}$/i;

export function sectionKey(raw: string | undefined): string | null {
  const key = (raw ?? "").trim().toLowerCase();
  return SAFE.test(key) ? key : null;
}

export function hideOnValue(raw: string | undefined): HideOn {
  return raw === "phone" || raw === "desktop" ? raw : "";
}

async function allRows(): Promise<SectionRow[]> {
  const found = (await getDb()
    .prepare(
      `SELECT section_key, label, hidden, hide_on, position
       FROM section_layout ORDER BY section_key`
    )
    .all()) as Array<{
    section_key: string;
    label: string;
    hidden: number;
    hide_on: string;
    position: number;
  }>;
  return found.map((row) => ({
    key: row.section_key,
    label: row.label,
    hidden: row.hidden === 1,
    hideOn: hideOnValue(row.hide_on),
    position: Number.isFinite(row.position) ? row.position : -1,
  }));
}

export async function readSections(): Promise<SectionRow[]> {
  return allRows();
}

/** The layout, read once per request. */
const layout = cache(async (): Promise<SectionRow[]> => allRows());

/** Sections taken off every device. */
export const hiddenSections = cache(async (): Promise<SectionRow[]> =>
  (await layout()).filter((row) => row.hidden)
);

/**
 * The rules that take removed sections off the page. They are rendered in the
 * document head, so the first paint already has the section gone.
 *
 * A block moved in the editor gets `order` on a flex column; a block hidden on
 * one device gets the same display rule inside a media query.
 */
export async function sectionCss(): Promise<string> {
  const rows = await layout();
  if (!rows.length) return "";

  const parts: string[] = [];
  const moved = rows.filter((row) => row.position >= 0);

  if (moved.length) {
    // Only a page with moved blocks pays for the flex column; every other block
    // keeps `order: 999`, which is the order the markup already has.
    parts.push("#main{display:flex;flex-direction:column}");
    parts.push("#main > *{order:999}");
    for (const row of moved) {
      parts.push(`#main > *:has([data-field="${row.key}"]){order:${row.position}}`);
    }
  }

  for (const row of rows) {
    const rule = `#main > *:has([data-field="${row.key}"]){display:none!important}`;
    if (row.hidden) parts.push(rule);
    else if (row.hideOn === "phone") parts.push(`@media (max-width:767px){${rule}}`);
    else if (row.hideOn === "desktop") parts.push(`@media (min-width:768px){${rule}}`);
  }

  return parts.join("");
}

async function upsert(key: string, label: string): Promise<void> {
  await getDb()
    .prepare(
      `INSERT INTO section_layout (section_key, label, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(section_key) DO UPDATE SET
         label = CASE WHEN excluded.label = '' THEN section_layout.label ELSE excluded.label END,
         updated_at = excluded.updated_at`
    )
    .run(key, label.slice(0, 80), new Date().toISOString());
}

export async function setSectionHidden(
  key: string,
  label: string,
  hidden: boolean,
  actor: string
): Promise<void> {
  await getDb()
    .prepare(
      `INSERT INTO section_layout (section_key, label, hidden, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(section_key) DO UPDATE SET
         label = excluded.label,
         hidden = excluded.hidden,
         updated_at = excluded.updated_at`
    )
    .run(key, label.slice(0, 80), hidden ? 1 : 0, new Date().toISOString());
  await logAudit(actor, hidden ? "section.hide" : "section.show", label ? `${key} — ${label}` : key);
}

/** Show a block on every device, on phones only or on desktop only. */
export async function setSectionHideOn(
  key: string,
  label: string,
  hideOn: HideOn,
  actor: string
): Promise<void> {
  await upsert(key, label);
  await getDb()
    .prepare("UPDATE section_layout SET hide_on = ?, updated_at = ? WHERE section_key = ?")
    .run(hideOn, new Date().toISOString(), key);
  const where = hideOn === "" ? "every device" : hideOn === "desktop" ? "desktop only" : "phones only";
  await logAudit(actor, "section.device", label ? `${key} — ${label} (${where})` : `${key} (${where})`);
}

/**
 * Store the page order as a list of keys, top to bottom. Every block on the page
 * arrives in one call, so the positions stay a clean 0..n-1 run.
 */
export async function setSectionOrder(keys: string[], actor: string): Promise<number> {
  const clean: string[] = [];
  for (const raw of keys.slice(0, 120)) {
    const key = sectionKey(raw);
    if (key && !clean.includes(key)) clean.push(key);
  }
  if (!clean.length) return 0;

  const at = new Date().toISOString();
  const db = getDb();
  const place = db.prepare("UPDATE section_layout SET position = ?, updated_at = ? WHERE section_key = ?");
  for (const [index, key] of clean.entries()) {
    await upsert(key, "");
    await place.run(index, at, key);
  }
  await logAudit(actor, "section.order", `${clean.length} block${clean.length === 1 ? "" : "s"} reordered`);
  return clean.length;
}

export async function showEverySection(actor: string): Promise<number> {
  const db = getDb();
  const row = (await db
    .prepare("SELECT COUNT(*) AS n FROM section_layout WHERE hidden = 1 OR hide_on <> ''")
    .get()) as { n: number };
  const count = Number(row.n);
  if (!count) return 0;
  await db
    .prepare(
      "UPDATE section_layout SET hidden = 0, hide_on = '', updated_at = ? WHERE hidden = 1 OR hide_on <> ''"
    )
    .run(new Date().toISOString());
  await logAudit(actor, "section.show-all", `${count} section${count === 1 ? "" : "s"}`);
  return count;
}
