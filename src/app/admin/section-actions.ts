"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { CONTENT_PAGES } from "@/lib/content";
import {
  SECTION_KINDS,
  deleteSection,
  moveSection,
  saveSection,
  setSectionHidden,
  type SectionData,
  type SectionKind,
  type Slide,
} from "@/lib/custom-sections";

function text(form: FormData, key: string, max = 400): string {
  const raw = form.get(key);
  return typeof raw === "string" ? raw.trim().slice(0, max) : "";
}

function kindOf(raw: string): SectionKind {
  return (SECTION_KINDS as readonly string[]).includes(raw) ? (raw as SectionKind) : "text";
}

/** `slide.0.src` / `slide.0.caption` pairs, in index order. */
function slidesFrom(form: FormData): Slide[] {
  const found = new Map<number, Slide>();
  for (const [key, value] of form.entries()) {
    if (typeof value !== "string") continue;
    const match = /^slide\.(\d+)\.(src|caption)$/.exec(key);
    if (!match) continue;
    const index = Number(match[1]);
    const current = found.get(index) ?? { src: "", caption: "" };
    if (match[2] === "src") current.src = value.trim().slice(0, 400);
    else current.caption = value.trim().slice(0, 200);
    found.set(index, current);
  }
  return [...found.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, slide]) => slide)
    .filter((slide) => slide.src)
    .slice(0, 12);
}

function dataFrom(form: FormData, kind: SectionKind): SectionData {
  return {
    eyebrow: text(form, "eyebrow", 160),
    heading: text(form, "heading", 200),
    body: text(form, "body", 1200),
    ctaLabel: text(form, "ctaLabel", 60),
    ctaHref: text(form, "ctaHref", 400),
    image: text(form, "image", 400),
    side: text(form, "side", 10) === "left" ? "left" : "right",
    slides: kind === "slider" ? slidesFrom(form) : [],
  };
}

/** Movie the public page and the editor both re-render after a build change. */
function refresh(page: string): void {
  const entry = CONTENT_PAGES.find((candidate) => candidate.id === page);
  if (entry) revalidatePath(entry.path);
  revalidatePath(`/admin/editor/${page}`);
}

export async function createSectionAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const page = text(form, "page", 40);
  if (!CONTENT_PAGES.some((entry) => entry.id === page)) return;
  const kind = kindOf(text(form, "kind", 20));
  await saveSection({ page, kind, data: dataFrom(form, kind) }, user.email);
  refresh(page);
}

export async function updateSectionAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const page = text(form, "page", 40);
  const id = Number(text(form, "id", 20));
  if (!CONTENT_PAGES.some((entry) => entry.id === page) || !Number.isInteger(id) || id <= 0) return;
  const kind = kindOf(text(form, "kind", 20));
  await saveSection({ id, page, kind, data: dataFrom(form, kind) }, user.email);
  refresh(page);
}

export async function deleteSectionAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const page = text(form, "page", 40);
  const id = Number(text(form, "id", 20));
  if (!Number.isInteger(id) || id <= 0) return;
  await deleteSection(id, page, user.email);
  refresh(page);
}

export async function moveSectionAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const page = text(form, "page", 40);
  const id = Number(text(form, "id", 20));
  const delta = text(form, "delta", 4) === "1" ? 1 : -1;
  if (!Number.isInteger(id) || id <= 0) return;
  await moveSection(id, page, delta, user.email);
  refresh(page);
}

export async function hideSectionAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const page = text(form, "page", 40);
  const id = Number(text(form, "id", 20));
  if (!Number.isInteger(id) || id <= 0) return;
  await setSectionHidden(id, page, text(form, "hidden", 4) === "1", user.email);
  refresh(page);
}
