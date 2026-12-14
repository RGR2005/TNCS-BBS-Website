"use client";

import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

type MagneticProps = {
  children: ReactNode;
  strength?: number;
  className?: string;
};

/** Pulls its child toward the pointer, then springs back. Static under reduced motion. */
export function Magnetic({ children, strength = 0.24, className = "" }: MagneticProps) {
  const ref = useRef<HTMLSpanElement>(null);

  const move = (event: ReactPointerEvent<HTMLSpanElement>) => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (event.clientY - (rect.top + rect.height / 2)) * strength;
    el.style.transition = "transform 120ms linear";
    el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
  };

  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform = "";
  };

  return (
    <span
      ref={ref}
      onPointerMove={move}
      onPointerLeave={reset}
      onPointerCancel={reset}
      onBlur={reset}
      className={`inline-block will-change-transform ${className}`}
    >
      {children}
    </span>
  );
}
