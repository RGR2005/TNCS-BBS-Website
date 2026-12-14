/* Geometry for the animated reinforcement detail on the home page. One scale
   drives every cut length: the sheet's own 10'-6" dimension line spans 346
   drawing units, so each value below is read back off the drawing instead of
   being typed in. The whole block is demonstration material, labelled as such
   on the sheet — none of it is issued for construction. */

export const VIEW_W = 440;
export const VIEW_H = 512;

/** Inches per drawing unit, taken from the 10'-6" note over its 346 u span. */
export const SCALE = 126 / 346;

export function fmtLen(units: number): string {
  const inches = Math.round(units * SCALE);
  return `${Math.floor(inches / 12)}'-${inches % 12}"`;
}

/** The sheet note is #3 @ 6 IN links, so the pitch is fixed, not drawn by eye. */
const PITCH_6 = 6 / SCALE;

function every(start: number, pitch: number, limit: number): number[] {
  const out: number[] = [];
  for (let v = start; v <= limit; v += pitch) out.push(Math.round(v * 10) / 10);
  return out;
}

export const FOOTING = { x: 80, y: 352, w: 280, h: 78 } as const;
export const COLUMN = { x: 176, y: 128, w: 88, h: 224 } as const;
export const BEAM = { x: 120, y: 84, w: 200, h: 44 } as const;

const COLUMN_BAR_XS = [188, 202, 238, 252];
const MAT_YS = [392, 404, 416];
const MAT_CROSS_XS = [130, 165, 200, 235, 270, 305];

/** Ties run at the 6 in pitch between the column faces: 13 of them. */
export const TIE_YS = every(142, PITCH_6, 348);

/** Stirrups at the same pitch, centred in the beam: 10 of them. */
const STIRRUP_START = 136 + (300 - 136 - 9 * PITCH_6) / 2;
export const STIRRUP_XS = every(STIRRUP_START, PITCH_6, 300);

export type BarPath = { d: string; w: number };

export type Family = {
  mark: string;
  name: string;
  dia: string;
  qty: string;
  spacing: string | null;
  member: "beam" | "column" | "footing";
  /** Every bar of the family except the one that lifts out. */
  others: BarPath[];
  /** The bar that is highlighted and extracted. */
  rep: BarPath;
  /** The complete bent shape shown while the bar is out (hooks and bends). */
  shape: BarPath;
  /** Cut length of that shape, in drawing units. */
  units: number;
  /** Point on the bar the leader arrow touches, assembled position. */
  anchor: [number, number];
  /** Where the mark text sits and the leader landing starts. */
  slot: [number, number];
  /** Translation applied to the bar while it is out of the member. */
  extract: [number, number];
  /** Landing length before the arrow bends in; default 16 u. */
  elbow?: number;
};

const V01_REP = COLUMN_BAR_XS[3];
const T01_REP = TIE_YS[4];
const S01_REP = STIRRUP_XS[1];

/* Closed tie: two 135° hooks and the full wrap, 204 u around. */
const tieShape = (y: number): string =>
  `M172 ${y + 17} L180 ${y + 9} H260 V${y - 9} H180 V${y + 9}`;

/* Closed stirrup: legs at x and x-12, hooks turned inward, 101 u around. */
const stirrupShape = (x: number): string =>
  `M${x + 6} 80 L${x} 86 V122 H${x - 12} V86 L${x - 18} 80`;

export const FAMILIES: Family[] = [
  {
    mark: "V01",
    name: "Vertical main bar",
    dia: "#6",
    qty: "4",
    spacing: null,
    member: "column",
    others: COLUMN_BAR_XS.slice(0, 3).map((x) => ({ d: `M${x} 100 V372`, w: 3.6 })),
    rep: { d: `M${V01_REP} 100 V372`, w: 3.6 },
    shape: { d: `M${V01_REP} 100 V372`, w: 3.6 },
    units: 272,
    anchor: [V01_REP + 2, 300],
    slot: [322, 300],
    extract: [118, -40],
  },
  {
    mark: "H01",
    name: "Horizontal main bar",
    dia: "#6",
    qty: "3",
    spacing: null,
    member: "beam",
    others: [
      { d: "M300 106 H136 v8", w: 3.4 },
      { d: "M136 116 H300 v-8", w: 3.4 },
    ],
    rep: { d: "M136 96 H300 v-8", w: 3.4 },
    shape: { d: "M136 96 H300 v-8", w: 3.4 },
    units: 172,
    anchor: [300, 88],
    slot: [350, 60],
    extract: [0, -46],
  },
  {
    mark: "T01",
    name: "Column tie",
    dia: "#3",
    qty: String(TIE_YS.length),
    spacing: "@ 6 IN",
    member: "column",
    others: TIE_YS.filter((_, i) => i !== 4).map((y) => ({
      d: `M180 ${y} H260 v4 M180 ${y} v4`,
      w: 1.8,
    })),
    rep: { d: `M180 ${T01_REP} H260 v4 M180 ${T01_REP} v4`, w: 1.8 },
    shape: { d: tieShape(T01_REP), w: 1.8 },
    units: 204,
    anchor: [178, T01_REP],
    slot: [18, 212],
    extract: [-124, -16],
  },
  {
    mark: "S01",
    name: "Beam stirrup",
    dia: "#3",
    qty: String(STIRRUP_XS.length),
    spacing: "@ 6 IN",
    member: "beam",
    others: STIRRUP_XS.filter((_, i) => i !== 1).map((x) => ({
      d: `M${x} 90 V122`,
      w: 1.8,
    })),
    rep: { d: `M${S01_REP} 90 V122`, w: 1.8 },
    shape: { d: stirrupShape(S01_REP), w: 1.8 },
    units: 101,
    anchor: [S01_REP, 90],
    slot: [14, 52],
    extract: [-44, -64],
  },
  {
    mark: "F01",
    name: "Footing bar",
    dia: "#6",
    qty: "3 + 6",
    spacing: null,
    member: "footing",
    others: [
      ...MAT_YS.map((y) => ({ d: `M92 ${y} H348`, w: 3.4 })),
      ...MAT_CROSS_XS.slice(1).map((x) => ({ d: `M${x} 388 V420`, w: 2.6 })),
    ],
    rep: { d: `M${MAT_CROSS_XS[0]} 388 V420`, w: 2.6 },
    shape: { d: `M${MAT_CROSS_XS[0]} 388 V420`, w: 2.6 },
    units: 32,
    anchor: [MAT_CROSS_XS[0], 404],
    slot: [14, 424],
    extract: [-64, 10],
  },
  {
    mark: "D01",
    name: "Dowel / starter",
    dia: "#6",
    qty: "4",
    spacing: null,
    member: "footing",
    others: COLUMN_BAR_XS.slice(1).map((x, i) => ({
      d: `M${x} 424 V356 h${i < 1 ? 10 : -10}`,
      w: 3.2,
    })),
    rep: { d: `M${COLUMN_BAR_XS[0]} 424 V356 h10`, w: 3.2 },
    shape: { d: `M${COLUMN_BAR_XS[0]} 424 V356 h10`, w: 3.2 },
    units: 78,
    anchor: [COLUMN_BAR_XS[0], 400],
    slot: [14, 348],
    extract: [-114, -30],
  },
  {
    mark: "E01",
    name: "Extra bar",
    dia: "#5",
    qty: "1",
    spacing: null,
    member: "beam",
    others: [],
    rep: { d: "M170 111 H266", w: 3 },
    shape: { d: "M170 111 H266", w: 3 },
    units: 96,
    anchor: [170, 111],
    slot: [14, 148],
    extract: [-100, 60],
  },
];
