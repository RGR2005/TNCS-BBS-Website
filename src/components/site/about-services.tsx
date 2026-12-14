"use client";

import { useId, useRef, useState } from "react";

/* What the studio does, told as three stages a client can watch: what comes in
   (project information), what is worked out (reinforcement details), what goes
   out (the drawing package). Each tab carries its own illustration. */

const BAR = "var(--accent)";
const LINE = "rgba(246,242,234,0.34)";
const DIM = "rgba(246,242,234,0.55)";
const FAINT = "rgba(246,242,234,0.26)";
const MONO = "var(--font-plex), monospace";

const STAGES = [
  {
    id: "information",
    no: "01",
    title: "Project information",
    lead: "Structural drawings, general notes, specifications and any mark-ups the project team already holds.",
    note: "Before a bar is placed, the set is read for member sizes, cover, bar sizes and the engineer's own amendments.",
  },
  {
    id: "details",
    no: "02",
    title: "Reinforcement details",
    lead: "Bars are set out, bent, marked and dimensioned in the arrangement the crew has to build.",
    note: "Every bar gets a mark and a shape, so the yard and the deck read the same drawing.",
  },
  {
    id: "package",
    no: "03",
    title: "Drawing package",
    lead: "Placing drawings, bar marks and schedules, issued as one package with a revision record.",
    note: "Sheets carry the project title block, the issue date and the revision they belong to.",
  },
];

function Information() {
  return (
    <g>
      {[0, 26, 52].map((dx, i) => (
        <rect
          key={dx}
          x={70 + dx}
          y={52 - i * 16}
          width="170"
          height="196"
          fill="var(--bg-deep)"
          stroke={i === 2 ? LINE : FAINT}
          strokeWidth="1"
        />
      ))}
      <g stroke={FAINT} strokeWidth="0.8">
        <line x1="134" y1="62" x2="290" y2="62" />
        <line x1="134" y1="78" x2="252" y2="78" />
        <line x1="134" y1="92" x2="266" y2="92" />
        <line x1="134" y1="106" x2="238" y2="106" />
        <rect x="134" y="122" width="70" height="52" />
        <line x1="134" y1="186" x2="290" y2="186" />
        <line x1="134" y1="200" x2="258" y2="200" />
      </g>
      <g stroke={BAR} strokeWidth="1.6" fill="none">
        <path d="M352 128 H306" />
        <path d="M352 160 H306" />
        <path d="M352 192 H306" />
        <path d="M352 128 v64" />
      </g>
      <g fontFamily={MONO} fontSize="13" letterSpacing="1.2" fill={DIM}>
        <text x="360" y="132">STRUCTURAL SET</text>
        <text x="360" y="164">GENERAL NOTES</text>
        <text x="360" y="196">SPECIFICATIONS</text>
      </g>
      <text x="70" y="272" fontFamily={MONO} fontSize="12" letterSpacing="1.6" fill={FAINT}>
        IN · THE PROJECT SET
      </text>
    </g>
  );
}

function Details() {
  return (
    <g>
      <rect x="86" y="86" width="270" height="112" fill="none" stroke={LINE} strokeWidth="1.2" />
      <path d="M96 96 H346 V188 H96 Z" fill="none" stroke={FAINT} strokeWidth="0.8" strokeDasharray="3 4" />
      <g fill="var(--bg-deep)" stroke={BAR} strokeWidth="2.4">
        {[
          [104, 104],
          [196, 104],
          [288, 104],
          [104, 180],
          [196, 180],
          [288, 180],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4.6" />
        ))}
      </g>
      <g stroke={BAR} strokeWidth="1.5" fill="none">
        <path d="M104 104 H288" />
        <path d="M104 180 H288" />
        <path d="M118 118 V166" opacity="0.7" />
        <path d="M156 118 V166" opacity="0.7" />
        <path d="M234 118 V166" opacity="0.7" />
      </g>
      <g stroke={DIM} strokeWidth="0.8" strokeDasharray="3 3">
        <line x1="366" y1="104" x2="330" y2="104" />
        <line x1="366" y1="180" x2="330" y2="180" />
        <line x1="86" y1="228" x2="86" y2="204" />
      </g>
      <g fontFamily={MONO} fontSize="13" letterSpacing="1" fill={DIM}>
        <text x="376" y="108">3-#6-01</text>
        <text x="376" y="184">3-#6-02</text>
      </g>
      <g fontFamily={MONO} fontSize="13" letterSpacing="1" fill={BAR}>
        <text x="196" y="232" textAnchor="middle">#3 @ 6</text>
      </g>
      <text x="86" y="272" fontFamily={MONO} fontSize="12" letterSpacing="1.6" fill={FAINT}>
        OUT · BARS, MARKS, DIMENSIONS
      </text>
    </g>
  );
}

function Package() {
  return (
    <g>
      <rect x="60" y="34" width="340" height="212" fill="var(--bg-deep)" stroke={LINE} strokeWidth="1" />
      <rect x="68" y="42" width="324" height="196" fill="none" stroke={FAINT} strokeWidth="0.7" />
      <rect x="250" y="176" width="142" height="62" fill="var(--bg-deep)" stroke={FAINT} strokeWidth="0.8" />
      <line x1="250" y1="196" x2="392" y2="196" stroke={FAINT} strokeWidth="0.6" />
      <g stroke={FAINT} strokeWidth="0.6">
        <line x1="80" y1="70" x2="230" y2="70" />
        <line x1="80" y1="84" x2="214" y2="84" />
      </g>
      <rect x="80" y="98" width="150" height="118" fill="none" stroke={LINE} strokeWidth="0.9" />
      <g stroke={BAR} strokeWidth="2" strokeLinecap="round">
        <line x1="92" y1="118" x2="218" y2="118" />
        <line x1="92" y1="160" x2="218" y2="160" />
        <line x1="92" y1="172" x2="218" y2="172" />
        <line x1="104" y1="112" x2="104" y2="178" />
        <line x1="140" y1="112" x2="140" y2="178" />
        <line x1="176" y1="112" x2="176" y2="178" />
      </g>
      <g fontFamily={MONO} fontSize="11" letterSpacing="0.9" fill={DIM}>
        <text x="258" y="190">BBS REBAR · S-101</text>
        <text x="258" y="214">ISSUED · REV 0</text>
        <text x="420" y="214" fill={BAR}>1 / 12</text>
      </g>
      <g stroke={FAINT} strokeWidth="0.6">
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1="252" y1={104 + i * 14} x2="390" y2={104 + i * 14} />
        ))}
      </g>
      <text x="60" y="272" fontFamily={MONO} fontSize="12" letterSpacing="1.6" fill={FAINT}>
        OUT · PLACING SET + SCHEDULES
      </text>
    </g>
  );
}

const ART = { information: Information, details: Details, package: Package } as const;

export function AboutServices({ className = "" }: { className?: string }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = STAGES[active];
  const Art = ART[stage.id as keyof typeof ART];

  const move = (delta: number) => {
    const next = (active + delta + STAGES.length) % STAGES.length;
    setActive(next);
    refs.current[next]?.focus();
  };

  return (
    <div className={`grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-14 ${className}`}>
      <div role="tablist" aria-label="What we do, in three stages" aria-orientation="vertical" className="border-t border-line">
        {STAGES.map((item, i) => {
          const on = i === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="tab"
              id={`${base}-tab-${item.id}`}
              aria-selected={on}
              aria-controls={`${base}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" || e.key === "ArrowRight") {
                  e.preventDefault();
                  move(1);
                } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  move(-1);
                } else if (e.key === "Home") {
                  e.preventDefault();
                  setActive(0);
                  refs.current[0]?.focus();
                } else if (e.key === "End") {
                  e.preventDefault();
                  setActive(STAGES.length - 1);
                  refs.current[STAGES.length - 1]?.focus();
                }
              }}
              className={`group flex w-full items-start gap-4 border-b border-line px-1 py-5 text-left transition-colors ${
                on ? "bg-surface" : "hover:bg-surface/60"
              }`}
            >
              <span
                className={`mt-0.5 font-mono text-[13px] tracking-[0.14em] ${on ? "text-accent" : "text-faint"}`}
              >
                {item.no}
              </span>
              <span className="min-w-0">
                <span
                  className={`t-h3 block transition-colors ${on ? "text-ink" : "text-ink-2 group-hover:text-ink"}`}
                >
                  {item.title}
                </span>
                <span className={`mt-1.5 block max-w-[46ch] text-base leading-[1.6] ${on ? "text-muted" : "text-faint"}`}>
                  {item.lead}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-tab-${stage.id}`}
        tabIndex={0}
        className="outline-none focus-visible:ring-1 focus-visible:ring-accent"
      >
        <div className="relative overflow-hidden border border-line bg-bg-deep">
          <div aria-hidden className="grid-veil pointer-events-none absolute inset-0 opacity-40" />
          <svg key={stage.id} viewBox="0 0 520 290" className="relative block w-full" aria-hidden>
            <Art />
          </svg>
        </div>
        <p className="mt-4 max-w-[62ch] text-base leading-[1.65] text-muted">{stage.note}</p>
      </div>
    </div>
  );
}
