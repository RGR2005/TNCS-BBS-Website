"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Device, FrameState } from "./types";

export type { FrameState };

const LOAD_TIMEOUT = 15000;
const POLL = 120;

const OVERLAY = `
[data-field] { outline: 1px dashed transparent; outline-offset: 3px; border-radius: 2px; transition: outline-color .15s ease, box-shadow .15s ease, opacity .2s ease; }
[data-field]:hover { outline-color: rgba(176, 47, 22, .45); }
[data-field][contenteditable] { outline: 2px solid #b02f16 !important; outline-offset: 3px; background: rgba(217, 155, 98, .14); cursor: text; }
[data-field][data-bbs-dirty="1"] { box-shadow: inset 3px 0 0 #b02f16; }
body.bbs-changed-only [data-field]:not([data-bbs-dirty="1"]) { opacity: .32; }
body.bbs-use-page [data-field] { outline: none !important; box-shadow: none !important; }
body.bbs-use-page [data-field] { opacity: 1 !important; }
[data-field-ph] { outline: 1px dashed transparent; outline-offset: 3px; transition: outline-color .15s ease, box-shadow .15s ease, opacity .2s ease; }
[data-field-ph]:hover { outline-color: rgba(176, 47, 22, .45); }
[data-field-ph][data-bbs-dirty="1"] { box-shadow: inset 3px 0 0 #b02f16; }
body.bbs-changed-only [data-field-ph]:not([data-bbs-dirty="1"]) { opacity: .32; }
body.bbs-use-page [data-field-ph] { outline: none !important; box-shadow: none !important; opacity: 1 !important; }
[data-field-ph].bbs-flash { animation: bbs-flash 1.6s ease; }
[data-field].bbs-flash { animation: bbs-flash 1.6s ease; }
@keyframes bbs-flash {
  0%, 100% { background-color: transparent; }
  18%, 62% { background-color: rgba(217, 155, 98, .45); }
}
.bbs-tag {
  position: fixed; z-index: 2147483000; pointer-events: none; white-space: nowrap;
  background: #141312; color: #f4efe3; padding: 3px 6px; border-radius: 3px;
  font: 600 9px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: .14em; text-transform: uppercase;
}
.bbs-bar {
  position: fixed; z-index: 2147483001; display: flex; align-items: center; gap: 3px;
  background: #fbf8f1; border: 1px solid #d5ccba; border-radius: 6px; padding: 4px;
  box-shadow: 0 8px 24px rgba(23, 26, 28, .2);
  font: 500 11px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
}
.bbs-bar button {
  font: inherit; color: #171a1c; background: #efeade; border: 1px solid transparent;
  border-radius: 4px; padding: 5px 8px; cursor: pointer; white-space: nowrap;
}
.bbs-bar button:hover { background: #e3dbcb; }
.bbs-bar button[disabled] { opacity: .42; cursor: not-allowed; }
.bbs-bar button.bbs-primary { background: #b02f16; color: #fff; }
.bbs-bar button.bbs-primary:hover { background: #97260f; }
.bbs-history {
  position: fixed; z-index: 2147483002; width: 276px; max-height: 232px; overflow: auto;
  background: #fbf8f1; border: 1px solid #d5ccba; border-radius: 6px; padding: 8px;
  box-shadow: 0 12px 30px rgba(23, 26, 28, .22); color: #171a1c;
  font: 400 11px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
}
.bbs-history-row { display: flex; align-items: flex-start; gap: 8px; padding: 3px 0; }
.bbs-history-row + .bbs-history-row { border-top: 1px solid #e6dfd0; }
.bbs-history-copy { min-width: 0; flex: 1; }
.bbs-history-copy p { margin: 0; }
.bbs-history-when { color: #6d675d; font-size: 9px; font-family: ui-monospace, monospace; }
.bbs-history-row button {
  font: inherit; font-size: 10px; color: #171a1c; background: #efeade;
  border: 1px solid transparent; border-radius: 4px; padding: 3px 6px; cursor: pointer;
}
.bbs-history-empty { margin: 0; color: #6d675d; }
.bbs-ghost { opacity: .42; outline: 2px dashed #b02f16 !important; outline-offset: -3px; position: relative; }
.bbs-ghost:hover { opacity: .74; }
.bbs-ghost-chip {
  position: absolute; top: 10px; right: 10px; z-index: 2147482999;
  font: 600 10px/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .12em;
  text-transform: uppercase; background: #b02f16; color: #fff; border: 0; border-radius: 3px;
  padding: 8px 10px; cursor: pointer; box-shadow: 0 6px 18px rgba(23, 26, 28, .28);
}
.bbs-ghost-chip:hover { background: #97260f; }
.bbs-input {
  position: fixed; z-index: 2147483001; display: flex; align-items: center; gap: 4px;
  background: #fbf8f1; border: 1px solid #d5ccba; border-radius: 6px; padding: 4px;
  box-shadow: 0 8px 24px rgba(23, 26, 28, .2);
}
.bbs-input input {
  font: 500 12px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  color: #171a1c; background: #fff; border: 1px solid #c9bfa9; border-radius: 4px;
  padding: 5px 7px; min-width: 190px;
}
.bbs-input button {
  font: 500 11px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  color: #fff; background: #b02f16; border: 1px solid transparent; border-radius: 4px;
  padding: 6px 9px; cursor: pointer; white-space: nowrap;
}
body.bbs-use-page .bbs-tag, body.bbs-use-page .bbs-bar, body.bbs-use-page .bbs-history, body.bbs-use-page .bbs-input { display: none !important; }
`;

export function frameDocument(frame: HTMLIFrameElement | null): Document | null {
  try {
    return frame?.contentDocument ?? null;
  } catch {
    return null;
  }
}

/**
 * The frame's own client tree has mounted: PublicChrome sets this attribute in
 * an effect, so painting drafts after it cannot land mid-hydration.
 */
function siteLive(doc: Document | null): boolean {
  if (!doc || doc.URL === "about:blank" || !doc.body) return false;
  if (doc.body.children.length === 0) return false;
  return doc.documentElement.dataset.hydrated === "1";
}

/**
 * How long a finished document waits for its client tree before the editor
 * takes it as it is. Through a preview proxy the dev server's HMR socket is
 * refused and the page stays server-rendered, so waiting only for
 * `data-hydrated` left the preview on "Loading preview" forever.
 */
const SETTLE_MS = 1200;

/**
 * The editor page covers its own path and every detail page below it, so a
 * folder or service page opened in the frame stays editable under its section.
 */
function matchesPath(doc: Document, path: string): boolean {
  try {
    const current = new URL(doc.URL).pathname.replace(/\/+$/, "") || "/";
    const wanted = path.replace(/\/+$/, "") || "/";
    if (current === wanted) return true;
    return current.startsWith(wanted === "/" ? "/" : `${wanted}/`);
  } catch {
    return false;
  }
}

export function setLineText(el: HTMLElement, value: string) {
  const doc = el.ownerDocument;
  // Put the line's own text in, keeping decoration the design draws inside it.
  const decor = [...el.querySelectorAll("[data-edit-skip]")].map((node) => node.cloneNode(true));
  const words = [...el.querySelectorAll<HTMLElement>("[data-word]")];
  if (words.length > 1 || el.dataset.editWords === "1") {
    // A headline animated word by word: refill the same masks instead of
    // flattening them, or the line doubles up and stops animating.
    const parts = value.split(/\s+/).filter(Boolean);
    el.textContent = "";
    parts.forEach((part, index) => {
      const outer = doc.createElement("span");
      outer.className = "inline-block overflow-hidden align-bottom";
      const inner = doc.createElement("span");
      inner.setAttribute("data-word", "");
      inner.className = "inline-block";
      inner.textContent = part + (index < parts.length - 1 ? "\u00A0" : "");
      outer.append(inner);
      el.append(outer);
    });
  } else {
    el.textContent = "";
    el.append(doc.createTextNode(value));
  }
  decor.forEach((node) => el.append(node));
}

/**
 * Copy that a caret cannot reach: a field's placeholder, or the first option of
 * a select ("Select the work"). Held in an attribute, so the editor edits it in
 * the typed field instead of typing straight into the page.
 */
export function readLineAttr(el: HTMLElement): string {
  if (el.tagName === "SELECT") {
    const first = (el as HTMLSelectElement).options[0];
    return (first?.textContent ?? "").trim();
  }
  return (el.getAttribute("placeholder") ?? "").trim();
}

export function setLineAttr(el: HTMLElement, value: string) {
  if (el.tagName === "SELECT") {
    const first = (el as HTMLSelectElement).options[0];
    if (first) first.textContent = value;
    return;
  }
  el.setAttribute("placeholder", value);
}

/** Overlay chrome is a style element, never data attributes on the site's nodes. */
export function injectOverlay(doc: Document) {
  if (doc.getElementById("bbs-edit-style")) return;
  const element = doc.createElement("style");
  element.id = "bbs-edit-style";
  element.textContent = OVERLAY;
  doc.head?.appendChild(element);
}

/**
 * One state machine for the preview: a path change or a reload starts loading
 * and polls until the new document is live, hydrated and matches the path.
 * Links clicked inside the frame never touch the path prop, so a watcher
 * follows the frame's URL: it re-arms the machine on the document the frame
 * lands in and lets the editor adopt the matching page.
 */
export function useEditorFrame(
  path: string,
  onLive: (doc: Document) => void,
  onNavigate?: (pathname: string) => boolean,
) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<FrameState>("loading");
  const [detail, setDetail] = useState("");
  const [version, setVersion] = useState(0);
  const live = useRef(onLive);
  const navigate = useRef(onNavigate);
  const pathRef = useRef(path);
  const fresh = useRef(false);
  const soft = useRef(false);
  const lastUrl = useRef("");

  useEffect(() => {
    live.current = onLive;
  }, [onLive]);

  useEffect(() => {
    navigate.current = onNavigate;
  }, [onNavigate]);

  useEffect(() => {
    const id = window.setInterval(() => {
      let url = "";
      try {
        const location = frameRef.current?.contentWindow?.location;
        if (!location || !location.protocol.startsWith("http")) return;
        url = location.pathname;
      } catch {
        return;
      }
      const normalized = url.replace(/\/+$/, "") || "/";
      if (!lastUrl.current) {
        lastUrl.current = normalized;
        return;
      }
      if (normalized === lastUrl.current) return;
      lastUrl.current = normalized;
      soft.current = true;
      // True when the editor took the navigation (route follows the frame);
      // false when the target has no editor page of its own and this one
      // simply re-arms on what the frame is showing.
      if (!navigate.current?.(normalized)) setVersion((value) => value + 1);
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    let watch = 0;
    let settleDoc: Document | null = null;
    let settleAt = 0;
    const started = Date.now();
    const before = frameDocument(frameRef.current);
    const pathChanged = pathRef.current !== path;
    pathRef.current = path;
    // A reload must wait for a new document. A switch to another editor page
    // drives the frame there itself and waits for that document; a navigation
    // that happened inside the frame arrived in the current document, which is
    // exactly the one to adopt.
    const frameMoved = pathChanged && !soft.current;
    const needsNewDocument = fresh.current || frameMoved;
    fresh.current = false;
    if (frameMoved) {
      try {
        frameRef.current?.contentWindow?.location.assign(path);
      } catch {
        if (frameRef.current) frameRef.current.src = path;
      }
    }

    const schedule = () => {
      if (cancelled) return;
      if (Date.now() - started > LOAD_TIMEOUT) {
        setState("error");
        return;
      }
      timer = window.setTimeout(check, POLL);
    };

    // A document taken without its client tree is painted over server markup.
    // If the tree arrives later it re-renders those lines from published copy,
    // so adopt the same document once more when it hydrates.
    const watchHydration = (doc: Document) => {
      window.clearInterval(watch);
      watch = window.setInterval(() => {
        if (cancelled || frameDocument(frameRef.current) !== doc) {
          window.clearInterval(watch);
          return;
        }
        if (doc.documentElement.dataset.hydrated === "1") {
          window.clearInterval(watch);
          live.current(doc);
        }
      }, 500);
    };

    const check = () => {
      if (cancelled) return;
      const doc = frameDocument(frameRef.current);
      const opening = doc?.body?.textContent?.trim().slice(0, 40) ?? "";
      if (opening && /^\{\s*"error"/.test(opening)) {
        setState("error");
        return;
      }
      if (doc !== settleDoc) {
        settleDoc = doc;
        settleAt = 0;
      }
      const hydrated = siteLive(doc);
      if (!hydrated && doc?.readyState === "complete" && settleAt === 0) settleAt = Date.now();
      const settled = hydrated || (settleAt > 0 && Date.now() - settleAt >= SETTLE_MS);
      const usable =
        doc &&
        (!needsNewDocument || doc !== before) &&
        matchesPath(doc, path) &&
        settled &&
        doc.querySelector("[data-field]");
      if (usable) {
        soft.current = false;
        setState("live");
        live.current(doc);
        if (!hydrated) watchHydration(doc);
        return;
      }
      setDetail(
        doc
          ? `${doc.URL} · children=${doc.body?.children.length ?? 0} · hydrated=${doc.documentElement.dataset.hydrated ?? "-"} · fields=${doc.querySelectorAll("[data-field]").length} · stale=${needsNewDocument && doc === before}`
          : "no document",
      );
      schedule();
    };

    timer = window.setTimeout(() => {
      if (cancelled) return;
      setState("loading");
      check();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearInterval(watch);
    };
  }, [path, version]);

  const reload = useCallback(() => {
    const frame = frameRef.current;
    fresh.current = true;
    try {
      frame?.contentWindow?.location.reload();
    } catch {
      if (frame) frame.src = path;
    }
    setVersion((value) => value + 1);
  }, [path]);

  return { frameRef, state, detail, reload };
}

export function EditorFrame({
  frameRef,
  path,
  state,
  device,
}: {
  frameRef: React.RefObject<HTMLIFrameElement | null>;
  path: string;
  state: FrameState;
  device: Device;
}) {
  // The attribute is written once at mount; later navigations are driven by
  // the state machine (assign or reload), so a route sync that adopts the
  // frame's own page never reloads it.
  const [src] = useState(() => path);
  const width =
    device === "desktop" ? "100%" : device === "tablet" ? "min(768px, 100%)" : "min(390px, 100%)";

  return (
    <div className="relative min-h-[60vh] bg-[#e8e3d8] p-2 sm:p-4">
      {state !== "live" ? (
        <p className="absolute left-1/2 top-6 z-10 -translate-x-1/2 bg-[#141312] px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] text-[#f2eee6]">
          {state === "error" ? "Preview failed" : "Loading preview"}
        </p>
      ) : null}
      <div className="mx-auto h-full w-full transition-[width] duration-300" style={{ width }}>
        <iframe
          ref={frameRef}
          src={src}
          title="Live page preview"
          className="h-full min-h-[70vh] w-full border border-line bg-white"
          style={{ opacity: state === "live" ? 1 : 0.35 }}
        />
      </div>
    </div>
  );
}
