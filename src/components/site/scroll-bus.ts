"use client";

import { useEffect, useRef } from "react";

export type ScrollState = {
  y: number;
  velocity: number;
  docProgress: number;
};

type Listener = (state: ScrollState) => void;

const listeners = new Set<Listener>();

let current: ScrollState = { y: 0, velocity: 0, docProgress: 0 };

function docMax() {
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

export function updateScroll(y: number, velocity: number) {
  const max = docMax();
  const next: ScrollState = {
    y,
    velocity,
    docProgress: Math.min(1, Math.max(0, y / max)),
  };
  const moved =
    Math.abs(next.y - current.y) > 0.05 ||
    Math.abs(next.velocity - current.velocity) > 0.05 ||
    Math.abs(next.docProgress - current.docProgress) > 0.0005;
  current = next;
  if (!moved) return;
  for (const listener of listeners) listener(current);
}

export function getScroll() {
  return current;
}

export function subscribeScroll(listener: Listener) {
  listeners.add(listener);
  listener(current);
  return () => {
    listeners.delete(listener);
  };
}

/** Runs on every scroll frame the site produces (Lenis-driven, or native when motion is reduced). */
export function useScrollFrame(callback: (state: ScrollState) => void) {
  const ref = useRef(callback);

  useEffect(() => {
    ref.current = callback;
  }, [callback]);

  useEffect(() => subscribeScroll((state) => ref.current(state)), []);
}

/**
 * Progress of an element through the viewport: 0 when its top reaches `enter`
 * (a fraction of viewport height), 1 when its top reaches `exit`.
 */
export function elementProgress(
  el: HTMLElement | null,
  enter = 1,
  exit = 0.25
) {
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const from = vh * enter;
  const to = vh * exit - rect.height * 0.35;
  const span = Math.max(1, from - to);
  return Math.min(1, Math.max(0, (from - rect.top) / span));
}

/** Scroll position that puts an element's top at `offset` (fraction of viewport height). */
export function scrollTarget(el: HTMLElement | null, offset = 0.1) {
  if (!el) return 0;
  return el.getBoundingClientRect().top + window.scrollY - window.innerHeight * offset;
}
