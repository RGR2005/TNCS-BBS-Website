"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useInView, useReducedMotion } from "./motion";

/* The illustration beside the company introduction: one detail drawn the way
   the studio builds it — concrete outline, then the bar cage, then the
   annotations, then the sheet. The finished drawing is what settles, so a
   reader who arrives mid-way still sees a complete detail, and reduced motion
   gets the finished sheet without any build-up. */

const BAR = "var(--accent)";
const OUTLINE = "rgba(246,242,234,0.34)";
const DIM = "rgba(246,242,234,0.64)";
const FAINT = "rgba(246,242,234,0.4)";
const MONO = "var(--font-plex), monospace";

const STEPS = ["Concrete outline", "Reinforcement cage", "Drawing annotations", "Drawing sheet"];

const layer = (on: boolean) =>
  `transition-opacity duration-700 ease-out motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0"}`;

export function DrawingBuildup({
  caption,
  className = "",
}: {
  caption?: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>("-8% 0px -8% 0px");
  const [step, setStep] = useState(3);
  const played = useRef(false);

  useEffect(() => {
    if (reduced || !inView || played.current) return;
    played.current = true;
    const timers: number[] = [window.setTimeout(() => setStep(0), 0)];
    [1, 2, 3].forEach((n) => timers.push(window.setTimeout(() => setStep(n), 560 * n)));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [inView, reduced]);

  return (
    <figure ref={ref} className={className}>
      <div className="relative overflow-hidden border border-line bg-bg-deep">
        <div aria-hidden className="grid-veil pointer-events-none absolute inset-0 opacity-50" />
        <svg
          viewBox="0 0 520 420"
          role="img"
          aria-label="Illustrative reinforcement detail: a beam over a column on a footing, with the bar cage, dimensions and bar marks, drawn on a placing sheet."
          className="relative block w-full"
        >
          <g className={layer(step >= 3)} aria-hidden>
            <rect x="10" y="10" width="500" height="400" fill="none" stroke={FAINT} strokeWidth="1" />
            <rect x="17" y="17" width="486" height="386" fill="none" stroke={FAINT} strokeWidth="0.6" />
            <rect x="330" y="352" width="173" height="51" fill="var(--bg-deep)" stroke={FAINT} strokeWidth="0.8" />
            <line x1="330" y1="372" x2="503" y2="372" stroke={FAINT} strokeWidth="0.6" />
            <line x1="430" y1="372" x2="430" y2="403" stroke={FAINT} strokeWidth="0.6" />
            <text x="338" y="367" fontFamily={MONO} fontSize="11" letterSpacing="1.4" fill={DIM}>
              BBS REBAR
            </text>
            <text x="338" y="390" fontFamily={MONO} fontSize="10" letterSpacing="1.1" fill={FAINT}>
              PLACING DETAIL
            </text>
            <text x="438" y="390" fontFamily={MONO} fontSize="10" letterSpacing="1.1" fill={BAR}>
              S-101
            </text>
            <text x="26" y="34" fontFamily={MONO} fontSize="10" letterSpacing="1.6" fill={FAINT}>
              ILLUSTRATIVE · NOT FOR CONSTRUCTION
            </text>
          </g>

          <g className={layer(step >= 0)}>
            <g stroke={OUTLINE} strokeWidth="1.3" fill="none">
              <rect x="70" y="110" width="380" height="56" />
              <rect x="230" y="166" width="80" height="140" />
              <rect x="140" y="306" width="260" height="40" />
            </g>
            <g stroke={OUTLINE} strokeWidth="0.6" opacity="0.55">
              <line x1="74" y1="114" x2="82" y2="122" />
              <line x1="74" y1="122" x2="82" y2="130" />
              <line x1="74" y1="130" x2="82" y2="138" />
              <line x1="144" y1="310" x2="152" y2="318" />
              <line x1="144" y1="318" x2="152" y2="326" />
              <line x1="144" y1="326" x2="152" y2="334" />
            </g>
          </g>

          <g className={layer(step >= 1)}>
            <g stroke={BAR} strokeLinecap="round" fill="none">
              <path d="M84 124 H436" strokeWidth="3.4" />
              <path d="M84 134 H436" strokeWidth="3.4" />
              <path d="M84 146 H436" strokeWidth="3.8" />
              <path d="M84 156 H436" strokeWidth="3.8" />
              <path d="M84 164 H436" strokeWidth="3.8" />
            </g>
            <g stroke={BAR} strokeWidth="1.5" fill="none" opacity="0.85">
              {Array.from({ length: 12 }, (_, i) => 96 + i * 28).map((x) => (
                <path key={x} d={`M${x} 120 V162 h-6`} />
              ))}
            </g>
            <g stroke={BAR} strokeWidth="3.2" strokeLinecap="round">
              {[244, 258, 296, 310].map((x) => (
                <line key={x} x1={x} y1="160" x2={x} y2="306" />
              ))}
            </g>
            <g stroke={BAR} strokeWidth="1.6" fill="none" opacity="0.85">
              {[190, 220, 250, 280].map((y) => (
                <path key={y} d={`M236 ${y} H314 v6`} />
              ))}
            </g>
            <g stroke={BAR} strokeWidth="3" strokeLinecap="round">
              {[316, 328, 340].map((y) => (
                <line key={y} x1="152" y1={y} x2="388" y2={y} />
              ))}
            </g>
            <g stroke={BAR} strokeWidth="2.4" strokeLinecap="round">
              {[180, 220, 260, 300, 340, 380].map((x) => (
                <line key={x} x1={x} y1="300" x2={x} y2="342" />
              ))}
            </g>
          </g>

          <g className={`${layer(step >= 2)} hidden sm:inline`}>
            <g stroke={DIM} strokeWidth="0.7">
              <line x1="70" y1="100" x2="450" y2="100" />
              <line x1="70" y1="94" x2="70" y2="106" />
              <line x1="450" y1="94" x2="450" y2="106" />
              <line x1="70" y1="92" x2="70" y2="110" strokeWidth="0.5" />
              <line x1="450" y1="92" x2="450" y2="110" strokeWidth="0.5" />
              <line x1="458" y1="124" x2="482" y2="124" strokeDasharray="2 3" />
              <line x1="176" y1="197" x2="150" y2="162" strokeDasharray="2 3" />
              <line x1="318" y1="220" x2="312" y2="220" strokeDasharray="2 3" />
              <line x1="290" y1="358" x2="280" y2="346" strokeDasharray="2 3" />
            </g>
            <text x="250" y="94" fontFamily={MONO} fontSize="12" letterSpacing="1.2" fill={DIM}>
              30&apos;-10&quot;
            </text>
            <text x="76" y="202" fontFamily={MONO} fontSize="12" letterSpacing="1" fill={DIM}>
              #3 @ 6 IN LINKS
            </text>
            <text x="142" y="368" fontFamily={MONO} fontSize="12" letterSpacing="1" fill={DIM}>
              #5 @ 8 IN BOTH WAYS
            </text>
            <text x="330" y="244" fontFamily={MONO} fontSize="12" letterSpacing="1" fill={BAR} transform="rotate(-90 330 244)">
              4-#8
            </text>
            <text x="462" y="248" fontFamily={MONO} fontSize="11" letterSpacing="0.8" fill={DIM}>
              3-#6
            </text>
            <circle cx="490" cy="124" r="9" fill="none" stroke={BAR} strokeWidth="1.2" />
            <text x="490" y="128" textAnchor="middle" fontFamily={MONO} fontSize="10" fill={BAR}>
              #6
            </text>
          </g>
        </svg>

      </div>

      <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <span className="t-label text-faint">{caption}</span>
        <span className="font-mono text-[12px] tracking-[0.1em] text-faint" aria-live="polite">
          {STEPS[step]}
        </span>
      </figcaption>
    </figure>
  );
}
