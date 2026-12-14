"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "./motion";

type Ember = { x: number; y: number; z: number; r: number; vy: number; drift: number; phase: number };

const SPRITE = 72;

function makeSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE;
  canvas.height = SPRITE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const mid = SPRITE / 2;
  const grad = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  grad.addColorStop(0, "rgba(255, 249, 235, 1)");
  grad.addColorStop(0.22, "rgba(243, 221, 178, 0.7)");
  grad.addColorStop(0.52, "rgba(198, 160, 102, 0.2)");
  grad.addColorStop(1, "rgba(150, 112, 62, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SPRITE, SPRITE);
  return canvas;
}

/**
 * Slow-rising ember field: sells the "hot steel" mood behind dark sections.
 * Sits behind content, never intercepts pointer events, pauses offscreen,
 * and renders a single still frame when motion is reduced.
 */
export function EmberCanvas({
  className = "",
  density = 0.00011,
  max = 110,
  speed = 1,
}: {
  className?: string;
  density?: number;
  max?: number;
  speed?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sprite = makeSprite();
    let w = 0;
    let h = 0;
    let embers: Ember[] = [];
    let raf = 0;
    let last = performance.now();
    let inView = true;
    let scrollBoost = 0;
    let scrollY = window.scrollY;
    let px = 0;
    let py = 0;
    let sx = 0;
    let sy = 0;

    const spawn = (y: number): Ember => {
      const z = 0.25 + Math.random() * 0.75;
      return {
        x: Math.random() * w,
        y,
        z,
        r: 1 + Math.random() * 2.4,
        vy: (5 + Math.random() * 16) * (0.4 + z),
        drift: (Math.random() - 0.5) * 7,
        phase: Math.random() * Math.PI * 2,
      };
    };

    const seed = () => {
      const count = Math.max(16, Math.min(max, Math.round(w * h * density)));
      embers = Array.from({ length: count }, () => spawn(Math.random() * h));
    };

    const paint = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      sx += (px - sx) * 0.05;
      sy += (py - sy) * 0.05;

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      const t = now / 1000;
      for (const e of embers) {
        e.y -= e.vy * dt * speed * (1 + scrollBoost * 2.2);
        e.x +=
          (e.drift + Math.sin(t * 0.5 + e.phase) * 5) * dt +
          sx * 26 * e.z * dt;
        if (e.y < -40) Object.assign(e, spawn(h + Math.random() * 80));
        if (e.x < -40) e.x = w + 30;
        else if (e.x > w + 40) e.x = -30;

        const size = e.r * (5 + e.z * 11);
        const ox = e.x + sx * 18 * e.z;
        const oy = e.y + sy * 12 * e.z;
        ctx.globalAlpha = 0.1 + e.z * 0.4;
        ctx.drawImage(sprite, ox - size / 2, oy - size / 2, size, size);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      scrollBoost *= 0.9;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      paint(performance.now());
    };

    let frame = 0;
    const loop = (now: number) => {
      if (++frame % 2 === 0) paint(now);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reduced || raf || !inView || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const onScroll = () => {
      const delta = Math.abs(window.scrollY - scrollY);
      scrollY = window.scrollY;
      scrollBoost = Math.min(1, scrollBoost + delta / 220);
    };

    const onPointer = (e: PointerEvent) => {
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) start();
        else stop();
      },
      { rootMargin: "120px" }
    );
    io.observe(canvas);

    if (!reduced) {
      window.addEventListener("scroll", onScroll, { passive: true });
      if (window.matchMedia("(pointer: fine)").matches) {
        window.addEventListener("pointermove", onPointer, { passive: true });
      }
      document.addEventListener("visibilitychange", onVisibility);
      start();
    }

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [density, max, reduced, speed]);

  return (
    <canvas
      ref={ref}
      className={`pointer-events-none ${className}`}
      aria-hidden
      tabIndex={-1}
    />
  );
}
