"use client";

import { useState } from "react";

type LoadState = "loading" | "ready" | "error";

/**
 * Lockup PNG with its real load states: a plate skeleton while the file
 * arrives, a named fallback if it fails, the master once it lands.
 */
function MarkImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const [state, setState] = useState<LoadState>("loading");
  return (
    <span className={`relative block ${className}`}>
      {state !== "ready" ? (
        <span
          aria-hidden
          className={`absolute inset-0 rounded-[2px] ${
            state === "loading" ? "sheet-skeleton" : "border border-dashed border-[var(--sheet-line-strong)]"
          }`}
        />
      ) : null}
      {state === "error" ? (
        <span className="absolute inset-0 flex items-center justify-center px-2 text-center text-[10px] leading-tight text-[var(--sheet-muted)]">
          Lockup file did not load
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          onLoad={() => setState("ready")}
          onError={() => setState("error")}
          className={`relative h-full w-full object-contain transition-opacity duration-500 motion-reduce:transition-none ${
            state === "ready" ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </span>
  );
}

const PRIMARY = "/brand/alternates/bent-bar/bbs-logo-primary.png";
const REVERSED = "/brand/alternates/bent-bar/bbs-logo-reversed.png";

const PLACEMENTS = [
  {
    id: "title-block",
    label: "Drawing title block",
    note: "Bottom-right cell of a placing drawing. Primary lockup, 1320 × 328 px master.",
  },
  {
    id: "hoarding",
    label: "Site hoarding",
    note: "Reversed lockup on an ink panel, where the bowl turns still read from the gate.",
  },
  {
    id: "letterhead",
    label: "Letterhead",
    note: "Primary lockup in the corner, wordmark beneath the mark as on the sheet.",
  },
];

function TitleBlock() {
  return (
    <div className="aspect-[16/10] w-full border border-[var(--sheet-line-strong)] bg-[#fbf9f4] p-2">
      <div className="flex h-full flex-col border border-[var(--sheet-line)]">
        <div className="relative flex-1 overflow-hidden">
          <svg viewBox="0 0 200 80" className="h-full w-full" aria-hidden>
            <g stroke="rgba(23,26,28,0.22)" strokeWidth="1" fill="none">
              <rect x="12" y="12" width="120" height="56" />
              <rect x="30" y="26" width="84" height="28" />
              <path d="M12 40 H30 M114 40 H132 M72 12 V26 M72 54 V68" />
              <path d="M150 12 V68 M144 18 H156 M144 62 H156" />
            </g>
            <g stroke="#B02F16" strokeWidth="2" fill="none">
              <path d="M36 40 H108 M42 32 H102" />
            </g>
          </svg>
        </div>
        <div className="grid grid-cols-[1fr_54px] border-t border-[var(--sheet-line)] text-[10px] uppercase tracking-[0.12em] text-[var(--sheet-muted)]">
          <div className="grid grid-cols-2">
            <span className="border-r border-[var(--sheet-line)] px-2 py-1.5">S-101 · footing detail</span>
            <span className="px-2 py-1.5">Rev A · 1 : 25</span>
          </div>
          <div className="border-l border-[var(--sheet-line)] p-1.5">
            <MarkImage src={PRIMARY} alt="BBS Rebar primary lockup in the title block" className="h-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Hoarding() {
  return (
    <div className="aspect-[16/10] w-full overflow-hidden border border-[var(--sheet-line-strong)] bg-[var(--sheet-ink)]">
      <div className="flex h-full flex-col">
        <div className="h-1.5 w-full bg-[var(--sheet-accent)]" />
        <div className="sheet-grid flex flex-1 items-center justify-center px-8">
          <MarkImage src={REVERSED} alt="BBS Rebar reversed lockup on a site hoarding" className="w-[74%]" />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[rgba(244,241,234,0.18)] px-3 py-2 text-[10px] uppercase tracking-[0.18em] text-[var(--sheet-bg)]">
          <span>Rebar detailing</span>
          <span>India → US &amp; Canada</span>
        </div>
      </div>
    </div>
  );
}

function Letterhead() {
  return (
    <div className="aspect-[16/10] w-full border border-[var(--sheet-line-strong)] bg-white p-5">
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4">
          <MarkImage src={PRIMARY} alt="BBS Rebar primary lockup on a letterhead" className="w-[46%]" />
          <span className="pt-1 text-right text-[10px] uppercase tracking-[0.16em] text-[var(--sheet-muted)]">
            Placing drawings
            <br />
            Bar information
          </span>
        </div>
        <div className="mt-4 h-px w-full bg-[var(--sheet-line)]" />
        <div className="mt-4 space-y-1.5">
          <div className="h-1.5 w-[62%] rounded-full bg-[rgba(23,26,28,0.12)]" />
          <div className="h-1.5 w-[48%] rounded-full bg-[rgba(23,26,28,0.09)]" />
          <div className="h-1.5 w-[54%] rounded-full bg-[rgba(23,26,28,0.09)]" />
        </div>
        <div className="mt-auto flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[var(--sheet-muted)]">
          <span>India</span>
          <span>US &amp; Canada projects</span>
        </div>
      </div>
    </div>
  );
}

const ART: Record<string, () => React.JSX.Element> = {
  "title-block": TitleBlock,
  hoarding: Hoarding,
  letterhead: Letterhead,
};

export function MarkInPlace() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {PLACEMENTS.map((placement) => {
        const Art = ART[placement.id];
        return (
          <figure key={placement.id} className="flex flex-col">
            <Art />
            <figcaption className="mt-3">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--sheet-ink)]">
                {placement.label}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--sheet-muted)]">{placement.note}</p>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
