"use client";

import { useId, useState } from "react";
import { t, type Copy } from "@/lib/copy";

/**
 * Four questions, each a real button with aria-expanded/aria-controls and a
 * visible focus ring. One panel is open at a time; every line is editable.
 */
export function FaqList({
  c,
  items,
  prefix,
}: {
  c?: Copy;
  items: { q: string; a: string }[];
  prefix: string;
}) {
  const id = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <ul className="border-t border-line">
      {items.map((item, i) => {
        const isOpen = open === i;
        const buttonId = `${id}-q-${i}`;
        const panelId = `${id}-a-${i}`;
        return (
          <li key={item.q} className="border-b border-line">
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full items-start justify-between gap-6 py-5 text-left transition-colors hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span
                  className="text-[15px] font-medium leading-snug text-ink group-hover:text-accent md:text-base"
                  data-field={`${prefix}.q.${i}`}
                >
                  {t(c, `${prefix}.q.${i}`, item.q)}
                </span>
                <span
                  aria-hidden
                  className="relative mt-1 block h-3 w-3 shrink-0 text-accent"
                >
                  <span className="absolute left-0 top-1/2 h-px w-3 -translate-y-1/2 bg-current" />
                  <span
                    className={`absolute left-1/2 top-0 h-3 w-px -translate-x-1/2 bg-current transition-transform duration-200 ${
                      isOpen ? "scale-y-0" : "scale-y-100"
                    }`}
                  />
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="pb-6 pr-8"
            >
              <p
                className="max-w-[64ch] text-[14px] leading-relaxed text-muted"
                data-field={`${prefix}.a.${i}`}
              >
                {t(c, `${prefix}.a.${i}`, item.a)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
