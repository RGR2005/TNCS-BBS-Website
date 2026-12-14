"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Eyebrow } from "./ui";
import { t, type Copy } from "@/lib/copy";
import { EmberCanvas } from "./ember-canvas";
import { useReducedMotion } from "./motion";

type Kind = 0 | 1 | 2 | 3; // longitudinal bar | link | ground grid | concrete outline

type Seg = {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  kind: Kind;
  at: number;
  dur: number;
};

type V3 = [number, number, number];

/* The frame, drawn in metres. Every offset below is a real cover and bar
   dimension, so the model matches the bar marks printed beside it. */
const COL_CX = 1.8; // column centre to frame centre
const COL_HALF = 0.225; // 450 mm square column
const COVER = 0.04;
const LINK_T = 0.008; // 8 mm link
const BAR_R = 0.01; // 20 mm bar
const CAGE = COL_HALF - COVER - LINK_T - BAR_R; // corner bar centre line
const LINK_HALF = COL_HALF - COVER - LINK_T / 2; // link cage face
const SOFFIT = 3.2; // clear height under the beam
const BEAM_D = 0.6;
const BEAM_W = 0.4;
const BEAM_Z = BEAM_W / 2 - COVER - LINK_T - BAR_R;
const BEAM_TOP_Y = SOFFIT + BEAM_D - COVER - LINK_T - BAR_R;
const BEAM_BOT_Y = SOFFIT + COVER + LINK_T + BAR_R;
const FACE_X = COL_CX + COL_HALF;
const STARTER_BASE = -0.55;
const LINK_STEP = 0.15;
const CY = 1.7; // model centre, so the camera orbits the frame and not the floor

const LINK_LEVELS: number[] = [];
for (let y = 0.075; y <= SOFFIT - 0.05; y += LINK_STEP) LINK_LEVELS.push(y);

const BEAM_STIRRUPS = Math.floor((2 * FACE_X - 0.14) / 0.2) + 1;

const COUNTS = {
  members: 3,
  bars: 8 + 4, // eight column bars, four beam bars
  links: LINK_LEVELS.length * 2 + BEAM_STIRRUPS,
};

function span(segs: Seg[], a: V3, b: V3, kind: Kind, at: number, dur: number, parts = 1) {
  for (let i = 0; i < parts; i++) {
    const t0 = i / parts;
    const t1 = (i + 1) / parts;
    segs.push({
      ax: a[0] + (b[0] - a[0]) * t0,
      ay: a[1] + (b[1] - a[1]) * t0,
      az: a[2] + (b[2] - a[2]) * t0,
      bx: a[0] + (b[0] - a[0]) * t1,
      by: a[1] + (b[1] - a[1]) * t1,
      bz: a[2] + (b[2] - a[2]) * t1,
      kind,
      at,
      dur: dur / parts,
    });
  }
}

function rectXZ(segs: Seg[], cx: number, y: number, half: number, kind: Kind, at: number, dur: number) {
  const corners: V3[] = [
    [cx - half, y, -half],
    [cx + half, y, -half],
    [cx + half, y, half],
    [cx - half, y, half],
  ];
  for (let q = 0; q < 4; q++) span(segs, corners[q], corners[(q + 1) % 4], kind, at, dur);
}

function rectYZ(segs: Seg[], x: number, bot: number, top: number, half: number, kind: Kind, at: number, dur: number) {
  const corners: V3[] = [
    [x, bot, -half],
    [x, top, -half],
    [x, top, half],
    [x, bot, half],
  ];
  for (let q = 0; q < 4; q++) span(segs, corners[q], corners[(q + 1) % 4], kind, at, dur);
}

function buildFrame(): Seg[] {
  const segs: Seg[] = [];

  const G = 3.1;
  for (let v = -G; v <= G + 0.001; v += 0.36) {
    span(segs, [v, 0, -G], [v, 0, G], 2, 0, 1);
    span(segs, [-G, 0, v], [G, 0, v], 2, 0, 1);
  }

  for (const sx of [-1, 1]) {
    const cx = sx * COL_CX;

    // Corner bars, with the starter cast below the slab and turned out at its foot.
    for (const dx of [-CAGE, CAGE]) {
      for (const dz of [-CAGE, CAGE]) {
        span(segs, [cx + dx, STARTER_BASE, dz], [cx + dx, SOFFIT, dz], 0, 0.03, 0.3, 26);
        span(segs, [cx + dx, STARTER_BASE, dz], [cx + dx + sx * 0.3, STARTER_BASE, dz], 0, 0.012, 0.02);
      }
    }

    // Links at 150 c/c, closed and tailed 135° into the core.
    LINK_LEVELS.forEach((y, i) => {
      const at = 0.33 + i * 0.011;
      rectXZ(segs, cx, y, LINK_HALF, 1, at, 0.02);
      span(segs, [cx + LINK_HALF, y, LINK_HALF], [cx + LINK_HALF - 0.06, y, LINK_HALF - 0.06], 1, at, 0.02);
      span(segs, [cx + LINK_HALF, y, -LINK_HALF], [cx + LINK_HALF - 0.06, y, -LINK_HALF + 0.06], 1, at, 0.02);
    });

    // Concrete outline, so the cage reads as steel inside a member.
    for (const dx of [-COL_HALF, COL_HALF]) {
      for (const dz of [-COL_HALF, COL_HALF]) {
        span(segs, [cx + dx, 0, dz], [cx + dx, SOFFIT, dz], 3, 0.05, 0.25, 6);
      }
    }
    rectXZ(segs, cx, 0, COL_HALF, 3, 0.04, 0.2);
    rectXZ(segs, cx, SOFFIT, COL_HALF, 3, 0.05, 0.2);
  }

  // Beam: top and bottom bars, anchored down into each column.
  for (const y of [BEAM_TOP_Y, BEAM_BOT_Y]) {
    for (const dz of [-BEAM_Z, BEAM_Z]) {
      span(segs, [-FACE_X, y, dz], [FACE_X, y, dz], 0, 0.6, 0.12, 22);
      const tail = y > SOFFIT ? y - 0.62 : y + 0.34;
      for (const ex of [-FACE_X, FACE_X]) {
        span(segs, [ex, y, dz], [ex, tail, dz], 0, 0.72, 0.03);
      }
    }
  }

  // Beam links, closed stirrups with a hooked tail.
  const stHalf = BEAM_W / 2 - COVER - LINK_T / 2;
  const stTop = BEAM_TOP_Y + 0.014;
  const stBot = BEAM_BOT_Y - 0.014;
  let bi = 0;
  for (let x = -FACE_X + 0.07; x <= FACE_X - 0.07 + 0.001; x += 0.2, bi++) {
    const at = 0.73 + bi * 0.007;
    rectYZ(segs, x, stBot, stTop, stHalf, 1, at, 0.02);
    span(segs, [x, stTop, stHalf], [x, stTop - 0.07, stHalf - 0.055], 1, at, 0.02);
  }

  // Beam outline.
  for (const dz of [-BEAM_W / 2, BEAM_W / 2]) {
    span(segs, [-FACE_X, SOFFIT, dz], [FACE_X, SOFFIT, dz], 3, 0.58, 0.12, 8);
    span(segs, [-FACE_X, SOFFIT + BEAM_D, dz], [FACE_X, SOFFIT + BEAM_D, dz], 3, 0.58, 0.12, 8);
  }
  for (const ex of [-FACE_X, FACE_X]) {
    rectYZ(segs, ex, SOFFIT, SOFFIT + BEAM_D, BEAM_W / 2, 3, 0.6, 0.1);
  }

  for (const s of segs) {
    s.ay -= CY;
    s.by -= CY;
  }
  return segs;
}

const SEGMENTS = buildFrame();
const ORDER = SEGMENTS.map((_, i) => i);

let radius = 0;
for (const s of SEGMENTS) {
  if (s.kind === 2) continue;
  radius = Math.max(radius, Math.hypot(s.ax, s.ay, s.az), Math.hypot(s.bx, s.by, s.bz));
}

const STAGE_NAMES = ["Starters set", "Columns raised", "Links tied", "Beam tied in"];
const STAGE_AT = [0.12, 0.45, 0.6];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function SectionGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 92 80" className={className}>
      <rect x="12" y="2" width="56" height="56" fill="rgba(8,10,12,0.5)" stroke="rgba(216,168,95,0.45)" strokeWidth="1" />
      <rect x="19" y="9" width="42" height="42" fill="none" stroke="rgba(226,192,140,0.55)" strokeWidth="0.9" />
      {[
        [16, 6],
        [64, 6],
        [64, 54],
        [16, 54],
      ].map(([bx, by]) => (
        <circle key={`${bx}-${by}`} cx={bx} cy={by} r="2.8" fill="var(--accent)" />
      ))}
      <line x1="12" y1="70" x2="68" y2="70" stroke="rgba(216,168,95,0.42)" strokeWidth="0.8" />
      <line x1="12" y1="66" x2="12" y2="74" stroke="rgba(216,168,95,0.42)" strokeWidth="0.8" />
      <line x1="68" y1="66" x2="68" y2="74" stroke="rgba(216,168,95,0.42)" strokeWidth="0.8" />
      <text x="40" y="66" fontSize="6.5" textAnchor="middle" fill="rgba(231,205,158,0.9)">
        18 IN
      </text>
    </svg>
  );
}

export function SculptureSection({ copy }: { copy?: Copy }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runwayRef = useRef<HTMLElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const stageRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let inView = true;
    let progress = 0;
    let smooth = 0;
    let lastStage = -1;

    const px = new Float32Array(SEGMENTS.length * 4);
    const pd = new Float32Array(SEGMENTS.length);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(performance.now());
    };

    const readProgress = () => {
      const vh = window.innerHeight;
      const runway = runwayRef.current;
      const pinned = runway && window.matchMedia("(min-width: 1024px)").matches;
      if (pinned) {
        const rect = runway.getBoundingClientRect();
        const spanPx = Math.max(1, rect.height - vh);
        return Math.min(1, Math.max(0, -rect.top / spanPx));
      }
      const rect = canvas.getBoundingClientRect();
      const spanPx = vh * 0.55 + rect.height * 0.5;
      return Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / spanPx));
    };

    const render = (now: number) => {
      const t = now / 1000;
      if (reduced) {
        smooth = 1;
      } else {
        progress = readProgress();
        smooth += (progress - smooth) * 0.08;
      }

      const p = reduced ? 1 : smooth;

      /* Camera: a slow push-in while the frame turns from three-quarter to near
         front, with a breath of sway so the steel never looks frozen. */
      const sway = reduced ? 0 : Math.sin(t * 0.14) * 0.035;
      const yaw = -0.62 + p * 0.74 + sway;
      const pitch = -0.16 + p * 0.12 + (reduced ? 0 : Math.sin(t * 0.09) * 0.018);
      const dolly = 0.9 + p * 0.14;

      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const D = 6.2;
      const F = 1.2;
      const fit = Math.min(h * 0.455, w * 0.455);
      const scale = (fit * D * dolly) / (F * radius);
      const ox = w / 2;
      const oy = h / 2;

      ctx.clearRect(0, 0, w, h);

      const project = (x: number, y: number, z: number) => {
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const d = z2 + D;
        const s = F / Math.max(0.4, d);
        return { x: ox + x1 * s * scale, y: oy - y2 * s * scale, d };
      };
      const P = (x: number, y: number, z: number) => project(x, y - CY, z);

      for (let i = 0; i < SEGMENTS.length; i++) {
        const s = SEGMENTS[i];
        const a = project(s.ax, s.ay, s.az);
        const b = project(s.bx, s.by, s.bz);
        px[i * 4] = a.x;
        px[i * 4 + 1] = a.y;
        px[i * 4 + 2] = b.x;
        px[i * 4 + 3] = b.y;
        pd[i] = (a.d + b.d) / 2;
      }

      ORDER.sort((a, b) => pd[b] - pd[a]);

      const floor = ctx.createRadialGradient(ox, oy + h * 0.22, 0, ox, oy + h * 0.22, Math.max(w, h) * 0.52);
      floor.addColorStop(0, "rgba(216,168,95,0.13)");
      floor.addColorStop(0.55, "rgba(216,168,95,0.03)");
      floor.addColorStop(1, "rgba(216,168,95,0)");
      ctx.fillStyle = floor;
      ctx.fillRect(0, 0, w, h);

      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Light from the upper left, so round bars shade instead of reading as flat wires.
      const Lx = -0.55;
      const Ly = -0.835;

      for (const idx of ORDER) {
        const s = SEGMENTS[idx];
        const depth = pd[idx];
        const near = clamp01((D + 1.4 - depth) / 2.4);
        const reveal = s.kind === 2 ? 1 : clamp01((p - s.at) / Math.max(0.001, s.dur));
        if (reveal <= 0.01) continue;

        const x1 = px[idx * 4];
        const y1 = px[idx * 4 + 1];
        const x2 = px[idx * 4 + 2];
        const y2 = px[idx * 4 + 3];

        if (s.kind === 2) {
          ctx.strokeStyle = `rgba(110,146,179,${0.05 + near * 0.09})`;
          ctx.lineWidth = 1;
        } else if (s.kind === 3) {
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = `rgba(110,146,179,${(0.08 + near * 0.1) * reveal})`;
          ctx.lineWidth = 0.9;
        } else {
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.hypot(dx, dy) || 1;
          const lit = 0.45 + 0.55 * Math.max(0, (-dy / len) * Ly + (dx / len) * Lx);
          const r = Math.round(214 + 41 * lit);
          const g = Math.round(180 + 58 * lit);
          const bch = Math.round(128 + 74 * lit);
          if (s.kind === 1) {
            ctx.strokeStyle = `rgba(${r},${g},${bch},${(0.2 + near * 0.62) * reveal})`;
            ctx.lineWidth = 0.6 + near * 1.4;
          } else {
            if (near > 0.5) {
              ctx.strokeStyle = `rgba(216,168,95,${0.08 * near * reveal})`;
              ctx.lineWidth = (1 + near * 2) * 4.5;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.stroke();
            }
            ctx.strokeStyle = `rgba(${r},${g},${bch},${(0.34 + near * 0.66) * reveal})`;
            ctx.lineWidth = 1 + near * 2.1;
          }
        }

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        if (s.kind === 3) ctx.setLineDash([]);
      }

      /* The tie front: a hot ring on the links being placed, then a bright frame
         walking the beam while its stirrups go in. */
      if (!reduced) {
        if (p > 0.31 && p < 0.59) {
          const idx = Math.max(0, Math.min(LINK_LEVELS.length - 1, Math.round((p - 0.33) / 0.011)));
          const y = LINK_LEVELS[idx];
          const fade = Math.min(smoothstep(0.31, 0.35, p), 1 - smoothstep(0.55, 0.59, p));
          const R = LINK_HALF + 0.03;
          for (const cx of [-COL_CX, COL_CX]) {
            const ring: { x: number; y: number }[] = [];
            for (let i = 0; i <= 56; i++) {
              const a = (i / 56) * Math.PI * 2;
              ring.push(P(cx + Math.cos(a) * R, y, Math.sin(a) * R));
            }
            ctx.strokeStyle = `rgba(255,214,150,${0.16 * fade})`;
            ctx.lineWidth = 7;
            ctx.beginPath();
            ring.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
            ctx.stroke();

            ctx.strokeStyle = `rgba(255,236,196,${0.85 * fade})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ring.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
            ctx.stroke();
          }
        }

        if (p > 0.6 && p < 0.77) {
          const bx = -FACE_X + 2 * FACE_X * clamp01((p - 0.6) / 0.15);
          const half = BEAM_W / 2 - COVER - LINK_T / 2;
          const fade = Math.min(smoothstep(0.6, 0.63, p), 1 - smoothstep(0.74, 0.77, p));
          const frame: [number, number][] = [
            [BEAM_BOT_Y, -half],
            [BEAM_TOP_Y, -half],
            [BEAM_TOP_Y, half],
            [BEAM_BOT_Y, half],
          ];
          ctx.strokeStyle = `rgba(255,226,176,${0.55 * fade})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let q = 0; q <= 4; q++) {
            const pt = P(bx, frame[q % 4][0], frame[q % 4][1]);
            if (q === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
        }
      }

      /* Annotations: drawn in the same projection, so the dimensions sit on the
         steel and turn with the camera like a 3D drawing. */
      const ann = smoothstep(0.72, 0.93, p);
      if (ann > 0.01) {
        ctx.setLineDash([]);
        ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textBaseline = "middle";

        const dim = (a: V3, b: V3, label: string, vertical: boolean) => {
          const pa = P(a[0], a[1], a[2]);
          const pb = P(b[0], b[1], b[2]);
          ctx.strokeStyle = `rgba(216,168,95,${0.5 * ann})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();

          const tick = 5;
          for (const pt of [pa, pb]) {
            ctx.beginPath();
            ctx.moveTo(pt.x - tick, pt.y + tick);
            ctx.lineTo(pt.x + tick, pt.y - tick);
            ctx.stroke();
          }

          const mx = (pa.x + pb.x) / 2;
          const my = (pa.y + pb.y) / 2;
          ctx.save();
          ctx.translate(mx, my);
          if (vertical) ctx.rotate(-Math.PI / 2);
          ctx.fillStyle = `rgba(231,205,158,${0.92 * ann})`;
          ctx.textAlign = "center";
          ctx.fillText(label, 0, vertical ? -9 : -9);
          ctx.restore();
        };

        dim([-(FACE_X + 0.34), 0, 0], [-(FACE_X + 0.34), SOFFIT, 0], "10'-6\"", true);
        dim([-COL_CX, SOFFIT + BEAM_D + 0.34, 0], [COL_CX, SOFFIT + BEAM_D + 0.34, 0], "11'-10\"", false);

        const chip = (anchor: V3, text: string, dx: number, dy: number) => {
          const a = P(anchor[0], anchor[1], anchor[2]);
          const bw = ctx.measureText(text).width + 15;
          const bh = 15;
          const x = Math.max(6, Math.min(w - bw - 6, a.x + dx));
          const y = a.y + dy;
          const attachX = a.x < x ? x : x + bw;

          ctx.strokeStyle = `rgba(216,168,95,${0.32 * ann})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(attachX, y);
          ctx.stroke();

          ctx.fillStyle = `rgba(216,168,95,${0.75 * ann})`;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 1.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.beginPath();
          if (typeof ctx.roundRect === "function") ctx.roundRect(x, y - bh / 2, bw, bh, 2);
          else ctx.rect(x, y - bh / 2, bw, bh);
          ctx.fillStyle = `rgba(7,9,11,${0.88 * ann})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(216,168,95,${0.26 * ann})`;
          ctx.stroke();

          ctx.fillStyle = `rgba(245,241,230,${0.92 * ann})`;
          ctx.textAlign = "left";
          ctx.fillText(text, x + 7, y + 0.5);
        };

        if (w >= 430) {
          chip([-COL_CX - CAGE, 0.78, CAGE], "C-12 · 4-#6", -92, 20);
          chip([-COL_CX - LINK_HALF, 2.24, -LINK_HALF], "#3 @ 6 C/C", -88, -12);
        }
        chip([0, BEAM_BOT_Y, 0], "B-03 · 2-#6 T&B", w < 430 ? -26 : -96, w < 430 ? 52 : 42);
      }

      const pct = Math.round(p * 100);
      if (pctRef.current) pctRef.current.textContent = String(pct).padStart(2, "0");
      if (meterRef.current) meterRef.current.style.transform = `scaleX(${p.toFixed(3)})`;

      const stage = p < STAGE_AT[0] ? 0 : p < STAGE_AT[1] ? 1 : p < STAGE_AT[2] ? 2 : 3;
      if (stage !== lastStage) {
        lastStage = stage;
        if (stageRef.current) stageRef.current.textContent = STAGE_NAMES[stage];
      }
    };

    const loop = (now: number) => {
      render(now);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reduced || raf || !inView || document.hidden) return;
      raf = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    render(performance.now());

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) start();
        else stop();
      },
      { rootMargin: "150px" }
    );
    io.observe(canvas);

    if (!reduced) {
      document.addEventListener("visibilitychange", onVisibility);
      start();
    }

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduced]);

  return (
    <section
      ref={runwayRef}
      className="relative border-y border-line bg-bg-deep lg:h-[190vh]"
      aria-labelledby="render-title"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 55% at 68% 46%, rgba(216,168,95,0.12), transparent 70%), radial-gradient(50% 60% at 10% 30%, rgba(17,54,77,0.44), transparent 72%)",
          }}
        />
      </div>

      <div className="shell relative grid items-center gap-10 py-16 md:py-20 lg:sticky lg:top-0 lg:h-screen lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:py-0">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <EmberCanvas className="h-full w-full opacity-60" max={70} density={0.00005} />
        </div>

        <div className="max-w-xl min-w-0">
          <Eyebrow>
            <span data-field="render.eyebrow">
              {t(copy, "render.eyebrow", "Detail — frame line 2, opened in 3D")}
            </span>
          </Eyebrow>
          <h2 id="render-title" className="t-h2 mt-5 max-w-[16ch] text-ink">
            <span data-field="render.title">
              {t(copy, "render.title", "Every bar in place before one is cut")}
            </span>
            <span className="text-accent" data-edit-skip="1" aria-hidden>
              .
            </span>
          </h2>
          <p className="mt-5 max-w-[46ch] text-sm leading-relaxed text-muted md:text-[15px]">
            <span data-field="render.body">
              {t(
                copy,
                "render.body",
                "This is the model your schedule is measured against: two 18 in columns with four #6 corner bars, #3 links at 6 in centres, tied into a 16 × 24 in beam at 10 ft 6 in. Starters, link tails and bar anchors are drawn where they sit in the cage. Scroll to raise it in the order the shop raises it."
              )}
            </span>
          </p>

          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-6">
            {[
              ["render.membersLabel", "Members", String(COUNTS.members)],
              ["render.barsLabel", "Bars", String(COUNTS.bars)],
              ["render.linksLabel", "Links", String(COUNTS.links)],
            ].map(([key, label, value]) => (
              <div key={key}>
                <dt className="t-label text-faint">
                  <span data-field={key}>{t(copy, key, label)}</span>
                </dt>
                <dd className="tnum mt-2 font-display text-xl leading-none text-ink">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/projects#sample" className="btn btn-primary">
              <span data-field="render.ctaPrimary">
                {t(copy, "render.ctaPrimary", "See a marked-up sheet")}
              </span>
              <ArrowRight size={15} />
            </Link>
            <Link href="/services/bar-bending-schedules" className="btn btn-ghost">
              <span data-field="render.ctaSecondary">
                {t(copy, "render.ctaSecondary", "How a schedule is built")}
              </span>
            </Link>
          </div>
        </div>

        <div className="relative min-w-0">
          <div className="relative overflow-hidden border border-line bg-[linear-gradient(180deg,rgba(7,9,11,0.86),rgba(12,15,18,0.98))]">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <p className="t-label shrink-0 text-accent">
                <span data-field="render.frameLabel">
                  {t(copy, "render.frameLabel", "FR-02 · portal frame")}
                </span>
              </p>
              <p className="t-label hidden text-faint sm:block">
                <span data-field="render.frameSize">
                  {t(copy, "render.frameSize", "18 in sq · 16 × 24 in beam")}
                </span>
              </p>
            </div>

            <div className="relative">
              <canvas
                ref={canvasRef}
                className="block h-[360px] w-full sm:h-[440px] lg:h-[520px]"
                role="img"
                aria-label="Three-dimensional portal-frame reinforcement cage: two 18 in columns with four #6 corner bars and #3 links at 6 in centres, each link closed with a 135 degree tail, on starter bars below the slab, tied into a 16 by 24 in beam whose bars are anchored down into the columns. Concrete outlines are shown dashed and the frame is dimensioned as it is raised."
              />

              <div className="pointer-events-none absolute bottom-3 right-3 hidden sm:block" aria-hidden>
                <div className="border border-line bg-[rgba(7,9,11,0.92)] px-2.5 py-2">
                  <p className="text-[8px] uppercase tracking-[0.2em] text-faint">
                    <span data-field="render.sectionLabel">{t(copy, "render.sectionLabel", "Section C-12")}</span>
                  </p>
                  <SectionGlyph className="mt-1.5 block w-[92px]" />
                  <p className="mt-1.5 text-[8px] uppercase tracking-[0.14em] text-faint">
                    <span data-field="render.sectionBars">{t(copy, "render.sectionBars", "4-#6 · #3 @ 6")}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 border-t border-line px-4 py-2.5 sm:hidden">
              <SectionGlyph className="block w-[52px] shrink-0" />
              <div className="min-w-0">
                <p className="text-[8px] uppercase tracking-[0.2em] text-faint">
                  <span data-field="render.mobileSectionLabel">
                    {t(copy, "render.mobileSectionLabel", "Section C-12")}
                  </span>
                </p>
                <p className="mt-1 text-[11px] leading-snug text-ink-2">
                  <span data-field="render.mobileSectionBars">
                    {t(copy, "render.mobileSectionBars", "18 in sq · 1-1/2 in cover · 4-#6 corner")}
                  </span>
                </p>
                <p className="text-[11px] leading-snug text-faint">
                  <span data-field="render.mobileSectionLinks">
                    {t(copy, "render.mobileSectionLinks", "#3 links at 6 in c/c, tailed 135°")}
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-line px-4 py-3">
              <div className="min-w-0">
                <div className="relative h-px w-full bg-line-strong">
                  <div ref={meterRef} className="absolute inset-0 origin-left bg-accent" style={{ transform: "scaleX(0)" }} aria-hidden />
                  {STAGE_AT.map((at) => (
                    <span
                      key={at}
                      className="absolute top-1/2 h-1.5 w-px -translate-y-1/2 bg-line-strong"
                      style={{ left: `${at * 100}%` }}
                      aria-hidden
                    />
                  ))}
                </div>
                <p className="mt-2 truncate text-[11px] uppercase tracking-[0.18em] text-faint">
                  <span ref={stageRef}>Starters set</span>
                  <span className="ml-2 hidden text-[10px] normal-case tracking-normal text-faint/70 sm:inline">
                    bar · link · ghost concrete
                  </span>
                </p>
              </div>
              <p className="tnum text-right font-display text-xl leading-none text-ink">
                <span ref={pctRef}>00</span>
                <span className="text-xs text-muted">%</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
