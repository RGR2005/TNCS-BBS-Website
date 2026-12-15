import "server-only";
import { cache } from "react";
import { getDb, logAudit } from "@/lib/db";
import {
  EMPTY_DATA,
  SECTION_KINDS,
  type SectionData,
  type SectionKind,
  type Slide,
} from "@/lib/custom-sections-shared";

/**
 * Sections the super admin builds in the visual editor, as opposed to the ones
 * written into the page markup. Each one is a row with a kind and a JSON body,
 * rendered after the page's own content in `position` order. Nothing here
 * touches the copy store: a built section is its own thing, so it can be added,
 * edited, hidden or deleted without a publish step.
 */

export type { SectionData, SectionKind, Slide };
export { EMPTY_DATA, KIND_LABEL, KIND_HINT, SECTION_KINDS } from "@/lib/custom-sections-shared";

export type CustomSection = {
  id: number;
  page: string;
  kind: SectionKind;
  position: number;
  hidden: boolean;
  data: SectionData;
  created_at: string;
  updated_at: string;
  updated_by: string;
};

function isKind(value: string): value is SectionKind {
  return (SECTION_KINDS as readonly string[]).includes(value);
}

function parseData(raw: string): SectionData {
  try {
    const parsed = JSON.parse(raw) as Partial<SectionData>;
    const slides = Array.isArray(parsed.slides)
      ? parsed.slides
          .filter((slide): slide is Slide => Boolean(slide) && typeof slide === "object")
          .map((slide) => ({
            src: String(slide.src ?? "").slice(0, 400),
            caption: String(slide.caption ?? "").slice(0, 200),
          }))
          .filter((slide) => slide.src)
          .slice(0, 12)
      : [];
    return {
      eyebrow: String(parsed.eyebrow ?? "").slice(0, 160),
      heading: String(parsed.heading ?? "").slice(0, 200),
      body: String(parsed.body ?? "").slice(0, 1200),
      ctaLabel: String(parsed.ctaLabel ?? "").slice(0, 60),
      ctaHref: String(parsed.ctaHref ?? "").slice(0, 400),
      image: String(parsed.image ?? "").slice(0, 400),
      side: parsed.side === "left" ? "left" : "right",
      slides,
    };
  } catch {
    return { ...EMPTY_DATA, slides: [] };
  }
}

type Row = {
  id: number;
  page: string;
  kind: string;
  position: number;
  hidden: number;
  data: string;
  created_at: string;
  updated_at: string;
  updated_by: string;
};

function toSection(row: Row): CustomSection {
  return {
    id: row.id,
    page: row.page,
    kind: isKind(row.kind) ? row.kind : "text",
    position: row.position,
    hidden: row.hidden === 1,
    data: parseData(row.data),
    created_at: row.created_at,
    updated_at: row.updated_at,
    updated_by: row.updated_by,
  };
}

async function rows(page?: string): Promise<CustomSection[]> {
  const db = getDb();
  const found = page
    ? ((await db
        .prepare("SELECT * FROM custom_sections WHERE page = ? ORDER BY position, id")
        .all(page)) as Row[])
    : ((await db.prepare("SELECT * FROM custom_sections ORDER BY page, position, id").all()) as Row[]);
  return found.map(toSection);
}

/** Everything built on one page, hidden ones included: the editor needs both. */
export async function listSections(page: string): Promise<CustomSection[]> {
  return rows(page);
}

/** What the public page renders: visible sections, in order. */
export const sectionsForPage = cache(async (page: string): Promise<CustomSection[]> =>
  (await rows(page)).filter((section) => !section.hidden)
);

export async function sectionCount(page: string): Promise<number> {
  const row = (await getDb()
    .prepare("SELECT COUNT(*) AS n FROM custom_sections WHERE page = ?")
    .get(page)) as { n: number };
  return Number(row.n);
}

export type SectionInput = {
  id?: number;
  page: string;
  kind: SectionKind;
  data: SectionData;
};

export async function saveSection(input: SectionInput, actor: string): Promise<number> {
  const db = getDb();
  const now = new Date().toISOString();
  const payload = JSON.stringify(input.data);
  if (input.id) {
    await db
      .prepare(
        `UPDATE custom_sections SET kind = ?, data = ?, updated_at = ?, updated_by = ?
         WHERE id = ? AND page = ?`
      )
      .run(input.kind, payload, now, actor, input.id, input.page);
    await logAudit(actor, "section.save", `${input.page}#${input.id} ${input.kind}`);
    return input.id;
  }
  const next = (await db
    .prepare("SELECT COALESCE(MAX(position), -1) + 1 AS n FROM custom_sections WHERE page = ?")
    .get(input.page)) as { n: number };
  const created = await db
    .prepare(
      `INSERT INTO custom_sections (page, kind, position, hidden, data, created_at, updated_at, updated_by)
       VALUES (?, ?, ?, 0, ?, ?, ?, ?)`
    )
    .run(input.page, input.kind, Number(next.n), payload, now, now, actor);
  await logAudit(actor, "section.create", `${input.page} ${input.kind}`);
  return Number(created.lastInsertRowid);
}

export async function deleteSection(id: number, page: string, actor: string): Promise<void> {
  await getDb().prepare("DELETE FROM custom_sections WHERE id = ? AND page = ?").run(id, page);
  await logAudit(actor, "section.delete", `${page}#${id}`);
}

export async function setSectionHidden(
  id: number,
  page: string,
  hidden: boolean,
  actor: string
): Promise<void> {
  await getDb()
    .prepare("UPDATE custom_sections SET hidden = ?, updated_at = ?, updated_by = ? WHERE id = ? AND page = ?")
    .run(hidden ? 1 : 0, new Date().toISOString(), actor, id, page);
  await logAudit(actor, hidden ? "section.hide" : "section.show", `${page}#${id}`);
}

/** Swap a section with its neighbour: positions are rewritten so they stay 0..n-1. */
export async function moveSection(id: number, page: string, delta: -1 | 1, actor: string): Promise<void> {
  const list = await rows(page);
  const index = list.findIndex((section) => section.id === id);
  const target = index + delta;
  if (index < 0 || target < 0 || target >= list.length) return;
  const ordered = [...list];
  const [moved] = ordered.splice(index, 1);
  ordered.splice(target, 0, moved);
  const db = getDb();
  const update = db.prepare("UPDATE custom_sections SET position = ? WHERE id = ?");
  for (const [position, section] of ordered.entries()) await update.run(position, section.id);
  await logAudit(actor, "section.move", `${page}#${id} ${delta > 0 ? "down" : "up"}`);
}
