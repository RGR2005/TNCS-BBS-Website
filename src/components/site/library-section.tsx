import Link from "next/link";
import { ArrowRight, SectionHead } from "./ui";
import { Reveal } from "./motion";
import { SheetMark } from "./sheet-mark";
import { t as text, type Copy } from "@/lib/copy";
import {
  childrenOf,
  descendantIds,
  formatBytes,
  libraryTotals,
  listFolders,
  listPublishedMedia,
  previewFor,
  publishedFolders,
  type Folder,
} from "@/lib/media";

async function coverFor(folder: Folder, folders: Folder[]): Promise<string> {
  if (folder.coverPath) return folder.coverPath;
  const ids = [folder.id, ...descendantIds(folders, folder.id)];
  for (const id of ids) {
    const image = (await listPublishedMedia(id)).find((file) => file.mime.startsWith("image/"));
    if (image) return previewFor(image);
  }
  return "";
}

function NestedSets({
  parentId,
  visible,
  totals,
  depth = 0,
}: {
  parentId: number;
  visible: Folder[];
  totals: ReturnType<typeof libraryTotals>;
  depth?: number;
}) {
  const children = childrenOf(visible, parentId);
  if (!children.length || depth > 2) return null;
  return (
    <ul className={depth ? "mt-2 space-y-1.5 border-l border-line pl-4" : "mt-3 space-y-1.5"}>
      {children.map((child) => {
        const files = totals.get(child.id)?.files ?? 0;
        return (
          <li key={child.id}>
            <Link
              href={`/samples/${child.slug}`}
              className="group flex items-baseline justify-between gap-3 text-[12px] text-muted transition-colors hover:text-accent"
            >
              <span className="truncate">{child.name}</span>
              <span className="shrink-0 tabular-nums text-[11px] text-faint">
                {files} {files === 1 ? "file" : "files"}
              </span>
            </Link>
            <NestedSets parentId={child.id} visible={visible} totals={totals} depth={depth + 1} />
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The folders that actually exist in the file library, straight from the
 * media table — nothing here is a hand-written list of example sets.
 */
export async function LibrarySection({ copy }: { copy?: Copy }) {
  const folders = await listFolders();
  const visible = publishedFolders(folders);
  const tops = childrenOf(visible, null);
  const totals = libraryTotals(folders);
  if (!tops.length) return null;
  const covers = await Promise.all(tops.map((folder) => coverFor(folder, folders)));

  return (
    <section id="library" className="shell scroll-mt-24 py-20 md:py-28">
      <SectionHead
        fields={{
          eyebrow: {
            key: "home.library.eyebrow",
            text: text(copy, "home.library.eyebrow", "07 — The sample library"),
          },
          title: [
            {
              key: "home.library.heading",
              text: text(copy, "home.library.heading", "Sets you can open today"),
            },
          ],
          lead: {
            key: "home.library.lead",
            text: text(
              copy,
              "home.library.lead",
              "Every folder in the library, with the sheets, schedules and downloads inside it — kept in step with what the studio has released."
            ),
          },
          accent: true,
        }}
        action={
          <Link href="/samples" className="btn btn-ghost">
            <span data-field="home.library.cta">
              {text(copy, "home.library.cta", "Open the library")}
            </span>
            <ArrowRight size={14} />
          </Link>
        }
      />

      <ul className="mt-12 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {tops.map((folder, index) => {
          const cover = covers[index];
          const files = totals.get(folder.id)?.files ?? 0;
          const bytes = totals.get(folder.id)?.bytes ?? 0;
          return (
            <Reveal key={folder.id} as="li" delay={index * 60} className="h-full">
              <div className="sample-card group h-full">
                <Link href={`/samples/${folder.slug}`} className="block">
                  <div className="sample-plate">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <SheetMark />
                    )}
                    <span className="sample-tag">
                      {files} {files === 1 ? "file" : "files"}
                      {bytes ? ` · ${formatBytes(bytes)}` : ""}
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="t-label leading-relaxed text-faint">
                      <span data-field="home.library.cardLabel">
                        {text(copy, "home.library.cardLabel", "Sample set")}
                      </span>
                    </p>
                    <h3 className="mt-3 font-display text-xl leading-tight text-ink transition group-hover:text-accent">
                      <span data-field={`samples.set.${folder.slug}.name`}>
                        {text(copy, `samples.set.${folder.slug}.name`, folder.name)}
                      </span>
                    </h3>
                    {folder.description ? (
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                        <span data-field={`samples.set.${folder.slug}.description`}>
                          {text(copy, `samples.set.${folder.slug}.description`, folder.description)}
                        </span>
                      </p>
                    ) : null}
                  </div>
                </Link>
                <div className="px-5 pb-5">
                  <NestedSets parentId={folder.id} visible={visible} totals={totals} />
                </div>
              </div>
            </Reveal>
          );
        })}
      </ul>
    </section>
  );
}
