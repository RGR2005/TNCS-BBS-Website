import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/page-hero";
import { getEditContent } from "@/lib/content";
import { editFlag, perRequest } from "@/lib/per-request";
import { STATIC_EXPORT } from "@/lib/static-mode";
import { t } from "@/lib/copy";
import { SheetGallery } from "@/components/site/sheet-gallery";
import {
  childrenOf,
  folderTrail,
  formatBytes,
  libraryTotals,
  listFolders,
  listPublishedMedia,
  publishedFolders,
} from "@/lib/media";
import { listCategories } from "@/lib/sample-categories";
import { getControl } from "@/lib/control";
import { toSheetItem } from "@/lib/sample-docs";

/** Every published set, so the static export writes one page per folder. */
export async function generateStaticParams(): Promise<Array<{ folder: string }>> {
  // Only the static export needs the list; the live server renders on request.
  if (!STATIC_EXPORT) return [];
  return publishedFolders(await listFolders()).map((folder) => ({ folder: folder.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ folder: string }>;
}): Promise<Metadata> {
  const { folder: slug } = await params;
  const folder = publishedFolders(await listFolders()).find((item) => item.slug === slug);
  if (!folder) return { title: "Sample set not found" };
  return {
    title: `${folder.name} — sample set`,
    description: folder.description || `Sample files in the ${folder.name} set.`,
  };
}

export default async function SampleFolderPage({
  params,
  searchParams,
}: {
  params: Promise<{ folder: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  await perRequest();
  const [{ folder: slug }, edit] = await Promise.all([params, editFlag(searchParams)]);
  if (!(await getControl()).features.samples) notFound();
  const c = await getEditContent(edit);

  const [folders, categories] = await Promise.all([listFolders(), listCategories()]);
  const visible = publishedFolders(folders);
  const folder = visible.find((item) => item.slug === slug);
  if (!folder) notFound();

  const visibleIds = new Set(visible.map((item) => item.id));
  const trail = folderTrail(folders, folder.id).filter((item) => visibleIds.has(item.id));
  const files = await listPublishedMedia(folder.id);
  const subs = childrenOf(visible, folder.id);
  const totals = libraryTotals(folders);
  const bytes = totals.get(folder.id)?.bytes ?? 0;
  const category = categories.find((item) => item.id === folder.categoryId) ?? null;

  return (
    <>
      <PageHero
        eyebrow={<span data-field="samples.folder.eyebrow">{t(c, "samples.folder.eyebrow", "Sample set")}</span>}
        title={<span data-field="samples.folder.title">{folder.name}</span>}
        lead={<span data-field="samples.folder.lead">{folder.description}</span>}
        trail={[
          { label: "Home", href: "/" },
          { label: "Samples", href: "/samples" },
          ...trail.slice(0, -1).map((item) => ({ label: item.name, href: `/samples/${item.slug}` })),
          { label: folder.name },
        ]}
        aside={
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-line pt-5">
            <p className="tnum">
              <span className="font-display text-2xl text-ink">{files.length}</span>
              <span className="ml-2 text-[11px] uppercase tracking-[0.16em] text-faint">
                <span data-field="samples.folder.countFiles">
                  {t(c, "samples.folder.countFiles", files.length === 1 ? "file" : "files")}
                </span>
              </span>
            </p>
            <p className="tnum">
              <span className="font-display text-2xl text-ink">{formatBytes(bytes)}</span>
              <span className="ml-2 text-[11px] uppercase tracking-[0.16em] text-faint">
                <span data-field="samples.folder.countSize">
                  {t(c, "samples.folder.countSize", "on file")}
                </span>
              </span>
            </p>
            <Link href="/samples" className="t-label text-accent hover:underline">
              <span data-field="samples.folder.allSets">
                {t(c, "samples.folder.allSets", "All sets")}
              </span>
            </Link>
          </div>
        }
      />

      <div className="shell">
        <p className="flex items-start gap-3 border-b border-line py-4 text-[12px] leading-relaxed text-faint">
          <span aria-hidden className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 bg-accent" />
          <span data-field="samples.folder.notice">
            {t(
              c,
              "samples.folder.notice",
              "Read-only sample. Every sheet opens in the sample room with a watermark; downloading is disabled because these are presentation examples, not issued drawings. The full set is shared on request."
            )}
          </span>
        </p>
      </div>

      {subs.length ? (
        <nav className="border-b border-line bg-bg-deep" aria-label="Subfolders">
          <div className="shell flex flex-wrap items-center gap-2 py-4">
            <span className="t-label mr-2 text-faint">
              <span data-field="samples.folder.inside">
                {t(c, "samples.folder.inside", "Inside this set")}
              </span>
            </span>
            {subs.map((sub) => (
              <Link key={sub.id} href={`/samples/${sub.slug}`} className="sample-chip">
                <span data-field={`samples.set.${sub.slug}.name`}>
                  {t(c, `samples.set.${sub.slug}.name`, sub.name)}
                </span>
                <span className="text-faint"> {totals.get(sub.id)?.files ?? 0}</span>
              </Link>
            ))}
          </div>
        </nav>
      ) : null}

      <section className="shell py-14 md:py-20">
        {files.length ? (
          <SheetGallery
            copy={c}
            setName={folder.name}
            category={category?.name}
            files={files.map((file) => toSheetItem(file, folder, category?.name ?? ""))}
          />
        ) : (
          <div className="max-w-2xl border border-line bg-surface p-8">
            <p className="t-eyebrow text-accent" data-field="samples.folder.empty">
              {t(c, "samples.folder.empty", "This set is being filled")}
            </p>
            <p className="mt-3 text-base leading-relaxed text-muted">
              <span data-field="samples.folder.emptyBody">
                {t(
                  c,
                  "samples.folder.emptyBody",
                  "Files for this set are still being checked. Ask us for a sample from your own drawings and we will send one back."
                )}
              </span>
            </p>
            <Link href="/contact#quote" className="btn btn-primary mt-6">
              <span data-field="samples.folder.emptyCta">
                {t(c, "samples.folder.emptyCta", "Ask for a sample")}
              </span>
            </Link>
          </div>
        )}
      </section>

      <section className="border-t border-line bg-bg-deep">
        <div className="shell flex flex-col gap-5 py-12 md:flex-row md:items-center md:justify-between">
          <p className="max-w-xl text-base leading-relaxed text-ink-2">
            <span data-field="samples.folder.closing">
              {t(
                c,
                "samples.folder.closing",
                "Every file in this set opens as a watermarked sample. Use it to judge how we set out a sheet, not as an issued drawing — the signed set for a project is shared on request."
              )}
            </span>
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/samples" className="btn btn-ghost">
              <span data-field="samples.folder.backToLibrary">
                {t(c, "samples.folder.backToLibrary", "Back to the library")}
              </span>
            </Link>
            <Link href="/contact#quote" className="btn btn-primary">
              <span data-field="samples.folder.startEnquiry">
                {t(c, "samples.folder.startEnquiry", "Discuss your project")}
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

