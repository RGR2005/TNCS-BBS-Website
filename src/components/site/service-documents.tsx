"use client";

import { useState } from "react";
import { t, type Copy } from "@/lib/copy";
import type { CategorySet, CategoryDoc } from "@/lib/sample-docs";
import { SheetViewer } from "./sheet-viewer";

/** One sheet open in the reading room, with the folder it belongs to. */
type ViewState = { docs: CategoryDoc[]; index: number; context: string } | null;

/** One sample category as this service lists it. */
export type DocumentGroup = { slug: string; name: string; sets: CategorySet[] };

/**
 * The documents behind one service, as folders that open in place: a folder
 * row expands to its sheets, and a sheet opens the reading room over this page
 * — view-only, cursor zoom, no raw file address. Nothing here leaves /services.
 *
 * A service can answer for more than one category (the estimation studio carries
 * take-off sets and bar bending schedules), so the rows are flat and each one
 * names its category when there is more than one.
 */
export function ServiceDocuments({
  copy,
  groups,
  caption,
  captionField,
}: {
  copy: Copy;
  groups: DocumentGroup[];
  caption: string;
  captionField: string;
}) {
  const rows = groups.flatMap((group) =>
    group.sets.map((set) => ({ set, category: group.name, slug: group.slug }))
  );
  const [openFolder, setOpenFolder] = useState<number | null>(rows[0]?.set.folder.id ?? null);
  const [view, setView] = useState<ViewState>(null);
  const noun = t(copy, "service.docs.noun", "documents");
  const named = groups.map((group) => group.name).filter(Boolean);
  const header = named.length ? named.join(" · ") : "Drawing samples";

  return (
    <section className="min-w-0">
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
        <p className="t-eyebrow flex min-w-0 items-center gap-2 text-accent">
          <span aria-hidden className="inline-block h-1.5 w-1.5 shrink-0 bg-accent" />
          <span className="truncate">{header}</span>
          <span className="shrink-0 text-faint">
            · {rows.length} {rows.length === 1 ? t(copy, "service.docs.setOne", "folder") : t(copy, "service.docs.sets", "folders")}
          </span>
        </p>
        <span className="t-label shrink-0 whitespace-nowrap text-faint">
          {t(copy, "service.docs.hint", "View only")}
        </span>
      </div>

      {rows.length ? (
        <ul className="mt-2 border-b border-line">
          {rows.map(({ set, category, slug }, index) => {
            const open = openFolder === set.folder.id;
            return (
              <li key={set.folder.id} className="border-t border-line first:border-t-0">
                <button
                  type="button"
                  onClick={() => setOpenFolder(open ? null : set.folder.id)}
                  aria-expanded={open}
                  className="group grid w-full cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:grid-cols-[auto_88px_1fr_auto]"
                >
                  <span className="t-label text-faint">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="hidden h-[62px] w-[88px] overflow-hidden border border-line bg-bone p-1 sm:block">
                    {set.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={set.cover}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[9px] uppercase tracking-[0.14em] text-muted">
                        Sheet
                      </span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-display text-[15px] uppercase tracking-[0.04em] text-ink transition-colors group-hover:text-accent sm:text-[17px]">
                      {set.folder.name}
                    </span>
                    <span className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[12px] text-faint">
                      <span>
                        {set.count}{" "}
                        {set.count === 1 ? t(copy, "service.docs.one", "document") : noun}
                      </span>
                      {named.length > 1 ? (
                        <span
                          data-category={slug}
                          className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted"
                        >
                          <span aria-hidden className="inline-block h-px w-3 bg-line" />
                          {category}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <span className="t-label shrink-0 whitespace-nowrap text-muted transition-colors group-hover:text-accent">
                    {open
                      ? t(copy, "service.docs.closeFolder", "Close")
                      : t(copy, "service.docs.openFolder", "Open folder")}
                    <span aria-hidden> {open ? "↑" : "↓"}</span>
                  </span>
                </button>

                {open ? (
                  <ul className="mb-4 border-l border-line pl-3 sm:ml-[104px]">
                    {set.docs.map((doc, docIndex) => (
                      <li key={doc.id} className="border-b border-line last:border-b-0">
                        <button
                          type="button"
                          onClick={() =>
                            setView({ docs: set.docs, index: docIndex, context: category })
                          }
                          className="group flex w-full cursor-pointer items-baseline justify-between gap-4 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          <span className="flex min-w-0 items-baseline gap-3">
                            <span className="t-label shrink-0 text-accent">
                              {doc.sheetNo || String(docIndex + 1).padStart(2, "0")}
                            </span>
                            <span className="truncate text-[13px] text-ink-2 transition-colors group-hover:text-accent">
                              {doc.title}
                            </span>
                          </span>
                          <span className="t-label shrink-0 text-faint transition-colors group-hover:text-accent">
                            {t(copy, "service.docs.view", "View")}
                            <span aria-hidden> ↗</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-2 border-b border-line py-8">
          <p className="text-[13px] leading-relaxed text-muted">
            {t(
              copy,
              "service.docs.empty",
              "No set is filed under this category yet. Ask the desk and a worked example is added.",
            )}
          </p>
          <a
            href="/contact"
            className="group mt-4 inline-flex items-center gap-2 border-b border-accent pb-1 text-[11px] uppercase tracking-[0.16em] text-accent transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {t(copy, "service.docs.emptyCta", "Request a worked example")}
            <span
              aria-hidden
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            >
              →
            </span>
          </a>
        </div>
      )}

      <p className="mt-3 text-[12px] leading-relaxed text-faint" data-field={captionField}>
        {caption}
      </p>

      {view ? (
        <SheetViewer
          files={view.docs}
          index={view.index}
          onIndex={(next) => setView({ docs: view.docs, index: next, context: view.context })}
          onClose={() => setView(null)}
          context={view.context}
        />
      ) : null}
    </section>
  );
}
