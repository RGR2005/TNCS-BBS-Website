"use client";

import { useRef, type ReactNode } from "react";
import { useReducedMotion } from "./motion";
import { useScrollFrame } from "./scroll-bus";

/**
 * Slow counter-scroll for background art. The layer moves against the page,
 * so sections separate as they pass. Disabled when motion is reduced.
 */
export function ParallaxLayer({
  speed = 0.08,
  className = "",
  children,
}: {
  speed?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useScrollFrame(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const offset = rect.top + rect.height / 2 - window.innerHeight / 2;
    el.style.transform = `translate3d(0, ${(-offset * speed).toFixed(2)}px, 0)`;
  });

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}
