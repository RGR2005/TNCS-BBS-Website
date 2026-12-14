import { MARK_BENDS, MARK_COLOURS, MARK_GEOMETRY, MARK_PATH, type MarkVersion } from "@/lib/bent-bar";

/** The mark alone, drawn from the shared path so every instance stays identical. */
export function BentBarMark({
  color,
  title,
  className = "",
}: {
  color: string;
  title?: string;
  className?: string;
}) {
  const { box, bar } = MARK_GEOMETRY;
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      className={className}
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path d={MARK_PATH} stroke={color} strokeWidth={bar} strokeLinecap="butt" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Stacked lockup: mark, then the wordmark beneath it. The gap is exactly one
 * bar width, and every size is derived from the mark width, so the lockup holds
 * its proportions from a 12 mm title block to a 420 px site board.
 */
export function BentBarLockup({
  version,
  width = "100%",
  title,
  className = "",
}: {
  version: MarkVersion;
  width?: number | string;
  title?: string;
  className?: string;
}) {
  const w = typeof width === "number" ? `${width}px` : width;
  return (
    <div className={className} style={{ width: w, ["--mark-w" as string]: w }}>
      <BentBarMark color={version.mark} title={title} className="block h-auto w-full" />
      <div style={{ marginTop: "calc(var(--mark-w) / 16)" }} className="text-center">
        <span
          className="font-display block uppercase"
          style={{
            lineHeight: 0.92,
            fontSize: "calc(var(--mark-w) * 0.385)",
            letterSpacing: "0.015em",
            color: version.wordmark,
          }}
        >
          BBS
        </span>
        <span
          className="block font-sans font-semibold"
          style={{
            marginTop: "calc(var(--mark-w) * 0.055)",
            marginRight: "calc(var(--mark-w) * -0.05)",
            fontSize: "calc(var(--mark-w) * 0.12)",
            lineHeight: 1,
            letterSpacing: "calc(var(--mark-w) * 0.05)",
            color: version.submark,
          }}
        >
          REBAR
        </span>
      </div>
    </div>
  );
}

const TITLE_BLOCK: [string, string][] = [
  ["Mark", "01 · Bent bar"],
  ["Revision", "A"],
  ["Grid", "192 × 100 u"],
  ["Sheet", "1 / 1"],
];

/**
 * The construction plate: mark at full size over its bounding box, the two
 * overall dimensions and the three bend callouts. Drawn as one SVG so the
 * overlay and the geometry share a coordinate system.
 */
export function MarkPlate() {
  const { box, bar } = MARK_GEOMETRY;
  const x2 = box.x + box.w;
  const y2 = box.y + box.h;
  return (
    <figure className="sheet-card overflow-hidden">
      <div className="sheet-grid relative px-3 pt-4 sm:px-5">
        <svg
          viewBox="-44 -36 276 168"
          className="h-auto w-full font-sans"
          role="img"
          aria-label="Mark 01 drawn on its construction box with 192 by 100 unit dimensions and three bend callouts"
        >
          <rect
            x={box.x}
            y={box.y}
            width={box.w}
            height={box.h}
            fill="none"
            stroke="rgba(23,26,28,0.24)"
            strokeDasharray="4 5"
          />
          <path d={MARK_PATH} stroke={MARK_COLOURS.ember} strokeWidth={bar} strokeLinecap="butt" strokeLinejoin="round" fill="none" />

          {/* Overall width */}
          <path d={`M ${box.x} 100 V 108 M ${x2} 100 V 108 M ${box.x} 104 H ${x2}`} stroke="rgba(23,26,28,0.5)" strokeWidth="1" />
          <text x={(box.x + x2) / 2} y={98} textAnchor="middle" fontSize="11" letterSpacing="1.4" fill={MARK_COLOURS.ink}>
            192 u
          </text>

          {/* Overall height */}
          <path d={`M 188 ${box.y} H 196 M 188 ${y2} H 196 M 192 ${box.y} V ${y2}`} stroke="rgba(23,26,28,0.5)" strokeWidth="1" />
          <text
            x={205}
            y={(box.y + y2) / 2}
            transform={`rotate(90 205 ${(box.y + y2) / 2})`}
            textAnchor="middle"
            fontSize="11"
            letterSpacing="1.4"
            fill={MARK_COLOURS.ink}
          >
            100 u
          </text>

          {/* Bend callouts */}
          <g stroke="rgba(23,26,28,0.45)" strokeWidth="1">
            <path d="M 176 -13 L 172 2" />
            <path d="M -19 76 L -2 76" />
          </g>
          {[
            { n: 1, cx: 176, cy: -23 },
            { n: 2, cx: 26, cy: 28 },
            { n: 3, cx: -29, cy: 76 },
          ].map((c) => (
            <g key={c.n}>
              <circle cx={c.cx} cy={c.cy} r="8.5" fill={MARK_COLOURS.ink} />
              <text
                x={c.cx}
                y={c.cy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11"
                fontWeight="600"
                fill={MARK_COLOURS.bone}
              >
                {c.n}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="grid grid-cols-2 border-t border-[var(--sheet-line)] sm:grid-cols-4">
        {TITLE_BLOCK.map(([label, value]) => (
          <div key={label} className="border-[var(--sheet-line)] px-3 py-2.5 sm:border-r sm:last:border-r-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--sheet-muted)]">{label}</p>
            <p className="mt-1 text-[12px] text-[var(--sheet-ink)]">{value}</p>
          </div>
        ))}
      </figcaption>
      <div className="border-t border-[var(--sheet-line)] px-3 py-3 sm:px-4">
        <ol className="grid gap-2 sm:grid-cols-3">
          {MARK_BENDS.map((bend) => (
            <li key={bend.n} className="flex items-baseline gap-2 text-[12px] leading-snug text-[var(--sheet-muted)]">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--sheet-ink)] text-[10px] font-semibold text-[var(--sheet-bg)]">
                {bend.n}
              </span>
              <span>
                <span className="font-semibold text-[var(--sheet-ink)]">{bend.angle}</span> {bend.where}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
