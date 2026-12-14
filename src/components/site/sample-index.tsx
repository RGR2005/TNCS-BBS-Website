"use client";

import { useState } from "react";
import { Reveal } from "./motion";
import { SheetMark } from "./sheet-mark";
import { SheetViewer, type SheetItem } from "./sheet-viewer";
import { t, type Copy } from "@/lib/copy";

export type SampleDoc = SheetItem & { categoryId: number };

/**
 * The document index. Cards are plain buttons: no anchor points at the
 * original file, so there is nothing in the page to "Save link as". Opening a
 * card hands the same list to the sample room, which keeps arrow-key paging
 * inside the category and returns to the index on close.
 */
export function SampleIndex({ docs, copy }: { docs: SampleDoc[]; copy: Copy }) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <ul className="sample-doc-grid" role="list">
        {docs.map((doc, index) => (
          <Reveal key={doc.id} as="li" delay={Math.min(index, 6) * 50} className="h-full">
            <button
              type="button"
              onClick={() => setOpen(index)}
              className="sample-doc-card group"
              aria-label={`View ${doc.title} in the sample room`}
            >
              <span className="sample-doc-plate">
                {doc.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={doc.preview}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    onContextMenu={(event) => event.preventDefault()}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <SheetMark />
                )}
                <span className="sample-kind">{doc.kind}</span>
                <span className="sample-viewonly" aria-hidden="true">
                  View only
                </span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col p-4">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] uppercase tracking-[0.14em] text-faint">
                  <span className="text-accent">{doc.category}</span>
                  <span aria-hidden>·</span>
                  <span className="truncate">{doc.set}</span>
                </span>
                <span className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug text-ink">
                  <span data-field={`samples.doc.${doc.id}.title`}>
                    {t(copy, `samples.doc.${doc.id}.title`, doc.title)}
                  </span>
                </span>
                <span className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-[11px] tabular-nums text-faint">
                  <span>{doc.sheetNo || "Sheet —"}</span>
                  <span aria-hidden>·</span>
                  <span>{doc.size}</span>
                  <span className="ml-auto text-accent">
                    <span data-field="samples.doc.action">
                      {t(copy, "samples.doc.action", "Open")}
                    </span>{" "}
                    <span aria-hidden>→</span>
                  </span>
                </span>
              </span>
            </button>
          </Reveal>
        ))}
      </ul>

      {open !== null ? (
        <SheetViewer
          key={docs[open].id}
          files={docs}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
          context="Document index · every sheet is a watermarked, read-only sample."
        />
      ) : null}
    </>
  );
}
