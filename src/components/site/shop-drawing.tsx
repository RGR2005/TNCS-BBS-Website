"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "./motion";
import { BEAM, COLUMN, FAMILIES, FOOTING, VIEW_H, VIEW_W, fmtLen, type Family } from "@/lib/shop-drawing";

/* A beam, a column and a footing drawn as one reinforcement assembly, then
   walked bar family by bar family the way a detailer reads it back off the
   sheet: the bar is picked out of the member, its full bent shape is drawn,
   a leader lands on its mark and the block gives the size, count, spacing and
   cut length. Every value is read off this drawing and stamped illustrative.
   The loop only runs while the figure is on screen, stops when the tab is
   hidden, and starts paused under reduced motion. */

const BAR = "var(--accent)";
const HOT = "var(--accent-hot)";
const CONCRETE = "rgba(246,242,234,0.3)";
const LABEL = "rgba(246,242,234,0.55)";
const MONO = "var(--font-plex), monospace";
const GLOW = "drop-shadow(0 0 6px rgba(var(--accent-rgb), 0.85))";

type Phase = "select" | "extract" | "leader" | "hold" | "return";
type Mode = "assembled" | "exploded" | "marks";

const PHASE_MS: Record<Phase, number> = {
  select: 340,
  extract: 760,
  leader: 560,
  hold: 2000,
  return: 640,
};
const NEXT: Record<Phase, Phase> = {
  select: "extract",
  extract: "leader",
  leader: "hold",
  hold: "return",
  return: "select",
};
const MEMBER_SHIFT = { footing: 30, column: 6, beam: -36 } as const;
const MODE_LABEL: Record<Mode, string> = {
  assembled: "Assembled",
  exploded: "Exploded",
  marks: "Marks",
};

const btn =
  "border border-line px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.16em] text-faint transition-colors hover:text-ink aria-pressed:border-accent/70 aria-pressed:bg-accent/10 aria-pressed:text-accent";
const chip =
  "border border-line px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-faint transition-colors hover:text-ink aria-pressed:border-accent/70 aria-pressed:bg-accent/10 aria-pressed:text-accent";

export function ShopDrawing({
  interactive = true,
  className = "",
}: {
  interactive?: boolean;
  className?: string;
}) {
  const [mode, setMode] = useState<Mode>("assembled");
  const [active, setActive] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("select");
  const [playing, setPlaying] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reduced = useReducedMotion();
  const { ref: viewRef, inView } = useInView<HTMLDivElement>();
  const startedRef = useRef(false);

  const paused = !interactive || reduced || !inView || hidden || mode === "marks";

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  /* The loop starts once, when the figure first comes into view. */
  useEffect(() => {
    if (!interactive || startedRef.current || reduced || !inView) return;
    startedRef.current = true;
    setActive(0);
    setPhase("select");
    setPlaying(true);
  }, [interactive, reduced, inView]);

  useEffect(() => {
    if (!playing || paused || active === null) return;
    const timer = window.setTimeout(() => {
      const next = NEXT[phase];
      if (phase === "return") {
        setActive((current) => (current === null ? 0 : (current + 1) % FAMILIES.length));
        setPhase("select");
      } else {
        setPhase(next);
      }
    }, PHASE_MS[phase]);
    return () => window.clearTimeout(timer);
  }, [playing, paused, active, phase]);

  const inspect = (index: number) => {
    setPlaying(false);
    if (active === index) {
      setActive(null);
      setPhase("select");
      setMode("assembled");
      return;
    }
    setMode("assembled");
    setActive(index);
    setPhase("hold");
  };

  const choose = (next: Mode) => {
    setMode(next);
    setPhase("select");
    setActive(null);
    if (next === "marks") setPlaying(false);
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    startedRef.current = true;
    setMode("assembled");
    if (active === null) setPhase("select");
    setActive((current) => (current === null ? 0 : current));
    setPlaying(true);
  };

  const reset = () => {
    startedRef.current = true;
    setMode("assembled");
    setActive(0);
    setPhase("select");
    setPlaying(!reduced);
  };

  const shift = mode === "exploded" && active === null && interactive;
  const marksAll = mode === "marks" && active === null;
  const fam = active === null ? null : FAMILIES[active];
  const showBlock = fam !== null && (phase === "leader" || phase === "hold");

  const partClass = "transition-transform duration-500 ease-out motion-reduce:transition-none";
  const easeMove =
    phase === "return"
      ? "transform 600ms cubic-bezier(.4,0,.2,1)"
      : "transform 700ms cubic-bezier(.25,.6,.3,1)";

  const family = (f: Family, index: number) => {
    const isActive = active === index;
    const dimmed = active !== null && !isActive;
    const hot = isActive && phase !== "return";
    const lifted = isActive && (phase === "extract" || phase === "leader" || phase === "hold");
    const hasShape = f.shape.d !== f.rep.d;
    const stroke = hot ? HOT : BAR;
    const press = () => inspect(index);
    const fade = reduced ? "none" : "opacity 260ms ease";

    return (
      <g key={f.mark}>
        <g style={{ opacity: dimmed ? 0.15 : 1, transition: fade }}>
          <g
            style={{
              transform: lifted
                ? `translate(${f.extract[0]}px, ${f.extract[1]}px)`
                : undefined,
              transition: reduced ? "none" : easeMove,
            }}
          >
            <path
              d={f.rep.d}
              fill="none"
              stroke={stroke}
              strokeWidth={f.rep.w}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                transition: reduced ? "none" : "stroke 240ms ease, filter 240ms ease",
                filter: hot ? GLOW : undefined,
                opacity: lifted && hasShape ? 0 : 1,
              }}
            />
            {hasShape ? (
              <path
                d={f.shape.d}
                fill="none"
                stroke={stroke}
                strokeWidth={f.shape.w}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={lifted ? 0 : 1}
                style={{
                  opacity: lifted ? 1 : 0,
                  transition: reduced
                    ? "none"
                    : "stroke-dashoffset 650ms cubic-bezier(.25,.6,.3,1) 120ms, opacity 200ms ease",
                }}
              />
            ) : null}
          </g>
        </g>
        {/* The rest of a called-out family sits back so one mark reads clear. */}
        <g style={{ opacity: dimmed ? 0.15 : isActive ? 0.3 : 1, transition: fade }}>
          {f.others.map((p, k) => (
            <path
              key={k}
              d={p.d}
              fill="none"
              stroke={BAR}
              strokeWidth={p.w}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
        {/* Hit areas: thin bars are untappable at their drawn width. */}
        {interactive ? (
          <g aria-hidden className="cursor-pointer" onClick={press}>
            <path d={f.rep.d} fill="none" stroke="transparent" strokeWidth={16} pointerEvents="stroke" />
            {f.others.map((p, k) => (
              <path
                key={k}
                d={p.d}
                fill="none"
                stroke="transparent"
                strokeWidth={14}
                pointerEvents="stroke"
              />
            ))}
          </g>
        ) : null}
      </g>
    );
  };

  return (
    <div ref={viewRef} className={className}>
      <div className="overflow-hidden border border-line bg-bg-deep">
        <div className="relative overflow-hidden">
          <div aria-hidden className="grid-veil pointer-events-none absolute inset-0 opacity-60" />
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            role="img"
            aria-label="Illustrative reinforcement detail: a beam, a column and a footing. One bar family at a time is picked out, its bent shape drawn and its mark, size, count, spacing and cut length called out."
            className="relative block w-full"
          >
            {(["footing", "column", "beam"] as const).map((member) => (
              <g
                key={member}
                className={partClass}
                style={{
                  transform: shift ? `translateY(${MEMBER_SHIFT[member]}px)` : undefined,
                }}
              >
                {member === "footing" ? (
                  <>
                    <rect
                      x={FOOTING.x}
                      y={FOOTING.y}
                      width={FOOTING.w}
                      height={FOOTING.h}
                      rx="2"
                      fill="none"
                      stroke={CONCRETE}
                      strokeWidth="1.2"
                    />
                    {FAMILIES.map((f, i) => (f.member === "footing" ? family(f, i) : null))}
                    <text x="80" y="450" fontFamily={MONO} fontSize="12" letterSpacing="1.2" fill={LABEL}>
                      FOOTING · MAT + STARTERS
                    </text>
                    <text x="252" y="471" textAnchor="middle" fontFamily={MONO} fontSize="12" letterSpacing="0.7" fill={BAR}>
                      #6-1–#6-4
                    </text>
                    <text x="80" y="471" fontFamily={MONO} fontSize="12" letterSpacing="0.9" fill={LABEL}>
                      #3 @ 6 IN LINKS
                    </text>
                  </>
                ) : null}
                {member === "column" ? (
                  <>
                    <rect
                      x={COLUMN.x}
                      y={COLUMN.y}
                      width={COLUMN.w}
                      height={COLUMN.h}
                      rx="2"
                      fill="none"
                      stroke={CONCRETE}
                      strokeWidth="1.2"
                    />
                    {FAMILIES.map((f, i) => (f.member === "column" ? family(f, i) : null))}
                    <text x="80" y="240" fontFamily={MONO} fontSize="12" letterSpacing="1.2" fill={LABEL}>
                      COLUMN
                    </text>
                    <line x1="140" y1="236" x2="172" y2="236" stroke={LABEL} strokeWidth="0.7" strokeDasharray="2 3" />
                  </>
                ) : null}
                {member === "beam" ? (
                  <>
                    <rect
                      x={BEAM.x}
                      y={BEAM.y}
                      width={BEAM.w}
                      height={BEAM.h}
                      rx="2"
                      fill="none"
                      stroke={CONCRETE}
                      strokeWidth="1.2"
                    />
                    {FAMILIES.map((f, i) => (f.member === "beam" ? family(f, i) : null))}
                    <text x="80" y="76" fontFamily={MONO} fontSize="12" letterSpacing="1.2" fill={LABEL}>
                      BEAM
                    </text>
                    <line x1="114" y1="79" x2="119" y2="84" stroke={LABEL} strokeWidth="0.7" />
                  </>
                ) : null}
              </g>
            ))}

            {FAMILIES.map((f, i) => {
              const own = active === i && (phase === "leader" || phase === "hold");
              const shown = marksAll || own;
              const tip: [number, number] = own
                ? [f.anchor[0] + f.extract[0], f.anchor[1] + f.extract[1]]
                : f.anchor;
              const dx = tip[0] - f.slot[0];
              const elbow = tip[0] - Math.sign(dx || 1) * (f.elbow ?? 16);
              const d = `M${f.slot[0]} ${f.slot[1]} H${elbow} L${tip[0]} ${tip[1]}`;
              const angle = (Math.atan2(tip[1] - f.slot[1], tip[0] - elbow) * 180) / Math.PI;
              const delay = shown ? (marksAll ? i * 70 : 0) : 0;

              return (
                <g
                  key={f.mark}
                  aria-hidden
                  opacity={shown ? 1 : 0}
                  style={{ transition: reduced ? "none" : "opacity 220ms ease" }}
                >
                  {own ? (
                    <line
                      x1={f.anchor[0]}
                      y1={f.anchor[1]}
                      x2={tip[0]}
                      y2={tip[1]}
                      stroke={HOT}
                      strokeWidth="0.6"
                      strokeDasharray="2 3"
                      opacity="0.45"
                    />
                  ) : null}
                  <path
                    d={d}
                    fill="none"
                    stroke={HOT}
                    strokeWidth="0.8"
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={shown ? 0 : 1}
                    style={{
                      transition: reduced
                        ? "none"
                        : `stroke-dashoffset 460ms cubic-bezier(.25,.6,.3,1) ${delay}ms`,
                    }}
                  />
                  <path
                    d="M2 0 L-7 3.4 L-7 -3.4 Z"
                    fill={HOT}
                    transform={`translate(${tip[0]} ${tip[1]}) rotate(${angle})`}
                    style={{
                      opacity: shown ? 1 : 0,
                      transition: reduced ? "none" : `opacity 200ms ease ${delay + 380}ms`,
                    }}
                  />
                  <text
                    x={f.slot[0]}
                    y={f.slot[1] - 4}
                    fontFamily={MONO}
                    fontSize="11"
                    letterSpacing="1.1"
                    fill={HOT}
                    style={{
                      opacity: shown ? 1 : 0,
                      transition: reduced ? "none" : `opacity 220ms ease ${delay + 420}ms`,
                    }}
                  >
                    {f.mark}
                  </text>
                </g>
              );
            })}

            <g aria-hidden>
              <line x1="396" y1="84" x2="396" y2="430" stroke="rgba(246,242,234,0.22)" strokeWidth="0.8" />
              <line x1="390" y1="84" x2="402" y2="84" stroke="rgba(246,242,234,0.35)" strokeWidth="0.8" />
              <line x1="390" y1="430" x2="402" y2="430" stroke="rgba(246,242,234,0.35)" strokeWidth="0.8" />
              <text
                x="414"
                y="262"
                textAnchor="middle"
                fontFamily={MONO}
                fontSize="12"
                letterSpacing="1.4"
                fill={LABEL}
                transform="rotate(90 414 262)"
              >
                10&apos;-6&quot; C/C
              </text>
            </g>
          </svg>

          {interactive ? (
            <div className="absolute right-3 top-3 hidden md:flex" role="group" aria-label="Reinforcement view">
              {(Object.keys(MODE_LABEL) as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => choose(m)}
                  className={`${btn} -ml-px bg-bg first:ml-0`}
                >
                  {MODE_LABEL[m]}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div
          role="status"
          aria-live={playing ? "off" : "polite"}
          aria-atomic="true"
          className="min-h-[3.1rem] border-t border-line px-4 py-2.5"
        >
          {fam && showBlock ? (
            <div
              key={fam.mark}
              className="readout-in flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
            >
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em]">
                <span className="text-accent">{fam.mark}</span>
                <span className="mx-1.5 text-faint">/</span>
                <span className="text-ink">{fam.name}</span>
                <span className="ml-2 text-faint">
                  {String((active ?? 0) + 1).padStart(2, "0")}/{String(FAMILIES.length).padStart(2, "0")}
                </span>
              </p>
              <p className="font-mono text-[10.5px] tracking-[0.08em] text-muted">
                {fam.dia} · {fam.qty} NO
                {fam.spacing ? ` · ${fam.spacing}` : ""} · L {fmtLen(fam.units)}
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-faint">
                {mode === "marks" ? "Mark view · tap a mark to inspect" : "Tap a bar or mark to inspect"}
              </p>
              <p className="font-mono text-[10.5px] tracking-[0.08em] text-faint">
                Illustrative values · demo only
              </p>
            </div>
          )}
        </div>

        {interactive ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-line p-2.5">
            {FAMILIES.map((f, i) => (
              <button
                key={f.mark}
                type="button"
                onClick={() => inspect(i)}
                aria-pressed={active === i && mode !== "marks"}
                aria-label={`${f.mark}: ${f.name}`}
                className={chip}
              >
                {f.mark}
              </button>
            ))}
            <span aria-hidden className="mx-1 hidden h-4 w-px bg-line sm:block" />
            <button
              type="button"
              onClick={togglePlay}
              aria-pressed={playing}
              className={chip}
              aria-label={playing ? "Pause the walk-through" : "Play the walk-through"}
            >
              {playing ? "Pause" : "Auto"}
            </button>
            <button type="button" onClick={reset} className={chip} aria-label="Reset the walk-through">
              Reset
            </button>
            <div className="ml-auto flex md:hidden" role="group" aria-label="Reinforcement view">
              {(Object.keys(MODE_LABEL) as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => choose(m)}
                  className={`${btn} -ml-px bg-bg first:ml-0`}
                >
                  {MODE_LABEL[m]}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
