"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { blockLabel, blockOf } from "@/lib/copy";
import { postContent } from "./api";
import type { Copy, Revision } from "./types";

/**
 * The review surface: every line whose draft differs from the live copy, with
 * what it says now, what it said, a jump back to the page, and a per-line
 * history. Publishing a selection is the only way drafts go live from here.
 */
export function ReviewDrawer({
  keys,
  values,
  published,
  frameKeys,
  onClose,
  onJump,
  onPublish,
  onRevert,
  onRestore,
}: {
  keys: string[];
  values: Copy;
  published: Copy;
  frameKeys: Set<string>;
  onClose: () => void;
  onJump: (key: string) => void;
  onPublish: (keys: string[]) => Promise<void>;
  onRevert: (keys: string[]) => Promise<void>;
  onRestore: (key: string, id: number) => Promise<void>;
}) {
  // Mounted only while open, so "everything selected" is the initial state.
  const [picked, setPicked] = useState<Set<string>>(() => new Set(keys));
  const [historyOf, setHistoryOf] = useState<string | null>(null);
  const [history, setHistory] = useState<Record<string, Revision[]>>({});
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  // Derived, so lines that leave the draft list cannot stay selected.
  const selected = useMemo(
    () => new Set([...picked].filter((key) => keys.includes(key))),
    [keys, picked]
  );

  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggle = (key: string) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setPicked(next);
  };

  const loadHistory = async (key: string) => {
    if (historyOf === key) {
      setHistoryOf(null);
      return;
    }
    setHistoryOf(key);
    if (history[key]) return;
    setError(null);
    try {
      const data = await postContent<{ revisions?: Revision[] }>({ intent: "revisions", key });
      setHistory((previous) => ({ ...previous, [key]: data.revisions ?? [] }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read the history.");
    }
  };

  const restore = async (key: string, id: number) => {
    setWorking(true);
    setError(null);
    try {
      await onRestore(key, id);
      const data = await postContent<{ revisions?: Revision[] }>({ intent: "revisions", key });
      setHistory((previous) => ({ ...previous, [key]: data.revisions ?? [] }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not put that value back.");
    } finally {
      setWorking(false);
    }
  };

  const publish = async (list: string[]) => {
    setWorking(true);
    setError(null);
    try {
      await onPublish(list);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Publishing failed.");
    } finally {
      setWorking(false);
    }
  };

  const revert = async (list: string[]) => {
    setWorking(true);
    setError(null);
    try {
      await onRevert(list);
      setPicked(new Set([...selected].filter((key) => !list.includes(key))));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Reverting failed.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 justify-center bg-[#f6f2e9]" role="dialog" aria-labelledby="review-title">
      <section
        ref={panelRef}
        tabIndex={-1}
        aria-describedby="review-caption"
        className="flex h-full min-h-0 w-full max-w-[720px] flex-col border-line bg-[#fbf8f1] focus:outline-none lg:border-x"
      >
        <header className="border-b border-line px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="a-label">Drafts</p>
              <h2 id="review-title" className="a-title text-[20px] leading-none text-ink">
                Review changes
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="a-btn a-btn-ghost !px-2.5 !py-1.5"
              aria-label="Close review"
            >
              Esc
            </button>
          </div>
          <p id="review-caption" className="mt-2 text-[12px] leading-relaxed text-muted">
            {keys.length} line{keys.length === 1 ? "" : "s"} differ from the live site. Uncheck
            anything you are not ready to publish.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              className="a-btn a-btn-ghost !px-2.5 !py-1"
              onClick={() => setPicked(new Set(keys))}
              disabled={keys.length === 0}
            >
              Select all
            </button>
            <button
              type="button"
              className="a-btn a-btn-ghost !px-2.5 !py-1"
              onClick={() => setPicked(new Set())}
              disabled={selected.size === 0}
            >
              Clear
            </button>
            <span className="ml-auto font-mono text-[10px] tracking-[0.12em] text-faint">
              {selected.size} selected
            </span>
          </div>
        </header>

        <div className="relative min-h-0 flex-1 overflow-y-auto">
          {keys.length === 0 ? (
            <p className="px-5 py-6 text-[12px] leading-relaxed text-muted">
              Nothing is waiting. Every line matches the live site.
            </p>
          ) : (
            <ul>
              {keys.map((key) => {
                const before = published[key] ?? "";
                const after = values[key] ?? "";
                const checked = selected.has(key);
                const showHistory = historyOf === key;
                return (
                  <li key={key} className="border-b border-line px-5 py-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(key)}
                        aria-label={`Include ${key}`}
                        className="mt-1 size-3.5 shrink-0 accent-[#b02f16]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
                            {blockLabel(blockOf(key))}
                          </span>
                          <span className="font-mono text-[9px] text-faint">{key}</span>
                        </div>
                        {before ? (
                          <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-[#8a857c] line-through">
                            {before}
                          </p>
                        ) : (
                          <p className="mt-1 text-[11px] italic text-faint">not published yet</p>
                        )}
                        <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-ink">
                          {after || <span className="italic text-faint">empty</span>}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {frameKeys.has(key) ? (
                            <button
                              type="button"
                              className="a-btn a-btn-ghost !px-2 !py-1 !text-[10px]"
                              onClick={() => onJump(key)}
                            >
                              Show on page
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="a-btn a-btn-ghost !px-2 !py-1 !text-[10px]"
                            onClick={() => void revert([key])}
                            disabled={working}
                          >
                            Revert
                          </button>
                          <button
                            type="button"
                            className="a-btn a-btn-ghost !px-2 !py-1 !text-[10px]"
                            onClick={() => void loadHistory(key)}
                            aria-expanded={showHistory}
                          >
                            {showHistory ? "Hide history" : "History"}
                          </button>
                        </div>
                        {showHistory ? (
                          <ul className="mt-2 space-y-1.5 border-l-2 border-[#e6dfd0] pl-3">
                            {(history[key] ?? []).length === 0 ? (
                              <li className="text-[11px] text-faint">No earlier values stored.</li>
                            ) : (
                              (history[key] ?? []).map((revision) => (
                                <li key={revision.id} className="flex items-start gap-2">
                                  <div className="min-w-0 flex-1">
                                    <p className="line-clamp-2 text-[11px] leading-snug text-muted">
                                      {revision.value || "(empty)"}
                                    </p>
                                    <p className="font-mono text-[9px] text-faint">
                                      {new Date(revision.at).toLocaleString()}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    className="a-btn a-btn-ghost !px-2 !py-0.5 !text-[10px]"
                                    onClick={() => void restore(key, revision.id)}
                                    disabled={working}
                                  >
                                    Put back
                                  </button>
                                </li>
                              ))
                            )}
                          </ul>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="border-t border-line px-5 py-4">
          {error ? (
            <p role="alert" className="mb-2 text-[12px] leading-snug text-[#8c2f22]">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="a-btn a-btn-primary"
              onClick={() => void publish([...selected])}
              disabled={working || selected.size === 0}
            >
              Publish {selected.size} selected
            </button>
            <button
              type="button"
              className="a-btn a-btn-ghost !px-3 !py-1.5"
              onClick={() => void revert([...selected])}
              disabled={working || selected.size === 0}
            >
              Discard selected
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
