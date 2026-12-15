import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/page-hero";
import { getEditContent } from "@/lib/content";
import { perRequest } from "@/lib/per-request";
import { STATIC_EXPORT, sampleImageUrl } from "@/lib/static-mode";
import { t } from "@/lib/copy";
import { SampleLibrary, type LibraryCategory, type LibrarySet } from "@/components/site/sample-library";
import type { SampleDoc } from "@/components/site/sample-index";
import {
  fileKind,
  formatBytes,
  isImage,
  libraryTotals,
  listFolders,
  listPublishedMedia,
  publishedFolders,
  type Folder,
  type MediaFile,
} from "@/lib/media";
import { listCategories } from "@/lib/sample-categories";
import { getControl } from "@/lib/control";
import { CustomSections } from "@/components/site/custom-sections";

export const metadata: Metadata = {
  title: "Drawing samples — estimation, rebar detailing and bar bending schedules",
  description:
    "Read-only sample sheets from BBS Rebar, filtered by category: rebar detailing, estimation take-off and bar bending schedules. Open any sheet in the sample room with cursor-guided zoom; downloads are disabled.",
  alternates: { canonical: "/samples" },
};

function coverFor(folder: Folder, files: MediaFile[]): string {
  if (folder.coverPath) return sampleImageUrl(["cover", folder.id, "preview"]);
  const first = files.find((file) => isImage(file.mime) || file.previewPath);
  return first ? sampleImageUrl([first.id, "preview"]) : "";
}

function docFor(file: MediaFile, folder: Folder, category: string, categoryId: number): SampleDoc {
  const pdf = file.mime === "application/pdf";
  const hasPreview = Boolean(file.previewPath) || isImage(file.mime);
  return {
    id: file.id,
    title: file.title || file.name,
    name: file.name,
    sheetNo: file.sheetNo,
    size: formatBytes(file.bytes),
    description: file.description,
    alt: file.alt,
    preview: hasPreview ? sampleImageUrl([file.id, "preview"]) : "",
    full: !pdf && isImage(file.mime) ? sampleImageUrl([file.id, "full"]) : "",
    kind: fileKind(file.mime, file.path),
    isPdf: pdf,
    set: folder.name,
    category,
    categoryId,
  };
}

export default async function SamplesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; cat?: string }>;
}) {
  await perRequest();
  const control = await getControl();
  if (!control.features.samples) notFound();
  // The static export has no query string at build time; it opens on "all".
  const query: { edit?: string; cat?: string } = STATIC_EXPORT ? {} : await searchParams;
  const c = await getEditContent(query.edit);

  const [folders, allCategories] = await Promise.all([listFolders(), listCategories()]);
  const visible = publishedFolders(folders);
  const totals = libraryTotals(folders);
  const categories = allCategories.filter((category) => category.published);
  const categoryOf = new Map(categories.map((category) => [category.id, category]));
  const filesOf = new Map(
    await Promise.all(visible.map(async (folder) => [folder.id, await listPublishedMedia(folder.id)] as const))
  );

  const libraryCategories: LibraryCategory[] = categories.map((category) => ({
    id: category.id,
    slug: category.slug,
    name: category.name,
    description: category.description,
  }));

  const sets: LibrarySet[] = visible.map((folder) => ({
    id: folder.id,
    slug: folder.slug,
    name: folder.name,
    description: folder.description,
    cover: coverFor(folder, filesOf.get(folder.id) ?? []),
    files: totals.get(folder.id)?.files ?? folder.fileCount,
    categoryId: categoryOf.has(folder.categoryId) ? folder.categoryId : 0,
  }));

  const docs: SampleDoc[] = visible.flatMap((folder) => {
    const category = categoryOf.get(folder.categoryId);
    return (filesOf.get(folder.id) ?? []).map((file) =>
      docFor(file, folder, category?.name ?? "Sample set", category?.id ?? 0),
    );
  });

  if (!control.features.samples) {
    return (
      <section className="shell py-16 md:py-24">
        <div className="max-w-2xl border border-line bg-surface p-8 md:p-10">
          <p className="t-eyebrow text-accent">Sample room</p>
          <h1 className="t-display mt-4 text-3xl uppercase leading-none tracking-tight md:text-5xl">
            The sample room is closed for now
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-2">
            Sheets are being updated and will be back shortly. Send your brief in the meantime and
            we will reply with a sample that matches it.
          </p>
          <Link href="/contact#quote" className="btn btn-primary mt-7">
            Ask for a sample
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <PageHero
        eyebrow={
          <span data-field="samples.eyebrow">{t(c, "samples.eyebrow", "Drawing samples")}</span>
        }
        title={
          <>
            <span data-field="samples.line1" className="display-line">
              {t(c, "samples.line1", "Read the sheet")}
            </span>
            <span data-field="samples.line2" className="display-line display-line-dot">
              {t(c, "samples.line2", "before the brief")}
            </span>
          </>
        }
        lead={
          <span data-field="samples.lead">
            {t(
              c,
              "samples.lead",
              "Sample sets sorted the way a package is read: rebar detailing, estimation take-off and bar bending schedules. Choose a category in the header to filter both sections. Every sheet opens in the sample room at full size with a watermark — downloads are disabled, so the drawings stay ours until a project is signed."
            )}
          </span>
        }
        trail={[{ label: "Home", href: "/" }, { label: "Samples" }]}
        aside={
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-line pt-5">
            <p className="tnum">
              <span className="font-display text-2xl text-ink">{categories.length}</span>
              <span className="ml-2 text-[11px] uppercase tracking-[0.16em] text-faint">
                <span data-field="samples.countSets">
                  {t(c, "samples.countSets", categories.length === 1 ? "category" : "categories")}
                </span>
              </span>
            </p>
            <p className="tnum">
              <span className="font-display text-2xl text-ink">{visible.length}</span>
              <span className="ml-2 text-[11px] uppercase tracking-[0.16em] text-faint">
                <span data-field="samples.countLibraries">
                  {t(c, "samples.countLibraries", visible.length === 1 ? "sample set" : "sample sets")}
                </span>
              </span>
            </p>
            <p className="tnum">
              <span className="font-display text-2xl text-ink">{docs.length}</span>
              <span className="ml-2 text-[11px] uppercase tracking-[0.16em] text-faint">
                <span data-field="samples.countFiles">
                  {t(c, "samples.countFiles", docs.length === 1 ? "document" : "documents")}
                </span>
              </span>
            </p>
          </div>
        }
      />

      {visible.length ? (
        <>
          <div className="shell">
            <p className="flex items-start gap-3 border-y border-line py-4 text-[12px] leading-relaxed text-faint">
              <span aria-hidden className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 bg-accent" />
              <span data-field="samples.notice">
                {t(
                  c,
                  "samples.notice",
                  "View only. Sheets are served through a watermarked reader, downloads are switched off and no PDF is handed to the browser. Sample drawings show the drawing standard, not a project scope — the signed set is shared on request."
                )}
              </span>
            </p>
          </div>

          <SampleLibrary
            categories={libraryCategories}
            sets={sets}
            docs={docs}
            copy={c}
            initialCategory={categories.find((category) => category.slug === query.cat)?.id}
          />
        </>
      ) : (
        <section className="shell py-14 md:py-20">
          <div className="max-w-2xl border border-line bg-surface p-8 md:p-10">
            <p className="t-eyebrow text-accent">
              <span data-field="samples.empty.title">
                {t(c, "samples.empty.title", "Sets are being prepared")}
              </span>
            </p>
            <p className="mt-4 text-lg leading-relaxed text-ink-2" data-field="samples.empty.body">
              {t(
                c,
                "samples.empty.body",
                "The first sample sets are being checked before they go up. Ask for a sample with your brief and we will send one."
              )}
            </p>
            <Link href="/contact#quote" className="btn btn-primary mt-6">
              <span data-field="samples.empty.ctaPrimary">
                {t(c, "samples.empty.ctaPrimary", "Ask for a sample")}
              </span>
            </Link>
          </div>
        </section>
      )}
      <CustomSections page="samples" />
    </>
  );
}
