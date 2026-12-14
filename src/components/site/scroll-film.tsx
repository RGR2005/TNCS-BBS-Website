"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./motion";
import { elementProgress, useScrollFrame } from "./scroll-bus";

/* ------------------------------------------------------------------ */
/* SceneReveal — every block lifts, fades and settles as it enters.    */
/* ------------------------------------------------------------------ */
export function SceneReveal({
  children,
  className = "",
  distance = 54,
  enter = 0.96,
  exit = 0.38,
}: {
  children: React.ReactNode;
  className?: string;
  distance?: number;
  enter?: number;
  exit?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useScrollFrame(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      el.style.transform = "none";
      return;
    }
    const p = elementProgress(el, enter, exit);
    const eased = 1 - Math.pow(1 - p, 3);
    // Opacity is left alone: a section that starts hidden is unreadable to
    // screen readers and to anything that clicks it before scrolling (the
    // editor's own preview included). The travel carries the motion.
    el.style.transform = `translate3d(0, ${((1 - eased) * distance).toFixed(1)}px, 0)`;
  });

  return (
    <div ref={ref} className={className} style={{ willChange: "transform, opacity" }}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ScrubTitle — a headline whose words rise out of a mask on scroll.  */
/* ------------------------------------------------------------------ */
export function ScrubTitle({
  text,
  className = "",
  accent,
  id,
  field,
}: {
  text: string;
  className?: string;
  accent?: string;
  id?: string;
  field?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();

  useScrollFrame(() => {
    const el = ref.current;
    if (!el) return;
    const words = el.querySelectorAll<HTMLElement>("[data-word]");
    const p = reduced ? 1 : elementProgress(el, 0.92, 0.42);
    words.forEach((word, i) => {
      const stagger = Math.min(1, Math.max(0, (p - i * 0.045) / 0.55));
      const eased = 1 - Math.pow(1 - stagger, 3);
      word.style.transform = `translate3d(0, ${((1 - eased) * 110).toFixed(1)}%, 0)`;
      word.style.opacity = String((0.15 + eased * 0.85).toFixed(3));
      word.style.visibility = eased < 0.02 ? "hidden" : "visible";
    });
  });

  const words = text.split(" ");

  return (
    <h2 ref={ref} id={id} className={className} data-field={field} data-lines={field ? "" : undefined}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} className="inline-block overflow-hidden align-bottom">
          <span data-word className="inline-block">
            {word}
            {i < words.length - 1 ? "\u00A0" : ""}
          </span>
        </span>
      ))}
      {accent ? <span className="text-accent">{accent}</span> : null}
    </h2>
  );
}

/* ------------------------------------------------------------------ */
/* ScrubSequence — a pinned scene that slides panels sideways.        */
/* ------------------------------------------------------------------ */
export type ScrubStep = { no: string; title: string; body: string; meta: string };

export function ScrubSequence({
  steps,
  eyebrow,
  heading,
  lead,
  id,
}: {
  steps: ScrubStep[];
  eyebrow: string;
  heading: string;
  lead: string;
  id?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useScrollFrame(() => {
    const wrap = wrapRef.current;
    const track = trackRef.current;
    if (!wrap || !track) return;

    // The scene is only pinned and slid sideways from md up; below that the
    // steps are a plain vertical stack and must not be translated.
    const pinned = window.matchMedia("(min-width: 768px)").matches;

    if (reduced || !pinned) {
      track.style.transform = "none";
      if (barRef.current) barRef.current.style.transform = "scaleX(1)";
      if (countRef.current) countRef.current.textContent = String(steps.length).padStart(2, "0");
      return;
    }

    const rect = wrap.getBoundingClientRect();
    const span = Math.max(1, rect.height - window.innerHeight);
    const raw = Math.min(1, Math.max(0, -rect.top / span));
    // Hold the first and last card still for a beat so neither enters or
    // leaves already cropped by the viewport edge.
    const p = Math.min(1, Math.max(0, (raw - 0.06) / 0.88));

    // Travel is the track's own overflow, not a fixed vw multiple: cards are
    // capped at 520px so a vw-based distance overshoots on wide screens.
    const travel = Math.max(0, track.scrollWidth - window.innerWidth);
    track.style.transform = `translate3d(${(-p * travel).toFixed(1)}px, 0, 0)`;
    if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(3)})`;
    if (countRef.current) {
      const idx = Math.min(steps.length, Math.round(p * (steps.length - 1)) + 1);
      countRef.current.textContent = String(idx).padStart(2, "0");
    }
  });

  return (
    <section
      ref={wrapRef}
      id={id}
      className={reduced ? "relative border-y border-line bg-bg" : "relative border-y border-line bg-bg md:h-[560vh]"}
      aria-label="How a package is built"
    >
      <div className={reduced ? "relative" : "relative md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-hidden"}>
        <div className="shell flex items-end justify-between gap-6 pb-8 pt-16 md:pt-24">
          <div>
            <p className="t-eyebrow flex items-center gap-3 text-accent">
              <span className="inline-block h-1.5 w-1.5 bg-accent" aria-hidden />
              {eyebrow}
            </p>
            <h2 className="t-h2 mt-4 max-w-[18ch] text-ink">{heading}</h2>
            <p className="mt-3 max-w-[52ch] text-[13.5px] leading-relaxed text-muted md:text-sm">{lead}</p>
          </div>
          <p className="hidden shrink-0 items-baseline gap-1 font-display md:flex">
            <span ref={countRef} className="tnum text-2xl leading-none text-accent">
              01
            </span>
            <span className="text-xs text-faint">/ {String(steps.length).padStart(2, "0")}</span>
          </p>
        </div>

        <div className={reduced ? "" : "md:flex md:min-h-0 md:flex-1 md:items-center"}>
          <div
            ref={trackRef}
            className={
              reduced
                ? "space-y-4 pb-16"
                : "flex flex-col gap-4 pb-16 md:w-[max-content] md:flex-row md:gap-8 md:px-[max(1.5rem,calc((100vw-1360px)/2+48px))] md:pb-0 xl:pr-32"
            }
            style={reduced ? undefined : { willChange: "transform" }}
          >
            {steps.map((step, i) => (
              <article
                key={step.no}
                className="relative border border-line bg-surface/40 p-6 md:flex md:w-[min(78vw,520px)] md:shrink-0 md:flex-col md:p-8"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="tnum font-display text-[clamp(2rem,4vw,3rem)] leading-none text-accent/90">{step.no}</span>
                  <span className="t-label text-faint">{step.meta}</span>
                </div>
                <div className="mt-6">
                  <h3 className="max-w-[24ch] text-lg font-semibold leading-snug text-ink md:text-xl">{step.title}</h3>
                  <p className="mt-3 max-w-[42ch] text-[13.5px] leading-relaxed text-muted">{step.body}</p>
                </div>
                <div className="mt-6 flex items-center gap-3 border-t border-line pt-4 md:mt-auto">
                  <span className="t-label text-faint">Step {i + 1}</span>
                  <span className="h-px flex-1 bg-line-strong" aria-hidden />
                  <span className="h-1 w-1 bg-accent" aria-hidden />
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="shell hidden pb-10 md:block">
          <div className="relative h-px w-full bg-line-strong">
            <div ref={barRef} className="absolute inset-0 origin-left bg-accent" style={{ transform: "scaleX(0)" }} aria-hidden />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* ScrollSpine — fixed rail: how far through the film you are.        */
/* ------------------------------------------------------------------ */
export function ScrollSpine({ scenes }: { scenes: { id: string; label: string }[] }) {
  const fillRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [hidden, setHidden] = useState(false);

  useScrollFrame(({ docProgress }) => {
    if (fillRef.current) fillRef.current.style.transform = `scaleY(${docProgress.toFixed(4)})`;
  });

  useEffect(() => {
    const nodes = scenes
      .map((s) => document.getElementById(s.id))
      .filter((n): n is HTMLElement => Boolean(n));
    if (!nodes.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const i = nodes.indexOf(entry.target as HTMLElement);
          if (i >= 0) setActive(i);
        }
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [scenes]);

  // The pinned sequence carries its own counter and progress bar, so the fixed
  // rail steps aside rather than sitting on top of the sliding cards.
  useEffect(() => {
    const target = document.getElementById("build-sequence");
    if (!target) return;
    const io = new IntersectionObserver(
      ([entry]) => setHidden(entry.isIntersecting),
      { rootMargin: "-30% 0px -30% 0px" }
    );
    io.observe(target);
    return () => io.disconnect();
  }, []);

  return (
    <div
      className={`pointer-events-none fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 transition-opacity duration-300 2xl:block ${
        hidden ? "opacity-0" : "opacity-100"
      }`}
      aria-hidden
    >
      <div className="relative w-px bg-line-strong" style={{ height: 180 }}>
        <div ref={fillRef} className="absolute inset-x-0 top-0 h-full origin-top bg-accent" style={{ transform: "scaleY(0)" }} />
        {scenes.map((scene, i) => (
          <span
            key={scene.id}
            className={`absolute -left-[3px] h-[7px] w-[7px] transition-colors duration-300 ${
              i === active ? "bg-accent" : "bg-line-strong"
            }`}
            style={{ top: `${(i / Math.max(1, scenes.length - 1)) * 100}%` }}
          />
        ))}
      </div>
      <p className="mt-4 w-24 text-right text-[9px] uppercase leading-tight tracking-[0.2em] text-faint">
        <span data-field={`spine.${scenes[active]?.id}`}>{scenes[active]?.label}</span>
      </p>
    </div>
  );
}
