"use client";

import { blockLabel, blockOf } from "@/lib/copy";

/** `""` means every device; the others hide the block on that size only. */
export type HideOn = "" | "phone" | "desktop";

/** One block of the page, as the frame renders it today. */
export type FrameSection = {
  key: string;
  block: string;
  label: string;
  detail: string;
  hidden: boolean;
  hideOn: HideOn;
  /** Stored place on the page; -1 means "where the markup put it". */
  position: number;
};

/** A section the store already knows about, even when this page no longer shows it. */
export type SavedSection = {
  key: string;
  label: string;
  hidden: boolean;
  hideOn: HideOn;
  position: number;
};

const DETAIL = 78;

/** Marks a removed block that the editor keeps on screen so it can be put back. */
const GHOST = "bbs-ghost";

/** The page's section rules exactly as the server wrote them, per frame document. */
const originals = new WeakMap<HTMLStyleElement, string>();

function textOf(node: Element | null): string {
  return (node?.textContent ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Every top-level block of the page, in page order. The block is named after the
 * first editable line inside it, which is the key the server hides it by.
 */
export function readSections(doc: Document | null): FrameSection[] {
  const main = doc?.getElementById("main");
  if (!doc || !main) return [];
  const out: FrameSection[] = [];
  const seen = new Set<string>();

  for (const child of Array.from(main.children)) {
    const el = child as HTMLElement;
    const field = el.matches("[data-field]")
      ? el
      : el.querySelector<HTMLElement>("[data-field]");
    const key = field?.getAttribute("data-field");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const block = blockOf(key);
    const label = blockLabel(block.split(".").length === 2 ? block.split(".")[0] : block);
    const detail = textOf(el.querySelector("h1, h2, h3")) || textOf(el.querySelector("p"));
    out.push({
      key,
      block,
      label,
      detail: detail.slice(0, DETAIL),
      // The store decides this, never the stylesheet: the site hides some blocks
      // by design at certain widths, and those are not removals.
      hidden: false,
      hideOn: "",
      position: -1,
    });
  }

  return out;
}

/** The top-level block of the page a section key sits in. */
export function sectionElement(doc: Document | null, key: string): HTMLElement | null {
  const main = doc?.getElementById("main");
  const field = doc?.querySelector<HTMLElement>(`[data-field="${key}"]`);
  if (!main || !field) return null;
  let node: HTMLElement | null = field;
  while (node && node.parentElement !== main) node = node.parentElement;
  return node && node.parentElement === main ? node : null;
}

/**
 * Put the blocks in the order the store says, not the order the markup has.
 * A block with no stored place keeps its markup position, so a page nobody has
 * reordered sorts exactly as it renders.
 */
export function sortSections(found: FrameSection[], stored: SavedSection[]): FrameSection[] {
  const places = new Map<string, SavedSection>();
  for (const row of stored) places.set(row.key, row);
  const merged = found.map((section) => {
    const row = places.get(section.key);
    return {
      ...section,
      hidden: row?.hidden ?? false,
      hideOn: (row?.hideOn ?? "") as HideOn,
      position: row?.position ?? -1,
    };
  });
  if (!merged.some((section) => section.position >= 0)) return merged;
  const markup = new Map(found.map((section, index) => [section.key, index]));
  return merged.sort((a, b) => {
    const pa = a.position >= 0 ? a.position : 999;
    const pb = b.position >= 0 ? b.position : 999;
    return pa === pb ? (markup.get(a.key) ?? 0) - (markup.get(b.key) ?? 0) : pa - pb;
  });
}

/**
 * Show removed blocks in the frame at low opacity so the editor keeps them in
 * reach: the page's own rule for the block is dropped for the session, a dashed
 * outline marks it, and a chip puts it straight back.
 */
export function paintRemoved(
  doc: Document | null,
  sections: FrameSection[],
  onRestore: (key: string) => void
) {
  if (!doc) return;
  const main = doc.getElementById("main");
  const style = doc.getElementById("site-sections") as HTMLStyleElement | null;
  if (style && !originals.has(style)) originals.set(style, style.textContent ?? "");

  if (style) {
    let css = originals.get(style) ?? "";
    // Put every rule back the way the server wrote it, then strip the removed ones.
    for (const section of sections) {
      if (!section.hidden) continue;
      css = css.split(`#main > *:has([data-field="${section.key}"]){display:none!important}`).join("");
    }
    if (css !== style.textContent) style.textContent = css;
  }

  for (const chip of Array.from(doc.querySelectorAll(`.${GHOST}-chip`))) chip.remove();
  if (!main) return;

  for (const el of Array.from(main.children) as HTMLElement[]) {
    const field = el.matches("[data-field]") ? el : el.querySelector<HTMLElement>("[data-field]");
    const key = field?.getAttribute("data-field");
    const section = sections.find((row) => row.key === key);
    if (!section || !section.hidden) {
      if (el.classList.contains(GHOST)) el.classList.remove(GHOST);
      continue;
    }
    el.classList.add(GHOST);
    const chip = doc.createElement("button");
    chip.type = "button";
    chip.className = `${GHOST}-chip`;
    chip.textContent = "Removed · Put back";
    chip.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      onRestore(section.key);
    });
    el.appendChild(chip);
  }
}
