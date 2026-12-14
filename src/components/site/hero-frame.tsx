"use client";

import { useCallback, useEffect, useRef } from "react";
import { t, type Copy } from "@/lib/copy";
import { useReducedMotion } from "./motion";

/* Column C-12, drawn the way the studio issues it: beam, column, laps,
   stirrups, starter bars, footing, section, dimensions and bar marks.
   Everything runs on one auto-playing loop — no scroll listener anywhere. */

const DURATION = 15000;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const between = (x: number, a: number, b: number) => clamp01((x - a) / (b - a));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

type Kind = "bar" | "link" | "starter";
type Piece = { d: string; start: number; dur: number; w: number; kind: Kind };

const COL_L = 112;
const COL_R = 252;
const COL_T = 104;
const COL_B = 380;
const BAR_X = [126, 154, 210, 238];
const BEAM_T = 52;
const BEAM_B = 96;

function build(): Piece[] {
  const pieces: Piece[] = [];

  BAR_X.forEach((x, i) => {
    pieces.push({ d: `M${x} ${BEAM_B - 4} V${COL_B}`, start: 0.05 + i * 0.035, dur: 0.16, w: 3.6, kind: "bar" });
  });

  [BAR_X[1], BAR_X[2]].forEach((x, i) => {
    pieces.push({ d: `M${x} 236 h4.5 V300`, start: 0.2 + i * 0.02, dur: 0.06, w: 3.4, kind: "bar" });
  });

  [62, 86].forEach((y, i) => {
    pieces.push({
      d: `M66 ${y} H290 M66 ${y} v${i === 0 ? 9 : -9} M290 ${y} v${i === 0 ? 9 : -9}`,
      start: 0.1 + i * 0.04,
      dur: 0.12,
      w: 3.4,
      kind: "bar",
    });
  });

  for (let i = 0; i < 12; i++) {
    const x = 78 + i * 18.2;
    pieces.push({ d: `M${x} 58 V92`, start: 0.2 + i * 0.008, dur: 0.05, w: 1.7, kind: "link" });
  }

  const rungs = 12;
  for (let i = 0; i < rungs; i++) {
    const y = 116 + i * ((366 - 116) / (rungs - 1));
    pieces.push({
      d: `M${BAR_X[0] - 4} ${y + 9} V${y} H${BAR_X[3] + 4} V${y + 9} M${BAR_X[0] - 4} ${y + 9} l5 4`,
      start: 0.26 + (i / rungs) * 0.2,
      dur: 0.05,
      w: 2,
      kind: "link",
    });
  }

  BAR_X.forEach((x, i) => {
    const hook = i < 2 ? 11 : -11;
    pieces.push({ d: `M${x} ${COL_B} V396 h${hook}`, start: 0.47 + i * 0.02, dur: 0.05, w: 3.2, kind: "starter" });
  });

  return pieces;
}

const PIECES = build();

const CHECKS: number[] = [128, 172, 216, 260, 304, 348];

export function HeroFrame({ copy }: { copy?: Copy }) {
  const sheet = (key: string, fallback: string) => ({
    "data-field": `sheet.${key}`,
    children: t(copy, `sheet.${key}`, fallback),
  });
  const reduced = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<SVGGElement>(null);
  const dimsRef = useRef<SVGGElement>(null);
  const marksRef = useRef<SVGGElement>(null);
  const sectionRef = useRef<SVGGElement>(null);
  const sweepRef = useRef<SVGGElement>(null);
  const stampRef = useRef<SVGGElement>(null);
  const pieceRefs = useRef<(SVGPathElement | null)[]>([]);
  const checkRefs = useRef<(SVGPathElement | null)[]>([]);
  const chipRefs = useRef<(HTMLLIElement | null)[]>([]);
  const marksOut = useRef<HTMLSpanElement>(null);
  const linksOut = useRef<HTMLSpanElement>(null);
  const pctOut = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const last = useRef({ m: -1, l: -1, p: -1, chip: -1 });

  const paint = useCallback((raw: number) => {
    const t = clamp01(raw);

    pieceRefs.current.forEach((el, i) => {
      if (!el) return;
      const piece = PIECES[i];
      const v = Math.min(1, Math.max(0, (t - piece.start) / piece.dur));
      el.style.strokeDashoffset = String(1 - v);
      el.style.opacity = v > 0 ? "1" : "0";
    });

    if (sheetRef.current) sheetRef.current.style.opacity = String(between(t, 0, 0.06).toFixed(2));
    if (dimsRef.current) dimsRef.current.style.opacity = String(between(t, 0.5, 0.6).toFixed(2));
    if (marksRef.current) marksRef.current.style.opacity = String(between(t, 0.56, 0.66).toFixed(2));
    if (sectionRef.current) sectionRef.current.style.opacity = String(between(t, 0.6, 0.7).toFixed(2));

    const sweepY = 44 + 360 * smooth(between(t, 0.72, 0.9));
    if (sweepRef.current) {
      sweepRef.current.style.opacity = String(
        (between(t, 0.72, 0.75) * (1 - between(t, 0.92, 0.96))).toFixed(3)
      );
      sweepRef.current.style.transform = `translateY(${(sweepY - 44).toFixed(1)}px)`;
    }
    checkRefs.current.forEach((el, i) => {
      if (!el) return;
      el.style.opacity = sweepY > CHECKS[i] ? "1" : "0";
    });
    if (stampRef.current) {
      const s = between(t, 0.88, 0.93);
      stampRef.current.style.opacity = String(s.toFixed(2));
      stampRef.current.style.transform = `rotate(-6deg) scale(${(0.92 + s * 0.08).toFixed(3)})`;
    }

    const marks = Math.round(182 * between(t, 0.04, 0.8));
    const links = Math.round(74 * between(t, 0.2, 0.8));
    const pct = Math.round(100 * between(t, 0, 0.9));
    if (marks !== last.current.m && marksOut.current) {
      marksOut.current.textContent = String(marks).padStart(3, "0");
      last.current.m = marks;
    }
    if (links !== last.current.l && linksOut.current) {
      linksOut.current.textContent = String(links);
      last.current.l = links;
    }
    if (pct !== last.current.p && pctOut.current) {
      pctOut.current.textContent = `${pct}%`;
      if (barRef.current) barRef.current.style.transform = `scaleX(${(pct / 100).toFixed(3)})`;
      last.current.p = pct;
    }

    const chip = t < 0.28 ? 0 : t < 0.52 ? 1 : t < 0.72 ? 2 : 3;
    if (chip !== last.current.chip) {
      chipRefs.current.forEach((el, i) => {
        if (!el) return;
        el.dataset.on = i === chip ? "true" : "false";
      });
      last.current.chip = chip;
    }
  }, []);

  useEffect(() => {
    if (reduced) {
      paint(0.94);
      return;
    }
    let raf = 0;
    let visible = true;
    let lastPaint = 0;
    const start = performance.now();
    // The drawing rotates; 12 fps reads as continuous and leaves the main
    // thread free, where a 60 fps SVG repaint starves clicks on phones.
    const FRAME_MS = 1000 / 12;
    const tick = (now: number) => {
      if (visible && now - lastPaint >= FRAME_MS) {
        lastPaint = now;
        const t = ((now - start) % DURATION) / DURATION;
        const fade = Math.min(1, t / 0.02) * Math.min(1, (1 - t) / 0.03);
        paint(t);
        if (hostRef.current) hostRef.current.style.opacity = String((0.35 + 0.65 * fade).toFixed(2));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    if (hostRef.current) io.observe(hostRef.current);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [paint, reduced]);

  return (
    <div className="relative">
      <div className="relative overflow-hidden border border-line bg-bg-deep">
        <div className="pointer-events-none absolute inset-0" style={{ background: "var(--glow-ember)" }} aria-hidden />

        <div ref={hostRef} className="relative">
          <svg
            viewBox="0 0 440 508"
            className="h-auto w-full"
            role="img"
            aria-label="Auto-playing detail drawing of column C-12: a beam over an 18 in square column with four #6 bars, lapped splices, #3 stirrups at 6 in centres, starter bars into the footing, section A–A, dimensions and bar marks, finishing with a checking sweep."
          >
            <defs>
              <linearGradient id="hfBar" x1="120" y1="0" x2="240" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="var(--accent-hot)" />
                <stop offset="0.45" stopColor="var(--accent)" />
                <stop offset="1" stopColor="var(--accent-deep)" />
              </linearGradient>
              <linearGradient id="hfSweep" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="var(--accent)" stopOpacity="0" />
                <stop offset="0.5" stopColor="var(--accent-hot)" stopOpacity="0.95" />
                <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* sheet grid */}
            <g opacity="0.55" aria-hidden>
              {Array.from({ length: 11 }).map((_, i) => (
                <line key={`v${i}`} x1={20 + i * 40} y1="20" x2={20 + i * 40} y2="488" stroke="var(--accent)" strokeOpacity="0.04" />
              ))}
              {Array.from({ length: 9 }).map((_, i) => (
                <line key={`h${i}`} x1="20" y1={20 + i * 52} x2="420" y2={20 + i * 52} stroke="var(--accent)" strokeOpacity="0.04" />
              ))}
            </g>

            {/* title furniture */}
            <g ref={sheetRef} fontFamily="var(--font-plex), monospace" fill="rgba(246,242,234,0.55)" fontSize="8" letterSpacing="1.6">
              <text x="24" y="28" {...sheet("title", "COLUMN C-12 · ELEVATION")} />
              <text x="416" y="28" textAnchor="end" fill="var(--accent)" {...sheet("scale", "SCALE 1:20")} />
              <text x="24" y="496" fill="rgba(246,242,234,0.34)" {...sheet("footer", "BBS REBAR · SHEET 03/04 · ACI 315")} />
              <line x1="24" y1="34" x2="416" y2="34" stroke="rgba(246,242,234,0.16)" />
              <line x1="24" y1="476" x2="416" y2="476" stroke="rgba(246,242,234,0.12)" />
            </g>

            {/* concrete outlines */}
            <g fill="none" stroke="rgba(246,242,234,0.26)" strokeWidth="1" strokeDasharray="5 6">
              <rect x="56" y={BEAM_T} width="244" height={BEAM_B - BEAM_T} />
              <rect x={COL_L} y={COL_T} width={COL_R - COL_L} height={COL_B - COL_T} />
              <rect x={COL_L + 8} y={COL_T + 8} width={COL_R - COL_L - 16} height={COL_B - COL_T - 16} strokeOpacity="0.45" strokeDasharray="2 4" />
            </g>

            {/* footing band */}
            <g>
              <rect x="76" y="396" width="212" height="24" fill="rgba(246,242,234,0.025)" stroke="rgba(246,242,234,0.3)" strokeWidth="1" />
              <g stroke="rgba(246,242,234,0.16)" strokeWidth="1">
                {Array.from({ length: 9 }).map((_, i) => (
                  <line key={`ft${i}`} x1={86 + i * 24} y1="420" x2={78 + i * 24} y2="428" />
                ))}
              </g>
            </g>

            {/* printed ghost so the sheet never reads empty */}
            <g fill="none" stroke="rgba(198,190,174,0.22)" strokeLinecap="round">
              {PIECES.map((p, i) => (
                <path key={`g${i}`} d={p.d} strokeWidth={p.w + 0.3} />
              ))}
            </g>

            {/* live bars, links and starters */}
            {PIECES.map((p, i) => (
              <path
                key={i}
                ref={(el) => {
                  pieceRefs.current[i] = el;
                }}
                d={p.d}
                pathLength={1}
                fill="none"
                stroke={
                  p.kind === "bar"
                    ? "url(#hfBar)"
                    : p.kind === "starter"
                      ? "var(--accent-deep)"
                      : "rgba(246,242,234,0.6)"
                }
                strokeWidth={p.w}
                strokeLinecap="round"
                strokeDasharray="1"
                strokeDashoffset="1"
                style={{ opacity: 0 }}
              />
            ))}

            {/* section A-A — fine annotations are unreadable below the phone width, so they stay off there */}
            <g ref={sectionRef} opacity="0" className="max-sm:hidden">
              <rect x="326" y="112" width="74" height="74" fill="rgba(246,242,234,0.03)" stroke="rgba(246,242,234,0.4)" strokeWidth="1" />
              <rect x="336" y="122" width="54" height="54" fill="none" stroke="var(--accent)" strokeOpacity="0.65" strokeWidth="1.2" strokeDasharray="3 3" />
              {[
                [340, 126],
                [386, 126],
                [340, 172],
                [386, 172],
              ].map(([cx, cy], i) => (
                <circle key={i} cx={cx} cy={cy} r="3.2" fill="var(--accent)" />
              ))}
              <text x="363" y="108" textAnchor="middle" fontFamily="var(--font-plex), monospace" fontSize="7.5" letterSpacing="1.6" fill="rgba(246,242,234,0.6)" {...sheet("section", "SECTION A–A")} />
              <text x="363" y="200" textAnchor="middle" fontFamily="var(--font-plex), monospace" fontSize="7" fill="rgba(246,242,234,0.45)" {...sheet("cover", "18 IN SQ · 1-1/2 IN COVER")} />
              <line x1="300" y1="149" x2="322" y2="149" stroke="rgba(246,242,234,0.3)" strokeWidth="0.8" strokeDasharray="2 3" />
              <text x="296" y="152" textAnchor="end" fontFamily="var(--font-plex), monospace" fontSize="7" fill="var(--accent)" {...sheet("mainBars", "4-#6 + #3")} />
            </g>

            {/* dimensions */}
            <g ref={dimsRef} opacity="0" fontFamily="var(--font-plex), monospace" fontSize="7.5">
              <line x1="288" y1={COL_T} x2="288" y2={COL_B} stroke="rgba(246,242,234,0.42)" strokeWidth="0.8" />
              <line x1="283" y1={COL_T} x2="293" y2={COL_T} stroke="rgba(246,242,234,0.7)" strokeWidth="0.8" />
              <line x1="283" y1={COL_B} x2="293" y2={COL_B} stroke="rgba(246,242,234,0.7)" strokeWidth="0.8" />
              <text x="302" y={(COL_T + COL_B) / 2} fill="rgba(246,242,234,0.62)" letterSpacing="1.2" transform={`rotate(90 302 ${(COL_T + COL_B) / 2})`} textAnchor="middle" {...sheet("clear", "10'-6\" CLEAR")} />
              <line x1={BAR_X[1] + 8} y1="236" x2={BAR_X[1] + 8} y2="300" stroke="rgba(246,242,234,0.4)" strokeWidth="0.8" />
              <text x={BAR_X[1] + 14} y="271" fill="rgba(246,242,234,0.6)" letterSpacing="1" {...sheet("lap", "LAP 30 IN")} />
              <text x="66" y={BEAM_T - 7} fill="rgba(246,242,234,0.52)" letterSpacing="1.4" {...sheet("beam", "BEAM B-24 · 12 × 24 IN")} />
            </g>

            {/* bar marks */}
            <g ref={marksRef} opacity="0" fontFamily="var(--font-plex), monospace" fontSize="8">
              {BAR_X.map((x, i) => (
                <g key={x}>
                  <line x1={x} y1={COL_B + 2} x2={x} y2={COL_B + 38} stroke="var(--accent)" strokeOpacity="0.45" strokeWidth="0.8" />
                  <text x={x} y={COL_B + 50} textAnchor="middle" fill="var(--accent)" letterSpacing="0.8" {...sheet(`mark.${i + 1}`, ["#6-1", "#6-2", "#6-3", "#6-4"][i])} />
                </g>
              ))}
              <text x={(COL_L + COL_R) / 2} y="452" textAnchor="middle" fill="rgba(246,242,234,0.58)" letterSpacing="1.2" {...sheet("stirrups", "STIRRUPS #3 @ 6 C/C")} />
              <text x="296" y="388" fill="rgba(246,242,234,0.5)" letterSpacing="1.2" {...sheet("starters", "STARTERS 4-#6")} />
              <text x="296" y="404" fill="rgba(246,242,234,0.4)" letterSpacing="1.2" {...sheet("footing", "FOOTING 6'-0\" × 18\"")} />
            </g>

            {/* checking sweep */}
            <g ref={sweepRef} opacity="0" aria-hidden>
              <rect x="24" y="42" width="392" height="10" fill="url(#hfSweep)" opacity="0.5" />
              <line x1="24" y1="44" x2="416" y2="44" stroke="var(--accent-hot)" strokeWidth="1.4" />
            </g>
            <g aria-hidden>
              {CHECKS.map((y, i) => (
                <path
                  key={`c${i}`}
                  ref={(el) => {
                    checkRefs.current[i] = el;
                  }}
                  d={`M${COL_R + 9} ${y} l4 4 l7 -8`}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ opacity: 0 }}
                />
              ))}
            </g>

            {/* checked stamp */}
            <g ref={stampRef} opacity="0" style={{ transformOrigin: "352px 336px" }}>
              <rect x="296" y="316" width="112" height="40" rx="2" fill="rgba(10,10,11,0.88)" stroke="var(--accent)" strokeOpacity="0.75" />
              <text x="352" y="332" textAnchor="middle" fontFamily="var(--font-plex), monospace" fontSize="9" letterSpacing="2" fill="var(--accent)" {...sheet("stamp", "CHECKED")} />
              <text x="352" y="345" textAnchor="middle" fontFamily="var(--font-plex), monospace" fontSize="6.5" letterSpacing="1.2" fill="rgba(246,242,234,0.6)" {...sheet("stampBy", "2ND DETAILER · 01")} />
            </g>
          </svg>
        </div>
      </div>

      {/* stage chips, counters and progress */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <ul className="flex flex-wrap gap-1.5">
          {["Take-off", "Detailing", "Schedule", "Checking"].map((chip, i) => (
            <li
              key={chip}
              ref={(el) => {
                chipRefs.current[i] = el;
              }}
              data-on={i === 0 ? "true" : "false"}
              className="border border-line px-2 py-1 text-[9.5px] uppercase tracking-[0.18em] text-faint transition-colors duration-300 data-[on=true]:border-accent/60 data-[on=true]:bg-accent/10 data-[on=true]:text-accent"
            >
              <span data-field={`heroFrame.chip${i + 1}`}>{t(copy, `heroFrame.chip${i + 1}`, chip)}</span>
            </li>
          ))}
        </ul>
        <p className="tnum ml-auto flex items-baseline gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
          <span>
            <span data-field="heroFrame.marks">{t(copy, "heroFrame.marks", "Marks")}</span>{" "}
            <span ref={marksOut} className="text-ink">000</span>
            <span className="text-faint">/182</span>
          </span>
          <span>
            <span data-field="heroFrame.links">{t(copy, "heroFrame.links", "Links")}</span>{" "}
            <span ref={linksOut} className="text-ink">0</span>
          </span>
          <span ref={pctOut} className="text-accent">0%</span>
        </p>
      </div>
      <div className="mt-2 h-px w-full overflow-hidden bg-line" aria-hidden>
        <span ref={barRef} className="block h-px origin-left bg-accent" style={{ transform: "scaleX(0)" }} />
      </div>
    </div>
  );
}
