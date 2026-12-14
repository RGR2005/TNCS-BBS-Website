"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ContentPage } from "@/lib/content";
import { blockLabel, blockOf } from "@/lib/copy";
import { EditorFrame, frameDocument, injectOverlay, readLineAttr, setLineAttr, setLineText, useEditorFrame } from "./editor/frame";
import {
  mountCanvas,
  paintDirty,
  revealField,
  setDimmed,
} from "./editor/canvas";
import { ReviewDrawer } from "./editor/drawer";
import { SectionsPanel } from "./editor/sections-panel";
import { BuildPanel } from "./editor/build-panel";
import type { CustomSection } from "@/lib/custom-sections";
import {
  paintRemoved,
  readSections,
  sectionElement,
  sortSections,
  type FrameSection,
  type HideOn,
  type SavedSection,
} from "./editor/sections";
import { postContent } from "./editor/api";
import type { Block, Copy, Device, Field, Revision, Snapshot, Status } from "./editor/types";

function tagOf(key: string): string {
  const block = blockOf(key);
  const initials = block
    .split(/[.\-]/)
    .map((part) => part[0] ?? "")
    .join("");
  return (initials || key[0] || "?").toUpperCase().slice(0, 4);
}

function fieldOf(target: EventTarget | null): HTMLElement | null {
  const node = target as HTMLElement | null;
  if (!node || typeof node.closest !== "function") return null;
  return node.closest<HTMLElement>("[data-field], [data-field-ph]");
}

/**
 * The editor shell: it owns drafts, autosave and publishing, and hands the
 * frame, the inspector and the review drawer the pieces each one needs.
 */
/**
 * Text of an editable line, leaving out decoration the design adds itself — a
 * copper full stop, an arrow — so committing a line never stores punctuation
 * that the markup already draws.
 */
export function readText(el: HTMLElement): string {
  const copy = el.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("[data-edit-skip]").forEach((node) => node.remove());
  return (copy.textContent ?? "").replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
}

export function VisualEditor({
  pages,
  page,
  initialValues,
  initialPublished,
  initialPendingCount,
  initialPendingKeys,
  initialPublishedAt,
  initialSections,
}: {
  pages: ContentPage[];
  page: ContentPage;
  initialValues: Copy;
  initialPublished: Copy;
  initialPendingCount: number;
  initialPendingKeys: string[];
  initialPublishedAt: string | null;
  initialSections: CustomSection[];
}) {
  const [values, setValues] = useState<Copy>(initialValues);
  const [published, setPublished] = useState<Copy>(initialPublished);
  const [pending, setPending] = useState(initialPendingCount);
  const [pendingKeys, setPendingKeys] = useState<string[]>(initialPendingKeys);
  const [publishedAt, setPublishedAt] = useState(initialPublishedAt);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [mode, setMode] = useState<"edit" | "use">("edit");
  const [device, setDevice] = useState<Device>("desktop");
  const [query, setQuery] = useState("");
  const [dimmed, setDimmedState] = useState(false);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [review, setReview] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [sections, setSections] = useState<FrameSection[]>([]);
  const [orphanSections, setOrphanSections] = useState<SavedSection[]>([]);
  const [sectionBusy, setSectionBusy] = useState<string | null>(null);
  const [sectionsBusyAll, setSectionsBusyAll] = useState(false);
  const [buildOpen, setBuildOpen] = useState(false);

  const valuesRef = useRef<Copy>(initialValues);
  const literalRef = useRef<Copy>({});
  const pendingWrite = useRef<Record<string, string>>({});
  const timer = useRef<number | null>(null);
  const revealNext = useRef<string | null>(null);
  const router = useRouter();

  // The frame navigated to a page the editor covers: switch the route so the
  // chips, jump list and draft badge follow. Detail pages stay editable under
  // their section without a route change, so they return false (re-arm only).
  const followFrame = useCallback(
    (pathname: string) => {
      let match: ContentPage | undefined;
      for (const candidate of pages) {
        const base = candidate.path.replace(/\/+$/, "") || "/";
        if (pathname === base || pathname.startsWith(base === "/" ? "/" : `${base}/`)) {
          if (!match || base.length > (match.path.replace(/\/+$/, "") || "/").length) match = candidate;
        }
      }
      if (!match) return false;
      if (pathname !== (match.path.replace(/\/+$/, "") || "/")) return false;
      if (match.id !== page.id) router.push(`/admin/editor/${match.id}`);
      return true;
    },
    [page.id, pages, router]
  );

  const apply = useCallback((next: Copy) => {
    valuesRef.current = next;
    setValues(next);
  }, []);

  /** Server truth, merged so keystrokes typed during a request are never lost. */
  const applySnapshot = useCallback(
    (data: Snapshot) => {
      if (data.published) setPublished(data.published);
      if (typeof data.pending === "number") setPending(data.pending);
      if (data.pendingKeys) setPendingKeys(data.pendingKeys);
      if (data.values) {
        const merged: Copy = { ...data.values };
        for (const key of Object.keys(pendingWrite.current)) {
          if (valuesRef.current[key] !== undefined) merged[key] = valuesRef.current[key];
        }
        apply(merged);
      }
    },
    [apply]
  );

  const paint = useCallback((doc: Document) => {
    doc.querySelectorAll<HTMLElement>("[data-field]").forEach((el) => {
      const key = el.dataset.field;
      if (!key) return;
      const value = valuesRef.current[key] ?? literalRef.current[key];
      if (value === undefined) return;
      if (el.hasAttribute("contenteditable")) return;
      if (readText(el) !== value.trim()) setLineText(el, value);
    });
    doc.querySelectorAll<HTMLElement>("[data-field-ph]").forEach((el) => {
      const key = el.dataset.fieldPh;
      if (!key) return;
      const value = valuesRef.current[key] ?? literalRef.current[key];
      if (value === undefined) return;
      if (readLineAttr(el) !== value.trim()) setLineAttr(el, value);
    });
  }, []);

  const scan = useCallback((doc: Document) => {
    const grouped = new Map<string, Field[]>();
    doc.querySelectorAll<HTMLElement>("[data-field], [data-field-ph]").forEach((el) => {
      const attr = el.dataset.fieldPh;
      const key = el.dataset.field || attr;
      if (!key) return;
      const text = attr ? readLineAttr(el) : (el.textContent ?? "").trim();
      if (literalRef.current[key] === undefined) literalRef.current[key] = text;
      const block = blockOf(key);
      const list = grouped.get(block) ?? [];
      if (!list.some((field) => field.key === key)) {
        list.push({ key, text, tag: tagOf(key) });
      }
      grouped.set(block, list);
    });
    setBlocks(
      [...grouped.entries()].map(([id, fields]) => ({
        id,
        label: blockLabel(id),
        fields: fields.sort((a, b) => (a.key < b.key ? -1 : 1)),
      }))
    );
  }, []);

  const showFrame = useCallback(
    (doc: Document) => {
      injectOverlay(doc);
      scan(doc);
      paint(doc);
      const key = revealNext.current;
      if (key) {
        revealNext.current = null;
        const el = doc.querySelector<HTMLElement>(`[data-field="${key}"]`);
        if (el) {
          (el.closest("section, article, li") ?? el).scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }
      }
    },
    [paint, scan]
  );

  const { frameRef, state, reload } = useEditorFrame(page.path, showFrame, followFrame);

  const repaint = useCallback(() => {
    const doc = frameDocument(frameRef.current);
    if (doc) paint(doc);
  }, [frameRef, paint]);

  const flush = useCallback(async () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    const batch = pendingWrite.current;
    pendingWrite.current = {};
    if (Object.keys(batch).length === 0) return;

    setStatus("saving");
    try {
      const data = await postContent<Snapshot & { errors?: string[] }>({
        intent: "save",
        values: batch,
      });
      applySnapshot(data);
      if (data.errors?.length) {
        setStatus("error");
        setMessage(data.errors[0]);
        return;
      }
      setStatus("saved");
      setMessage(null);
    } catch (cause) {
      for (const [key, text] of Object.entries(batch)) {
        if (pendingWrite.current[key] === undefined) pendingWrite.current[key] = text;
      }
      setStatus("error");
      setMessage(cause instanceof Error ? cause.message : "The draft did not save.");
    }
  }, [applySnapshot]);

  const queue = useCallback(
    (key: string, text: string) => {
      pendingWrite.current[key] = text;
      setStatus("typing");
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), 700);
    },
    [flush]
  );

  const finish = useCallback(
    (el: HTMLElement) => {
      const key = el.dataset.field;
      if (!key) return;
      el.removeAttribute("contenteditable");
      const decor = el.dataset.editDecor;
      el.removeAttribute("data-edit-decor");
      const text = readText(el);
      if (!text) {
        setLineText(el, valuesRef.current[key] ?? literalRef.current[key] ?? "");
      } else {
        apply({ ...valuesRef.current, [key]: text });
        queue(key, text);
      }
      // Typing replaces the whole line, so rebuild what the design draws in it:
      // the per-word masks of an animated headline and the copper full stop.
      if (el.dataset.editWords === "1") {
        setLineText(el, text || valuesRef.current[key] || "");
        delete el.dataset.editWords;
      }
      if (decor && !el.querySelector("[data-edit-skip]")) {
        el.insertAdjacentHTML("beforeend", decor);
      }
    },
    [apply, queue]
  );

  const closeEditing = useCallback(() => {
    const doc = frameDocument(frameRef.current);
    doc?.querySelectorAll<HTMLElement>("[contenteditable]").forEach((el) => {
      el.removeAttribute("contenteditable");
    });
  }, [frameRef]);

  const publish = useCallback(
    async (keys?: string[]) => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      closeEditing();
      await flush();
      setStatus("saving");
      try {
        const data = await postContent<Snapshot & { changed?: string[] }>({
          intent: "publish",
          keys,
        });
        applySnapshot(data);
        setPublishedAt(data.at ?? new Date().toISOString());
        const count = data.changed?.length ?? 0;
        setStatus("published");
        setMessage(
          count
            ? `Published ${count} line${count === 1 ? "" : "s"}. The live site shows this copy.`
            : "Nothing to publish: the live site already shows every draft."
        );
        repaint();
        if ((data.pending ?? 0) === 0) setReview(false);
        setConfirmDiscard(false);
      } catch (cause) {
        setStatus("error");
        setMessage(cause instanceof Error ? cause.message : "Publishing failed.");
        throw cause;
      }
    },
    [applySnapshot, closeEditing, flush, repaint]
  );

  const revert = useCallback(
    async (keys: string[]) => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      closeEditing();
      for (const key of keys) delete pendingWrite.current[key];
      setStatus("saving");
      try {
        const data = await postContent<Snapshot & { changed?: string[] }>({
          intent: "discard",
          keys,
        });
        applySnapshot(data);
        repaint();
        setStatus("idle");
        setMessage(
          keys.length === 1
            ? "Line reverted to the live copy."
            : `${keys.length} lines reverted to the live copy.`
        );
        if ((data.pending ?? 0) === 0) setReview(false);
      } catch (cause) {
        setStatus("error");
        setMessage(cause instanceof Error ? cause.message : "Reverting failed.");
        throw cause;
      }
    },
    [applySnapshot, closeEditing, repaint]
  );

  const restore = useCallback(
    async (key: string, id: number) => {
      setStatus("saving");
      try {
        const data = await postContent<Snapshot>({ intent: "restore", key, revisionId: id });
        applySnapshot(data);
        repaint();
        setStatus("saved");
        setMessage("Earlier value put back in the draft. Publish it to make it live.");
      } catch (cause) {
        setStatus("error");
        setMessage(cause instanceof Error ? cause.message : "Could not put that value back.");
        throw cause;
      }
    },
    [applySnapshot, repaint]
  );

  const discardAll = useCallback(async () => {
    await revert(pendingKeys);
    setMessage("Drafts discarded: every line matches the live site again.");
    setConfirmDiscard(false);
  }, [pendingKeys, revert]);

  const reveal = useCallback((key: string) => {
    const doc = frameDocument(frameRef.current);
    if (doc) revealField(doc, key);
  }, [frameRef]);

  const [jumpTo, setJumpTo] = useState("");
  const [keys, setKeys] = useState(false);
  const findRef = useRef<HTMLInputElement>(null);

  /** Scroll the page to the first line of a block. */
  const jump = useCallback(
    (blockId: string) => {
      const block = blocks.find((entry) => entry.id === blockId);
      const first = block?.fields[0]?.key;
      if (first) reveal(first);
      setJumpTo(blockId);
    },
    [blocks, reveal]
  );

  /** Put back the block a ghost chip belongs to. */
  const sectionsRef = useRef<FrameSection[]>([]);
  const restoreGhostRef = useRef<(key: string) => void>(() => {});

  /** Read the page's blocks from the frame and the removals the store knows. */
  const refreshSections = useCallback(async () => {
    const doc = frameDocument(frameRef.current);
    const found = readSections(doc);
    try {
      const data = await postContent<{ hidden?: SavedSection[]; all?: SavedSection[] }>({
        intent: "sections",
      });
      const stored = data.all ?? data.hidden ?? [];
      const onPage = new Set(found.map((section) => section.key));
      const ordered = sortSections(found, stored);
      setSections(ordered);
      setOrphanSections(stored.filter((row) => row.hidden && !onPage.has(row.key)));
      paintRemoved(doc, ordered, (key) => restoreGhostRef.current(key));
    } catch {
      setSections(found);
      setOrphanSections([]);
    }
  }, [frameRef]);

  const openSections = useCallback(() => {
    setSectionsOpen(true);
    void refreshSections();
  }, [refreshSections]);

  // A reload or an in-frame link changes the page under the panel: read it again.
  useEffect(() => {
    if (!sectionsOpen || state !== "live") return;
    const frame = window.requestAnimationFrame(() => void refreshSections());
    return () => window.cancelAnimationFrame(frame);
  }, [sectionsOpen, state, refreshSections]);

  const toggleSection = useCallback(
    async (section: FrameSection) => {
      const hide = !section.hidden;
      const doc = frameDocument(frameRef.current);
      setSectionBusy(section.key);
      // Show the change at once as a ghost; the site's own rule lands on reload.
      const next = sections.map((row) =>
        row.key === section.key ? { ...row, hidden: hide } : row
      );
      setSections(next);
      paintRemoved(doc, next, (key) => restoreGhostRef.current(key));
      try {
        const data = await postContent<{ hidden?: SavedSection[] }>({
          intent: "section",
          key: section.key,
          label: section.label,
          hidden: hide,
        });
        const onPage = new Set(sections.map((row) => row.key));
        setOrphanSections((data.hidden ?? []).filter((row) => !onPage.has(row.key)));
        setStatus("saved");
        setMessage(
          hide
            ? `“${section.label}” is off this page. Its text is kept — put it back any time from Sections.`
            : `“${section.label}” is back on this page.`
        );
        window.setTimeout(reload, 350);
      } catch (cause) {
        const back = sections.map((row) =>
          row.key === section.key ? { ...row, hidden: section.hidden } : row
        );
        setSections(back);
        paintRemoved(doc, back, (key) => restoreGhostRef.current(key));
        setStatus("error");
        setMessage(cause instanceof Error ? cause.message : "That section did not change.");
      } finally {
        setSectionBusy(null);
      }
    },
    [frameRef, reload, sections]
  );

  const restoreSection = useCallback(async (section: SavedSection) => {
    setSectionBusy(section.key);
    try {
      await postContent({
        intent: "section",
        key: section.key,
        label: section.label,
        hidden: false,
      });
      setOrphanSections((rows) => rows.filter((row) => row.key !== section.key));
      setStatus("saved");
      setMessage(`“${section.label || section.key}” is back on the site.`);
    } catch (cause) {
      setStatus("error");
      setMessage(cause instanceof Error ? cause.message : "That section did not come back.");
    } finally {
      setSectionBusy(null);
    }
  }, []);

  const restoreEverySection = useCallback(async () => {
    setSectionsBusyAll(true);
    try {
      const data = await postContent<{ changed?: number }>({ intent: "sections-reset" });
      setSections((rows) => rows.map((row) => ({ ...row, hidden: false })));
      setOrphanSections([]);
      setStatus("saved");
      const changed = data.changed ?? 0;
      setMessage(
        changed
          ? `${changed} section${changed === 1 ? "" : "s"} back on the site.`
          : "Nothing was removed, so there is nothing to put back."
      );
      window.setTimeout(reload, 350);
    } catch (cause) {
      setStatus("error");
      setMessage(cause instanceof Error ? cause.message : "The sections did not change.");
    } finally {
      setSectionsBusyAll(false);
    }
  }, [reload]);

  useEffect(() => {
    sectionsRef.current = sections;
  }, [sections]);

  useEffect(() => {
    restoreGhostRef.current = (key: string) => {
      const section = sectionsRef.current.find((row) => row.key === key);
      if (section) void toggleSection(section);
    };
  }, [toggleSection]);

  /** Move a block one place up or down; the whole page order is stored in one go. */
  const moveSection = useCallback(
    async (section: FrameSection, delta: -1 | 1) => {
      const list = [...sections];
      const from = list.findIndex((row) => row.key === section.key);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= list.length) return;
      const swapped = [...list];
      [swapped[from], swapped[to]] = [swapped[to], swapped[from]];
      const stamped = swapped.map((row, index) => ({ ...row, position: index }));
      setSections(stamped);
      setSectionBusy(section.key);
      try {
        await postContent({ intent: "section-order", keys: stamped.map((row) => row.key) });
        setStatus("saved");
        setMessage(`“${section.label}” moved ${delta < 0 ? "up" : "down"}.`);
        window.setTimeout(reload, 350);
      } catch (cause) {
        setSections(list);
        setStatus("error");
        setMessage(cause instanceof Error ? cause.message : "That section did not move.");
      } finally {
        setSectionBusy(null);
      }
    },
    [reload, sections]
  );

  /** Show one block everywhere, or take it off phones only / desktop only. */
  const setSectionDevice = useCallback(
    async (section: FrameSection, hideOn: HideOn) => {
      const before = sections;
      setSections((rows) =>
        rows.map((row) => (row.key === section.key ? { ...row, hideOn } : row))
      );
      setSectionBusy(section.key);
      try {
        await postContent({
          intent: "section-device",
          key: section.key,
          label: section.label,
          hideOn,
        });
        setStatus("saved");
        setMessage(
          hideOn === ""
            ? `“${section.label}” shows on every device.`
            : `“${section.label}” is off ${hideOn === "phone" ? "phones" : "desktop"}.`
        );
        window.setTimeout(reload, 350);
      } catch (cause) {
        setSections(before);
        setStatus("error");
        setMessage(cause instanceof Error ? cause.message : "That device setting did not save.");
      } finally {
        setSectionBusy(null);
      }
    },
    [reload, sections]
  );

  /** Scroll the preview to a block and flash it, with the panel left open. */
  const locateSection = useCallback(
    (section: FrameSection) => {
      const element = sectionElement(frameDocument(frameRef.current), section.key);
      element?.scrollIntoView({ behavior: "smooth", block: "start" });
      reveal(section.key);
    },
    [frameRef, reveal]
  );

  // Shortcuts work in the panel and inside the frame, so Ctrl+S never opens the
  // browser's own save dialog while a line is being typed.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(
        target && typeof target.closest === "function" &&
          target.closest("input, textarea, select, [contenteditable]")
      );
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void publish().catch(() => {});
        return;
      }
      if (typing) return;
      if (event.key === "/") {
        event.preventDefault();
        findRef.current?.focus();
      } else if (event.key === "?") {
        event.preventDefault();
        setKeys((value) => !value);
      } else if (event.key === "Escape" && keys) {
        setKeys(false);
      }
    };
    window.addEventListener("keydown", onKey);
    const doc = frameDocument(frameRef.current);
    doc?.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      doc?.removeEventListener("keydown", onKey);
    };
  }, [publish, keys, frameRef, state]);

  // "Show on page" closes the review first, so the scroll waits for layout.
  useEffect(() => {
    if (review) return;
    const key = revealNext.current;
    if (!key) return;
    revealNext.current = null;
    const frame = window.requestAnimationFrame(() => reveal(key));
    return () => window.cancelAnimationFrame(frame);
  }, [review, reveal]);

  // One place where the frame's typing surface is attached, so a reload cannot
  // leave two sets of listeners behind.
  useEffect(() => {
    if (state !== "live" || mode !== "edit") return;
    const doc = frameDocument(frameRef.current);
    if (!doc) return;

    const startEdit = (el: HTMLElement) => {
      // Remember decoration the design draws inside the line (the copper full
      // stop) so typing cannot delete it for good.
      const decor = el.querySelector("[data-edit-skip]");
      if (decor) el.dataset.editDecor = decor.outerHTML;
      if (el.querySelector("[data-word]")) el.dataset.editWords = "1";
      el.setAttribute("contenteditable", "plaintext-only");
      el.focus();
      const selection = doc.getSelection();
      const range = doc.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      selection?.removeAllRanges();
      selection?.addRange(range);
    };

    const onClick = (event: MouseEvent) => {
      const el = fieldOf(event.target);
      if (!el) return;
      // SVG text cannot hold a caret: the on-page bar opens a typed field instead.
      if (el.namespaceURI === "http://www.w3.org/2000/svg") return;
      event.preventDefault();
      event.stopPropagation();
      if (!el.getAttribute("contenteditable")) startEdit(el);
    };

    const onInput = (event: Event) => {
      const el = fieldOf(event.target);
      if (!el?.getAttribute("contenteditable")) return;
      const key = el.dataset.field;
      if (!key) return;
      const text = readText(el);
      apply({ ...valuesRef.current, [key]: text });
      queue(key, text);
    };

    const onFocusOut = (event: FocusEvent) => {
      const el = fieldOf(event.target);
      if (!el?.getAttribute("contenteditable")) return;
      finish(el);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const el = fieldOf(event.target);
      if (!el?.getAttribute("contenteditable")) return;
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        finish(el);
      }
    };

    doc.addEventListener("click", onClick, true);
    doc.addEventListener("input", onInput, true);
    doc.addEventListener("focusout", onFocusOut, true);
    doc.addEventListener("keydown", onKeyDown, true);
    return () => {
      doc.removeEventListener("click", onClick, true);
      doc.removeEventListener("input", onInput, true);
      doc.removeEventListener("focusout", onFocusOut, true);
      doc.removeEventListener("keydown", onKeyDown, true);
    };
  }, [apply, finish, frameRef, mode, queue, state]);

  useEffect(() => {
    if (state !== "live") return;
    const doc = frameDocument(frameRef.current);
    doc?.body?.classList.toggle("bbs-use-page", mode === "use");
  }, [frameRef, mode, state]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (Object.keys(pendingWrite.current).length === 0) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const changed = useMemo(() => {
    const keys = new Set([...Object.keys(values), ...Object.keys(published)]);
    const out = new Set<string>();
    for (const key of keys) {
      if ((values[key] ?? "") !== (published[key] ?? "")) out.add(key);
    }
    return out;
  }, [values, published]);

  const reviewKeys = useMemo(
    () => [...new Set([...pendingKeys, ...changed])].sort(),
    [pendingKeys, changed]
  );

  const frameKeys = useMemo(
    () => new Set(blocks.flatMap((block) => block.fields.map((field) => field.key))),
    [blocks]
  );

  const changedOnPage = useMemo(
    () => [...frameKeys].filter((key) => changed.has(key)).length,
    [changed, frameKeys]
  );

  const labels = useRef<Record<string, string>>({});
  const changedRef = useRef<Set<string>>(new Set());

  const find = useCallback(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      setStatus("idle");
      setMessage("Type a word from the page to jump to it.");
      return;
    }
    for (const block of blocks) {
      for (const field of block.fields) {
        if (
          field.text.toLowerCase().includes(term) ||
          field.key.toLowerCase().includes(term) ||
          block.label.toLowerCase().includes(term)
        ) {
          setStatus("idle");
          setMessage(`${block.label} · ${field.text.slice(0, 70)}`);
          reveal(field.key);
          return;
        }
      }
    }
    setStatus("idle");
    setMessage(`No line on this page matches “${query.trim()}”.`);
  }, [blocks, query, reveal]);

  useEffect(() => {
    const map: Record<string, string> = {};
    for (const block of blocks) {
      for (const field of block.fields) map[field.key] = block.label;
    }
    labels.current = map;
  }, [blocks]);

  // Copper edge markers on changed lines, plus the dim-the-rest switch.
  useEffect(() => {
    changedRef.current = changed;
    if (state !== "live") return;
    const doc = frameDocument(frameRef.current);
    if (doc) paintDirty(doc, changed);
  }, [changed, frameRef, state]);
  useEffect(() => {
    if (state !== "live") return;
    const doc = frameDocument(frameRef.current);
    if (doc) setDimmed(doc, dimmed && mode === "edit");
  }, [dimmed, frameRef, mode, state]);

  // The on-page bar (Done · Revert · History · Copy key) and the hover labels.
  useEffect(() => {
    if (state !== "live" || mode !== "edit") return;
    const doc = frameDocument(frameRef.current);
    if (!doc) return;
    return mountCanvas(doc, {
      label: (key) => labels.current[key] ?? blockLabel(key) ?? "Line",
      isDirty: (key) => changedRef.current.has(key),
      done: (key) => {
        const el = doc.querySelector<HTMLElement>(`[data-field="${key}"]`);
        if (el) finish(el);
      },
      type: (key, value) => {
        apply({ ...valuesRef.current, [key]: value });
        queue(key, value);
      },
      revert: (key) => {
        void revert([key]);
      },
      copy: (key) => {
        navigator.clipboard?.writeText(key).catch(() => {});
      },
      history: async (key) => {
        const data = await postContent<{ revisions?: Revision[] }>({
          intent: "revisions",
          key,
        });
        return data.revisions ?? [];
      },
      restore: async (key, revisionId) => {
        const data = await postContent<Snapshot & { errors?: string[] }>({
          intent: "restore",
          key,
          revisionId,
        });
        if (data.errors?.length) throw new Error(data.errors[0]);
        applySnapshot(data);
        repaint();
      },
    });
  }, [apply, applySnapshot, finish, frameRef, mode, queue, repaint, revert, state]);

  const lineCount = useMemo(
    () => blocks.reduce((total, block) => total + block.fields.length, 0),
    [blocks]
  );

  const statusText = useMemo(() => {
    if (status === "error") return "Not saved — retry";
    if (status === "saving" || status === "typing") return "Saving draft…";
    if (status === "published") return "Published just now";
    if (status === "saved") return "Draft saved";
    return pending > 0
      ? `${pending} line${pending === 1 ? "" : "s"} waiting to publish`
      : "Everything published";
  }, [pending, status]);

  return (
    <div className="flex min-h-0 flex-col lg:h-dvh lg:overflow-hidden">
      <header className="z-20 shrink-0 border-b border-line bg-[#f6f2e9] lg:sticky lg:top-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
          <div className="w-full min-w-0 sm:w-auto">
            <p className="a-label !text-[#4a463f]">Live editing</p>
            <h1 className="a-title text-[19px] leading-none text-ink">
              {page.label}
              <span className="ml-2 font-mono text-[11px] font-normal tracking-[0.12em] text-[#4a463f]">
                {page.path}
              </span>
            </h1>
          </div>

          <div className="flex w-full flex-wrap items-center gap-1.5 sm:ml-auto sm:w-auto">
            <div
              className="flex items-center gap-1 rounded-[6px] border border-line bg-white p-0.5"
              role="group"
              aria-label="Preview width"
            >
              {(["phone", "tablet", "desktop"] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setDevice(size)}
                  aria-pressed={device === size}
                  className="a-device-btn"
                  data-active={device === size}
                >
                  {size === "phone" ? "Phone" : size === "tablet" ? "Tablet" : "Desktop"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMode((prev) => (prev === "edit" ? "use" : "edit"))}
              aria-pressed={mode === "use"}
              className="a-btn a-btn-ghost !px-3 !py-2"
              title="Stop the overlay so links and scroll work normally"
            >
              {mode === "edit" ? "Use page" : "Back to editing"}
            </button>

            <span
              className="flex w-full min-w-0 items-center gap-2 text-[11px] leading-snug text-[#4a463f] sm:w-auto sm:flex-none"
              aria-live="polite"
            >
              <span
                className="inline-block size-1.5 rounded-full"
                style={{
                  background:
                    status === "error"
                      ? "#b02f16"
                      : pending > 0 || status === "typing"
                        ? "#b8801f"
                        : "#3f7a4f",
                }}
              />
              {statusText}
            </span>

            <button
              type="button"
              onClick={() => setReview((previous) => !previous)}
              disabled={reviewKeys.length === 0 && !review}
              className="a-btn a-btn-ghost !px-3 !py-2"
            >
              {review ? "Close review" : `Review · ${reviewKeys.length}`}
            </button>

            {review ? null : (
              <button
                type="button"
                onClick={() => void publish().catch(() => {})}
                disabled={pending === 0 && status !== "typing"}
                className="a-btn a-btn-primary"
              >
                {pending > 0 || status === "typing" ? "Publish" : "Published"}
              </button>
            )}
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-4 pb-2 sm:flex-wrap sm:overflow-visible sm:px-6" aria-label="Pages">
          {pages.map((entry) => (
            <Link
              key={entry.id}
              href={`/admin/editor/${entry.id}`}
              aria-current={entry.id === page.id ? "page" : undefined}
              className="a-tab"
              data-active={entry.id === page.id}
            >
              {entry.label}
            </Link>
          ))}
        </nav>

        {mode === "edit" && !review ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2 sm:px-6">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                find();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                ref={findRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Find a line on this page"
                aria-label="Find a line on this page"
                className="a-input !w-[190px] !py-1.5 text-[12px]"
              />
              <button type="submit" className="a-btn a-btn-ghost !px-3 !py-1.5">
                Find
              </button>
            </form>

            <button
              type="button"
              onClick={() => setDimmedState((value) => !value)}
              aria-pressed={dimmed}
              disabled={changedOnPage === 0}
              className="a-btn a-btn-ghost !px-3 !py-1.5"
              title="Dim every line that matches the live site"
            >
              {dimmed ? "Showing changed" : "Changed only"} · {changedOnPage}
            </button>

            <label className="flex items-center gap-1.5">
              <span className="sr-only">Jump to a block of lines</span>
              <select
                value={jumpTo}
                onChange={(event) => jump(event.target.value)}
                className="a-input !w-[186px] !py-1.5 text-[12px]"
                aria-label="Jump to a block of lines"
              >
                <option value="">Jump to block…</option>
                {blocks.map((block) => (
                  <option key={block.id} value={block.id}>
                    {block.label} · {block.fields.length}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => (sectionsOpen ? setSectionsOpen(false) : openSections())}
              aria-expanded={sectionsOpen}
              className="a-btn a-btn-ghost !px-3 !py-1.5"
              title="Add or remove whole sections of this page"
            >
              Sections{sectionsOpen ? ` · ${sections.length}` : ""}
            </button>

            <button
              type="button"
              onClick={() => {
                setBuildOpen((open) => !open);
                setSectionsOpen(false);
              }}
              aria-expanded={buildOpen}
              className="a-btn a-btn-ghost !px-3 !py-1.5"
              title="Build new sections with your own text, pictures and sliders"
            >
              Build{initialSections.length ? ` · ${initialSections.length}` : ""}
            </button>

            <button
              type="button"
              onClick={() => setKeys((value) => !value)}
              aria-expanded={keys}
              className="a-btn a-btn-ghost !px-3 !py-1.5"
              title="Keyboard shortcuts"
            >
              Keys
            </button>

            <p className="ml-auto hidden text-[11px] leading-snug text-faint lg:block">
              Click a line to type in it · press ? for shortcuts
            </p>
          </div>
        ) : null}

        {keys && mode === "edit" && !review ? (
          <div className="border-t border-line bg-[#fbf8f1] px-4 py-3 sm:px-6" role="region" aria-label="Keyboard shortcuts">
            <div className="flex flex-wrap items-start gap-x-8 gap-y-2 text-[12px] text-ink-2">
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                <dt className="font-mono text-[11px] text-accent">Ctrl / ⌘ + S</dt>
                <dd>Publish every draft</dd>
                <dt className="font-mono text-[11px] text-accent">/</dt>
                <dd>Jump to the find box</dd>
                <dt className="font-mono text-[11px] text-accent">Enter or Esc</dt>
                <dd>Finish the line you are typing</dd>
                <dt className="font-mono text-[11px] text-accent">?</dt>
                <dd>Show or hide this list</dd>
              </dl>
              <p className="max-w-[46ch] text-[11px] leading-relaxed text-faint">
                Hover a line to see its block, click it to type, and a copper edge means the draft
                differs from the live site. Placeholder text opens a small field instead of a caret.
              </p>
              <button
                type="button"
                onClick={() => setKeys(false)}
                className="a-btn a-btn-ghost ml-auto !px-3 !py-1.5"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </header>

      {message || state === "error" ? (
        <div className="border-b border-line bg-[#f7f2e8] px-4 py-2 sm:px-6">
          {message ? (
            <p
              role="status"
              className={`text-[12px] leading-snug ${status === "error" ? "text-[#8c2f22]" : "text-[#2f6b4f]"}`}
            >
              {message}
            </p>
          ) : null}
          {state === "error" ? (
            <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#8c2f22]">
              <span>The page came back as an error instead of the site.</span>
              <button
                type="button"
                onClick={reload}
                className="a-btn a-btn-ghost !px-3 !py-1.5"
              >
                Reload preview
              </button>
              <Link href={page.path} target="_blank" className="a-btn a-btn-ghost !px-3 !py-1.5">
                Open page
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className={`flex min-h-0 flex-1 ${review ? "hidden" : ""}`}>
        <div className={`min-h-0 flex-1 ${sectionsOpen || buildOpen ? "hidden md:block" : "block"}`}>
          <EditorFrame frameRef={frameRef} path={page.path} state={state} device={device} />
        </div>
        {sectionsOpen ? (
          <SectionsPanel
            sections={sections}
            orphans={orphanSections}
            busyKey={sectionBusy}
            busyAll={sectionsBusyAll}
            onToggle={(section) => void toggleSection(section)}
            onLocate={locateSection}
            onMove={(section, delta) => void moveSection(section, delta)}
            onDevice={(section, hideOn) => void setSectionDevice(section, hideOn)}
            onRestoreAll={() => void restoreEverySection()}
            onRestore={(section) => void restoreSection(section)}
            onClose={() => setSectionsOpen(false)}
          />
        ) : null}
        {buildOpen ? (
          <BuildPanel
            page={page.id}
            sections={initialSections}
            busy={status === "saving"}
            onChanged={reload}
            onClose={() => setBuildOpen(false)}
          />
        ) : null}
      </div>

      {review ? null : (
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-[#f6f2e9] px-4 py-2 sm:px-6">
          <p className="text-[11px] leading-snug text-faint">
            {lineCount} editable lines on this page · drafts stay private until you publish
            {publishedAt ? ` · last publish ${new Date(publishedAt).toLocaleString()}` : ""}
          </p>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Link href={page.path} target="_blank" className="a-btn a-btn-ghost !px-3 !py-1.5">
              Open live page
            </Link>
            {confirmDiscard ? (
              <>
                <button
                  type="button"
                  onClick={() => void discardAll().catch(() => {})}
                  className="a-btn a-btn-danger !px-3 !py-1.5"
                >
                  Yes, discard drafts
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(false)}
                  className="a-btn a-btn-ghost !px-3 !py-1.5"
                >
                  Keep
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDiscard(true)}
                disabled={pending === 0}
                className="a-btn a-btn-ghost !px-3 !py-1.5"
              >
                Discard drafts
              </button>
            )}
          </div>
        </div>
      )}

      {review ? (
        <ReviewDrawer
          keys={reviewKeys}
          values={values}
          published={published}
          frameKeys={frameKeys}
          onClose={() => setReview(false)}
          onJump={(key) => {
            revealNext.current = key;
            setReview(false);
          }}
          onPublish={async (keys) => {
            await publish(keys);
          }}
          onRevert={revert}
          onRestore={restore}
        />
      ) : null}
    </div>
  );
}
