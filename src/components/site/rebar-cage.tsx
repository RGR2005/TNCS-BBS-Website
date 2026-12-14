"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

type Piece = { d: string; start: number; dur: number; weight: number; kind: "bar" | "stirrup" | "tie" };

/**
 * Column C-12 as a detailer draws it: an elevation with four bars and
 * stirrups at 6 in c/c, and a section detail. Bars reveal with scroll.
 */
const CX = 146;
const TOP = 118;
const BOT = 468;
const SPAN = 96;
const BAR_X = [CX - SPAN / 2 + 13, CX - SPAN / 2 + 40, CX + SPAN / 2 - 40, CX + SPAN / 2 - 13];
const OUT_L = BAR_X[0] - 26;
const OUT_R = BAR_X[3] + 26;

function build() {
  const pieces: Piece[] = [];

  BAR_X.forEach((x, i) => {
    pieces.push({ d: `M${x} ${TOP} V${BOT}`, start: 0.02 + i * 0.05, dur: 0.18, weight: 3.2, kind: "bar" });
  });

  const rungs = 11;
  for (let i = 0; i < rungs; i++) {
    const y = TOP + 24 + i * ((BOT - TOP - 54) / (rungs - 1));
    pieces.push({
      d: `M${BAR_X[0] - 3} ${y + 8} V${y} H${BAR_X[3] + 3} V${y + 8}`,
      start: 0.24 + (i / rungs) * 0.33,
      dur: 0.05,
      weight: 1.6,
      kind: "stirrup",
    });
  }

  [TOP + 8, BOT - 16].forEach((y, i) => {
    pieces.push({
      d: `M${OUT_L} ${y} H${OUT_R} M${OUT_L} ${y} v10 M${OUT_R} ${y} v10`,
      start: 0.6 + i * 0.06,
      dur: 0.06,
      weight: 1.9,
      kind: "tie",
    });
  });

  [BOT - 4, TOP + 2].forEach((y, i) => {
    pieces.push({ d: `M${OUT_L - 10} ${y} H${OUT_R + 10}`, start: 0.72 + i * 0.05, dur: 0.05, weight: 0.9, kind: "tie" });
  });

  return pieces;
}

const PIECES = build();

export type RebarCageHandle = { setProgress: (p: number) => void };

export const RebarCage = forwardRef<RebarCageHandle, { className?: string }>(
  function RebarCage({ className = "" }, ref) {
    const pieceRefs = useRef<(SVGPathElement | null)[]>([]);
    const marksRef = useRef<SVGGElement>(null);
    const dimsRef = useRef<SVGGElement>(null);
    const current = useRef(0);
    const painted = useRef<number[]>([]);

    const paint = (raw: number) => {
      const p = Math.min(1, Math.max(0, raw));
      pieceRefs.current.forEach((el, i) => {
        if (!el) return;
        const piece = PIECES[i];
        const t = Math.round(Math.min(1, Math.max(0, (p - piece.start) / piece.dur)) * 100);
        if (painted.current[i] === t) return;
        painted.current[i] = t;
        el.style.strokeDashoffset = String(1 - t / 100);
        el.style.opacity = t > 0 ? "1" : "0";
      });
      if (marksRef.current) marksRef.current.style.opacity = p > 0.64 ? String(Math.min(1, (p - 0.64) * 5)) : "0";
      if (dimsRef.current) dimsRef.current.style.opacity = p > 0.28 ? String(Math.min(1, (p - 0.28) * 4)) : "0";
    };

    useImperativeHandle(ref, () => ({
      setProgress(p: number) {
        const q = Math.round(Math.min(1, Math.max(0, p)) * 48) / 48;
        if (q === current.current) return;
        current.current = q;
        paint(q);
      },
    }));

    useEffect(() => {
      paint(current.current || 0.66);
    }, []);

    return (
      <svg
        viewBox="70 96 300 500"
        className={className}
        role="img"
        aria-label="Detail drawing of column C-12: elevation with four #6 bars, #3 stirrups at 6 in centres, and an 18 by 18 in section detail"
      >
        <defs>
          <linearGradient id="barShine" gradientUnits="userSpaceOnUse" x1={BAR_X[0] - 4} y1="0" x2={BAR_X[3] + 4} y2="0">
            <stop offset="0%" stopColor="var(--accent-hot)" />
            <stop offset="45%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent-deep)" />
          </linearGradient>
          <radialGradient id="cageGlow" cx="42%" cy="44%" r="62%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.14" />
            <stop offset="45%" stopColor="var(--accent)" stopOpacity="0.05" />
            <stop offset="72%" stopColor="var(--accent)" stopOpacity="0.015" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx={CX + 16} cy="300" rx="215" ry="270" fill="url(#cageGlow)" />

        {/* sheet furniture */}
        <g fontFamily="var(--font-plex), sans-serif" fill="rgba(245,241,230,0.58)" fontSize="7.5" letterSpacing="1.8">
          <text x={268} y={102}>SECTION A–A</text>
          <text x={OUT_L - 14} y={TOP - 26}>COLUMN C-12</text>
        </g>

        {/* concrete outline, dashed */}
        <g stroke="rgba(245,241,230,0.2)" strokeWidth="1" strokeDasharray="5 6" fill="none">
          <rect x={OUT_L} y={TOP - 8} width={OUT_R - OUT_L} height={BOT - TOP + 34} />
        </g>

        {/* printed ghost so the sheet reads before scrolling */}
        <g stroke="rgba(198,190,174,0.34)" fill="none" strokeLinecap="round">
          {PIECES.map((piece, i) => (
            <path key={`ghost-${i}`} d={piece.d} strokeWidth={piece.weight + 0.3} />
          ))}
        </g>

        {/* live bars */}
        {PIECES.map((piece, i) => (
          <path
            key={i}
            ref={(el) => {
              pieceRefs.current[i] = el;
            }}
            d={piece.d}
            pathLength={1}
            fill="none"
            stroke={piece.kind === "bar" ? "url(#barShine)" : piece.kind === "tie" ? "var(--steel-ink)" : "var(--steel)"}
            strokeWidth={piece.weight}
            strokeLinecap="round"
            strokeDasharray="1"
            strokeDashoffset="1"
            style={{ opacity: 0, transition: "opacity 160ms linear" }}
          />
        ))}

        {/* section detail */}
        <g>
          <rect x="268" y="108" width="86" height="86" fill="rgba(245,241,230,0.04)" stroke="rgba(245,241,230,0.34)" strokeWidth="1" />
          <rect x="280" y="120" width="62" height="62" fill="none" stroke="rgba(217,155,98,0.55)" strokeWidth="1.4" strokeDasharray="3 3" />
          {[
            [284, 124],
            [338, 124],
            [284, 178],
            [338, 178],
            
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3.2" fill="var(--accent)" />
          ))}
          <g fontFamily="var(--font-plex), sans-serif" fill="rgba(245,241,230,0.5)" fontSize="7" letterSpacing="1.4">
            <text x="311" y="210" textAnchor="middle">18 IN SQ</text>
            <text x="311" y="222" textAnchor="middle" fill="rgba(245,241,230,0.32)">1-1/2 COVER</text>
            <line x1="311" y1="140" x2="311" y2="162" stroke="rgba(245,241,230,0.25)" strokeWidth="0.7" />
            <text x="311" y="136" textAnchor="middle" fill="var(--accent)" fontSize="6.5">#3</text>
          </g>
          <line x1="252" y1="150" x2={OUT_R + 6} y2={BOT - 120} stroke="rgba(245,241,230,0.16)" strokeWidth="0.7" strokeDasharray="2 3" />
          <text x="252" y="236" fontFamily="var(--font-plex), sans-serif" fill="rgba(245,241,230,0.32)" fontSize="7" letterSpacing="1.4">
            4-#6 + #3 @ 6
          </text>
        </g>

        {/* bar marks */}
        <g ref={marksRef} style={{ opacity: 0 }} fontFamily="var(--font-plex), sans-serif" fontSize="8">
          {BAR_X.map((x, i) => {
            const labelY = i % 2 === 0 ? BOT + 66 : BOT + 80;
            return (
              <g key={x}>
                <line x1={x} y1={BOT + 42} x2={x} y2={labelY - 12} stroke="rgba(217,155,98,0.45)" strokeWidth="0.8" />
                <text x={x} y={labelY} fill="var(--accent)" textAnchor="middle" letterSpacing="0.8">
                  {["#6-1", "#6-2", "#6-3", "#6-4"][i]}
                </text>
              </g>
            );
          })}
          <text x={CX} y={BOT + 94} fill="rgba(245,241,230,0.5)" textAnchor="middle" letterSpacing="1.6">
            STIRRUPS #3 @ 6 C/C
          </text>
        </g>

        {/* dimensions */}
        <g ref={dimsRef} style={{ opacity: 0 }} fontFamily="var(--font-plex), sans-serif" fontSize="7.5">
          <line x1={OUT_R + 18} y1={TOP} x2={OUT_R + 18} y2={BOT} stroke="rgba(245,241,230,0.28)" strokeWidth="0.8" />
          <line x1={OUT_R + 13} y1={TOP} x2={OUT_R + 23} y2={TOP} stroke="rgba(245,241,230,0.58)" strokeWidth="0.8" />
          <line x1={OUT_R + 13} y1={BOT} x2={OUT_R + 23} y2={BOT} stroke="rgba(245,241,230,0.58)" strokeWidth="0.8" />
          <text
            x={OUT_R + 26}
            y={(TOP + BOT) / 2}
            fill="rgba(245,241,230,0.55)"
            letterSpacing="1.2"
            transform={`rotate(90 ${OUT_R + 26} ${(TOP + BOT) / 2})`}
            textAnchor="middle"
          >
            10 FT 6 IN
          </text>
          <line x1={OUT_L - 12} y1={BOT + 104} x2={OUT_R + 12} y2={BOT + 104} stroke="rgba(217,155,98,0.45)" strokeWidth="0.8" />
          <text x={CX} y={BOT + 116} fill="var(--accent)" textAnchor="middle" letterSpacing="1.4">
            18 IN SQ · 1-1/2 COVER · LAP 30 IN
          </text>
        </g>
      </svg>
    );
  }
);
