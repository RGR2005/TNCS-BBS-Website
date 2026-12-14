"use client";

import type { Revision } from "./types";

export type CanvasApi = {
  label: (key: string) => string;
  isDirty: (key: string) => boolean;
  /** Commit the line the user was typing in. */
  done: (key: string) => void;
  revert: (key: string) => void;
  copy: (key: string) => void;
  /** Store a value for copy held in an attribute (a placeholder). */
  type: (key: string, value: string) => void;
  history: (key: string) => Promise<Revision[]>;
  restore: (key: string, id: number) => Promise<void>;
};

export function fieldAt(target: EventTarget | null): HTMLElement | null {
  const node = target as HTMLElement | null;
  if (!node || typeof node.closest !== "function") return null;
  return node.closest<HTMLElement>("[data-field], [data-field-ph]");
}

function keyOf(el: HTMLElement | null): string {
  return el?.dataset.field || el?.dataset.fieldPh || "";
}

/** Elements whose copy lives in an attribute, so a caret cannot go in them. */
function isAttrField(el: HTMLElement | null): boolean {
  return Boolean(el && el.dataset.fieldPh);
}

export function paintDirty(doc: Document, changed: Set<string>) {
  doc.querySelectorAll<HTMLElement>("[data-field], [data-field-ph]").forEach((field) => {
    if (changed.has(keyOf(field))) field.setAttribute("data-bbs-dirty", "1");
    else field.removeAttribute("data-bbs-dirty");
  });
}

export function setDimmed(doc: Document, dimmed: boolean) {
  doc.body?.classList.toggle("bbs-changed-only", dimmed);
}

export function revealField(doc: Document, key: string): boolean {
  const el = doc.querySelector<HTMLElement>(
    `[data-field="${key}"], [data-field-ph="${key}"]`
  );
  if (!el) return false;
  (el.closest("section, article, li") ?? el).scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
  el.classList.remove("bbs-flash");
  void el.offsetWidth;
  el.classList.add("bbs-flash");
  doc.defaultView?.setTimeout(() => el.classList.remove("bbs-flash"), 1600);
  return true;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

function place(node: HTMLElement, rect: DOMRect, gap: number, above: boolean, width: number) {
  node.style.left = `${clamp(rect.left, 8, Math.max(8, width - node.offsetWidth - 8))}px`;
  node.style.top = above
    ? `${Math.max(6, rect.top - node.offsetHeight - gap)}px`
    : `${rect.bottom + gap}px`;
}

/**
 * In-page editing chrome: a hover tag naming the block, and a floating bar on
 * the selected line (Done, Revert, History, Copy key). It is created straight
 * in the frame's document because the site inside it is a separate React tree.
 */
export function mountCanvas(doc: Document, api: CanvasApi): () => void {
  const view = doc.defaultView;
  if (!view || !doc.body) return () => {};

  const tag = doc.createElement("div");
  tag.className = "bbs-tag";
  tag.style.display = "none";

  const bar = doc.createElement("div");
  bar.className = "bbs-bar";
  bar.style.display = "none";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Line actions");

  const button = (text: string, primary = false) => {
    const node = doc.createElement("button");
    node.type = "button";
    node.textContent = text;
    if (primary) node.className = "bbs-primary";
    return node;
  };

  const doneBtn = button("Done", true);
  const revertBtn = button("Revert");
  const historyBtn = button("History");
  const copyBtn = button("Copy key");
  bar.append(doneBtn, revertBtn, historyBtn, copyBtn);

  const panel = doc.createElement("div");
  panel.className = "bbs-history";
  panel.style.display = "none";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Line history");

  const editRow = doc.createElement("div");
  editRow.className = "bbs-input";
  editRow.style.display = "none";
  editRow.setAttribute("role", "dialog");
  editRow.setAttribute("aria-label", "Edit drawing label");
  const editInput = doc.createElement("input");
  editInput.type = "text";
  editInput.setAttribute("aria-label", "Label text");
  const editSave = button("Save", true);
  editRow.append(editInput, editSave);

  doc.body.append(tag, bar, panel, editRow);

  const isSvgText = (el: HTMLElement | null) =>
    Boolean(el && el.namespaceURI === "http://www.w3.org/2000/svg");

  /** Copy held in an attribute: a placeholder, or a select's first option. */
  const attrValue = (el: HTMLElement) => {
    if (el.tagName === "SELECT") {
      const first = (el as HTMLSelectElement).options[0];
      return (first?.textContent ?? "").trim();
    }
    return (el.getAttribute("placeholder") ?? "").trim();
  };

  const commitSvg = () => {
    if (!selected) return;
    const key = keyOf(selected);
    const value = editInput.value.replace(/\s+/g, " ").trim();
    if (key && value) {
      if (isAttrField(selected)) {
        api.type(key, value);
      } else {
        selected.textContent = value;
        api.done(key);
      }
    }
    hideEdit();
  };

  const hideEdit = () => {
    editRow.style.display = "none";
    editRow.dataset.key = "";
  };

  const openEdit = () => {
    if (!selected) return;
    bar.style.display = "none";
    editRow.style.display = "flex";
    editRow.dataset.key = keyOf(selected);
    const attr = isAttrField(selected);
    editRow.setAttribute("aria-label", attr ? "Edit placeholder text" : "Edit drawing label");
    editInput.setAttribute("aria-label", attr ? "Placeholder text" : "Label text");
    editInput.value = attr
      ? attrValue(selected)
      : (selected.textContent ?? "").replace(/\u00A0/g, " ").trim();
    const rect = selected.getBoundingClientRect();
    place(editRow, rect, 6, true, view.innerWidth);
    // The click that opened this field finishes after the handler, so focus on
    // the next tick or the caret lands back on the page.
    view.setTimeout(() => {
      editInput.focus();
      editInput.select();
    }, 0);
  };

  editSave.addEventListener("click", (event) => {
    event.preventDefault();
    commitSvg();
  });
  editInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitSvg();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      hideEdit();
    }
  });

  let selected: HTMLElement | null = null;
  let hovered: HTMLElement | null = null;
  let panelKey: string | null = null;

  const hidePanel = () => {
    panel.style.display = "none";
    panel.textContent = "";
    panelKey = null;
    historyBtn.setAttribute("aria-expanded", "false");
  };

  const hideBar = () => {
    selected = null;
    bar.style.display = "none";
    revertBtn.disabled = true;
    hideEdit();
    hidePanel();
  };

  const placeBar = () => {
    if (!selected) return;
    const rect = selected.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > view.innerHeight) {
      bar.style.display = "none";
      return;
    }
    revertBtn.disabled = !api.isDirty(keyOf(selected));
    revertBtn.title = revertBtn.disabled
      ? "This line already matches the live site"
      : "Back to the live copy";
    bar.style.display = "flex";
    place(bar, rect, 6, true, view.innerWidth);
  };

  const showBar = (el: HTMLElement) => {
    selected = el;
    if (isSvgText(el) || isAttrField(el)) {
      openEdit();
      return;
    }
    placeBar();
  };

  const placeTag = () => {
    if (!hovered || !hovered.isConnected) {
      tag.style.display = "none";
      return;
    }
    const rect = hovered.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > view.innerHeight || rect.width === 0) {
      tag.style.display = "none";
      return;
    }
    tag.textContent = api.label(keyOf(hovered));
    tag.style.display = "block";
    place(tag, rect, 4, true, view.innerWidth);
  };

  const placePanel = () => {
    if (!selected) return;
    const rect = selected.getBoundingClientRect();
    const below = rect.bottom + 34 + panel.offsetHeight < view.innerHeight;
    const gap = below ? 34 : panel.offsetHeight + 34;
    place(panel, rect, gap, !below, view.innerWidth);
  };

  const onOver = (event: MouseEvent) => {
    const el = fieldAt(event.target);
    if (el === hovered) return;
    hovered = el;
    placeTag();
  };

  const onMove = () => {
    if (hovered) placeTag();
  };

  const onScroll = () => {
    placeTag();
    if (selected) placeBar();
    if (panelKey) placePanel();
  };

  const renderHistory = async (key: string) => {
    panel.textContent = "";
    panel.style.display = "block";
    placePanel();
    const loading = doc.createElement("p");
    loading.className = "bbs-history-empty";
    loading.textContent = "Reading history…";
    panel.append(loading);
    try {
      const revisions = await api.history(key);
      panel.textContent = "";
      if (revisions.length === 0) {
        const empty = doc.createElement("p");
        empty.className = "bbs-history-empty";
        empty.textContent = "No earlier values stored for this line.";
        panel.append(empty);
      } else {
        for (const revision of revisions) {
          const row = doc.createElement("div");
          row.className = "bbs-history-row";
          const copy = doc.createElement("div");
          copy.className = "bbs-history-copy";
          const value = doc.createElement("p");
          value.textContent = revision.value || "(empty)";
          const when = doc.createElement("p");
          when.className = "bbs-history-when";
          when.textContent = new Date(revision.at).toLocaleString();
          copy.append(value, when);
          const put = doc.createElement("button");
          put.type = "button";
          put.textContent = "Put back";
          put.addEventListener("click", async (event) => {
            event.preventDefault();
            event.stopPropagation();
            put.disabled = true;
            try {
              await api.restore(key, revision.id);
              await renderHistory(key);
            } catch {
              put.disabled = false;
            }
          });
          row.append(copy, put);
          panel.append(row);
        }
      }
    } catch {
      panel.textContent = "";
      const failed = doc.createElement("p");
      failed.className = "bbs-history-empty";
      failed.textContent = "Could not read the history. Try again.";
      panel.append(failed);
    }
    placePanel();
  };

  const onBarMouseDown = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const onDone = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const key = keyOf(selected);
    if (key) api.done(key);
    selected?.blur();
  };

  const onRevert = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const key = keyOf(selected);
    if (key) api.revert(key);
    hidePanel();
  };

  const onHistory = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const key = keyOf(selected);
    if (!key) return;
    if (panelKey === key) {
      hidePanel();
      return;
    }
    panelKey = key;
    historyBtn.setAttribute("aria-expanded", "true");
    void renderHistory(key);
  };

  const onCopy = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const key = keyOf(selected);
    if (!key) return;
    api.copy(key);
    copyBtn.textContent = "Copied";
    view.setTimeout(() => {
      copyBtn.textContent = "Copy key";
    }, 1200);
  };

  const onDocDown = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (
      bar.contains(target) ||
      panel.contains(target) ||
      editRow.contains(target)
    ) {
      return;
    }
    const field = fieldAt(target);
    if (field) {
      showBar(field);
      return;
    }
    hideBar();
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape" && panelKey) {
      event.preventDefault();
      hidePanel();
    }
  };

  doneBtn.addEventListener("mousedown", onBarMouseDown);
  revertBtn.addEventListener("mousedown", onBarMouseDown);
  historyBtn.addEventListener("mousedown", onBarMouseDown);
  copyBtn.addEventListener("mousedown", onBarMouseDown);
  doneBtn.addEventListener("click", onDone);
  revertBtn.addEventListener("click", onRevert);
  historyBtn.addEventListener("click", onHistory);
  copyBtn.addEventListener("click", onCopy);
  doc.addEventListener("mouseover", onOver, true);
  doc.addEventListener("mousemove", onMove, true);
  doc.addEventListener("mousedown", onDocDown, true);
  doc.addEventListener("keydown", onKey, true);
  view.addEventListener("scroll", onScroll, { passive: true });
  view.addEventListener("resize", onScroll);

  return () => {
    doneBtn.removeEventListener("mousedown", onBarMouseDown);
    revertBtn.removeEventListener("mousedown", onBarMouseDown);
    historyBtn.removeEventListener("mousedown", onBarMouseDown);
    copyBtn.removeEventListener("mousedown", onBarMouseDown);
    doneBtn.removeEventListener("click", onDone);
    revertBtn.removeEventListener("click", onRevert);
    historyBtn.removeEventListener("click", onHistory);
    copyBtn.removeEventListener("click", onCopy);
    doc.removeEventListener("mouseover", onOver, true);
    doc.removeEventListener("mousemove", onMove, true);
    doc.removeEventListener("mousedown", onDocDown, true);
    doc.removeEventListener("keydown", onKey, true);
    view.removeEventListener("scroll", onScroll);
    view.removeEventListener("resize", onScroll);
    tag.remove();
    bar.remove();
    panel.remove();
    editRow.remove();
  };
}
