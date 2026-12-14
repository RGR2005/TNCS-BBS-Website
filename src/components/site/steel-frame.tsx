"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

type Member = {
  d: string;
  start: number;
  dur: number;
  weight: number;
  accent?: boolean;
  kind: "col" | "beam" | "long" | "brace";
};

type Slab = { points: string; start: number };

const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;
const BAYS = 4;
const BAY_W = 6;
const STOREYS = 3;
const STOREY_H = 4.5;
const DEPTH = 12;
const S = 15;
const CX = 186;
const CY = 306;

function project(x: number, y: number, z: number): [number, number] {
  return [CX + (x - z) * COS * S, CY + ((x + z) * SIN - y) * S];
}

const XS = Array.from({ length: BAYS + 1 }, (_, i) => i * BAY_W);
const ZS = [0, DEPTH];

function line(a: [number, number, number], b: [number, number, number]) {
  const [x1, y1] = project(...a);
  const [x2, y2] = project(...b);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function slabPolygon(level: number) {
  const y = level * STOREY_H;
  const pts = [
    project(0, y, 0),
    project(BAYS * BAY_W, y, 0),
    project(BAYS * BAY_W, y, DEPTH),
    project(0, y, DEPTH),
  ];
  return pts.map(([x, yy]) => `${x.toFixed(1)},${yy.toFixed(1)}`).join(" ");
}

function buildFrame() {
  const members: Member[] = [];
  const slabs: Slab[] = [];

  for (let storey = 0; storey < STOREYS; storey++) {
    const groupStart = 0.05 + storey * 0.235;
    const group: Omit<Member, "start" | "dur">[] = [];
    const level = storey + 1;

    for (const x of XS) {
      for (const z of ZS) {
        group.push({
          d: line([x, storey * STOREY_H, z], [x, level * STOREY_H, z]),
          weight: 2.1,
          kind: "col",
        });
      }
    }
    for (const z of ZS) {
      for (let i = 0; i < BAYS; i++) {
        group.push({
          d: line([XS[i], level * STOREY_H, z], [XS[i + 1], level * STOREY_H, z]),
          weight: 1.5,
          kind: "beam",
        });
      }
    }
    for (let i = 0; i < BAYS; i++) {
      for (let x = XS[i]; x < XS[i + 1]; x += 3) {
        const x2 = Math.min(x + 3, XS[i + 1]);
        for (const z of ZS) {
          group.push({
            d: line([x, level * STOREY_H, z], [x2, level * STOREY_H, z]),
            weight: 0.7,
            kind: "long",
          });
        }
      }
    }
    for (const x of XS) {
      group.push({
        d: line([x, level * STOREY_H, 0], [x, level * STOREY_H, DEPTH]),
        weight: 1.1,
        kind: "long",
      });
    }
    if (storey < 2) {
      for (const z of ZS) {
        for (const bay of [0, BAYS - 1]) {
          group.push({
            d: line(
              [XS[bay], storey * STOREY_H, z],
              [XS[bay + 1], level * STOREY_H, z]
            ),
            weight: 1,
            kind: "brace",
          });
          group.push({
            d: line(
              [XS[bay + 1], storey * STOREY_H, z],
              [XS[bay], level * STOREY_H, z]
            ),
            weight: 1,
            kind: "brace",
          });
        }
      }
    }

    group.forEach((m, i) => {
      members.push({
        ...m,
        start: groupStart + (i / group.length) * 0.19,
        dur: 0.055,
      });
    });

    slabs.push({
      points: slabPolygon(level),
      start: groupStart + 0.195,
    });
  }

  return { members, slabs };
}

const FRAME = buildFrame();

const NODES = XS.flatMap((x) =>
  ZS.map((z) => project(x, 0, z))
);

export type SteelFrameHandle = {
  setProgress: (p: number) => void;
};

export const SteelFrame = forwardRef<SteelFrameHandle, { className?: string }>(
  function SteelFrame({ className = "" }, ref) {
    const memberRefs = useRef<(SVGPathElement | null)[]>([]);
    const slabRefs = useRef<(SVGPolygonElement | null)[]>([]);
    const nodesRef = useRef<SVGGElement>(null);
    const dimRef = useRef<SVGGElement>(null);
    const progress = useRef(0);

    const paint = (p: number) => {
      const eased = Math.min(1, Math.max(0, p));
      memberRefs.current.forEach((el, i) => {
        if (!el) return;
        const m = FRAME.members[i];
        const t = Math.min(1, Math.max(0, (eased - m.start) / m.dur));
        el.style.strokeDashoffset = String(1 - t);
        el.style.opacity = t > 0 ? "1" : "0.14";
      });
      slabRefs.current.forEach((el, i) => {
        if (!el) return;
        const s = FRAME.slabs[i];
        const t = Math.min(1, Math.max(0, (eased - s.start) / 0.06));
        el.style.opacity = String(t * 0.85);
      });
      if (nodesRef.current) {
        nodesRef.current.style.opacity = eased > 0.72 ? String(Math.min(1, (eased - 0.72) * 6)) : "0";
      }
      if (dimRef.current) {
        dimRef.current.style.opacity = eased > 0.42 ? String(Math.min(1, (eased - 0.42) * 5)) : "0";
      }
    };

    useImperativeHandle(ref, () => ({
      setProgress(p: number) {
        progress.current = p;
        paint(p);
      },
    }));

    useEffect(() => {
      paint(progress.current || 0.62);
    }, []);

    return (
      <svg
        viewBox="0 0 620 620"
        className={className}
        role="img"
        aria-label="Isometric drawing of a three-storey steel frame being erected bay by bay"
      >
        <defs>
          <radialGradient id="glow" cx="50%" cy="46%" r="55%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.18" />
            <stop offset="70%" stopColor="var(--accent)" stopOpacity="0.02" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F1F4F5" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#F1F4F5" stopOpacity="0.42" />
          </linearGradient>
        </defs>

        <circle cx={CX + 10} cy={CY - 30} r="290" fill="url(#glow)" />

        {/* ground plane grid */}
        <g stroke="rgba(241,244,245,0.09)" strokeWidth="0.6">
          {Array.from({ length: 6 }, (_, i) => {
            const x = i * 4.8;
            const [x1, y1] = project(x, 0, -4);
            const [x2, y2] = project(x, 0, DEPTH + 4);
            return <line key={`gx${i}`} x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray="3 5" />;
          })}
          {Array.from({ length: 5 }, (_, i) => {
            const z = i * 5;
            const [x1, y1] = project(-4, 0, z);
            const [x2, y2] = project(BAYS * BAY_W + 4, 0, z);
            return <line key={`gz${i}`} x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray="3 5" />;
          })}
        </g>

        {/* floor plates */}
        {FRAME.slabs.map((s, i) => (
          <polygon
            key={`slab${i}`}
            ref={(el) => {
              slabRefs.current[i] = el;
            }}
            points={s.points}
            fill="rgba(242,163,60,0.055)"
            stroke="rgba(242,163,60,0.28)"
            strokeWidth="0.7"
            style={{ opacity: 0, transition: "opacity 260ms linear" }}
          />
        ))}

        {/* members */}
        {FRAME.members.map((m, i) => (
          <path
            key={i}
            ref={(el) => {
              memberRefs.current[i] = el;
            }}
            d={m.d}
            pathLength={1}
            fill="none"
            stroke={m.kind === "brace" ? "var(--accent)" : "url(#steel)"}
            strokeOpacity={m.kind === "brace" ? 0.55 : 1}
            strokeWidth={m.weight}
            strokeLinecap="square"
            strokeDasharray="1"
            strokeDashoffset="1"
            style={{ opacity: 0, transition: "opacity 180ms linear" }}
          />
        ))}

        {/* connection nodes */}
        <g ref={nodesRef} style={{ opacity: 0 }}>
          {NODES.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.6" fill="var(--accent)" />
          ))}
        </g>

        {/* dimensions */}
        <g ref={dimRef} style={{ opacity: 0 }} fontFamily="var(--font-plex), sans-serif">
          <line x1={40} y1={548} x2={470} y2={548} stroke="rgba(242,163,60,0.4)" strokeWidth="0.8" />
          <line x1={40} y1={543} x2={40} y2={553} stroke="rgba(242,163,60,0.7)" strokeWidth="0.8" />
          <line x1={470} y1={543} x2={470} y2={553} stroke="rgba(242,163,60,0.7)" strokeWidth="0.8" />
          <text x={255} y={564} fill="var(--accent)" fontSize="9" letterSpacing="2.4" textAnchor="middle">
            78&apos;-9&quot; SPAN · 4 BAYS
          </text>
          <text x={490} y={300} fill="rgba(241,244,245,0.45)" fontSize="8" letterSpacing="2">
            ISMB 500
          </text>
          <line x1={484} y1={296} x2={432} y2={278} stroke="rgba(241,244,245,0.25)" strokeWidth="0.7" />
          <text x={34} y={300} fill="rgba(241,244,245,0.45)" fontSize="8" letterSpacing="2">
            44&apos;-3&quot; EAVE
          </text>
        </g>
      </svg>
    );
  }
);
