"use client";

import { useState } from "react";
import { Reveal } from "./motion";
import { SheetMark } from "./sheet-mark";
import { SheetViewer, type SheetItem } from "./sheet-viewer";
import { t, type Copy } from "@/lib/copy";

/**
 * Read-only sample gallery. Every plate opens the sample room; there is no
 * download control and no embedded PDF viewer, because either one would hand
 * the original file to the browser.
 */
export function SheetGallery({
  files,
  setName,
  category,
  copy,
}: {
  files: SheetItem[];
  setName?: string;
  category?: string;
  copy?: Copy;
}) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <ul className="sample-sheets">
        {files.map((file, index) => (
          <Reveal key={file.id} as="li" delay={Math.min(index * 50, 300)}>
            <article className="sample-sheet">
              <button
                type="button"
                onClick={() => setOpen(index)}
                className="sample-sheet-plate cursor-zoom-in text-left"
                aria-label={
                  setName && file.sheetNo
                    ? `View ${setName} sheet ${file.sheetNo}`
                    : `View ${file.title || file.name}`
                }
              >
                {file.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={file.preview}
                    alt={file.alt || file.title || file.name}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    onContextMenu={(event) => event.preventDefault()}
                    className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                  />
                ) : (
                  <SheetMark />
                )}
                <span className="sample-kind">{file.kind}</span>
                <span className="sample-viewonly" aria-hidden="true">
                  <svg viewBox="0 0 16 16" width="9" height="9" fill="currentColor" aria-hidden="true">
                    <path d="M8 1a3 3 0 0 0-3 3v2H4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1V4a3 3 0 0 0-3-3Zm0 2a1 1 0 0 1 1 1v2H7V4a1 1 0 0 1 1-1Z" />
                  </svg>
                  View only
                </span>
              </button>

              <div className="flex flex-1 flex-col p-5">
                <p className="t-label flex items-center gap-2 text-faint">
                  {file.sheetNo ? (
                    <span className="text-accent">
                      <span data-field="samples.sheet.sheetLabel">
                        {t(copy, "samples.sheet.sheetLabel", "Sheet")}
                      </span>{" "}
                      {file.sheetNo}
                    </span>
                  ) : (
                    <span>
                      <span data-field="samples.sheet.fileLabel">
                        {t(copy, "samples.sheet.fileLabel", "File")}
                      </span>
                    </span>
                  )}
                  <span aria-hidden>·</span>
                  <span>{file.size}</span>
                </p>
                <h2 className="mt-2 text-[17px] font-semibold leading-snug text-ink">
                  <span data-field={`samples.sheet.${file.id}.title`}>
                    {t(copy, `samples.sheet.${file.id}.title`, file.title || file.name)}
                  </span>
                </h2>
                {file.description ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    <span data-field={`samples.sheet.${file.id}.description`}>
                      {t(copy, `samples.sheet.${file.id}.description`, file.description)}
                    </span>
                  </p>
                ) : null}
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                  <button
                    type="button"
                    onClick={() => setOpen(index)}
                    className="btn btn-ghost h-9 px-3 text-[11px]"
                  >
                    <span data-field="samples.sheet.open">
                      {t(copy, "samples.sheet.open", "Open in sample room")}
                    </span>
                  </button>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-faint">
                    <span data-field="samples.sheet.locked">
                      {t(copy, "samples.sheet.locked", "No download · watermarked")}
                    </span>
                  </span>
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </ul>

      {files.length ? (
        <div className="mt-10 overflow-x-auto border border-line bg-surface">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <caption className="t-label border-b border-line px-4 py-3 text-left text-faint">
              <span data-field="samples.table.caption">
                {t(copy, "samples.table.caption", "Files in this set")}
              </span>
            </caption>
            <thead>
              <tr className="t-label text-faint">
                <th className="px-4 py-2 font-normal">
                  <span data-field="samples.table.sheet">{t(copy, "samples.table.sheet", "Sheet")}</span>
                </th>
                <th className="px-4 py-2 font-normal">
                  <span data-field="samples.table.file">{t(copy, "samples.table.file", "File")}</span>
                </th>
                <th className="px-4 py-2 font-normal">
                  <span data-field="samples.table.type">{t(copy, "samples.table.type", "Type")}</span>
                </th>
                <th className="px-4 py-2 font-normal">
                  <span data-field="samples.table.size">{t(copy, "samples.table.size", "Size")}</span>
                </th>
                <th className="px-4 py-2 text-right font-normal">
                  <span data-field="samples.table.action">{t(copy, "samples.table.action", "View")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {files.map((file, index) => (
                <tr key={file.id} className="border-t border-line text-sm text-ink-2">
                  <td className="px-4 py-3 tabular-nums text-faint">{file.sheetNo || "—"}</td>
                  <td className="px-4 py-3">
                    <span className="font-medium text-ink">
                      <span data-field={`samples.sheet.${file.id}.title`}>
                        {t(copy, `samples.sheet.${file.id}.title`, file.title || file.name)}
                      </span>
                    </span>
                    {file.description ? (
                      <span className="mt-0.5 block line-clamp-1 text-[12px] text-faint">
                        <span data-field={`samples.sheet.${file.id}.description`}>
                          {t(copy, `samples.sheet.${file.id}.description`, file.description)}
                        </span>
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-faint">{file.kind}</td>
                  <td className="px-4 py-3 tabular-nums text-faint">{file.size}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setOpen(index)}
                      className="text-[11px] uppercase tracking-[0.12em] text-accent hover:text-ink"
                    >
                      <span data-field="samples.sheet.open">
                        {t(copy, "samples.sheet.open", "View")}
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {open !== null ? (
        <SheetViewer
          key={files[open].id}
          files={files}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
          context={category ? `${category} · read-only sample` : undefined}
        />
      ) : null}
    </>
  );
}
