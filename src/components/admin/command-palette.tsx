"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type PaletteItem = { group: string; label: string; hint?: string; href: string };

const OPEN_EVENT = "bbs:palette";

/**
 * Command palette: Cmd/Ctrl+K from anywhere in the desk, type a few letters,
 * Enter to go. It only navigates — no action here can change a record, so a
 * stray keypress can never publish, delete or send anything.
 */
export function CommandPalette({ items }: { items: PaletteItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
        setQuery("");
        setActive(0);
        return;
      }
      if (event.key === "Escape") setOpen(false);
    };
    const onOpen = () => {
      setOpen(true);
      setQuery("");
      setActive(0);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const found = needle
      ? items.filter((item) =>
          `${item.group} ${item.label} ${item.hint ?? ""}`.toLowerCase().includes(needle)
        )
      : items;
    return found.slice(0, 9);
  }, [items, query]);

  const go = (item: PaletteItem | undefined) => {
    if (!item) return;
    close();
    router.push(item.href);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-start justify-center bg-ink/30 px-4 pt-[12vh] backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Jump to"
        className="w-full max-w-[560px] border border-line bg-[#f8f4ec] shadow-[0_24px_60px_rgba(20,16,10,0.28)]"
      >
        <div className="flex items-center gap-2 border-b border-line px-3">
          <span aria-hidden="true" className="text-[13px] text-faint">⌘K</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((current) => Math.min(results.length - 1, current + 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((current) => Math.max(0, current - 1));
              } else if (event.key === "Enter") {
                event.preventDefault();
                go(results[active]);
              }
            }}
            placeholder="Jump to a screen, a page or the live site…"
            aria-label="Jump to"
            className="h-12 w-full bg-transparent text-[14px] text-ink outline-none placeholder:text-faint"
          />
          <button
            type="button"
            onClick={close}
            className="text-[11px] uppercase tracking-[0.12em] text-faint hover:text-ink"
          >
            Esc
          </button>
        </div>

        <ul role="listbox" aria-label="Results" className="max-h-[46vh] overflow-y-auto py-1">
          {results.length === 0 ? (
            <li className="px-4 py-6 text-center text-[12px] text-faint">Nothing matches that.</li>
          ) : (
            results.map((item, index) => (
              <li key={`${item.group}-${item.href}`} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(item)}
                  className={`flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left ${
                    index === active ? "bg-ink/[0.06]" : ""
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium text-ink">{item.label}</span>
                    {item.hint ? (
                      <span className="block truncate text-[11px] text-faint">{item.hint}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-[10px] uppercase tracking-[0.14em] text-faint">
                    {item.group}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[10px] uppercase tracking-[0.12em] text-faint">
          <span>↑ ↓ to move · Enter to open</span>
          <span>{items.length} places</span>
        </div>
      </div>
    </div>
  );
}

/** The sidebar hint: opens the same palette as the keyboard shortcut. */
export function PaletteHint() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className="flex w-full items-center justify-between border border-line bg-white/60 px-2.5 py-1.5 text-[11px] text-muted transition-colors hover:border-ink/30 hover:text-ink"
    >
      <span>Jump anywhere</span>
      <span className="font-mono text-[10px] text-faint">⌘K</span>
    </button>
  );
}
