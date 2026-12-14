"use client";

import { useEffect, useState } from "react";
import { useInView, useReducedMotion } from "./motion";

/* A head and a stem drawn as one reinforcement detail, the way it is sketched
   before it reaches a sheet: verticals first, then the ties, then the top and
   bottom bars, then the stirrups, with each part named as it lands. Drawing on
   scroll keeps the page calm; the button redraws the sequence on demand. */

const BAR = "var(--accent)";
const CONCRETE = "rgba(246,242,234,0.26)";
const LABEL = "rgba(246,242,234,0.6)";
const MONO = "var(--font-plex), monospace";

const EASE = "cubic-bezier(.25,.6,.3,1)";
const STAGE_AT = [0, 900, 1600, 2150];

function Ink({
  d,
  delay,
  show,
  width = 3.4,
}: {
  d: string;
  delay: number;
  show: boolean;
  width?: number;
}) {
  return (
    <path
      d={d}
      pathLength={1}
      fill="none"
      stroke={BAR}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        strokeDasharray: 1,
        strokeDashoffset: show ? 0 : 1,
        transition: `stroke-dashoffset 760ms ${EASE} ${delay}ms`,
      }}
    />
  );
}

function Callout({
  text,
  x,
  y,
  from,
  to,
  delay,
  show,
}: {
  text: string;
  x: number;
  y: number;
  from: [number, number];
  to: [number, number];
  delay: number;
  show: boolean;
}) {
  return (
    <g
      className="hidden md:block"
      style={{
        opacity: show ? 1 : 0,
        transform: show ? "translateX(0)" : "translateX(-8px)",
        transition: `opacity 420ms ease ${delay}ms, transform 420ms ease ${delay}ms`,
      }}
    >
      <circle cx={from[0]} cy={from[1]} r="2.8" fill={BAR} />
      <path d={`M${from[0]} ${from[1]} L${to[0]} ${to[1]}`} stroke={LABEL} strokeWidth="1" />
      <text x={x} y={y} fontFamily={MONO} fontSize="15" letterSpacing="1.4" fill={LABEL}>
        {text}
      </text>
    </g>
  );
}

const PARTS = [
  ["Verticals", "the main column bars, bent into the head"],
  ["Ties", "the links that hold the verticals together"],
  ["Top and bottom bars", "the head reinforcement, hooked at the ends"],
  ["Stirrups", "closed links around the top bars"],
];

export function DetailAnatomy({ className = "" }: { className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>("-10% 0px -10% 0px");
  const reduced = useReducedMotion();
  const [stage, setStage] = useState(0);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (!(inView || reduced)) return;
    const timers: number[] = [];
    if (reduced) {
      timers.push(window.setTimeout(() => setStage(4), 0));
    } else {
      STAGE_AT.forEach((at, i) => timers.push(window.setTimeout(() => setStage(i + 1), at)));
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [inView, reduced, cycle]);

  const replay = () => {
    setStage(0);
    setCycle((n) => n + 1);
  };

  return (
    <div ref={ref} className={className}>
      <figure className="relative overflow-hidden border border-line bg-bg-deep">
        <div aria-hidden className="grid-veil pointer-events-none absolute inset-0 opacity-50" />
        <svg
          viewBox="0 0 760 560"
          role="img"
          aria-label="A head and a stem drawn in reinforcement: four verticals, five ties, two top bars, two bottom bars and two stirrups, each labelled as it is drawn."
          className="relative block w-full"
        >
          {/* concrete outlines and the floor line, faint and present from the start */}
          <rect x="90" y="92" width="490" height="140" rx="2" fill="none" stroke={CONCRETE} strokeWidth="1.2" />
          <rect x="200" y="232" width="170" height="276" rx="2" fill="none" stroke={CONCRETE} strokeWidth="1.2" />
          <line x1="110" y1="508" x2="650" y2="508" stroke={CONCRETE} strokeWidth="1.2" />

          {/* verticals */}
          <Ink d="M218 82 V498 h12" delay={0} show={stage >= 1} />
          <Ink d="M252 82 V498 h-12" delay={170} show={stage >= 1} />
          <Ink d="M318 82 V498 h12" delay={340} show={stage >= 1} />
          <Ink d="M352 82 V498 h-12" delay={510} show={stage >= 1} />

          {/* ties across the stem */}
          {[300, 344, 388, 432, 476].map((y, i) => (
            <Ink
              key={y}
              d={`M206 ${y} H364 M206 ${y} v-8 M364 ${y} v8`}
              delay={i * 120}
              show={stage >= 2}
              width={2.2}
            />
          ))}

          {/* top and bottom bars in the head */}
          <Ink d="M112 112 H556 v14" delay={0} show={stage >= 3} />
          <Ink d="M112 128 H150" delay={120} show={stage >= 3} />
          <Ink d="M112 200 H556 v-14" delay={240} show={stage >= 3} />
          <Ink d="M112 214 H150" delay={360} show={stage >= 3} />

          {/* stirrups */}
          <Ink d="M140 212 V104 H256 V212 H150" delay={0} show={stage >= 4} width={2.6} />
          <Ink d="M408 212 V104 H524 V212 H418" delay={220} show={stage >= 4} width={2.6} />

          {/* callouts, on from md up; phones get the plain list below */}
          <Callout text="VERTICALS" x={604} y={452} from={[356, 452]} to={[596, 448]} delay={560} show={stage >= 1} />
          <Callout text="TIES" x={604} y={352} from={[368, 352]} to={[596, 348]} delay={520} show={stage >= 2} />
          <Callout text="TOP" x={604} y={126} from={[548, 116]} to={[596, 122]} delay={300} show={stage >= 3} />
          <Callout text="BOT" x={604} y={238} from={[548, 206]} to={[596, 234]} delay={460} show={stage >= 3} />
          <Callout text="STIRRUPS" x={604} y={100} from={[512, 108]} to={[596, 96]} delay={400} show={stage >= 4} />
        </svg>

        <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
          <p className="t-label text-faint">
            Draw order · {stage}/4 parts drawn
          </p>
          <button
            type="button"
            onClick={replay}
            className="border border-line bg-bg px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.16em] text-faint transition-colors hover:border-accent/70 hover:text-accent"
          >
            Draw again
          </button>
        </div>
        <figcaption className="sr-only">
          How a reinforcement detail is read: the verticals are drawn first, then the ties, then the top and
          bottom bars, then the stirrups, each part named as it lands.
        </figcaption>
      </figure>

      <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 md:hidden">
        {PARTS.map(([name, meaning]) => (
          <li key={name} className="flex gap-2 text-[12.5px] leading-snug text-muted">
            <span className="mt-[7px] h-px w-3 shrink-0 bg-accent" />
            <span>
              <span className="text-ink">{name}</span> — {meaning}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
