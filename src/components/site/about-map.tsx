"use client";

import { useState } from "react";
import { useReducedMotion } from "./motion";
import {
  VIEW,
  LAND_PATH,
  UNITED_STATES_PATH,
  CANADA_PATH,
  INDIA_PATH,
  STUDIO,
  MARKET_US,
  MARKET_CA,
} from "@/lib/world-map";

/* Where the work comes from and where it goes: one studio in India, projects
   in the United States and Canada. The lines are drawn, not flown — the studio
   has no overseas office, and the caption says so. */

const BAR = "var(--accent)";
const MONO = "var(--font-plex), monospace";

const ARC_US = `M${STUDIO.x} ${STUDIO.y} Q336 21 ${MARKET_US.x} ${MARKET_US.y}`;
const ARC_CA = `M${STUDIO.x} ${STUDIO.y} Q350 8 ${MARKET_CA.x} ${MARKET_CA.y}`;

export function AboutMap({ className = "" }: { className?: string }) {
  const reduced = useReducedMotion();
  const [run, setRun] = useState(0);

  return (
    <div className={className}>
      <div className="relative overflow-hidden border border-line bg-bg-deep">
        <div aria-hidden className="grid-veil pointer-events-none absolute inset-0 opacity-40" />
        <svg
          viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
          role="img"
          aria-label="World map: one studio in India, with project markets in the United States and Canada. Two dashed lines join India to each market. No overseas offices."
          className="relative block w-full"
        >
          <defs>
            <pattern id="about-map-land" width="6.4" height="6.4" patternUnits="userSpaceOnUse">
              <circle cx="1.6" cy="1.6" r="1.05" fill="rgba(246,242,234,0.3)" />
            </pattern>
            <pattern id="about-map-market" width="6.4" height="6.4" patternUnits="userSpaceOnUse">
              <circle cx="1.6" cy="1.6" r="1.25" fill="rgba(217,155,98,0.75)" />
            </pattern>
          </defs>

          <path
            d={LAND_PATH}
            fill="url(#about-map-land)"
            fillRule="evenodd"
            stroke="rgba(246,242,234,0.14)"
            strokeWidth="0.6"
          />

          <g fillRule="evenodd">
            {[UNITED_STATES_PATH, CANADA_PATH].map((d) => (
              <g key={d.slice(0, 24)}>
                <path d={d} fill="rgba(217,155,98,0.1)" stroke="rgba(217,155,98,0.5)" strokeWidth="0.8" />
                <path d={d} fill="url(#about-map-market)" stroke="none" />
              </g>
            ))}
            <g>
              <path d={INDIA_PATH} fill="rgba(217,155,98,0.16)" stroke="rgba(217,155,98,0.8)" strokeWidth="0.9" />
              <path d={INDIA_PATH} fill="url(#about-map-market)" stroke="none" />
            </g>
          </g>

          <g key={run} stroke={BAR} strokeWidth="1.4" strokeDasharray="5 7" fill="none" opacity="0.9">
            {[ARC_US, ARC_CA].map((d, i) => (
              <path key={d} d={d}>
                {reduced ? null : (
                  <animate
                    attributeName="stroke-dashoffset"
                    from={String(i * 6)}
                    to={String(i * 6 - 24)}
                    dur="1.5s"
                    repeatCount="indefinite"
                  />
                )}
              </path>
            ))}
          </g>

          <g>
            {[MARKET_US, MARKET_CA].map((p) => (
              <g key={`${p.x}-${p.y}`}>
                <circle cx={p.x} cy={p.y} r="7.5" fill="rgba(217,155,98,0.16)" stroke="rgba(217,155,98,0.8)" strokeWidth="1.1" />
                <circle cx={p.x} cy={p.y} r="2.3" fill={BAR} />
              </g>
            ))}
          </g>

          <g>
            <circle cx={STUDIO.x} cy={STUDIO.y} r="5" fill={BAR} />
            <circle cx={STUDIO.x} cy={STUDIO.y} r="5" fill="none" stroke={BAR} strokeWidth="1.2">
              {reduced ? null : <animate attributeName="r" values="5;18" dur="2.8s" repeatCount="indefinite" />}
              {reduced ? null : <animate attributeName="opacity" values="0.65;0" dur="2.8s" repeatCount="indefinite" />}
            </circle>
          </g>

          <g
            className="hidden sm:block"
            aria-hidden
            paintOrder="stroke"
            stroke="var(--bg-deep)"
            strokeWidth="3.4"
            strokeLinejoin="round"
          >
            <text x={STUDIO.x + 12} y={STUDIO.y + 24} fontFamily={MONO} fontSize="13" letterSpacing="1.6" fill="var(--ink)">
              INDIA
            </text>
            <text x={MARKET_US.x - 28} y={MARKET_US.y + 32} fontFamily={MONO} fontSize="13" letterSpacing="1.3" fill="var(--ink-2)">
              UNITED STATES
            </text>
            <text x={MARKET_CA.x + 14} y={MARKET_CA.y - 12} fontFamily={MONO} fontSize="13" letterSpacing="1.3" fill="var(--ink-2)">
              CANADA
            </text>
          </g>
        </svg>

        {reduced ? null : (
          <div className="flex justify-end border-t border-line px-4 py-2">
            <button
              type="button"
              onClick={() => setRun((n) => n + 1)}
              className="group inline-flex items-center gap-2 text-[13px] tracking-[0.06em] text-accent transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
            >
              Replay connections
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden>
                <path
                  d="M13.5 8a5.5 5.5 0 1 1-1.7-3.99M13.5 2v3.2h-3.2"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        )}
      </div>

      <ul className="grid gap-px border-x border-b border-line bg-line sm:grid-cols-3">
        {[
          ["Company location", "India"],
          ["Project market", "United States"],
          ["Project market", "Canada"],
        ].map(([k, v]) => (
          <li key={v} className="bg-bg px-4 py-4">
            <p className="t-label text-accent">{k}</p>
            <p className="mt-1.5 text-base text-ink">{v}</p>
          </li>
        ))}
      </ul>

      <p className="mt-4 max-w-[62ch] text-base leading-[1.65] text-muted">
        Work moves as files: drawings go out from the studio and come back with mark-ups. We do not claim an overseas
        office, a local partner or a site presence in either market.
      </p>
    </div>
  );
}
