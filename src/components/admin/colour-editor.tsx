"use client";

import { useState, type CSSProperties } from "react";
import { useFormStatus } from "react-dom";
import { resetThemeAction, saveThemeAction } from "@/app/admin/theme-actions";
import {
  THEME_DEFAULTS,
  THEME_FIELDS,
  THEME_PRESETS,
  contrastChecks,
  darkVars,
  fixAllContrast,
  hexToRgb,
  lightVars,
  normalizeHex,
  paletteFromSeed,
  suggestFix,
  themeCss,
  type ThemeColors,
} from "@/lib/theme-shared";

export type ColourResult = "saved" | "error" | "reset";
type Band = "dark" | "paper" | "both";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="a-btn a-btn-primary" disabled={pending} aria-busy={pending}>
      {pending ? "Saving…" : "Save colours"}
    </button>
  );
}

function ResetButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" formAction={resetThemeAction} className="a-btn a-btn-ghost" disabled={pending}>
      {pending ? "Resetting…" : "Reset to shipped colours"}
    </button>
  );
}

function Status({ result }: { result?: ColourResult }) {
  if (result === "saved") {
    return (
      <p
        role="status"
        className="border border-[rgba(47,107,79,0.35)] bg-[rgba(47,107,79,0.08)] px-4 py-3 text-[13px] text-[#2f6b4f] xl:col-span-2"
      >
        Colours saved and published to the live site.
      </p>
    );
  }
  if (result === "reset") {
    return (
      <p
        role="status"
        className="border border-[rgba(47,107,79,0.35)] bg-[rgba(47,107,79,0.08)] px-4 py-3 text-[13px] text-[#2f6b4f] xl:col-span-2"
      >
        Back to the shipped copper palette.
      </p>
    );
  }
  if (result === "error") {
    return (
      <p
        role="alert"
        className="border border-[rgba(140,47,34,0.4)] bg-[rgba(140,47,34,0.08)] px-4 py-3 text-[13px] text-[#7c2b20] xl:col-span-2"
      >
        One of those values was not a hex colour. Nothing was saved — check the fields and try again.
      </p>
    );
  }
  return null;
}

function RoleCard({
  field,
  value,
  onChange,
  failing,
}: {
  field: (typeof THEME_FIELDS)[number];
  value: string;
  onChange: (hex: string) => void;
  failing: number;
}) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setDraft(value);
  }
  const valid = normalizeHex(draft) !== null;
  const { r, g, b } = hexToRgb(value);

  return (
    <div className="flex flex-col gap-2 rounded-[4px] border border-line bg-[#fffdf8] p-3">
      <div className="flex items-center gap-3">
        <label
          className="relative h-12 w-12 shrink-0 cursor-pointer overflow-hidden rounded-[3px] border border-line-strong"
          style={{ background: value }}
          title={`Choose ${field.label.toLowerCase()}`}
        >
          <input
            type="color"
            aria-label={`${field.label} colour wheel`}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-semibold text-ink">{field.label}</p>
          <p className="mt-0.5 truncate text-[10.5px] leading-snug text-faint">{field.shows}</p>
        </div>
        {failing > 0 ? (
          <span
            className="shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.1em]"
            style={{ background: "rgba(140,47,34,0.12)", color: "#7c2b20" }}
          >
            {failing === 1 ? "1 low pair" : `${failing} low pairs`}
          </span>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <input
          aria-label={`${field.label} hex value`}
          value={draft}
          onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            const hex = normalizeHex(next);
            if (hex) onChange(hex);
          }}
          onBlur={() => setDraft(value)}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={!valid}
          className="a-input h-8 font-mono text-[11px] uppercase"
          style={!valid ? { borderColor: "#a8381e" } : undefined}
        />
        <span className="shrink-0 font-mono text-[10px] text-faint">
          {r},{g},{b}
        </span>
      </div>
      <p className="text-[10.5px] leading-snug text-faint">{field.hint}</p>
    </div>
  );
}

function MiniPreview({ colors, band }: { colors: ThemeColors; band: Band }) {
  const dark = darkVars(colors) as CSSProperties;
  const light = lightVars(colors) as CSSProperties;
  const darkBand = (
    <div className="p-5" style={{ ...dark, background: "var(--bg)", color: "var(--ink)" }}>
      <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--accent)" }}>
        Canvas · home
      </p>
      <p
        className="mt-2 text-[26px] leading-[0.95] uppercase"
        style={{ fontFamily: "var(--font-anton)", color: "var(--ink)" }}
      >
        Every bar
        <br />
        marked.
      </p>
      <p className="mt-2 max-w-[34ch] text-[12px] leading-relaxed" style={{ color: "var(--muted)" }}>
        Body copy in the reading colour, judged against the canvas.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span
          className="inline-flex items-center px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em]"
          style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
        >
          Request a quote
        </span>
        <span
          className="text-[11px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: "var(--accent)", borderBottom: "1px solid var(--accent)" }}
        >
          See schedules
        </span>
      </div>
      <div className="mt-4 flex gap-1">
        {["--surface", "--surface-2", "--surface-3", "--navy"].map((token) => (
          <span
            key={token}
            className="h-6 flex-1 rounded-[2px] border"
            style={{ background: `var(${token})`, borderColor: "var(--line)" }}
          />
        ))}
      </div>
    </div>
  );
  const paperBand = (
    <div className="border-t p-5" style={{ ...light, background: "var(--bg)", color: "var(--ink)" }}>
      <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--accent)" }}>
        Paper plate
      </p>
      <p
        className="mt-2 text-[20px] leading-[1] uppercase"
        style={{ fontFamily: "var(--font-anton)", color: "var(--ink)" }}
      >
        Send the drawing
      </p>
      <p className="mt-1 text-[11px] leading-relaxed" style={{ color: "var(--muted)" }}>
        Quote form, drawing folder and footer use this band.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span
          className="inline-flex items-center px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em]"
          style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
        >
          Send enquiry
        </span>
        <span className="text-[11px]" style={{ color: "var(--muted)" }}>
          +91 40 4560 8812
        </span>
      </div>
    </div>
  );

  return (
    <div className="overflow-hidden rounded-[4px] border border-line-strong">
      {band !== "paper" ? darkBand : null}
      {band !== "dark" ? paperBand : null}
    </div>
  );
}

export function ColourEditor({
  initial,
  custom,
  result,
}: {
  initial: ThemeColors;
  custom: boolean;
  result?: ColourResult;
}) {
  const [colors, setColors] = useState<ThemeColors>(initial);
  const [band, setBand] = useState<Band>("both");
  const [seed, setSeed] = useState(initial.accent);
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const checks = contrastChecks(colors);
  const failing = checks.filter((check) => check.ratio < check.min);
  const dirty = THEME_FIELDS.some((field) => colors[field.key] !== initial[field.key]);

  const lowPairsFor = (key: keyof ThemeColors) => {
    const ids: Record<string, string[]> = {
      base: ["body", "muted", "accent"],
      text: ["body", "muted"],
      accent: ["accent", "button"],
      paper: ["paper-body", "paper-muted", "paper-accent"],
      paperText: ["paper-body", "paper-muted"],
      paperAccent: ["paper-accent", "paper-button"],
    };
    return failing.filter((check) => ids[key]?.includes(check.id)).length;
  };

  const set = (key: keyof ThemeColors) => (hex: string) => {
    setColors((current) => ({ ...current, [key]: hex }));
    setNote(null);
  };

  const fix = (id: string, label: string) => {
    const next = suggestFix(colors, id);
    if (!next) {
      setNote(`"${label}" already passes — nothing to adjust.`);
      return;
    }
    setColors(next.colors);
    setNote(`Adjusted ${THEME_FIELDS.find((f) => f.key === next.key)?.label.toLowerCase()} to ${next.colors[next.key]} so "${label}" clears 4.5:1.`);
  };

  const fixEverything = () => {
    const next = fixAllContrast(colors);
    if (THEME_FIELDS.every((field) => next[field.key] === colors[field.key])) {
      setNote("Every pair already passes 4.5:1.");
      return;
    }
    setColors(next);
    setNote("Smallest adjustments applied — every pair now clears 4.5:1.");
  };

  const buildFromSeed = (hex: string) => {
    const next = paletteFromSeed(hex);
    setColors(next);
    setSeed(next.accent);
    setNote(`Built a readable palette around ${hex}. Save to publish it.`);
  };

  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(themeCss(colors));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setNote("The browser blocked the clipboard — copy the hex values above instead.");
    }
  };

  return (
    <form action={saveThemeAction} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2 border border-line-strong bg-[#fffdf8] px-4 py-3">
        <SaveButton />
        <button
          type="button"
          onClick={() => {
            setColors(initial);
            setNote("Back to the published palette — save to keep it that way.");
          }}
          className="a-btn a-btn-ghost"
          disabled={!dirty}
        >
          Revert
        </button>
        <button type="button" onClick={copyCss} className="a-btn a-btn-ghost">
          {copied ? "Copied" : "Copy CSS"}
        </button>
        <span className="text-[11px] text-faint">
          {dirty
            ? "Unsaved changes — the preview shows them, the site does not yet."
            : "Published colours."}
        </span>
        <span
          className="ml-auto rounded-[2px] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]"
          style={
            failing.length
              ? { background: "rgba(140,47,34,0.12)", color: "#7c2b20" }
              : { background: "rgba(47,107,79,0.12)", color: "#2f6b4f" }
          }
        >
          {failing.length ? `${failing.length} pair${failing.length === 1 ? "" : "s"} below 4.5:1` : "Every pair passes"}
        </span>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Status result={result} />

        <div className="flex flex-col gap-5">
          <section className="a-card">
            <div className="a-card-head">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
                Start from one colour
              </h2>
              <span className="a-tag">Fastest route</span>
            </div>
            <div className="flex flex-col gap-3 px-5 py-5">
              <p className="text-[12px] leading-relaxed text-faint">
                Pick the colour your brand is known by. The canvas, paper, text and accents are built
                around it and every pair is repaired to 4.5:1 — then fine-tune below if you want.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <label
                  className="relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-[4px] border border-line-strong"
                  style={{ background: seed }}
                  title="Choose a seed colour"
                >
                  <input
                    type="color"
                    aria-label="Seed colour"
                    value={seed}
                    onChange={(event) => setSeed(event.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
                <input
                  aria-label="Seed hex value"
                  value={seed}
                  onChange={(event) => {
                    setSeed(event.target.value);
                    const hex = normalizeHex(event.target.value);
                    if (hex) setColors(paletteFromSeed(hex));
                  }}
                  spellCheck={false}
                  autoComplete="off"
                  className="a-input h-9 w-[9.5rem] font-mono text-[12px] uppercase"
                />
                <button type="button" onClick={() => buildFromSeed(seed)} className="a-btn a-btn-ghost">
                  Build a palette
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <span className="a-label mr-1">Or a preset</span>
                {THEME_PRESETS.map((preset) => {
                  const active = THEME_FIELDS.every((field) => colors[field.key] === preset.colors[field.key]);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setColors(preset.colors);
                        setNote(`${preset.name}: ${preset.note} Save to publish it.`);
                      }}
                      title={preset.note}
                      className="a-btn a-btn-ghost !px-3 !py-1.5 !text-[10px]"
                      data-active={active}
                      style={active ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="flex">
                          {[preset.colors.base, preset.colors.accent, preset.colors.paper].map((hex) => (
                            <span
                              key={hex}
                              className="h-3 w-3 rounded-full border border-line-strong"
                              style={{ background: hex }}
                            />
                          ))}
                        </span>
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
              {note ? (
                <p role="status" className="text-[11px] leading-relaxed text-ink-2">
                  {note}
                </p>
              ) : null}
            </div>
          </section>

          <section className="a-card">
            <div className="a-card-head">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
                The six colours
              </h2>
              <span className="a-tag">{custom ? "Custom" : "Shipped"}</span>
            </div>
            <div className="grid gap-3 px-4 py-4 sm:grid-cols-2 xl:grid-cols-3">
              {THEME_FIELDS.map((field) => (
                <div key={field.key} className="contents">
                  <input type="hidden" name={field.key} value={colors[field.key]} />
                  <RoleCard
                    field={field}
                    value={colors[field.key]}
                    onChange={set(field.key)}
                    failing={lowPairsFor(field.key)}
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-5">
          <section className="a-card">
            <div className="a-card-head">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
                Preview
              </h2>
              <div className="flex gap-1" role="group" aria-label="Preview band">
                {(["dark", "paper", "both"] as Band[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setBand(option)}
                    aria-pressed={band === option}
                    className="rounded-[2px] border px-2 py-1 text-[9.5px] font-semibold uppercase tracking-[0.1em]"
                    style={
                      band === option
                        ? { borderColor: "var(--accent)", color: "var(--accent)" }
                        : { borderColor: "var(--line)", color: "var(--ink-2)" }
                    }
                  >
                    {option === "paper" ? "Paper" : option}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-4">
              <MiniPreview colors={colors} band={band} />
            </div>
          </section>

          <section className="a-card">
            <div className="a-card-head">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">
                Readability · WCAG AA
              </h2>
              <span
                className="a-tag"
                style={
                  failing.length
                    ? { background: "rgba(140,47,34,0.12)", color: "#7c2b20" }
                    : { background: "rgba(47,107,79,0.12)", color: "#2f6b4f" }
                }
              >
                {failing.length ? `${failing.length} low` : "All pass"}
              </span>
            </div>
            <ul className="divide-y divide-line">
              {checks.map((check) => {
                const ok = check.ratio >= check.min;
                const width = Math.min(100, Math.round((check.ratio / 21) * 100));
                return (
                  <li key={check.id} className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-8 w-11 shrink-0 items-center justify-center rounded-[2px] border border-line-strong text-[13px] font-semibold"
                        style={{ background: check.background, color: check.foreground }}
                        aria-hidden="true"
                      >
                        Aa
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12px] text-ink-2">{check.label}</span>
                      <span className="font-mono text-[11px] text-faint">{check.ratio.toFixed(2)}:1</span>
                      {ok ? (
                        <span className="rounded-[2px] px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.1em]" style={{ background: "rgba(47,107,79,0.1)", color: "#2f6b4f" }}>
                          Pass
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fix(check.id, check.label)}
                          className="a-btn a-btn-ghost !px-2 !py-1 !text-[9.5px]"
                        >
                          Fix
                        </button>
                      )}
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[rgba(20,19,18,0.08)]" aria-hidden="true">
                      <div
                        className="h-full"
                        style={{ width: `${width}%`, background: ok ? "#2f6b4f" : "#a8381e" }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
              <button
                type="button"
                onClick={fixEverything}
                className="a-btn a-btn-ghost !py-1.5 !text-[10px]"
              >
                Fix every low pair
              </button>
              <span className="text-[11px] text-faint">
                {failing.length
                  ? "Each fix moves one colour the shortest distance that clears 4.5:1."
                  : "Every pair already passes — nothing to repair right now."}
              </span>
            </div>
          </section>
        </div>
      </div>

      <section className="a-card">
        <div className="a-card-head">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-2">Shipped palette</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 px-5 py-4">
          {THEME_FIELDS.map((field) => (
            <span key={field.key} className="flex items-center gap-1.5 text-[10.5px] text-faint">
              <span
                className="h-3.5 w-3.5 rounded-full border border-line-strong"
                style={{ background: THEME_DEFAULTS[field.key] }}
                aria-hidden="true"
              />
              {field.label} {THEME_DEFAULTS[field.key]}
            </span>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2 border border-line bg-[#f7f2e8] px-4 py-3">
        <ResetButton />
        <span className="text-[11px] text-faint">
          Removes every saved colour and returns to the palette in the code.
        </span>
      </div>
    </form>
  );
}
