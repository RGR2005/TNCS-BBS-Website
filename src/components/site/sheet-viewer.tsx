"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { clampZoom, FITTED, zoomAbout, type ZoomView } from "./zoom-math";

export type SheetItem = {
  id: number;
  title: string;
  name: string;
  sheetNo: string;
  size: string;
  description: string;
  alt: string;
  /** Watermarked view-only endpoints; never the original file path. */
  preview: string;
  full: string;
  kind: string;
  isPdf: boolean;
  /** Set and category labels printed in the room. */
  set: string;
  category: string;
};

/** Share of the remaining zoom gap closed each frame; 0.3 settles fast without jumping. */
const EASE = 0.3;

function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The sample room: a drawing is read, not downloaded. Every sheet is served
 * through /api/sample/<id>/<preview|full>, which composites the "BBS REBAR ·
 * SAMPLE" watermark server-side and flushes the bytes, so saving the image
 * saves a stamped copy. The room paints the preview first, swaps in the full
 * sheet at true pixel size, and keeps an index rail, zoom, pan and keyboard
 * movement. PDFs show their preview only; the full set is requested from a
 * person, never from a link.
 */
export function SheetViewer({
  files,
  index,
  onIndex,
  onClose,
  context,
}: {
  files: SheetItem[];
  index: number;
  onIndex: (next: number) => void;
  onClose: () => void;
  context?: string;
}) {
  const file = files[index];
  const [view, setView] = useState<ZoomView>(FITTED);
  const [dragging, setDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [pixels, setPixels] = useState<{ width: number; height: number } | null>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [cursor, setCursor] = useState<{ sx: number; sy: number; ix: number; iy: number } | null>(null);

  const viewRef = useRef<ZoomView>(FITTED);
  const stage = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ pointer: number; x: number; y: number; view: ZoomView } | null>(null);
  const pinch = useRef<{ distance: number; x: number; y: number; view: ZoomView } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const tap = useRef<{ at: number; x: number; y: number } | null>(null);
  const lastSheetPoint = useRef<{ sx: number; sy: number } | null>(null);
  const target = useRef<{ zoom: number; cx: number; cy: number } | null>(null);
  const frame = useRef<number | null>(null);

  const commit = useCallback((next: ZoomView) => {
    viewRef.current = next;
    setView(next);
  }, []);

  const stop = useCallback(() => {
    target.current = null;
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
  }, []);

  /** Ease towards a zoom level, re-anchoring on (cx, cy) every frame. */
  const glideTo = useCallback(
    (zoom: number, cx: number, cy: number) => {
      const to = clampZoom(zoom);
      if (reducedMotion()) {
        commit(zoomAbout(viewRef.current, to, cx, cy));
        return;
      }
      target.current = { zoom: to, cx, cy };
      if (frame.current !== null) return;
      const tick = () => {
        const goal = target.current;
        if (!goal) {
          frame.current = null;
          return;
        }
        const from = viewRef.current;
        const gap = goal.zoom - from.zoom;
        if (Math.abs(gap) < 0.0008 * from.zoom) {
          frame.current = null;
          commit(zoomAbout(from, goal.zoom, goal.cx, goal.cy));
          return;
        }
        commit(zoomAbout(from, from.zoom + gap * EASE, goal.cx, goal.cy));
        frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    },
    [commit],
  );

  const pending = useCallback(() => target.current?.zoom ?? viewRef.current.zoom, []);

  const point = useCallback((clientX: number, clientY: number) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return { cx: 0, cy: 0 };
    return { cx: clientX - box.left - box.width / 2, cy: clientY - box.top - box.height / 2 };
  }, []);

  // The last cursor position, as an offset from the stage centre. Zoom
  // buttons use it so zooming happens where the reader is looking, not at
  // the middle of the sheet.
  const cursorPoint = useCallback(() => {
    const box = stage.current?.getBoundingClientRect();
    const anchor = lastSheetPoint.current;
    if (!box || !anchor) return { cx: 0, cy: 0 };
    return { cx: anchor.sx - box.width / 2, cy: anchor.sy - box.height / 2 };
  }, []);

  const reset = useCallback(() => {
    stop();
    commit(FITTED);
  }, [commit, stop]);

  const step = useCallback(
    (next: number) => {
      stop();
      setLoaded(false);
      setFailed(false);
      setPixels(null);
      onIndex((next + files.length) % files.length);
      commit(FITTED);
    },
    [commit, files.length, onIndex, stop],
  );

  useEffect(() => {
    return () => stop();
  }, [stop]);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  // The navigator needs the stage box and the sheet's fitted scale, both of
  // which change with the viewport; measure instead of assuming CSS values.
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const measure = () => setBox({ width: node.clientWidth, height: node.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Wheel is a native listener: React's onWheel is passive, so preventDefault there is refused.
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const scale = event.deltaMode === 1 ? 0.05 : 0.0018;
      const factor = Math.exp(-event.deltaY * scale);
      const { cx, cy } = point(event.clientX, event.clientY);
      glideTo(pending() * factor, cx, cy);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [glideTo, pending, point]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") step(index + 1);
      if (event.key === "ArrowLeft") step(index - 1);
      if (event.key === "+" || event.key === "=") glideTo(pending() * 1.3, 0, 0);
      if (event.key === "-") glideTo(pending() / 1.3, 0, 0);
      if (event.key === "0") reset();
      if (event.key === "Tab") {
        const root = stage.current?.closest("[data-sheet-viewer]");
        if (!root) return;
        const focusable = Array.from(
          root.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((node) => node.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    document.body.classList.add("sheet-viewer-open");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      document.body.classList.remove("sheet-viewer-open");
    };
  }, [glideTo, index, onClose, pending, reset, step]);

  // Fitted display scale: the CSS caps the sheet at 88% width / 84% height of
  // the stage. Multiplying by zoom turns pointer pixels into sheet pixels.
  const scale = useMemo(() => {
    if (!pixels || !box.width || !box.height) return 0;
    const fitted = Math.min((box.width * 0.88) / pixels.width, (box.height * 0.84) / pixels.height);
    return fitted * view.zoom;
  }, [box.height, box.width, pixels, view.zoom]);

  // Visible sheet area as percentages of the sheet, for the navigator box.
  const viewport = useMemo(() => {
    if (!scale || !pixels) return null;
    const halfW = box.width / 2 / scale;
    const halfH = box.height / 2 / scale;
    const cx = pixels.width / 2 - view.x / scale;
    const cy = pixels.height / 2 - view.y / scale;
    const left = Math.max(0, ((cx - halfW) / pixels.width) * 100);
    const top = Math.max(0, ((cy - halfH) / pixels.height) * 100);
    const right = Math.min(100, ((cx + halfW) / pixels.width) * 100);
    const bottom = Math.min(100, ((cy + halfH) / pixels.height) * 100);
    return {
      left,
      top,
      width: Math.max(3, right - left),
      height: Math.max(3, bottom - top),
    };
  }, [box.height, box.width, pixels, scale, view.x, view.y]);

  // Magnifier: a 2.6× loupe pinned to the pointer, showing the sheet area the
  // cursor is on. Skipped while dragging, at high zoom, or off the sheet.
  const loupe = (() => {
    if (!cursor || dragging || !pixels || !scale || view.zoom >= 2.6) return null;
    const imgLeft = (box.width - pixels.width * scale) / 2 + view.x;
    const imgTop = (box.height - pixels.height * scale) / 2 + view.y;
    if (
      cursor.sx < imgLeft ||
      cursor.sx > imgLeft + pixels.width * scale ||
      cursor.sy < imgTop ||
      cursor.sy > imgTop + pixels.height * scale
    ) {
      return null;
    }
    return { imgLeft, imgTop };
  })();

  if (!file || typeof document === "undefined") return null;

  const highSrc = file.isPdf ? "" : file.full;
  const quality = file.isPdf
    ? "PDF · preview sheet"
    : !loaded
      ? "Loading sheet…"
      : pixels
        ? `${pixels.width} × ${pixels.height} px · read-only`
        : "Read-only";

  return createPortal(
    <div
      data-sheet-viewer
      role="dialog"
      aria-modal="true"
      aria-label={`${file.title || file.name} — sample room`}
      className="sample-room fixed inset-0 z-[80] flex flex-col overflow-hidden text-[#F4F1EA]"
    >
      <header className="sample-room-bar flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[#B9B2A6]">
            <span className="text-[#E2724F]">BBS REBAR</span>
            <span aria-hidden="true">/</span>
            <span>Sample room</span>
            {file.category ? (
              <>
                <span aria-hidden="true">/</span>
                <span className="truncate">{file.category}</span>
              </>
            ) : null}
          </p>
          <p className="mt-1 line-clamp-1 text-sm font-medium text-[#F4F1EA]">
            {file.title || file.name}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <p
            className="hidden rounded-full border border-white/15 px-3 py-1 text-[10px] uppercase tracking-[0.14em] text-[#CFC7B8] sm:block"
            aria-live="polite"
          >
            {quality}
          </p>
          <span className="sample-room-lock" aria-label="View only, downloads disabled">
            <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true" fill="currentColor">
              <path d="M8 1a3 3 0 0 0-3 3v2H4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1V4a3 3 0 0 0-3-3Zm0 2a1 1 0 0 1 1 1v2H7V4a1 1 0 0 1 1-1Z" />
            </svg>
            View only
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="sample-room-btn h-9 px-3 text-[11px]"
            aria-label="Close sample room"
          >
            Close
          </button>
        </div>
      </header>

      <div className="sample-room-body flex min-h-0 flex-1 flex-col lg:flex-row">
        <nav aria-label="Sheets in this set" className="sample-room-rail hidden lg:block">
          <p className="px-4 pb-2 pt-4 text-[10px] uppercase tracking-[0.18em] text-[#8F887C]">
            {file.set || "Sheet index"} · {files.length}
          </p>
          <ol className="sample-room-list">
            {files.map((item, position) => (
              <li key={`${item.id}-${position}`}>
                <button
                  type="button"
                  onClick={() => step(position)}
                  aria-current={position === index ? "true" : undefined}
                  className="sample-room-item"
                >
                  <span className="sample-room-num">{item.sheetNo || String(position + 1).padStart(2, "0")}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] leading-snug">{item.title || item.name}</span>
                    <span className="block text-[10px] uppercase tracking-[0.12em] text-[#8F887C]">
                      {item.kind}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="sample-room-strip flex items-center gap-2 overflow-x-auto px-4 py-2 lg:hidden">
            {files.map((item, position) => (
              <button
                key={`${item.id}-chip-${position}`}
                type="button"
                onClick={() => step(position)}
                aria-current={position === index ? "true" : undefined}
                className="sample-room-chip shrink-0"
              >
                {item.sheetNo || String(position + 1).padStart(2, "0")}
              </button>
            ))}
            <span className="ml-auto shrink-0 text-[10px] uppercase tracking-[0.12em] text-[#8F887C]">
              {index + 1} / {files.length}
            </span>
          </div>

          <div
            className="sample-room-stage"
            ref={stage}
            data-cursor={view.zoom > 1.001 ? "grab" : "zoom-in"}
            onContextMenu={(event) => event.preventDefault()}
            onDoubleClick={(event) => {
              if (viewRef.current.zoom > 2.2) {
                reset();
                return;
              }
              const { cx, cy } = point(event.clientX, event.clientY);
              glideTo(2.5, cx, cy);
            }}
            onPointerDown={(event) => {
              pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
              if (pointers.current.size === 2) {
                const [a, b] = [...pointers.current.values()];
                pinch.current = {
                  distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
                  x: (a.x + b.x) / 2,
                  y: (a.y + b.y) / 2,
                  view: viewRef.current,
                };
                drag.current = null;
                stop();
                return;
              }
              stop();
              (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
              drag.current = {
                pointer: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                view: viewRef.current,
              };
              setDragging(true);
            }}
            onPointerMove={(event) => {
              if (pointers.current.has(event.pointerId)) {
                pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
              }
              if (event.pointerType === "mouse" && pixels && scale) {
                const rect = stage.current?.getBoundingClientRect();
                if (rect) {
                  const sx = event.clientX - rect.left;
                  const sy = event.clientY - rect.top;
                  const ix = (sx - (rect.width / 2 + viewRef.current.x)) / scale + pixels.width / 2;
                  const iy = (sy - (rect.height / 2 + viewRef.current.y)) / scale + pixels.height / 2;
                  setCursor({ sx, sy, ix, iy });
                  if (ix >= 0 && iy >= 0 && ix <= pixels.width && iy <= pixels.height) {
                    lastSheetPoint.current = { sx, sy };
                  }
                }
              }
              const grip = pinch.current;
              if (grip && pointers.current.size === 2) {
                const [a, b] = [...pointers.current.values()];
                const distance = Math.hypot(a.x - b.x, a.y - b.y);
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                const anchor = point(grip.x, grip.y);
                const zoomed = zoomAbout(
                  grip.view,
                  clampZoom((grip.view.zoom * distance) / grip.distance),
                  anchor.cx,
                  anchor.cy,
                );
                commit({ zoom: zoomed.zoom, x: zoomed.x + (mx - grip.x), y: zoomed.y + (my - grip.y) });
                return;
              }
              const current = drag.current;
              if (!current || current.pointer !== event.pointerId) return;
              commit({
                zoom: current.view.zoom,
                x: current.view.x + (event.clientX - current.x),
                y: current.view.y + (event.clientY - current.y),
              });
            }}
            onPointerUp={(event) => {
              const wasSingle = pointers.current.size === 1;
              const start = drag.current?.pointer === event.pointerId ? drag.current : null;
              pointers.current.delete(event.pointerId);
              if (pointers.current.size < 2) pinch.current = null;
              if (drag.current?.pointer === event.pointerId) drag.current = null;
              setDragging(false);
              // Double-tap on touch: zoom on the area under the finger, or
              // return to fit when already close.
              if (event.pointerType === "touch" && wasSingle && start) {
                const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
                if (moved < 10) {
                  const now = Date.now();
                  const last = tap.current;
                  if (last && now - last.at < 320 && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 32) {
                    const { cx, cy } = point(event.clientX, event.clientY);
                    glideTo(viewRef.current.zoom > 2.2 ? FITTED.zoom : 2.5, cx, cy);
                    tap.current = null;
                  } else {
                    tap.current = { at: now, x: event.clientX, y: event.clientY };
                  }
                }
              }
            }}
            onPointerCancel={(event) => {
              pointers.current.delete(event.pointerId);
              pinch.current = null;
              if (drag.current?.pointer === event.pointerId) drag.current = null;
              setDragging(false);
            }}
            onPointerLeave={() => setCursor(null)}
          >
            <div
              className="absolute inset-0 flex origin-center items-center justify-center"
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
            >
              {!loaded && !failed ? (
                <div className="sample-room-skeleton" role="status" aria-live="polite">
                  <span className="sample-room-pulse" aria-hidden="true" />
                  <span className="text-[11px] uppercase tracking-[0.16em] text-[#9B9488]">
                    Loading sheet…
                  </span>
                </div>
              ) : null}

              {failed ? (
                <div className="sample-room-error" role="alert">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#E2724F]">Sheet unavailable</p>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#CFC7B8]">
                    This preview could not be loaded. It may still be publishing — try again, or ask for the
                    set.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFailed(false);
                      setLoaded(false);
                      setAttempt((value) => value + 1);
                    }}
                    className="sample-room-btn mt-4 h-9 px-4 text-[11px]"
                  >
                    Try again
                  </button>
                </div>
              ) : null}

              {!failed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={`${file.id}-${attempt}`}
                  src={file.preview}
                  alt={file.alt || file.title || file.name}
                  draggable={false}
                  onContextMenu={(event) => event.preventDefault()}
                  onLoad={(event) => {
                    const img = event.currentTarget;
                    setPixels({ width: img.naturalWidth, height: img.naturalHeight });
                    setLoaded(true);
                  }}
                  onError={() => setFailed(true)}
                  className={`sample-room-sheet ${loaded ? "is-ready" : "opacity-0"}`}
                />
              ) : null}

              {highSrc && loaded && !failed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={`${file.id}-full-${attempt}`}
                  src={highSrc}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  decoding="async"
                  fetchPriority="high"
                  onContextMenu={(event) => event.preventDefault()}
                  className="sample-room-sheet is-overlay"
                />
              ) : null}
            </div>

            {cursor && !dragging ? (
              <div className="sample-room-crosshair" aria-hidden="true">
                <span style={{ left: cursor.sx }} />
                <span style={{ top: cursor.sy }} />
                <i style={{ left: cursor.sx, top: cursor.sy }} />
              </div>
            ) : null}

            {loupe && cursor && pixels ? (
              <div
                className="sample-room-loupe"
                aria-hidden="true"
                style={{ left: cursor.sx, top: cursor.sy }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={file.preview}
                  alt=""
                  draggable={false}
                  style={{
                    width: pixels.width * scale * 2.6,
                    height: pixels.height * scale * 2.6,
                    left: 78 - (cursor.sx - loupe.imgLeft) * 2.6,
                    top: 78 - (cursor.sy - loupe.imgTop) * 2.6,
                  }}
                />
              </div>
            ) : null}

            {loaded && file.preview && pixels && viewport ? (
              <button
                type="button"
                className="sample-room-mini"
                aria-label="Sheet navigator: click to move the view"
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const ix = ((event.clientX - rect.left) / rect.width) * pixels.width;
                  const iy = ((event.clientY - rect.top) / rect.height) * pixels.height;
                  stop();
                  commit({
                    zoom: viewRef.current.zoom,
                    x: (pixels.width / 2 - ix) * scale,
                    y: (pixels.height / 2 - iy) * scale,
                  });
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={file.preview} alt="" aria-hidden="true" draggable={false} />
                <span
                  className="sample-room-mini-view"
                  style={{
                    left: `${viewport.left}%`,
                    top: `${viewport.top}%`,
                    width: `${viewport.width}%`,
                    height: `${viewport.height}%`,
                  }}
                />
              </button>
            ) : null}

            <div className="sample-room-watermark" aria-hidden="true">
              <span>BBS REBAR · SAMPLE</span>
              <span>VIEW ONLY</span>
              <span>NOT FOR CONSTRUCTION</span>
            </div>

            <div className="sample-room-tools">
              <button
                type="button"
                onClick={() => {
                  const { cx, cy } = cursorPoint();
                  glideTo(pending() / 1.3, cx, cy);
                }}
                className="sample-room-tool"
                aria-label="Zoom out at cursor"
              >
                −
              </button>
              <button
                type="button"
                onClick={reset}
                className="sample-room-tool is-wide"
                aria-label="Zoom to fit"
              >
                {Math.round(view.zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => {
                  const { cx, cy } = cursorPoint();
                  glideTo(pending() * 1.3, cx, cy);
                }}
                className="sample-room-tool"
                aria-label="Zoom in at cursor"
              >
                +
              </button>
            </div>

            <div className="sample-room-pager">
              <button
                type="button"
                onClick={() => step(index - 1)}
                className="sample-room-tool is-wide"
                aria-label="Previous sheet"
              >
                ← Prev
              </button>
              <span className="px-2 text-[10px] tabular-nums tracking-[0.12em] text-[#9B9488]">
                {String(index + 1).padStart(2, "0")} / {String(files.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => step(index + 1)}
                className="sample-room-tool is-wide"
                aria-label="Next sheet"
              >
                Next →
              </button>
            </div>
          </div>

          <div className="sample-room-caption flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-[10px] uppercase tracking-[0.14em] text-[#8F887C] sm:px-6">
            <span className="text-[#CFC7B8]">
              {file.sheetNo ? `Sheet ${file.sheetNo}` : "Sheet"} · {file.kind}
            </span>
            <span>{file.size}</span>
            <span className="hidden tabular-nums sm:inline" data-cursor-readout aria-live="off">
              {cursor && pixels ? (
                <>
                  Cursor X {Math.round(cursor.ix)} · Y {Math.round(cursor.iy)} px ·{" "}
                  {Math.round((cursor.ix / pixels.width) * 100)}% ×{" "}
                  {Math.round((cursor.iy / pixels.height) * 100)}%
                </>
              ) : (
                "Scroll or double-click to zoom at the cursor"
              )}
            </span>
            <span className="ml-auto flex items-center gap-1.5 text-[#E2724F]">
              <span className="sample-room-dot" aria-hidden="true" />
              Watermarked sample
            </span>
          </div>
        </div>

        <aside className="sample-room-aside" aria-label="Sheet notes">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#8F887C]">About this sheet</p>
          <h2 className="mt-2 text-base font-medium leading-snug text-[#F4F1EA]">
            {file.title || file.name}
          </h2>
          {file.description ? (
            <p className="mt-3 text-[12px] leading-relaxed text-[#B9B2A6]">{file.description}</p>
          ) : (
            <p className="mt-3 text-[12px] leading-relaxed text-[#B9B2A6]">
              Issued as a read-only sample. Dimensions and bar marks are kept as drawn in the full set.
            </p>
          )}

          <dl className="mt-5 grid grid-cols-2 gap-3 border-y border-white/10 py-4 text-[11px]">
            <div>
              <dt className="text-[9px] uppercase tracking-[0.14em] text-[#8F887C]">Set</dt>
              <dd className="mt-1 text-[#E9E4DA]">{file.set || "—"}</dd>
            </div>
            <div>
              <dt className="text-[9px] uppercase tracking-[0.14em] text-[#8F887C]">Category</dt>
              <dd className="mt-1 text-[#E9E4DA]">{file.category || "—"}</dd>
            </div>
            <div>
              <dt className="text-[9px] uppercase tracking-[0.14em] text-[#8F887C]">Sheet</dt>
              <dd className="mt-1 text-[#E9E4DA]">{file.sheetNo || "—"}</dd>
            </div>
            <div>
              <dt className="text-[9px] uppercase tracking-[0.14em] text-[#8F887C]">File</dt>
              <dd className="mt-1 text-[#E9E4DA]">{file.kind}</dd>
            </div>
          </dl>

          <div className="sample-room-notice mt-5">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#E2724F]">View only</p>
            <p className="mt-2 text-[11px] leading-relaxed text-[#B9B2A6]">
              Downloads are disabled and every sheet carries a sample watermark. The signed, full-resolution
              set is issued on request for the drawing package you send.
            </p>
          </div>

          <a href="/contact" className="sample-room-cta mt-4">
            Request the full set →
          </a>

          <p className="mt-4 text-[10px] leading-relaxed text-[#7E776C]">
            {context || "Samples show the drawing standard, not a project scope."}
          </p>
          <p className="mt-3 text-[10px] leading-relaxed text-[#7E776C]">
            Cursor zoom keeps the point under the pointer fixed; the loupe magnifies it and the
            lower-left navigator shows the visible cut. On touch, double-tap the area you want.
          </p>
        </aside>
      </div>
    </div>,
    document.body,
  );
}
