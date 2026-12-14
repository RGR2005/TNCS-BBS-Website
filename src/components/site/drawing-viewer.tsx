"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { t, type Copy } from "@/lib/copy";

export type Sheet = {
  src: string;
  label: string;
  note: string;
  alt: string;
};

const ZOOMS = [2.4, 3.2, 4.2];

export function DrawingViewer({
  sheets,
  download,
  copy,
}: {
  sheets: Sheet[];
  download: string;
  copy?: Copy;
}) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(ZOOMS[1]);
  const [lens, setLens] = useState({ x: 50, y: 50, left: 0, top: 0, on: false });
  const frameRef = useRef<HTMLDivElement>(null);

  const sheet = sheets[index];

  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const lensW = 300;
    const lensH = Math.round((lensW * 9) / 16);
    const cx = event.clientX - rect.left;
    const cy = event.clientY - rect.top;

    let left = cx + 28;
    if (left + lensW > rect.width - 8) left = cx - lensW - 28;
    let top = cy - lensH - 28;
    if (top < 8) top = cy + 28;
    if (top + lensH > rect.height - 8) top = rect.height - lensH - 8;

    setLens({
      x: (cx / rect.width) * 100,
      y: (cy / rect.height) * 100,
      left: Math.max(8, left),
      top: Math.max(8, top),
      on: true,
    });
  };

  return (
    <div className="border border-line bg-surface/60">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {sheets.map((s, i) => (
            <button
              key={s.src}
              type="button"
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                i === index
                  ? "bg-accent text-[#12100b]"
                  : "border border-line text-muted hover:border-accent/60 hover:text-ink"
              }`}
            >
              <span data-field="drawings.sheet.tab">
                {t(copy, "drawings.sheet.tab", "Sheet")}
              </span>{" "}
              {i + 1}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.18em] text-faint">
            <span data-field="drawings.lens.label">{t(copy, "drawings.lens.label", "Lens")}</span>
          </span>
          {ZOOMS.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoom(z)}
              aria-pressed={z === zoom}
              className={`px-2 py-1 text-[11px] tabular-nums transition-colors ${
                z === zoom ? "text-accent" : "text-faint hover:text-ink"
              }`}
            >
              {z.toFixed(1)}×
            </button>
          ))}
        </div>
      </div>

      <div
        ref={frameRef}
        className="relative overflow-hidden bg-[#0a0c0e]"
        onPointerMove={onMove}
        onPointerLeave={() => setLens((l) => ({ ...l, on: false }))}
      >
        {/* the sheet */}
        <div className="relative w-full" style={{ aspectRatio: "3 / 2" }}>
          <Image
            src={sheet.src}
            alt={sheet.alt}
            fill
            sizes="(max-width: 768px) 100vw, 62vw"
            className="object-contain"
            draggable={false}
            priority={index === 0}
          />
        </div>

        {lens.on && (
          <>
            <span
              className="pointer-events-none absolute z-10 block h-8 w-8 -translate-x-1/2 -translate-y-1/2 border border-accent/70"
              style={{ left: `${lens.x}%`, top: `${lens.y}%` }}
              aria-hidden
            />
            <div
              className="pointer-events-none absolute z-20 overflow-hidden border border-accent/70 shadow-[0_18px_60px_rgba(0,0,0,0.55)]"
              style={{
                left: lens.left,
                top: lens.top,
                width: 300,
                height: Math.round((300 * 9) / 16),
                backgroundImage: `url(${sheet.src})`,
                backgroundSize: `${zoom * 100}% auto`,
                backgroundPosition: `${lens.x}% ${lens.y}%`,
                backgroundRepeat: "no-repeat",
                backgroundColor: "#0a0c0e",
              }}
              aria-hidden
            />
          </>
        )}

        <p className="pointer-events-none absolute bottom-3 left-4 bg-bg/90 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-ink-2">
          <span data-field="drawings.lens.hint">
            {t(copy, "drawings.lens.hint", "Hover the sheet to open the lens")}
          </span>
        </p>
      </div>

      <div className="grid gap-4 border-t border-line px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="min-w-0">
          <p className="text-sm text-ink">
            <span data-field={`drawings.sheet.${index}.label`}>
              {t(copy, `drawings.sheet.${index}.label`, sheet.label)}
            </span>
          </p>
          <p className="mt-1 text-[12px] leading-relaxed text-faint">
            <span data-field={`drawings.sheet.${index}.note`}>
              {t(copy, `drawings.sheet.${index}.note`, sheet.note)}
            </span>
          </p>
        </div>
        <a href={download} download className="btn btn-ghost w-fit">
          <span data-field="drawings.download">
            {t(copy, "drawings.download", "Download PDF")}
          </span>
        </a>
      </div>
    </div>
  );
}
