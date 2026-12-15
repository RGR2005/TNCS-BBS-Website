import type { SheetItem } from "@/components/site/sheet-viewer";
import {
  fileKind,
  formatBytes,
  isImage,
  listFolders,
  listPublishedMedia,
  publishedFolders,
  type Folder,
  type MediaFile,
} from "@/lib/media";
import { getCategoryBySlug, type SampleCategory } from "@/lib/sample-categories";
import { sampleImageUrl } from "@/lib/static-mode";

/**
 * One mapping from a stored file to the shape the sample room reads. The set
 * page, the library index and the service pages all go through it, so a file
 * shows the same preview, size and view-only state wherever it is listed.
 */
export function toSheetItem(file: MediaFile, folder: Folder, category: string): SheetItem {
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
  };
}

export type CategoryDoc = SheetItem & { folderId: number; folderSlug: string };

export type CategorySet = {
  folder: Folder;
  count: number;
  cover: string;
  coverAlt: string;
  docs: CategoryDoc[];
};

export type CategoryDocuments = {
  category: SampleCategory | null;
  folders: Folder[];
  sets: CategorySet[];
  docs: CategoryDoc[];
};

/**
 * Every published document filed under one sample category, in library order
 * (category → folder → sheet). Empty when the category has no published set,
 * which the caller shows as the standing preview instead of an empty frame.
 */
export type CategoryGroup = {
  category: SampleCategory;
  sets: CategorySet[];
  docs: CategoryDoc[];
};

export type CategoryLibrary = {
  groups: CategoryGroup[];
  sets: CategorySet[];
  docs: CategoryDoc[];
};

/**
 * Several categories read as one library, for a service page that answers for
 * more than one family (the estimation studio carries take-off sets and bar
 * bending schedules). Categories keep the order the service lists them in, and
 * an unpublished category drops out whole — a switched-off family never leaks
 * onto the site through a published folder.
 */
export async function documentsForCategories(slugs: string[]): Promise<CategoryLibrary> {
  const seen = new Set<string>();
  const groups: CategoryGroup[] = [];
  for (const slug of slugs) {
    if (seen.has(slug)) continue;
    seen.add(slug);
    const library = await documentsForCategory(slug);
    if (!library.category?.published) continue;
    groups.push({ category: library.category, sets: library.sets, docs: library.docs });
  }
  return {
    groups,
    sets: groups.flatMap((group) => group.sets),
    docs: groups.flatMap((group) => group.docs),
  };
}

export async function documentsForCategory(slug: string): Promise<CategoryDocuments> {
  const category = await getCategoryBySlug(slug);
  if (!category) return { category: null, folders: [], sets: [], docs: [] };
  const folders = publishedFolders(await listFolders()).filter(
    (folder) => folder.categoryId === category.id
  );
  const files = await Promise.all(folders.map((folder) => listPublishedMedia(folder.id)));
  const docs = folders.flatMap((folder, index) =>
    files[index].map((file) => ({
      ...toSheetItem(file, folder, category.name),
      folderId: folder.id,
      folderSlug: folder.slug,
    }))
  );
  const sets = folders
    .map((folder) => {
      const inside = docs.filter((doc) => doc.folderId === folder.id);
      return {
        folder,
        count: inside.length,
        cover: inside.find((doc) => doc.preview)?.preview ?? "",
        coverAlt: inside[0]?.alt ?? inside[0]?.title ?? folder.name,
        docs: inside,
      };
    })
    .filter((set) => set.count > 0);
  return { category, folders, sets, docs };
}
