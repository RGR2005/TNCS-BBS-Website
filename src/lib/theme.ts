import { cache } from "react";
import { getDb, logAudit } from "@/lib/db";
import {
  THEME_DEFAULTS,
  THEME_FIELDS,
  normalizeHex,
  type ThemeColors,
} from "@/lib/theme-shared";

export type { ThemeColors } from "@/lib/theme-shared";

const PREFIX = "theme.";

type Row = { key: string; value: string };

/** The palette the public site draws with. Missing or malformed rows fall back to the shipped colours. */
export const getTheme = cache((): ThemeColors => {
  const rows = getDb()
    .prepare("SELECT key, value FROM settings WHERE key LIKE 'theme.%'")
    .all() as Row[];
  const colors: ThemeColors = { ...THEME_DEFAULTS };
  for (const row of rows) {
    const field = THEME_FIELDS.find((entry) => `${PREFIX}${entry.key}` === row.key);
    if (!field) continue;
    const hex = normalizeHex(row.value);
    if (hex) colors[field.key] = hex;
  }
  return colors;
});

export function isCustomTheme(colors: ThemeColors): boolean {
  return THEME_FIELDS.some((field) => colors[field.key] !== THEME_DEFAULTS[field.key]);
}

/** Validates and stores the palette. Unknown or malformed values are reported, never written. */
export function saveTheme(
  values: Partial<Record<string, string>>,
  actor: string
): { errors: string[]; colors: ThemeColors } {
  const store = getDb();
  const now = new Date().toISOString();
  const errors: string[] = [];
  const written: string[] = [];

  const upsert = store.prepare(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  );

  for (const field of THEME_FIELDS) {
    const raw = values[field.key];
    if (typeof raw !== "string") continue;
    const hex = normalizeHex(raw);
    if (!hex) {
      errors.push(`${field.label}: use a hex colour such as #d99b62.`);
      continue;
    }
    upsert.run(`${PREFIX}${field.key}`, hex, now);
    written.push(field.key);
  }

  logAudit(actor, "theme.update", written.join(","));
  return { errors, colors: readTheme() };
}

export function resetTheme(actor: string): ThemeColors {
  getDb().prepare("DELETE FROM settings WHERE key LIKE 'theme.%'").run();
  logAudit(actor, "theme.reset", "default");
  return readTheme();
}

/** Uncached read, for writes that must return the stored value. */
function readTheme(): ThemeColors {
  const colors: ThemeColors = { ...THEME_DEFAULTS };
  const rows = getDb()
    .prepare("SELECT key, value FROM settings WHERE key LIKE 'theme.%'")
    .all() as Row[];
  for (const row of rows) {
    const field = THEME_FIELDS.find((entry) => `${PREFIX}${entry.key}` === row.key);
    if (!field) continue;
    const hex = normalizeHex(row.value);
    if (hex) colors[field.key] = hex;
  }
  return colors;
}
