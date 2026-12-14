/**
 * Bent Bar Monogram (Mark 01). One geometry feeds the brand sheet, the SVG
 * export and the PNG masters in public/brand/alternates/bent-bar, so the
 * drawing, the copy that leaves the page and the shipped file cannot drift.
 *
 * Units are mark units. On the 192 u plate 1 u reads as 1 mm, and the bar is
 * 12 u wide, so every radius below is expressed as a multiple of the bar.
 */
export const MARK_GEOMETRY = {
  bar: 12,
  bendRadius: 16,
  bowlPitch: 32,
  advance: 60,
  yTop: 12,
  yMid: 44,
  yBottom: 76,
  /** Stroke-inclusive bounds, padded past the hook tip. */
  box: { x: -12, y: -6, w: 192, h: 100 },
} as const;

export const MARK_COLOURS = {
  ember: "#B02F16",
  ink: "#171A1C",
  bone: "#F4F1EA",
  emberTint: "#E8B49A",
  paper: "#FFFFFF",
} as const;

const round = (n: number) => Number(n.toFixed(2));

/** A B run: hook entry, stem, two bowls, and the tail that carries into the next run. */
function barRun(x: number, exitTo: number, first: boolean): string {
  const { yTop, yMid, yBottom, bendRadius: r } = MARK_GEOMETRY;
  const entry = first
    ? `M ${round(x - 4)} 85 L ${round(x + 2)} 81 Q ${x + 6} 79 ${x + 6} 70`
    : `L ${x + 6} ${yBottom}`;
  return [
    entry,
    `L ${x + 6} ${yTop}`,
    `L ${x + 20} ${yTop}`,
    `A ${r} ${r} 0 0 1 ${x + 20} ${yMid}`,
    `L ${x + 6} ${yMid}`,
    `L ${x + 20} ${yMid}`,
    `A ${r} ${r} 0 0 1 ${x + 20} ${yBottom}`,
    `L ${x + 6} ${yBottom}`,
    `L ${round(exitTo)} ${yBottom}`,
  ].join(" ");
}

/** The S run: a reversed bowl, a forward bowl and the 135° hook that ends the mark. */
function spineRun(spine: number, entry: number): string {
  const { yTop, yMid, yBottom, bendRadius: r } = MARK_GEOMETRY;
  const lower = spine + 12;
  const upper = spine + 4;
  return [
    `M ${entry} ${yBottom}`,
    `L ${lower} ${yBottom}`,
    `A ${r} ${r} 0 0 0 ${lower} ${yMid}`,
    `L ${upper} ${yMid}`,
    `A ${r} ${r} 0 0 1 ${upper} ${yTop}`,
    `L ${upper + 20} ${yTop}`,
    `L ${upper + 28} ${yTop - 8}`,
  ].join(" ");
}

export const MARK_PATH = [
  barRun(0, MARK_GEOMETRY.advance - 4, true),
  barRun(MARK_GEOMETRY.advance, 2 * MARK_GEOMETRY.advance + 18, false),
  spineRun(2 * MARK_GEOMETRY.advance + 20, 2 * MARK_GEOMETRY.advance + 2),
].join(" ");

export type MarkVersion = {
  id: string;
  name: string;
  detail: string;
  ground: string;
  groundName: string;
  mark: string;
  wordmark: string;
  submark: string;
  /** Rendered lockup master, where one has been exported. */
  lockup?: string;
};

export const MARK_VERSIONS: MarkVersion[] = [
  {
    id: "ember-bone",
    name: "Ember on bone",
    detail: "Primary. Copper bar, ink lettering, bone ground.",
    ground: MARK_COLOURS.bone,
    groundName: "Bone",
    mark: MARK_COLOURS.ember,
    wordmark: MARK_COLOURS.ink,
    submark: MARK_COLOURS.ember,
    lockup: "/brand/alternates/bent-bar/bbs-logo-primary.png",
  },
  {
    id: "ink-bone",
    name: "Ink on bone",
    detail: "One ink for bar and lettering; the quietest version.",
    ground: MARK_COLOURS.bone,
    groundName: "Bone",
    mark: MARK_COLOURS.ink,
    wordmark: MARK_COLOURS.ink,
    submark: MARK_COLOURS.ink,
  },
  {
    id: "reversed",
    name: "Bone on ink",
    detail: "Dark grounds: hoardings, ink panels, shared images.",
    ground: MARK_COLOURS.ink,
    groundName: "Ink",
    mark: MARK_COLOURS.bone,
    wordmark: MARK_COLOURS.bone,
    submark: MARK_COLOURS.emberTint,
    lockup: "/brand/alternates/bent-bar/bbs-logo-reversed.png",
  },
  {
    id: "mono-ink",
    name: "Single colour · ink",
    detail: "One-colour print, stamps and drawings.",
    ground: MARK_COLOURS.paper,
    groundName: "Paper",
    mark: MARK_COLOURS.ink,
    wordmark: MARK_COLOURS.ink,
    submark: MARK_COLOURS.ink,
  },
  {
    id: "mono-bone",
    name: "Single colour · reversed",
    detail: "Knockout on dark stock, no second colour.",
    ground: MARK_COLOURS.ink,
    groundName: "Ink",
    mark: MARK_COLOURS.bone,
    wordmark: MARK_COLOURS.bone,
    submark: MARK_COLOURS.bone,
  },
];

export const MARK_SCALES = [
  { id: "print", label: "1/2 in", note: "title block", css: "12mm" },
  { id: "screen", label: "120 px", note: "screen", css: "120px" },
  { id: "board", label: "420 px", note: "site board", css: "420px" },
] as const;

export type MarkScaleId = (typeof MARK_SCALES)[number]["id"];

/** The mark alone as a standalone SVG file: geometry only, so no font can go missing. */
export function markSvg(version: MarkVersion): string {
  const { box, bar } = MARK_GEOMETRY;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" fill="none" role="img" aria-label="BBS Rebar mark">`,
    `  <path d="${MARK_PATH}" fill="none" stroke="${version.mark}" stroke-width="${bar}" stroke-linecap="butt" stroke-linejoin="round"/>`,
    `</svg>`,
    ``,
  ].join("\n");
}

/** Measured off the path: the three turns that give the mark its name. */
export const MARK_BENDS = [
  { n: 1, angle: "135°", where: "hook tail", note: "The end that hooks back into the bar run." },
  { n: 2, angle: "180°", where: "bowl turn", note: "Radius 16 u, 1.33 × the bar width." },
  { n: 3, angle: "90°", where: "stem corner", note: "The only square corner in the mark." },
] as const;
