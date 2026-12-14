"use client";

import { useMemo, useState } from "react";
import type { FrameSection, HideOn, SavedSection } from "./sections";

export type SectionsPanelProps = {
  sections: FrameSection[];
  orphans: SavedSection[];
  busyKey: string | null;
  busyAll: boolean;
  onToggle: (section: FrameSection) => void;
  onLocate: (section: FrameSection) => void;
  onMove: (section: FrameSection, delta: -1 | 1) => void;
  onDevice: (section: FrameSection, hideOn: HideOn) => void;
  onRestoreAll: () => void;
  onRestore: (section: SavedSection) => void;
  onClose: () => void;
};

const DEVICES: Array<{ value: HideOn; label: string; short: string }> = [
  { value: "", label: "Every device", short: "All" },
  { value: "phone", label: "Hide on phone", short: "No phone" },
  { value: "desktop", label: "Hide on desktop", short: "No desktop" },
];

function matches(section: FrameSection, query: string): boolean {
  if (!query) return true;
  const hay = `${section.label} ${section.block} ${section.detail}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

export function SectionsPanel({
  sections,
  orphans,
  busyKey,
  busyAll,
  onToggle,
  onLocate,
  onMove,
  onDevice,
  onRestoreAll,
  onRestore,
  onClose,
}: SectionsPanelProps) {
  const [query, setQuery] = useState("");
  const [onlyRemoved, setOnlyRemoved] = useState(false);

  const shown = useMemo(
    () =>
      sections.filter(
        (section) => matches(section, query) && (!onlyRemoved || section.hidden)
      ),
    [sections, query, onlyRemoved]
  );

  const removed = sections.filter((section) => section.hidden).length;
  const phoneOnly = sections.filter((section) => !section.hidden && section.hideOn).length;

  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-l border-line bg-[#fbf8f1] md:w-[430px] md:shrink-0">
      <div className="flex items-start gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">
            Sections
          </p>
          <p className="mt-1 text-[12px] leading-snug text-ink">
            {sections.length} on this page
            {removed ? ` · ${removed} removed` : ""}
            {phoneOnly ? ` · ${phoneOnly} on one device only` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="a-btn a-btn-ghost ml-auto !px-2.5 !py-1"
          aria-label="Close sections"
        >
          Back
        </button>
      </div>

      <div className="border-b border-line px-4 py-3">
        <label className="block">
          <span className="sr-only">Find a section</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a section…"
            className="w-full rounded border border-line bg-white px-3 py-2 text-[12px] text-ink outline-none focus:border-accent"
          />
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyRemoved((value) => !value)}
            aria-pressed={onlyRemoved}
            className={`a-btn !px-2.5 !py-1 text-[11px] ${
              onlyRemoved ? "a-btn-primary" : "a-btn-ghost"
            }`}
          >
            Removed only
          </button>
          <span className="ml-auto text-[11px] text-faint">
            {shown.length} of {sections.length}
          </span>
        </div>
      </div>

      <ul className="relative min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {shown.length === 0 ? (
          <li className="px-2 py-6 text-[12px] text-faint">No section matches that search.</li>
        ) : null}
        {shown.map((section) => {
          const index = sections.indexOf(section);
          const busy = busyKey === section.key;
          return (
            <li
              key={section.key}
              className="border-b border-line/70 px-1 py-3 last:border-b-0"
            >
              <div className="flex items-start gap-2">
                <span className="mt-0.5 w-6 shrink-0 font-mono text-[10px] text-faint">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-ink">{section.label}</p>
                  <p className="truncate text-[11px] leading-snug text-faint">
                    {section.detail || section.block}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {section.hidden ? (
                      <span className="rounded bg-[#b02f16] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-white">
                        Removed
                      </span>
                    ) : null}
                    {!section.hidden && section.hideOn ? (
                      <span className="rounded border border-line bg-white px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-faint">
                        {section.hideOn === "phone" ? "Desktop only" : "Phone only"}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-8">
                <button
                  type="button"
                  onClick={() => onMove(section, -1)}
                  disabled={busy || index === 0}
                  className="a-btn a-btn-ghost !px-2 !py-1 text-[11px] disabled:opacity-40"
                  aria-label={`Move ${section.label} up`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => onMove(section, 1)}
                  disabled={busy || index === sections.length - 1}
                  className="a-btn a-btn-ghost !px-2 !py-1 text-[11px] disabled:opacity-40"
                  aria-label={`Move ${section.label} down`}
                >
                  ↓
                </button>
                <label className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-faint">
                  <span className="sr-only">Devices for {section.label}</span>
                  <select
                    value={section.hideOn}
                    disabled={busy || section.hidden}
                    onChange={(event) => onDevice(section, event.target.value as HideOn)}
                    className="rounded border border-line bg-white px-1.5 py-1 text-[11px] normal-case tracking-normal text-ink disabled:opacity-40"
                  >
                    {DEVICES.map((device) => (
                      <option key={device.short} value={device.value}>
                        {device.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => onLocate(section)}
                  disabled={busy || section.hidden}
                  className="a-btn a-btn-ghost !px-2 !py-1 text-[11px] disabled:opacity-40"
                >
                  Locate
                </button>
                <button
                  type="button"
                  onClick={() => onToggle(section)}
                  disabled={busy}
                  className={`a-btn !px-2 !py-1 text-[11px] ${
                    section.hidden ? "a-btn-primary" : "a-btn-danger"
                  } disabled:opacity-40`}
                >
                  {busy ? "Saving…" : section.hidden ? "Put back" : "Remove"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-line px-4 py-3">
        <button
          type="button"
          onClick={onRestoreAll}
          disabled={busyAll || (removed === 0 && orphans.length === 0)}
          className="a-btn a-btn-ghost w-full !py-2 text-[11px] disabled:opacity-40"
        >
          {busyAll ? "Restoring…" : "Put every removed section back"}
        </button>
        {orphans.length ? (
          <div className="mt-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
              Removed on this page earlier
            </p>
            <ul className="mt-1.5 space-y-1">
              {orphans.map((section) => (
                <li key={section.key} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">
                    {section.label || section.key}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRestore(section)}
                    className="a-btn a-btn-ghost !px-2 !py-1 text-[10px]"
                  >
                    Put back
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
