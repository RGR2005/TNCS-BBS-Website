"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Reveal } from "./motion";
import { SheetMark } from "./sheet-mark";
import { SampleIndex, type SampleDoc } from "./sample-index";
import { t, type Copy } from "@/lib/copy";

export type LibrarySet = {
  id: number;
  slug: string;
  name: string;
  description: string;
  cover: string;
  files: number;
  categoryId: number;
};

export type LibraryCategory = {
  id: number;
  slug: string;
  name: string;
  description: string;
};

/**
 * The public sample library: one category filter in the header, then two
 * sections that both obey it — the sets, and every document in those sets.
 * Keeping the filter above the fold means a client can go straight to
 * "Estimation detailing" or "Bar bending schedules" without scrolling past
 * the other families.
 */
export function SampleLibrary({
  categories,
  sets,
  docs,
  copy,
  initialCategory,
}: {
  categories: LibraryCategory[];
  sets: LibrarySet[];
  docs: SampleDoc[];
  copy: Copy;
  /** Category id from ?cat=<slug>, so a service page can land here filtered. */
  initialCategory?: number;
}) {
  const [active, setActive] = useState<number | "all">(
    initialCategory && categories.some((item) => item.id === initialCategory)
      ? initialCategory
      : "all",
  );
  const category = categories.find((item) => item.id === active) ?? null;

  const shownSets = useMemo(
    () => (active === "all" ? sets : sets.filter((set) => set.categoryId === active)),
    [active, sets],
  );
  const shownDocs = useMemo(
    () => (active === "all" ? docs : docs.filter((doc) => doc.categoryId === active)),
    [active, docs],
  );

  const counts = useMemo(() => {
    const map = new Map<number, { sets: number; docs: number }>();
    for (const item of categories) {
      map.set(item.id, {
        sets: sets.filter((set) => set.categoryId === item.id).length,
        docs: docs.filter((doc) => doc.categoryId === item.id).length,
      });
    }
    return map;
  }, [categories, docs, sets]);

  return (
    <div className="sample-library">
      <div className="sample-filter-bar">
        <div className="shell">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-3">
            <p className="t-label shrink-0 text-faint">
              <span data-field="samples.filter.label">
                {t(copy, "samples.filter.label", "Filter by category")}
              </span>
            </p>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2" role="group" aria-label="Filter samples by category">
              <button
                type="button"
                onClick={() => setActive("all")}
                aria-pressed={active === "all"}
                className="sample-filter"
              >
                <span data-field="samples.filter.all">{t(copy, "samples.filter.all", "All samples")}</span>
                <span className="sample-filter-count">{sets.length}</span>
              </button>
              {categories.map((item) => {
                const count = counts.get(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActive(item.id)}
                    aria-pressed={active === item.id}
                    className="sample-filter"
                  >
                    {item.name}
                    <span className="sample-filter-count">{count?.sets ?? 0}</span>
                  </button>
                );
              })}
            </div>
            <p className="shrink-0 text-[10px] uppercase tracking-[0.14em] text-faint" aria-live="polite">
              {shownSets.length} {shownSets.length === 1 ? "set" : "sets"} · {shownDocs.length}{" "}
              {shownDocs.length === 1 ? "document" : "documents"}
            </p>
          </div>
          {category ? (
            <p className="border-t border-line py-2.5 text-[12px] leading-relaxed text-muted">
              {category.description}
            </p>
          ) : null}
        </div>
      </div>

      <section className="shell sample-library-section" aria-labelledby="samples-sets">
        <div className="sample-library-head">
          <div>
            <h2 id="samples-sets" className="t-eyebrow text-accent">
              <span data-field="samples.cat.title">
                {t(copy, "samples.cat.title", "01 · Sample sets")}
              </span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              <span data-field="samples.cat.lead">
                {t(
                  copy,
                  "samples.cat.lead",
                  category
                    ? `${category.name} sets. Open one to read every sheet in the set.`
                    : "Sets grouped by what the package is for. Pick a category in the header to narrow both sections.",
                )}
              </span>
            </p>
          </div>
          <p className="sample-library-count">
            <span className="font-display text-3xl text-ink">{shownSets.length}</span>
            <span className="ml-2 text-[10px] uppercase tracking-[0.16em] text-faint">
              {shownSets.length === 1 ? "set" : "sets"}
            </span>
          </p>
        </div>

        {shownSets.length ? (
          <ul className="sample-set-grid" role="list">
            {shownSets.map((set, index) => (
              <Reveal key={set.id} as="li" delay={Math.min(index, 5) * 50} className="flex">
                <SetCard set={set} copy={copy} />
              </Reveal>
            ))}
          </ul>
        ) : (
          <OnRequest category={category} copy={copy} />
        )}
      </section>

      <section className="shell sample-library-section" aria-labelledby="samples-documents">
        <div className="sample-library-head">
          <div>
            <h2 id="samples-documents" className="t-eyebrow text-accent">
              <span data-field="samples.docs.title">
                {t(copy, "samples.docs.title", "02 · Document views")}
              </span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              <span data-field="samples.docs.lead">
                {t(
                  copy,
                  "samples.docs.lead",
                  "Every sheet behind the sets above. Open one and move the cursor over it: zoom follows the pointer, the crosshair reports the sheet coordinates, and the navigator shows where you are.",
                )}
              </span>
            </p>
          </div>
          <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-faint">
            <span className="sample-room-dot" aria-hidden />
            <span data-field="samples.docs.locked">
              {t(copy, "samples.docs.locked", "Read-only · watermarked · no downloads")}
            </span>
          </p>
        </div>

        {shownDocs.length ? (
          <SampleIndex docs={shownDocs} copy={copy} />
        ) : (
          <div className="mt-8 max-w-2xl border border-dashed border-line-strong bg-surface p-8 md:p-10">
            <p className="t-eyebrow text-accent">
              <span data-field="samples.docs.emptyTitle">
                {t(copy, "samples.docs.emptyTitle", "No documents in this category yet")}
              </span>
            </p>
            <p className="mt-4 text-lg leading-relaxed text-ink-2">
              <span data-field="samples.docs.emptyBody">
                {t(
                  copy,
                  "samples.docs.emptyBody",
                  "The first set for this category is being checked before it is published. Ask for a sample with your own drawing set and we will send one back.",
                )}
              </span>
            </p>
            <Link href="/contact#quote" className="btn btn-primary mt-6">
              <span data-field="samples.docs.emptyCta">
                {t(copy, "samples.docs.emptyCta", "Ask for a sample")}
              </span>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

function SetCard({ set, copy }: { set: LibrarySet; copy: Copy }) {
  return (
    <Link href={`/samples/${set.slug}`} className="sample-card group h-full">
      <div className="sample-plate">
        {set.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={set.cover}
            alt=""
            loading="lazy"
            draggable={false}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <SheetMark />
        )}
        <span className="sample-tag">
          {set.files} {set.files === 1 ? "file" : "files"}
        </span>
        <span className="sample-viewonly" aria-hidden="true">
          View only
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="t-label text-faint">
          <span data-field="samples.card.label">{t(copy, "samples.card.label", "Sample set")}</span>
        </p>
        <h3 className="mt-2 font-display text-xl leading-tight text-ink transition group-hover:text-accent">
          <span data-field={`samples.set.${set.slug}.name`}>
            {t(copy, `samples.set.${set.slug}.name`, set.name)}
          </span>
        </h3>
        {set.description ? (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
            <span data-field={`samples.set.${set.slug}.description`}>
              {t(copy, `samples.set.${set.slug}.description`, set.description)}
            </span>
          </p>
        ) : null}
        <span className="t-label mt-auto flex items-center gap-2 pt-5 text-accent">
          <span data-field="samples.card.action">{t(copy, "samples.card.action", "Open the set")}</span>
          <span aria-hidden>→</span>
        </span>
      </div>
    </Link>
  );
}

function OnRequest({ category, copy }: { category: LibraryCategory | null; copy: Copy }) {
  const slug = category?.slug ?? "all";
  return (
    <div className="sample-request">
      <div>
        <p className="t-label text-accent">
          <span data-field={`samples.request.${slug}.label`}>
            {t(copy, `samples.request.${slug}.label`, "Issued per project")}
          </span>
        </p>
        <p className="mt-3 max-w-md font-display text-2xl leading-tight text-ink">
          <span data-field={`samples.request.${slug}.title`}>
            {t(
              copy,
              `samples.request.${slug}.title`,
              category?.slug === "estimation-detailing"
                ? "Estimation sheets are quoted from your drawing set"
                : "The first set for this category is being checked",
            )}
          </span>
        </p>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
          <span data-field={`samples.request.${slug}.body`}>
            {t(
              copy,
              `samples.request.${slug}.body`,
              category?.slug === "estimation-detailing"
                ? "Send one member, a group of members or a whole package. We return a sample take-off with bar lists, lengths and weights by member so the pricing is checked against a sheet, not a guess."
                : "This category is empty until a checked set is published. Ask for a sample from your own drawings and we will send one back with a written scope.",
            )}
          </span>
        </p>
      </div>
      <Link href="/contact#quote" className="btn btn-primary h-11 shrink-0 px-5 text-[11px]">
        <span data-field={`samples.request.${slug}.cta`}>
          {t(copy, `samples.request.${slug}.cta`, "Ask for this sample")}
        </span>
      </Link>
    </div>
  );
}
