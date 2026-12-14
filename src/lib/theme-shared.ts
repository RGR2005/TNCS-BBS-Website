/**
 * Site colour system. The admin picks six colours; every other token the site
 * uses (surfaces, muted text, borders, gradients, glows, button ink) is derived
 * from them here, so one save keeps the whole site coherent instead of letting
 * half the tokens drift.
 *
 * Safe to import from client components: no node built-ins, no database.
 */

export type ThemeColors = {
  /** Dark band accent, drives links, rules, buttons and the glow. */
  accent: string;
  /** Dark band page base. */
  base: string;
  /** Dark band text. */
  text: string;
  /** Light band (bone plates, quote form) paper. */
  paper: string;
  /** Light band text. */
  paperText: string;
  /** Light band accent — usually deeper than the dark one. */
  paperAccent: string;
};

export const THEME_DEFAULTS: ThemeColors = {
  accent: "#d99b62",
  base: "#0a0a0b",
  text: "#f6f2ea",
  paper: "#f2eee6",
  paperText: "#141312",
  paperAccent: "#8a4a17",
};

export type ThemeField = {
  key: keyof ThemeColors;
  label: string;
  group: "dark" | "light";
  hint: string;
  /** The places this colour is visible, in the order a visitor meets them. */
  shows: string;
};

export const THEME_FIELDS: ThemeField[] = [
  {
    key: "base",
    label: "Page background",
    group: "dark",
    hint: "The dark canvas behind every section of the public site.",
    shows: "Header, home bands, service pages",
  },
  {
    key: "text",
    label: "Body text",
    group: "dark",
    hint: "Headlines and copy on the dark canvas.",
    shows: "Headlines, copy, nav labels",
  },
  {
    key: "accent",
    label: "Accent",
    group: "dark",
    hint: "Links, rules, buttons and the copper glow. The one loud colour.",
    shows: "Buttons, links, rules, the glow",
  },
  {
    key: "paper",
    label: "Paper background",
    group: "light",
    hint: "The light plates: quote form, drawing folder, footer.",
    shows: "Quote form, drawings, footer",
  },
  {
    key: "paperText",
    label: "Text on paper",
    group: "light",
    hint: "Copy printed on the light plates.",
    shows: "Copy inside the paper plates",
  },
  {
    key: "paperAccent",
    label: "Accent on paper",
    group: "light",
    hint: "Links and rules on the light plates. Deeper than the dark accent.",
    shows: "Links and rules on paper",
  },
];

export type ThemePreset = { id: string; name: string; note: string; colors: ThemeColors };

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "copper",
    name: "Copper",
    note: "The shipped palette: ember on ink, bone paper.",
    colors: THEME_DEFAULTS,
  },
  {
    id: "slate",
    name: "Slate",
    note: "Cool steel blue, draftsman's grey paper.",
    colors: {
      accent: "#7fa8c9",
      base: "#0b0e12",
      text: "#eef2f6",
      paper: "#eef2f5",
      paperText: "#101519",
      paperAccent: "#1f4f74",
    },
  },
  {
    id: "olive",
    name: "Olive",
    note: "Sand and olive: warm, print-like, less industrial.",
    colors: {
      accent: "#c9b26d",
      base: "#12120f",
      text: "#f3efe2",
      paper: "#f0ebdd",
      paperText: "#191713",
      paperAccent: "#5f5a24",
    },
  },
  {
    id: "ember",
    name: "Ember",
    note: "A hotter red-orange on near-black.",
    colors: {
      accent: "#e0633c",
      base: "#0d0a09",
      text: "#f7ece7",
      paper: "#f4ece7",
      paperText: "#1a1210",
      paperAccent: "#9c2f14",
    },
  },
];

const HEX = /^#?([0-9a-f]{6})$/i;

export function normalizeHex(value: string): string | null {
  const match = HEX.exec(value.trim());
  if (!match) return null;
  return `#${match[1].toLowerCase()}`;
}

export type Rgb = { r: number; g: number; b: number };

export function hexToRgb(hex: string): Rgb {
  const clean = normalizeHex(hex) ?? "#000000";
  return {
    r: parseInt(clean.slice(1, 3), 16),
    g: parseInt(clean.slice(3, 5), 16),
    b: parseInt(clean.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[r, g, b].map((n) => clamp(n).toString(16).padStart(2, "0")).join("")}`;
}

export function rgbString(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  return `${r}, ${g}, ${b}`;
}

type Hsl = { h: number; s: number; l: number };

function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s: s * 100, l: l * 100 };
}

function hslToRgb({ h, s, l }: Hsl): Rgb {
  const hh = ((h % 360) + 360) % 360 / 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  if (ss === 0) {
    const v = ll * 255;
    return { r: v, g: v, b: v };
  }
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const channel = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return {
    r: channel(hh + 1 / 3) * 255,
    g: channel(hh) * 255,
    b: channel(hh - 1 / 3) * 255,
  };
}

/** Lightness shift in percentage points, hue and saturation kept. */
export function shade(hex: string, deltaL: number): string {
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  return rgbToHex(hslToRgb({ h, s, l: Math.max(0, Math.min(100, l + deltaL)) }));
}

export function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function channelLuminance(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

/** WCAG 2.x contrast ratio, 1 to 21. */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

const INK_DARK = "#12100d";
const INK_LIGHT = "#fdfaf4";

/** Which of near-black / near-white reads better on this background. */
export function bestInk(background: string): string {
  return contrast(INK_DARK, background) >= contrast(INK_LIGHT, background) ? INK_DARK : INK_LIGHT;
}

/** Keep moving the lightness until the pair passes, used for muted text. */
export function ensureContrast(foreground: string, background: string, min: number): string {
  if (contrast(foreground, background) >= min) return foreground;
  const towardsLight = luminance(background) < 0.5;
  let current = foreground;
  for (let step = 0; step < 60; step += 1) {
    current = shade(current, towardsLight ? 2 : -2);
    if (contrast(current, background) >= min) return current;
  }
  return bestInk(background);
}

function band(bg: string, ink: string, accent: string, mode: "dark" | "light"): Record<string, string> {
  const light = mode === "light";
  const step = (n: number) => (light ? n : -n);
  const accentHot = shade(accent, light ? -8 : 10);
  const accentDeep = shade(accent, light ? -10 : -14);
  const copperMid = shade(accent, light ? -6 : -6);
  const steel = ensureContrast(shade(ink, light ? 40 : -58), bg, 3);

  return {
    "--bg": bg,
    "--bg-deep": shade(bg, step(3)),
    "--surface": shade(bg, light ? 3 : 5),
    "--surface-2": shade(bg, light ? 1 : 8),
    "--surface-3": shade(bg, light ? -6 : 12),
    "--ink": ink,
    "--ink-2": ensureContrast(shade(ink, light ? 9 : -12), bg, 4.5),
    "--muted": ensureContrast(shade(ink, light ? 30 : -30), bg, 4.5),
    "--faint": ensureContrast(shade(ink, light ? 38 : -38), bg, 4.5),
    "--accent": accent,
    "--accent-rgb": rgbString(accent),
    "--accent-hot": accentHot,
    "--accent-ember": shade(accent, light ? -14 : -10),
    "--accent-ink": bestInk(accent),
    "--accent-deep": accentDeep,
    "--copper-mid": copperMid,
    "--grad-hot": `linear-gradient(100deg, ${accentHot} 0%, ${accent} 34%, ${copperMid} 68%, ${accentDeep} 100%)`,
    "--glow-ember": `radial-gradient(60% 60% at 50% 50%, ${withAlpha(accent, 0.22)} 0%, ${withAlpha(accentDeep, 0.08)} 45%, transparent 72%)`,
    "--steel": steel,
    "--steel-ink": shade(accent, light ? -12 : -18),
    "--navy": shade(bg, light ? -8 : 8),
    "--navy-deep": shade(bg, light ? -12 : 4),
    "--line": withAlpha(ink, light ? 0.14 : 0.1),
    "--line-strong": withAlpha(ink, light ? 0.26 : 0.22),
    "--bone": bg,
    "--bone-ink": ink,
    "--bone-muted": ensureContrast(shade(ink, 38), bg, 4.5),
    "--alert": light ? "#a8381e" : "#e2704c",
  };
}

/** Every CSS custom property the public site reads, for one band. */
export function darkVars(colors: ThemeColors): Record<string, string> {
  const vars = band(colors.base, colors.text, colors.accent, "dark");
  // The bone plate tokens follow the light band so a plate inside a dark section matches the paper sections.
  const paper = band(colors.paper, colors.paperText, colors.paperAccent, "light");
  vars["--bone"] = paper["--bg"];
  vars["--bone-ink"] = paper["--ink"];
  vars["--bone-muted"] = paper["--bone-muted"];
  return vars;
}

export function lightVars(colors: ThemeColors): Record<string, string> {
  const vars = band(colors.paper, colors.paperText, colors.paperAccent, "light");
  vars["--shadow-1"] = `0 1px 0 rgba(255, 255, 255, 0.8), 0 18px 40px -22px ${withAlpha(colors.paperText, 0.26)}`;
  vars["--shadow-2"] = `0 40px 90px -44px ${withAlpha(colors.paperText, 0.38)}`;
  return vars;
}

function block(selector: string, vars: Record<string, string>): string {
  const body = Object.entries(vars)
    .map(([key, value]) => `${key}: ${value};`)
    .join("");
  return `${selector}{${body}}`;
}

/**
 * The stylesheet injected into the site's <head>. Specificity is deliberately
 * above `:root` and `.tone-bone` so a saved theme wins over the shipped values
 * without touching the CSS bundle.
 */
export function themeCss(colors: ThemeColors): string {
  return [
    block(":root:root", darkVars(colors)),
    block(":root .tone-bone", lightVars(colors)),
  ].join("");
}

export type ContrastCheck = {
  id: string;
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  min: number;
};

export function contrastChecks(colors: ThemeColors): ContrastCheck[] {
  const dark = darkVars(colors);
  const light = lightVars(colors);
  const rows: Array<[string, string, string, string, number]> = [
    ["body", "Body text on the page", colors.text, colors.base, 4.5],
    ["muted", "Muted text on the page", dark["--muted"], colors.base, 4.5],
    ["accent", "Accent on the page", colors.accent, colors.base, 4.5],
    ["button", "Button label on accent", dark["--accent-ink"], colors.accent, 4.5],
    ["paper-body", "Body text on paper", colors.paperText, colors.paper, 4.5],
    ["paper-muted", "Muted text on paper", light["--muted"], colors.paper, 4.5],
    ["paper-accent", "Accent on paper", colors.paperAccent, colors.paper, 4.5],
    ["paper-button", "Button label on paper accent", light["--accent-ink"], colors.paperAccent, 4.5],
  ];
  return rows.map(([id, label, fg, bg, min]) => ({
    id,
    label,
    foreground: fg,
    background: bg,
    ratio: contrast(fg, bg),
    min,
  }));
}

/** Clamp whatever the form sent into a valid palette, per key. */
export function sanitizeColors(input: Partial<Record<string, string>> | null | undefined): ThemeColors {
  const out: ThemeColors = { ...THEME_DEFAULTS };
  if (!input) return out;
  for (const field of THEME_FIELDS) {
    const value = input[field.key];
    if (typeof value === "string") {
      const hex = normalizeHex(value);
      if (hex) out[field.key] = hex;
    }
  }
  return out;
}

/**
 * Move a colour away from mid-grey until the label it carries (black or bone)
 * clears the target ratio. Buttons on a mid-tone accent are the usual victim.
 */
export function fixInkContrast(hex: string, min = 4.5): string {
  if (contrast(bestInk(hex), hex) >= min) return hex;
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  for (let step = 3; step <= 48; step += 3) {
    for (const direction of [-1, 1]) {
      const candidate = rgbToHex(
        hslToRgb({ h, s, l: Math.max(0, Math.min(100, l + direction * step)) }),
      );
      if (contrast(bestInk(candidate), candidate) >= min) return candidate;
    }
  }
  return luminance(hex) < 0.5 ? "#000000" : "#ffffff";
}

/**
 * The smallest change that repairs one failing pair, or null when the pair
 * already passes (so the button is never offered without an effect).
 */
export function suggestFix(colors: ThemeColors, id: string): { colors: ThemeColors; key: keyof ThemeColors } | null {
  const next = { ...colors };
  let key: keyof ThemeColors;
  switch (id) {
    case "body":
      key = "text";
      next.text = ensureContrast(colors.text, colors.base, 4.5);
      break;
    case "muted":
      key = "text";
      next.text = ensureContrast(shade(colors.text, luminance(colors.base) < 0.5 ? 6 : -6), colors.base, 4.5);
      break;
    case "accent":
      key = "accent";
      next.accent = ensureContrast(colors.accent, colors.base, 4.5);
      break;
    case "button":
      key = "accent";
      next.accent = fixInkContrast(colors.accent, 4.5);
      break;
    case "paper-body":
    case "paper-muted":
      key = "paperText";
      next.paperText = ensureContrast(colors.paperText, colors.paper, 4.5);
      break;
    case "paper-accent":
      key = "paperAccent";
      next.paperAccent = ensureContrast(colors.paperAccent, colors.paper, 4.5);
      break;
    case "paper-button":
      key = "paperAccent";
      next.paperAccent = fixInkContrast(colors.paperAccent, 4.5);
      break;
    default:
      return null;
  }
  return next[key] === colors[key] ? null : { colors: next, key };
}

/** Apply the smallest repair for each failing pair until nothing is left. */
export function fixAllContrast(colors: ThemeColors): ThemeColors {
  let current = colors;
  for (let pass = 0; pass < 10; pass += 1) {
    const failing = contrastChecks(current).filter((check) => check.ratio < check.min);
    if (!failing.length) return current;
    const fix = suggestFix(current, failing[0].id);
    if (!fix) return current;
    current = fix.colors;
  }
  return current;
}

/**
 * One colour in, a readable six-colour palette out: the seed becomes the
 * accent, its hue tints the canvas and the paper, and every pair is repaired.
 */
export function paletteFromSeed(seedHex: string): ThemeColors {
  const seed = normalizeHex(seedHex) ?? THEME_DEFAULTS.accent;
  const { h, s } = rgbToHsl(hexToRgb(seed));
  const base = rgbToHex(hslToRgb({ h, s: Math.min(s, 24), l: 4 }));
  const paper = rgbToHex(hslToRgb({ h, s: Math.min(s, 30), l: 94 }));
  return fixAllContrast({
    base,
    text: rgbToHex(hslToRgb({ h, s: Math.min(s, 22), l: 96 })),
    accent: fixInkContrast(ensureContrast(seed, base, 4.5), 4.5),
    paper,
    paperText: rgbToHex(hslToRgb({ h, s: Math.min(s, 18), l: 9 })),
    paperAccent: fixInkContrast(
      ensureContrast(rgbToHex(hslToRgb({ h, s: Math.max(s, 45), l: 30 })), paper, 4.5),
      4.5,
    ),
  });
}
