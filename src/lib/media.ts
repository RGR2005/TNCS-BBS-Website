import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { getDb, logAudit } from "@/lib/db";

export type Folder = {
  id: number;
  name: string;
  /** Unique, URL-safe handle used by /samples/<slug>. */
  slug: string;
  parentId: number | null;
  coverPath: string;
  description: string;
  sortOrder: number;
  published: boolean;
  /** Public sample category (sample_categories.id); 0 when unassigned. */
  categoryId: number;
  createdAt: string;
  /** Direct children only; use libraryTotals() for a folder's whole subtree. */
  fileCount: number;
  bytes: number;
};

export type MediaFile = {
  id: number;
  folderId: number | null;
  name: string;
  title: string;
  description: string;
  sheetNo: string;
  path: string;
  previewPath: string;
  mime: string;
  bytes: number;
  alt: string;
  sortOrder: number;
  published: boolean;
  createdAt: string;
};

type Row = Record<string, string | number | null>;

const UPLOAD_ROOT = resolve("public/uploads");

const ALLOWED = new Map<string, string>([
  [".pdf", "application/pdf"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".dwg", "application/acad"],
  [".dxf", "image/vnd.dxf"],
  [".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  [".csv", "text/csv"],
  [".zip", "application/zip"],
  [".txt", "text/plain"],
]);

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function slugify(value: string): string {
  const text = value
    .normalize("NFKD")
    .replace(/[^\w\s-]+/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 60);
  return text || "folder";
}

/** Stored slug when there is one, otherwise derived from the name, made unique across the library. */
function withSlugs(folders: Folder[]): Folder[] {
  const taken = new Set<string>();
  return folders.map((folder) => {
    const base = slugify(folder.slug || folder.name);
    let slug = base;
    let n = 2;
    while (taken.has(slug)) slug = `${base}-${n++}`;
    taken.add(slug);
    return { ...folder, slug };
  });
}

export function listFolders(): Folder[] {
  const rows = getDb()
    .prepare(
      `SELECT f.*, (SELECT COUNT(*) FROM media m WHERE m.folder_id = f.id) AS file_count,
              (SELECT COALESCE(SUM(m.bytes), 0) FROM media m WHERE m.folder_id = f.id) AS bytes
       FROM folders f ORDER BY f.sort_order ASC, f.name COLLATE NOCASE ASC`
    )
    .all() as Row[];
  return withSlugs(rows.map(toFolder));
}

export function getFolder(id: number): Folder | null {
  return listFolders().find((folder) => folder.id === id) ?? null;
}

export function getFolderBySlug(slug: string): Folder | null {
  return listFolders().find((folder) => folder.slug === slug) ?? null;
}

export function getMedia(id: number): MediaFile | null {
  const row = getDb().prepare("SELECT * FROM media WHERE id = ?").get(id) as Row | undefined;
  return row ? toMedia(row) : null;
}

function toFolder(row: Row): Folder {
  return {
    id: Number(row.id),
    name: String(row.name),
    slug: String(row.slug ?? ""),
    parentId: row.parent_id === null ? null : Number(row.parent_id),
    coverPath: String(row.cover_path ?? ""),
    description: String(row.description ?? ""),
    sortOrder: Number(row.sort_order ?? 0),
    published: Number(row.published ?? 1) === 1,
    categoryId: Number(row.category_id ?? 0),
    createdAt: String(row.created_at),
    fileCount: Number(row.file_count ?? 0),
    bytes: Number(row.bytes ?? 0),
  };
}

export function childrenOf(folders: Folder[], parentId: number | null): Folder[] {
  return folders.filter((folder) => folder.parentId === parentId);
}

/** Root first, the folder itself last. Empty when the id is unknown. */
export function folderTrail(folders: Folder[], id: number): Folder[] {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const trail: Folder[] = [];
  const guard = new Set<number>();
  let current = byId.get(id);
  while (current && !guard.has(current.id)) {
    guard.add(current.id);
    trail.unshift(current);
    const parentId = current.parentId;
    current = parentId === null ? undefined : byId.get(parentId);
  }
  return trail;
}

export function descendantIds(folders: Folder[], id: number): number[] {
  const found: number[] = [];
  const walk = (parentId: number) => {
    for (const child of folders.filter((folder) => folder.parentId === parentId)) {
      found.push(child.id);
      walk(child.id);
    }
  };
  walk(id);
  return found;
}

/** File and byte totals for every folder, counting its whole subtree. */
export function libraryTotals(folders: Folder[]): Map<number, { files: number; bytes: number }> {
  const totals = new Map<number, { files: number; bytes: number }>();
  for (const folder of folders) {
    const ids = [folder.id, ...descendantIds(folders, folder.id)];
    let files = 0;
    let bytes = 0;
    for (const id of ids) {
      const match = folders.find((item) => item.id === id);
      files += match?.fileCount ?? 0;
      bytes += match?.bytes ?? 0;
    }
    totals.set(folder.id, { files, bytes });
  }
  return totals;
}

/** Published folders whose parents are published too, so a hidden parent hides its children. */
export function publishedFolders(folders: Folder[]): Folder[] {
  const visible = new Set<number>();
  const walk = (parentId: number | null) => {
    for (const folder of folders.filter((item) => item.parentId === parentId && item.published)) {
      visible.add(folder.id);
      walk(folder.id);
    }
  };
  walk(null);
  return folders.filter((folder) => visible.has(folder.id));
}

export function listMedia(folderId: number | null): MediaFile[] {
  const statement =
    folderId === null
      ? getDb().prepare("SELECT * FROM media WHERE folder_id IS NULL ORDER BY sort_order ASC, name COLLATE NOCASE ASC")
      : getDb().prepare(
          "SELECT * FROM media WHERE folder_id = ? ORDER BY sort_order ASC, name COLLATE NOCASE ASC"
        );
  const rows = (folderId === null ? statement.all() : statement.all(folderId)) as Row[];
  return rows.map(toMedia);
}

export function listPublishedMedia(folderId: number | null): MediaFile[] {
  return listMedia(folderId).filter((file) => file.published);
}

function toMedia(row: Row): MediaFile {
  return {
    id: Number(row.id),
    folderId: row.folder_id === null ? null : Number(row.folder_id),
    name: String(row.name),
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    sheetNo: String(row.sheet_no ?? ""),
    path: String(row.path),
    previewPath: String(row.preview_path ?? ""),
    mime: String(row.mime),
    bytes: Number(row.bytes),
    alt: String(row.alt ?? ""),
    sortOrder: Number(row.sort_order ?? 0),
    published: Number(row.published ?? 1) === 1,
    createdAt: String(row.created_at),
  };
}

export function isImage(mime: string): boolean {
  return mime.startsWith("image/");
}

/**
 * A stable URL can keep serving a cached miss from before the file existed, which
 * shows as a broken image until a hard reload; the byte size busts that cache.
 */
export function versioned(path: string, bytes: number): string {
  return path ? `${path}?v=${bytes}` : "";
}

/** The still a client sees in a list: the chosen preview, the image itself, or nothing. */
export function previewFor(file: MediaFile): string {
  const base = file.previewPath || (isImage(file.mime) ? file.path : "");
  return versioned(base, file.bytes);
}

/**
 * A 400 dpi A3 scan is 16 megapixels and 1.3 MB — far too heavy to draw as a
 * 60 px thumbnail, where slow decodes and timeouts show up as a broken image.
 * Every uploaded image gets a 1400 px WebP beside it for lists and cards;
 * OPEN and DOWNLOAD still hand over the original.
 */
export async function makePreview(file: { path: string; mime: string }): Promise<string> {
  if (!file.mime.startsWith("image/") || file.mime === "image/svg+xml") return "";
  const root = resolve("public");
  const source = join(root, file.path.replace(/^\//, ""));
  const target = source.replace(/\.[a-z0-9]+$/i, "-preview.webp");
  try {
    const sharp = (await import("sharp")).default;
    await sharp(source).rotate().resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 82 }).toFile(target);
    return `/${target.slice(root.length + 1).split("\\").join("/")}`;
  } catch {
    return "";
  }
}

export function createFolder(
  name: string,
  parentId: number | null,
  actor: string,
  categoryId = 0
): number {
  const clean = name.trim().slice(0, 80) || "Untitled folder";
  const result = getDb()
    .prepare("INSERT INTO folders (name, parent_id, slug, category_id, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(clean, parentId, slugify(clean), categoryId > 0 ? categoryId : 0, new Date().toISOString());
  logAudit(actor, "folder.create", clean);
  return Number(result.lastInsertRowid);
}

export function renameFolder(id: number, name: string, actor: string): void {
  const clean = name.trim().slice(0, 80);
  if (!clean) return;
  getDb().prepare("UPDATE folders SET name = ? WHERE id = ?").run(clean, id);
  logAudit(actor, "folder.rename", `${id} → ${clean}`);
}

export type FolderPatch = {
  name?: string;
  slug?: string;
  description?: string;
  coverPath?: string;
  parentId?: number | null;
  sortOrder?: number;
  published?: boolean;
  categoryId?: number;
};

export function updateFolder(id: number, patch: FolderPatch, actor: string): void {
  const sets: string[] = [];
  const values: Array<string | number | null> = [];
  if (patch.name !== undefined) {
    const name = patch.name.trim().slice(0, 80);
    if (name) {
      sets.push("name = ?");
      values.push(name);
    }
  }
  if (patch.slug !== undefined) {
    sets.push("slug = ?");
    values.push(patch.slug.trim() === "" ? "" : slugify(patch.slug));
  }
  if (patch.description !== undefined) {
    sets.push("description = ?");
    values.push(patch.description.trim().slice(0, 600));
  }
  if (patch.coverPath !== undefined) {
    sets.push("cover_path = ?");
    values.push(patch.coverPath);
  }
  if (patch.parentId !== undefined) {
    sets.push("parent_id = ?");
    values.push(patch.parentId);
  }
  if (patch.sortOrder !== undefined) {
    sets.push("sort_order = ?");
    values.push(patch.sortOrder);
  }
  if (patch.published !== undefined) {
    sets.push("published = ?");
    values.push(patch.published ? 1 : 0);
  }
  if (patch.categoryId !== undefined) {
    sets.push("category_id = ?");
    values.push(patch.categoryId > 0 ? patch.categoryId : 0);
  }
  if (!sets.length) return;
  values.push(id);
  getDb().prepare(`UPDATE folders SET ${sets.join(", ")} WHERE id = ?`).run(...values);
  logAudit(actor, "folder.update", String(id));
}

export function deleteFolder(id: number, actor: string): void {
  const folders = listFolders();
  const ids = [id, ...descendantIds(folders, id)];
  for (const folderId of ids) {
    for (const file of listMedia(folderId)) {
      removeFileFromDisk(file.path);
      if (file.previewPath && file.previewPath !== file.path) removeFileFromDisk(file.previewPath);
    }
    getDb().prepare("DELETE FROM media WHERE folder_id = ?").run(folderId);
  }
  for (const folderId of ids) {
    const row = getDb().prepare("SELECT cover_path FROM folders WHERE id = ?").get(folderId) as
      | { cover_path: string }
      | undefined;
    if (row?.cover_path) removePreviewPair(row.cover_path);
    getDb().prepare("DELETE FROM folders WHERE id = ?").run(folderId);
  }
  logAudit(actor, "folder.delete", ids.join(","));
}

export function setFolderCover(id: number, path: string, actor: string): void {
  const row = getDb().prepare("SELECT cover_path FROM folders WHERE id = ?").get(id) as
    | { cover_path: string }
    | undefined;
  const previous = row?.cover_path ?? "";
  getDb().prepare("UPDATE folders SET cover_path = ? WHERE id = ?").run(path, id);
  if (previous && previous !== path) removePreviewPair(previous);
  logAudit(actor, "folder.cover", `${id} → ${path}`);
}

/** Folder covers live outside the library so they never show up as client files. */
export function saveFolderCover(input: { name: string; bytes: Uint8Array; mime: string }, actor: string): string {
  const ext = extname(input.name).toLowerCase();
  const mime = ALLOWED.get(ext);
  if (!mime || !mime.startsWith("image/")) {
    throw new Error("Pick a PNG, JPG, WebP or SVG cover image.");
  }
  if (input.bytes.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("Covers are capped at 25 MB.");
  }
  const dir = join(UPLOAD_ROOT, "covers");
  mkdirSync(dir, { recursive: true });
  const stem = slugify(input.name.replace(/\.[a-z0-9]+$/i, "")) || "cover";
  const stored = `${stem}-${randomBytes(4).toString("hex")}${ext}`;
  writeFileSync(join(dir, stored), input.bytes);
  logAudit(actor, "folder.cover.upload", stored);
  return `/uploads/covers/${stored}`;
}

export type UploadInput = {
  name: string;
  bytes: Uint8Array;
  folderId: number | null;
  alt?: string;
  title?: string;
  description?: string;
  sheetNo?: string;
  published?: boolean;
  previewPath?: string;
};

export function saveUpload(input: UploadInput, actor: string): MediaFile {
  const safeName = input.name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "file";
  const ext = extname(safeName).toLowerCase();
  const mime = ALLOWED.get(ext);
  if (!mime) {
    throw new Error(`That file type is not allowed. Use PDF, PNG, JPG, WebP, SVG, DWG, DXF, XLSX, CSV or ZIP.`);
  }
  if (input.bytes.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("Files are capped at 25 MB.");
  }

  const month = new Date().toISOString().slice(0, 7);
  const dir = join(UPLOAD_ROOT, month);
  mkdirSync(dir, { recursive: true });

  const stem = safeName
    .slice(0, safeName.length - ext.length)
    .replace(/[^\w]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 50) || "file";
  const stored = `${stem}-${randomBytes(4).toString("hex")}${ext}`;
  const absolute = join(dir, stored);
  writeFileSync(absolute, input.bytes);

  const publicPath = `/uploads/${month}/${stored}`;
  const title = (input.title ?? "").trim().slice(0, 120) || readableTitle(safeName);
  const now = new Date().toISOString();
  const result = getDb()
    .prepare(
      `INSERT INTO media (folder_id, name, path, mime, bytes, alt, title, description, sheet_no,
                          preview_path, sort_order, published, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.folderId,
      safeName,
      publicPath,
      mime,
      input.bytes.byteLength,
      (input.alt ?? "").trim(),
      title,
      (input.description ?? "").trim().slice(0, 600),
      (input.sheetNo ?? "").trim().slice(0, 24),
      (input.previewPath ?? "").trim(),
      nextSortOrder(input.folderId),
      input.published === false ? 0 : 1,
      now
    );

  logAudit(actor, "media.upload", publicPath);
  return {
    id: Number(result.lastInsertRowid),
    folderId: input.folderId,
    name: safeName,
    title,
    description: (input.description ?? "").trim().slice(0, 600),
    sheetNo: (input.sheetNo ?? "").trim().slice(0, 24),
    path: publicPath,
    previewPath: (input.previewPath ?? "").trim(),
    mime,
    bytes: input.bytes.byteLength,
    alt: (input.alt ?? "").trim(),
    sortOrder: nextSortOrder(input.folderId),
    published: input.published !== false,
    createdAt: now,
  };
}

function readableTitle(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export function nextSortOrder(folderId: number | null): number {
  const row = (
    folderId === null
      ? getDb().prepare("SELECT COALESCE(MAX(sort_order), 0) AS n FROM media WHERE folder_id IS NULL").get()
      : getDb().prepare("SELECT COALESCE(MAX(sort_order), 0) AS n FROM media WHERE folder_id = ?").get(folderId)
  ) as { n: number } | undefined;
  return Number(row?.n ?? 0) + 10;
}

export function renameMedia(id: number, name: string, actor: string): void {
  const clean = name.trim().slice(0, 120);
  if (!clean) return;
  getDb().prepare("UPDATE media SET name = ? WHERE id = ?").run(clean, id);
  logAudit(actor, "media.rename", `${id} → ${clean}`);
}

export type MediaPatch = {
  name?: string;
  title?: string;
  description?: string;
  sheetNo?: string;
  alt?: string;
  previewPath?: string;
  folderId?: number | null;
  sortOrder?: number;
  published?: boolean;
};

export function updateMedia(id: number, patch: MediaPatch, actor: string): void {
  const sets: string[] = [];
  const values: Array<string | number | null> = [];
  if (patch.name !== undefined) {
    const name = patch.name.trim().slice(0, 120);
    if (name) {
      sets.push("name = ?");
      values.push(name);
    }
  }
  if (patch.title !== undefined) {
    sets.push("title = ?");
    values.push(patch.title.trim().slice(0, 120));
  }
  if (patch.description !== undefined) {
    sets.push("description = ?");
    values.push(patch.description.trim().slice(0, 600));
  }
  if (patch.sheetNo !== undefined) {
    sets.push("sheet_no = ?");
    values.push(patch.sheetNo.trim().slice(0, 24));
  }
  if (patch.alt !== undefined) {
    sets.push("alt = ?");
    values.push(patch.alt.trim().slice(0, 200));
  }
  if (patch.previewPath !== undefined) {
    sets.push("preview_path = ?");
    values.push(patch.previewPath);
  }
  if (patch.folderId !== undefined) {
    sets.push("folder_id = ?");
    values.push(patch.folderId);
  }
  if (patch.sortOrder !== undefined) {
    sets.push("sort_order = ?");
    values.push(patch.sortOrder);
  }
  if (patch.published !== undefined) {
    sets.push("published = ?");
    values.push(patch.published ? 1 : 0);
  }
  if (!sets.length) return;
  values.push(id);
  getDb().prepare(`UPDATE media SET ${sets.join(", ")} WHERE id = ?`).run(...values);
  logAudit(actor, "media.update", String(id));
}

export function deleteMedia(id: number, actor: string): void {
  const row = getDb().prepare("SELECT path, preview_path FROM media WHERE id = ?").get(id) as
    | { path: string; preview_path: string | number | null }
    | undefined;
  if (!row) return;
  removeFileFromDisk(row.path);
  const preview = String(row.preview_path ?? "");
  if (preview && preview !== row.path) removeFileFromDisk(preview);
  getDb().prepare("DELETE FROM media WHERE id = ?").run(id);
  logAudit(actor, "media.delete", row.path);
}

/** A stored image is usually a `-preview.webp` beside its original; removing one removes both. */
function removePreviewPair(publicPath: string): void {
  removeFileFromDisk(publicPath);
  const base = publicPath.replace(/-preview(\.[a-z0-9]+)$/i, "$1");
  if (base !== publicPath) removeFileFromDisk(base);
}

function removeFileFromDisk(publicPath: string): void {
  if (!publicPath.startsWith("/uploads/")) return;
  const absolute = join(resolve("public"), publicPath.replace(/^\//, ""));
  if (!absolute.startsWith(UPLOAD_ROOT)) return;
  try {
    if (statSync(absolute).isFile()) rmSync(absolute);
  } catch {
    // Already gone; the database row is what matters.
  }
}

export function mediaTotals(): { folders: number; files: number; bytes: number } {
  const folders = getDb().prepare("SELECT COUNT(*) AS n FROM folders").get() as { n: number };
  const files = getDb()
    .prepare("SELECT COUNT(*) AS n, COALESCE(SUM(bytes), 0) AS bytes FROM media")
    .get() as { n: number; bytes: number };
  return { folders: Number(folders.n), files: Number(files.n), bytes: Number(files.bytes) };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "PDF", "IMG", "XLSX" — the short stamp drawn on a file plate. */
export function fileKind(mime: string, path: string): string {
  if (mime === "application/pdf") return "PDF";
  if (mime.startsWith("image/")) return "IMG";
  const ext = extname(path).replace(".", "");
  return (ext || mime.split("/")[1] || "FILE").toUpperCase().slice(0, 4);
}
