"use client";

import { useRef, useState } from "react";
import {
  MARK_SCALES,
  MARK_VERSIONS,
  markSvg,
  type MarkScaleId,
  type MarkVersion,
} from "@/lib/bent-bar";
import { BentBarMark, BentBarLockup } from "./bent-bar-mark";

type Status = "empty" | "ready" | "copying" | "copied" | "error";

const STATUS_TEXT: Record<Status, string> = {
  empty: "Nothing selected. Choose a version to preview the mark.",
  ready: "Version selected. Copy the vector or download the file.",
  copying: "Copying the vector…",
  copied: "Copied. Paste it into a title block, a drawing or a slide.",
  error: "The clipboard is blocked in this browser. Use Download SVG instead.",
};

/** Fallback for browsers that refuse the async clipboard API. */
function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function MarkWorkbench() {
  const [version, setVersion] = useState<MarkVersion | null>(null);
  const [scale, setScale] = useState<MarkScaleId>("screen");
  const [status, setStatus] = useState<Status>("empty");
  const downloadRef = useRef<HTMLButtonElement>(null);

  const cssWidth = MARK_SCALES.find((s) => s.id === scale)?.css ?? "120px";

  function pick(next: MarkVersion) {
    setVersion(next);
    setStatus("ready");
  }

  async function copy() {
    if (!version) return;
    setStatus("copying");
    const svg = markSvg(version);
    try {
      await navigator.clipboard.writeText(svg);
      setStatus("copied");
    } catch {
      setStatus(legacyCopy(svg) ? "copied" : "error");
    }
  }

  function download() {
    if (!version) return;
    const url = URL.createObjectURL(new Blob([markSvg(version)], { type: "image/svg+xml" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `bbs-mark-${version.id}.svg`;
    link.click();
    URL.revokeObjectURL(url);
    if (status === "error") downloadRef.current?.blur();
  }

  return (
    <div id="workbench" className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8">
      <div>
        <div
          className={`relative flex items-center justify-center overflow-hidden rounded-[var(--sheet-radius)] ${
            version ? "border border-[var(--sheet-line)]" : "border border-dashed border-[var(--sheet-line-strong)]"
          }`}
          style={{
            background: version ? version.ground : "transparent",
            minHeight: "clamp(240px, 34vw, 320px)",
          }}
        >
          {version ? (
            <div className="sheet-grid w-full px-6 py-8">
              <div className="mx-auto" style={{ maxWidth: "100%", width: `min(${cssWidth}, 100%)` }}>
                <BentBarLockup
                  version={version}
                  width={`min(${cssWidth}, 100%)`}
                  title={`${version.name} lockup — the Bent Bar Monogram above the BBS REBAR wordmark`}
                />
              </div>
            </div>
          ) : (
            <div className="px-6 py-10 text-center">
              <BentBarMark color="rgba(23,26,28,0.18)" className="mx-auto block h-14 w-auto" />
              <p className="mt-5 text-[13px] font-semibold text-[var(--sheet-ink)]">No version selected</p>
              <p className="mx-auto mt-1 max-w-[34ch] text-[12.5px] leading-relaxed text-[var(--sheet-muted)]">
                Pick a version below and the lockup appears here at the size you choose.
              </p>
              <button
                type="button"
                onClick={() => pick(MARK_VERSIONS[0])}
                className="sheet-btn mt-5 h-10 px-4 text-[10px]"
              >
                Preview ember on bone
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 sheet-note text-[var(--sheet-muted)]">
          <span>
            {version ? `${version.name} · ${version.groundName} · ${MARK_SCALES.find((s) => s.id === scale)?.label}` : "No ground, no size"}
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em]">
            {version ? `bbs-mark-${version.id}.svg` : "—"}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <p
          role="status"
          aria-live="polite"
          className={`rounded-[var(--sheet-radius)] border px-3 py-2.5 text-[12.5px] leading-snug ${
            status === "error"
              ? "border-[var(--sheet-accent)] bg-[rgba(176,47,22,0.06)] text-[var(--sheet-accent)]"
              : "border-[var(--sheet-line)] text-[var(--sheet-muted)]"
          }`}
        >
          {STATUS_TEXT[status]}
        </p>

        <fieldset>
          <legend className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--sheet-muted)]">
            Version
          </legend>
          <div className="mt-2.5 grid gap-2">
            {MARK_VERSIONS.map((option) => {
              const checked = version?.id === option.id;
              return (
                <label
                  key={option.id}
                  className={`relative flex cursor-pointer items-center gap-3 rounded-[var(--sheet-radius)] border px-3 py-2.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--sheet-accent)] ${
                    checked
                      ? "border-[var(--sheet-accent)] bg-[rgba(176,47,22,0.05)]"
                      : "border-[var(--sheet-line)] hover:border-[var(--sheet-line-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="mark-version"
                    value={option.id}
                    checked={checked}
                    onChange={() => pick(option)}
                    aria-label={option.name}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                  <span
                    aria-hidden
                    className="flex h-9 w-14 shrink-0 items-center justify-center rounded-[4px] border border-[var(--sheet-line)]"
                    style={{ background: option.ground }}
                  >
                    <BentBarMark color={option.mark} className="block h-5 w-10" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-[var(--sheet-ink)]">{option.name}</span>
                    <span className="block sheet-note leading-snug text-[var(--sheet-muted)]">{option.detail}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--sheet-muted)]">
            Size
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {MARK_SCALES.map((option) => {
              const checked = scale === option.id;
              return (
                <label
                  key={option.id}
                  className={`relative cursor-pointer rounded-[var(--sheet-radius)] border px-3 py-2 text-[12px] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--sheet-accent)] ${
                    checked
                      ? "border-[var(--sheet-accent)] bg-[rgba(176,47,22,0.05)] text-[var(--sheet-accent)]"
                      : "border-[var(--sheet-line)] text-[var(--sheet-ink)] hover:border-[var(--sheet-line-strong)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="mark-scale"
                    value={option.id}
                    checked={checked}
                    onChange={() => setScale(option.id)}
                    aria-label={option.label}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                  <span className="font-semibold">{option.label}</span>
                  <span className="ml-1.5 text-[11px] text-[var(--sheet-muted)]">{option.note}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copy}
            disabled={!version || status === "copying"}
            aria-busy={status === "copying"}
            className="sheet-btn sheet-btn-primary"
          >
            {status === "copying" ? "Copying…" : "Copy SVG"}
          </button>
          <button ref={downloadRef} type="button" onClick={download} disabled={!version} className="sheet-btn">
            Download SVG
          </button>
          {version?.lockup ? (
            <a href={version.lockup} download className="sheet-btn">
              PNG lockup
            </a>
          ) : null}
        </div>

        <p className="sheet-note leading-relaxed text-[var(--sheet-muted)]">
          The SVG holds the mark alone — geometry and one colour, so no font can go missing in another
          programme. The PNG carries the wordmark for Word, e-mail and print.
        </p>
      </div>
    </div>
  );
}
