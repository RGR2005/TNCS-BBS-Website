"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { t, type Copy } from "@/lib/copy";
import { ArrowRight } from "./ui";

/* The six stages as a connected roadmap: the rail fills as the section is
   read, the numbered nodes jump to a stage, and on a wide screen one
   illustration follows the stage the reader is on. On a phone each stage
   carries its own drawing beneath the text. */

type Stage = { no: string; title: string; body: string; out: string };

const BAR = "var(--accent)";
const LINE = "currentColor";
const MONO = "var(--font-plex), monospace";

function scrollToEl(el: HTMLElement | null, offset = 96) {
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - offset;
  const lenis = window.__lenis;
  if (lenis) lenis.scrollTo(y, { duration: 0.9 });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

function Art({ index }: { index: number }) {
  const shared = {
    fill: "none",
    stroke: LINE,
    strokeWidth: 1,
  } as const;

  if (index === 0) {
    return (
      <g>
        <rect x="120" y="34" width="180" height="120" {...shared} />
        <g stroke={LINE} strokeWidth="0.7" strokeOpacity="0.7">
          <line x1="136" y1="58" x2="284" y2="58" />
          <line x1="136" y1="74" x2="262" y2="74" />
          <line x1="136" y1="90" x2="274" y2="90" />
          <line x1="136" y1="106" x2="248" y2="106" />
        </g>
        <g stroke={BAR} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M64 94 h44" />
          <path d="M96 82 l14 12 -14 12" />
        </g>
        <text x="230" y="212" textAnchor="middle" fontFamily={MONO} fontSize="12" letterSpacing="1.4" fill="currentColor">
          IN · THE PROJECT SET
        </text>
      </g>
    );
  }

  if (index === 1) {
    return (
      <g>
        <rect x="110" y="34" width="200" height="160" {...shared} />
        <g stroke={LINE} strokeWidth="0.7" strokeOpacity="0.7">
          <line x1="128" y1="62" x2="292" y2="62" />
          <line x1="128" y1="80" x2="266" y2="80" />
          <line x1="128" y1="98" x2="292" y2="98" />
          <line x1="128" y1="128" x2="240" y2="128" />
        </g>
        <g stroke={BAR} strokeWidth="1.6" fill="none">
          <path d="M128 118 H292" />
          <path d="M128 112 v12" />
          <path d="M292 112 v12" />
          <path d="M128 118 l10 -8" strokeWidth="1" />
          <path d="M128 118 l10 8" strokeWidth="1" />
          <path d="M292 118 l-10 -8" strokeWidth="1" />
          <path d="M292 118 l-10 8" strokeWidth="1" />
        </g>
        <text x="196" y="110" textAnchor="middle" fontFamily={MONO} fontSize="12" letterSpacing="1.2" fill={BAR}>
          SCOPE FIXED
        </text>
        <text x="330" y="150" fontFamily={MONO} fontSize="11" letterSpacing="1.2" fill="currentColor">
          SHEET LIST
        </text>
      </g>
    );
  }

  if (index === 2) {
    return (
      <g>
        <rect x="96" y="30" width="150" height="150" {...shared} />
        <g stroke={LINE} strokeWidth="0.7" strokeOpacity="0.7">
          <line x1="112" y1="54" x2="230" y2="54" />
          <line x1="112" y1="70" x2="208" y2="70" />
          <line x1="112" y1="86" x2="230" y2="86" />
          <line x1="112" y1="102" x2="196" y2="102" />
          <line x1="112" y1="118" x2="230" y2="118" />
        </g>
        <g stroke={BAR} strokeWidth="2" fill="none">
          <circle cx="268" cy="124" r="34" />
          <path d="M293 149 l26 26" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M258 118 h20 M268 108 v20" strokeWidth="1.4" />
        </g>
        <text x="96" y="214" fontFamily={MONO} fontSize="11" letterSpacing="1.4" fill="currentColor">
          READ AGAINST ITSELF
        </text>
      </g>
    );
  }

  if (index === 3) {
    return (
      <g>
        <rect x="86" y="64" width="240" height="104" {...shared} />
        <g stroke={BAR} strokeWidth="2.4">
          <line x1="104" y1="82" x2="308" y2="82" />
          <line x1="104" y1="150" x2="308" y2="150" />
        </g>
        <g stroke={BAR} strokeWidth="1.4" fill="none">
          <path d="M120 94 V138" opacity="0.8" />
          <path d="M166 94 V138" opacity="0.8" />
          <path d="M250 94 V138" opacity="0.8" />
          <path d="M292 94 V138" opacity="0.8" />
        </g>
        <g stroke={LINE} strokeWidth="0.8" strokeDasharray="3 3">
          <line x1="86" y1="196" x2="86" y2="176" />
          <line x1="326" y1="196" x2="326" y2="176" />
          <line x1="86" y1="192" x2="326" y2="192" />
        </g>
        <text x="206" y="216" textAnchor="middle" fontFamily={MONO} fontSize="12" letterSpacing="1.2" fill={BAR}>
          4-#8 · #3 @ 6
        </text>
      </g>
    );
  }

  if (index === 4) {
    return (
      <g>
        <rect x="104" y="32" width="164" height="150" {...shared} />
        <g stroke={LINE} strokeWidth="0.7" strokeOpacity="0.7">
          <line x1="120" y1="56" x2="252" y2="56" />
          <line x1="120" y1="72" x2="228" y2="72" />
          <line x1="120" y1="88" x2="252" y2="88" />
        </g>
        <g stroke={BAR} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M132 128 l14 14 30 -34" />
          <path d="M132 158 l14 14 30 -34" opacity="0.55" />
        </g>
        <g stroke={BAR} strokeWidth="1.4" fill="none" strokeDasharray="4 4">
          <path d="M286 40 q18 6 8 22 q-6 10 6 16" />
        </g>
        <text x="286" y="100" fontFamily={MONO} fontSize="11" letterSpacing="1.2" fill={BAR}>
          REV A
        </text>
        <text x="104" y="214" fontFamily={MONO} fontSize="11" letterSpacing="1.4" fill="currentColor">
          CHECKED BY A SECOND DETAILER
        </text>
      </g>
    );
  }

  return (
    <g>
      <rect x="112" y="28" width="150" height="120" {...shared} fill="var(--bg-deep)" />
      <rect x="126" y="44" width="150" height="120" {...shared} fill="var(--bg-deep)" />
      <rect x="140" y="60" width="150" height="120" {...shared} fill="var(--bg-deep)" />
      <g stroke={LINE} strokeWidth="0.7" strokeOpacity="0.7">
        <line x1="156" y1="90" x2="272" y2="90" />
        <line x1="156" y1="106" x2="252" y2="106" />
        <line x1="156" y1="122" x2="272" y2="122" />
        <line x1="156" y1="138" x2="238" y2="138" />
      </g>
      <g stroke={BAR} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M310 128 h44" />
        <path d="M342 116 l14 12 -14 12" />
      </g>
      <text x="310" y="108" fontFamily={MONO} fontSize="11" letterSpacing="1.2" fill={BAR}>
        TRANSMITTAL
      </text>
      <text x="112" y="214" fontFamily={MONO} fontSize="11" letterSpacing="1.4" fill="currentColor">
        ISSUED · REVISION AND CHANGE LIST
      </text>
    </g>
  );
}

export function Roadmap({ stages, copy }: { stages: Stage[]; copy?: Copy }) {
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<number[]>([0]);
  const [fill, setFill] = useState(0);

  useEffect(() => {
    const el = itemRefs.current[active];
    if (!el) return;
    const id = requestAnimationFrame(() => setFill(el.offsetTop));
    return () => cancelAnimationFrame(id);
  }, [active]);

  useEffect(() => {
    const onResize = () => {
      const el = itemRefs.current[active];
      if (el) setFill(el.offsetTop);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [active]);

  useEffect(() => {
    const nodes = itemRefs.current.filter(Boolean) as HTMLLIElement[];
    if (!nodes.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = nodes.indexOf(entry.target as HTMLLIElement);
          if (index < 0) continue;
          setActive(index);
          setSeen((prev) => (prev.includes(index) ? prev : [...prev, index]));
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const jump = useCallback((i: number) => {
    scrollToEl(itemRefs.current[i]);
    setActive(i);
    setSeen((prev) => (prev.includes(i) ? prev : [...prev, i]));
  }, []);

  const done = (active + 1) / stages.length;
  const current = stages[active];

  return (
    <div className="mt-10">
      <div className="flex items-center gap-4 border-y border-line py-3">
        <p className="t-label shrink-0 text-muted">
          Stage <span className="tnum text-bone-ink">{current?.no}</span> of {String(stages.length).padStart(2, "0")}
        </p>
        <div className="relative h-[2px] flex-1 bg-line">
          <div
            className="absolute inset-0 origin-left bg-accent transition-transform duration-500"
            style={{ transform: `scaleX(${done})` }}
            aria-hidden
          />
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-start lg:gap-14">
        <ol className="relative">
          <span className="absolute bottom-6 left-[23px] top-6 w-[2px] bg-line" aria-hidden />
          <span
            className="absolute left-[23px] top-6 w-[2px] bg-accent transition-[height] duration-500"
            style={{ height: `${fill}px` }}
            aria-hidden
          />
          {stages.map((stage, i) => {
            const isActive = i === active;
            const isSeen = seen.includes(i);
            return (
              <li
                key={stage.no}
                ref={(node) => {
                  itemRefs.current[i] = node;
                }}
                className="relative pl-16"
              >
                <button
                  type="button"
                  onClick={() => jump(i)}
                  aria-label={`Go to stage ${stage.no}`}
                  className={`absolute left-0 top-6 z-10 grid size-12 place-items-center rounded-full border-2 font-mono text-[13px] tracking-[0.06em] transition-all duration-300 ${
                    isActive
                      ? "border-accent bg-accent text-white shadow-[0_0_0_6px_rgba(138,74,23,0.16)]"
                      : isSeen
                        ? "border-accent bg-surface text-accent"
                        : "border-line bg-bg text-muted hover:border-accent/60 hover:text-bone-ink"
                  }`}
                >
                  {stage.no}
                </button>

                <article className={`border-b border-line py-6 transition-colors ${isActive ? "border-accent/40" : ""}`}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3
                      className="font-display text-[26px] uppercase leading-[1.05] text-bone-ink sm:text-[30px]"
                      data-field={`about.process.${i}.title`}
                    >
                      {t(copy, `about.process.${i}.title`, stage.title)}
                    </h3>
                    <span className="t-label text-accent">
                      {isActive ? "Current stage" : isSeen ? "Passed" : null}
                    </span>
                  </div>
                  <p
                    className="mt-3 max-w-[62ch] text-base leading-[1.7] text-bone-muted"
                    data-field={`about.process.${i}.body`}
                  >
                    {t(copy, `about.process.${i}.body`, stage.body)}
                  </p>

                  <div className="mt-5 border border-[#2a2622] bg-[#060607] p-3 lg:hidden" aria-hidden>
                    <svg viewBox="52 8 392 222" className="block w-full text-[#d9d2c6]">
                      <Art index={i} />
                    </svg>
                  </div>

                  <div className="mt-5 flex gap-3 border-l-2 border-accent bg-surface px-4 py-3">
                    <span className="mt-[3px] shrink-0 text-accent">
                      <ArrowRight size={13} />
                    </span>
                    <div className="min-w-0">
                      <p className="t-label text-accent" data-field={`about.process.${i}.outLabel`}>
                        {t(copy, `about.process.${i}.outLabel`, "You receive")}
                      </p>
                      <p className="mt-1.5 text-base leading-snug text-bone-ink" data-field={`about.process.${i}.out`}>
                        {t(copy, `about.process.${i}.out`, stage.out)}
                      </p>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>

        <div className="hidden lg:sticky lg:top-28 lg:block">
          <div className="relative overflow-hidden border border-[#2a2622] bg-[#060607]">
            <div aria-hidden className="grid-veil pointer-events-none absolute inset-0 opacity-40" />
            <svg
              key={active}
              viewBox="52 8 392 222"
              role="img"
              aria-label={`Stage ${current?.no}: ${current?.title}`}
              className="relative block w-full text-[#d9d2c6]"
            >
              <Art index={active} />
            </svg>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="t-label text-faint">Stage {current?.no}</p>
            <div className="flex gap-1" aria-hidden>
              {stages.map((stage, i) => (
                <span key={stage.no} className={`h-1 w-4 ${i <= active ? "bg-accent" : "bg-line-strong"}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
