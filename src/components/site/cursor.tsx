"use client";

import { useEffect, useRef } from "react";

type CursorState = "idle" | "link" | "zoom" | "drag" | "text";

const SCALE: Record<CursorState, number> = {
  idle: 1,
  link: 1.5,
  zoom: 1.85,
  drag: 0.3,
  text: 1,
};

const LAG: Record<CursorState, number> = {
  idle: 0.18,
  link: 0.34,
  zoom: 0.24,
  drag: 0.42,
  text: 0.18,
};

const ALPHA: Record<CursorState, number> = {
  idle: 0.45,
  link: 0.9,
  zoom: 1,
  drag: 1,
  text: 0,
};

const INTERACTIVE =
  "a[href], button, summary, label[for], [role='button'], [role='link'], [role='tab'], [role='menuitem']";

const TEXTY =
  "textarea, input:not([type='range']):not([type='checkbox']):not([type='radio']):not([type='submit']):not([type='button']):not([type='reset']):not([type='file']):not([type='color']), [contenteditable]:not([contenteditable='false'])";

const GRABBY = "input[type='range'], input[type='file'], input[type='color']";

/**
 * Copper pointer: the drawn artwork from /public/cursors is the pointer itself
 * (set in globals.css), and this trails a ring that reads the same states —
 * a wider ring over links, an inspecting ring over drawings, a small solid dot
 * while dragging, nothing over text fields so the caret stays clear. Off on
 * touch, in the editor's iframe and under reduced motion, where the native
 * pointer stays untouched.
 */
export function Cursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let embedded = false;
    try {
      embedded = window.self !== window.top;
    } catch {
      embedded = true;
    }
    if (embedded) return;

    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    const ring = ringRef.current;
    const halo = haloRef.current;
    if (!ring || !halo) return;

    const root = document.documentElement;
    root.classList.add("cursor-custom");

    const resolve = (target: Element | null): CursorState => {
      if (!target) return "idle";
      if (target.closest(INTERACTIVE)) return "link";
      const mark = (target.closest("[data-cursor]") as HTMLElement | null)?.dataset
        .cursor;
      if (mark === "zoom-in" || mark === "zoom-out") return "zoom";
      if (mark === "grab") return "drag";
      if (mark === "native") return "idle";
      if (target.closest(GRABBY)) return "drag";
      if (target.closest(TEXTY)) return "text";
      return "idle";
    };

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let rx = x;
    let ry = y;
    let hx = x;
    let hy = y;
    let scale = 1;
    let state: CursorState = "idle";
    let pressed = false;
    let raf = 0;

    const paint = () => {
      const target = SCALE[state] * (pressed ? 0.82 : 1);
      scale += (target - scale) * 0.18;
      const lag = LAG[state];
      rx += (x - rx) * lag;
      ry += (y - ry) * lag;
      hx += (x - hx) * lag * 0.55;
      hy += (y - hy) * lag * 0.55;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale})`;
      ring.style.opacity = String(ALPHA[state]);
      ring.style.backgroundColor =
        state === "drag" ? "rgba(var(--accent-rgb), 0.95)" : "transparent";
      halo.style.transform = `translate3d(${hx}px, ${hy}px, 0) translate(-50%, -50%)`;
      halo.style.opacity = state === "text" ? "0" : String(ALPHA[state] * 0.5);
    };

    const tick = () => {
      paint();
      raf = requestAnimationFrame(tick);
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      state = resolve(event.target as Element | null);
    };

    const scroll = () => {
      state = resolve(document.elementFromPoint(x, y));
    };

    const down = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pressed = true;
    };
    const up = () => {
      pressed = false;
    };
    const hide = () => {
      x = -200;
      y = -200;
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("scroll", scroll, { passive: true });
    root.addEventListener("mouseleave", hide);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("scroll", scroll);
      root.removeEventListener("mouseleave", hide);
      root.classList.remove("cursor-custom");
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[100] hidden [@media(pointer:fine)]:block"
    >
      <div
        ref={haloRef}
        className="absolute left-0 top-0 h-16 w-16 opacity-0"
        style={{
          background:
            "radial-gradient(circle, rgba(var(--accent-rgb), 0.24), transparent 68%)",
        }}
      />
      <div
        ref={ringRef}
        className="absolute left-0 top-0 h-8 w-8 rounded-full border border-accent opacity-0"
        style={{ boxShadow: "0 0 14px rgba(var(--accent-rgb), 0.3)" }}
      />
    </div>
  );
}
