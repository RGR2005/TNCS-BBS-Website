"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Filters the rendered library without touching the URL: admin paths carry no
 * query strings behind the preview proxy, so search stays on the client and the
 * server keeps rendering the whole list for no-JS and first paint.
 */
export function LibrarySearch({
  placeholder,
  target,
}: {
  placeholder: string;
  target: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const countRef = useRef<HTMLParagraphElement>(null);

  const apply = useCallback(
    (value: string) => {
      const root = document.querySelector("[data-library]");
      if (!root) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(target));
      const needle = value.trim().toLowerCase();
      let shown = 0;
      for (const item of items) {
        const hit = !needle || (item.textContent ?? "").toLowerCase().includes(needle);
        item.hidden = !hit;
        if (hit) shown += 1;
      }
      if (countRef.current) {
        countRef.current.textContent = !items.length
          ? ""
          : needle
            ? `${shown} of ${items.length} shown`
            : `${items.length} in this view`;
      }
    },
    [target]
  );

  useEffect(() => {
    apply(inputRef.current?.value ?? "");
  }, [apply]);

  return (
    <div className="a-library-search">
      <label htmlFor="library-search" className="a-field-label">
        Search this library
      </label>
      <div className="a-library-search-field">
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="7" cy="7" r="4.6" stroke="currentColor" strokeWidth="1.4" />
          <path d="m10.4 10.4 3 3" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        <input
          id="library-search"
          ref={inputRef}
          type="search"
          onInput={(event) => apply(event.currentTarget.value)}
          placeholder={placeholder}
          className="a-input a-library-search-input"
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => {
            if (inputRef.current) inputRef.current.value = "";
            apply("");
            inputRef.current?.focus();
          }}
          className="a-library-search-clear"
          aria-label="Clear the search"
        >
          Clear
        </button>
      </div>
      <p ref={countRef} className="a-library-search-count" aria-live="polite" />
    </div>
  );
}
