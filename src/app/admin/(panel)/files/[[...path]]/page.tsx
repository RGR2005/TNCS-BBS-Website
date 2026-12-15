import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead, Card, EmptyState, formatDate } from "@/components/admin/ui";
import { LibrarySearch } from "@/components/admin/library-search";
import { PendingButton } from "@/components/admin/pending-button";
import { MediaThumb } from "@/components/admin/media-thumb";
import { SizedFileInput } from "@/components/admin/sized-file-input";
import { ONLINE, ONLINE_MAX_BYTES } from "@/lib/storage";
import { readFlash } from "@/lib/flash";
import {
  assignCategoryAction,
  createCategoryAction,
  deleteCategoryAction,
  moveCategoryAction,
  saveCategoryAction,
} from "@/app/admin/sample-actions";
import {
  deleteFolderAction,
  deleteMediaAction,
  setCoverAction,
  updateFolderAction,
  updateMediaAction,
} from "@/app/admin/actions";
import {
  childrenOf,
  fileKind,
  folderTrail,
  formatBytes,
  getMedia,
  isImage,
  libraryTotals,
  listFolders,
  listMedia,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_LABEL,
  mediaTotals,
  previewFor,
  versioned,
  type Folder,
  type MediaFile,
} from "@/lib/media";
import { listCategories, type SampleCategory } from "@/lib/sample-categories";
import { getControl } from "@/lib/control";
import { servicesForCategory } from "@/lib/services";

type Params = { path?: string[] };

export default async function FilesPage({ params }: { params: Promise<Params> }) {
  const { path = [] } = await params;
  if (path[0] === "file" && path.length === 2) {
    return <FileEditor fileId={Number(path[1])} />;
  }
  const categoryFilter = path[0] === "category" ? (path[1] ?? "") : null;
  if (path[0] === "category" && path.length > 2) notFound();
  if (path.length > 1 && categoryFilter === null) notFound();

  const [folders, library, categories] = await Promise.all([
    listFolders(),
    mediaTotals(),
    listCategories(),
  ]);
  const totals = libraryTotals(folders);
  const categoryLabel = new Map(categories.map((category) => [category.id, category.name]));
  const categorySlug = new Map(categories.map((category) => [category.id, category.slug]));
  const control = await getControl();
  const samplesOn = control.features.samples;
  /**
   * The pages a folder's category is filed to. A set only reaches the site
   * through a service page, so a category no service lists is a dead end —
   * the card says so instead of leaving the owner hunting the live site.
   */
  const pagesFor = (categoryId: number | "unassigned") => {
    if (categoryId === "unassigned") return [];
    const slug = categorySlug.get(categoryId);
    return slug ? servicesForCategory(slug) : [];
  };
  const publicCategories = categories
    .filter((category) => servicesForCategory(category.slug).length > 0)
    .map((category) => category.name);
  const usage = categories.map((category) => {
    const sets = folders.filter((item) => item.categoryId === category.id);
    return {
      ...category,
      sets: sets.length,
      files: sets.reduce((sum, item) => sum + (totals.get(item.id)?.files ?? 0), 0),
    };
  });
  const unassigned = folders.filter((item) => !categoryLabel.has(item.categoryId));

  const folderId = path[0] && categoryFilter === null ? Number(path[0]) : null;
  const folder = folderId ? folders.find((item) => item.id === folderId) ?? null : null;
  if (folderId && !folder) notFound();

  const currentId = folder?.id ?? null;
  const trail = folder ? folderTrail(folders, folder.id) : [];
  const subs = childrenOf(folders, currentId);
  const files = await listMedia(currentId);
  const flash = await readFlash();

  const activeCategory =
    categoryFilter === null
      ? null
      : categoryFilter === "unassigned"
        ? "unassigned"
        : Number(categoryFilter);
  const filtered =
    activeCategory === null || currentId !== null
      ? subs
      : subs.filter((sub) =>
          activeCategory === "unassigned"
            ? !categoryLabel.has(sub.categoryId)
            : sub.categoryId === activeCategory
        );
  const categoryName =
    activeCategory === null
      ? ""
      : activeCategory === "unassigned"
        ? "Unassigned sets"
        : categoryLabel.get(activeCategory) ?? "Unknown category";
  if (activeCategory !== null && activeCategory !== "unassigned" && !categoryLabel.has(activeCategory)) {
    notFound();
  }

  const crumbs = [
    { label: "Library", href: "/admin/files" },
    ...(categoryFilter !== null
      ? [{ label: categoryName, href: `/admin/files/category/${categoryFilter}` }]
      : trail.map((item) => ({ label: item.name, href: `/admin/files/${item.id}` }))),
  ];

  return (
    <>
      <PageHead
        eyebrow={`Files · ${library.files} ${library.files === 1 ? "file" : "files"} · ${formatBytes(library.bytes)}`}
        title={folder ? folder.name : categoryFilter !== null ? categoryName : "File library"}
        lead={
          folder
            ? folder.description ||
              "Upload drawings, sheets and photos, then describe each one. A published file shows on the service page its folder's category is filed to."
            : categoryFilter !== null
              ? "Sets filed under this category. Move a set with the category menu on its card, and reorder the categories in the Categories card."
              : "Folders of sample sheets, drawings and photographs. A folder reaches the site through the service page its category is filed to — the card below says which page, or why none shows it."
        }
        actions={
          <>
            <Link href={samplesOn ? "/samples" : "/services"} className="a-btn a-btn-ghost">
              {samplesOn ? "Public sample library" : "Service pages"}
            </Link>
            <a href="#upload" className="a-btn a-btn-primary">
              Upload files
            </a>
          </>
        }
      />

      {flash ? (
        <div className={`a-flash a-flash-${flash.kind} mx-5 mt-5 sm:mx-8 lg:mx-10`} role="status">
          {flash.text}
        </div>
      ) : null}

      <div className="grid gap-5 px-5 py-6 sm:px-8 lg:px-10 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0 space-y-5" data-library>
          <LibrarySearch
            placeholder={
              currentId === null
                ? "Find a set by name or description…"
                : "Find a file by name…"
            }
            target=".a-folder-cell, .a-file-row"
          />
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            {crumbs.map((crumb, index) => (
              <span key={`${crumb.href}-${index}`} className="flex items-center gap-2">
                {index > 0 ? <span className="text-faint">/</span> : null}
                {index === crumbs.length - 1 ? (
                  <span className="font-medium text-ink">{crumb.label}</span>
                ) : (
                  <Link href={crumb.href} className="text-muted underline decoration-line hover:text-ink">
                    {crumb.label}
                  </Link>
                )}
              </span>
            ))}
          </nav>

          {currentId === null && categories.length ? (
            <nav className="a-cat-strip" aria-label="Filter sets by category">
              <Link
                href="/admin/files"
                className={`a-cat-chip${categoryFilter === null ? " is-active" : ""}`}
                aria-current={categoryFilter === null ? "page" : undefined}
              >
                All sets <span>{folders.length}</span>
              </Link>
              {usage.map((category) => (
                <Link
                  key={category.id}
                  href={`/admin/files/category/${category.id}`}
                  className={`a-cat-chip${activeCategory === category.id ? " is-active" : ""}`}
                  aria-current={activeCategory === category.id ? "page" : undefined}
                >
                  {category.name} <span>{category.sets}</span>
                </Link>
              ))}
              {unassigned.length ? (
                <Link
                  href="/admin/files/category/unassigned"
                  className={`a-cat-chip${activeCategory === "unassigned" ? " is-active" : ""}`}
                  aria-current={activeCategory === "unassigned" ? "page" : undefined}
                >
                  Unassigned <span>{unassigned.length}</span>
                </Link>
              ) : null}
            </nav>
          ) : null}

          {activeCategory !== null && pagesFor(activeCategory).length === 0 ? (
            <p className="a-hint">
              {activeCategory === "unassigned"
                ? "Unassigned sets never reach the site — file each one under a category a service page reads."
                : `No page on the site reads “${categoryName}”, so its published sets stay in the desk. The site reads ${publicCategories.join(" and ")}.`}
            </p>
          ) : null}

          <Card
            title={currentId === null ? "Folders" : "Subfolders"}
            aside={
              <span className="a-label">
                {filtered.length} {filtered.length === 1 ? "folder" : "folders"}
              </span>
            }
          >
            {filtered.length ? (
              <ul className="a-folder-grid">
                {filtered.map((sub) => (
                  <li key={sub.id} className="a-folder-cell">
                    <Link href={`/admin/files/${sub.id}`} className="a-folder-card">
                      <span className="a-thumb">
                        {sub.coverPath ? (
                          <MediaThumb preview={sub.coverPath} kind="DIR" />
                        ) : (
                          <span className="a-thumb-kind">DIR</span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium text-ink">{sub.name}</span>
                        <span className="mt-1 block text-xs leading-relaxed text-muted">
                          {sub.description || "No description yet."}
                        </span>
                        <span className="mt-2 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-faint">
                          <span>
                            {totals.get(sub.id)?.files ?? 0}{" "}
                            {(totals.get(sub.id)?.files ?? 0) === 1 ? "file" : "files"}
                          </span>
                          <span>·</span>
                          <span>{formatBytes(totals.get(sub.id)?.bytes ?? 0)}</span>
                          <span className="a-cat-tag">
                            {categoryLabel.get(sub.categoryId) ?? "Unassigned"}
                          </span>
                          {sub.published ? null : <span className="a-pill a-pill-triage">Hidden</span>}
                        </span>
                        <span className="mt-2 flex flex-wrap items-center gap-2 text-[11px] leading-relaxed text-muted">
                          {sub.published ? (
                            pagesFor(sub.categoryId).length ? (
                              <span className="a-pill a-pill-won">On site</span>
                            ) : (
                              <span className="a-pill a-pill-triage">No page</span>
                            )
                          ) : (
                            <span className="a-pill a-pill-lost">Hidden</span>
                          )}
                          <span className="min-w-0">
                            {sub.published
                              ? pagesFor(sub.categoryId).length
                                ? pagesFor(sub.categoryId)
                                    .map((page) => page.title)
                                    .join(" · ")
                                : "No page reads this category yet — file the set under one that has a page."
                              : "Not published, so no page shows it."}
                          </span>
                        </span>
                      </span>
                    </Link>
                    <form action={assignCategoryAction} className="a-folder-assign">
                      <input type="hidden" name="back" value="/admin/files" />
                      <input type="hidden" name="folderId" value={sub.id} />
                      <label className="a-field-label" htmlFor={`cat-${sub.id}`}>
                        Category
                      </label>
                      <select
                        id={`cat-${sub.id}`}
                        name="categoryId"
                        defaultValue={String(sub.categoryId)}
                        className="a-input a-select-mini"
                      >
                        <option value="0">Unassigned</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="a-btn a-btn-ghost a-btn-mini">
                        File it
                      </button>
                      {pagesFor(sub.categoryId).length ? (
                        <Link
                          href={`/services/${pagesFor(sub.categoryId)[0].slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="a-btn a-btn-ghost a-btn-mini"
                        >
                          View page
                        </Link>
                      ) : null}
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title={
                  categoryFilter !== null
                    ? `No sets in ${categoryName}`
                    : currentId === null
                      ? "No folders yet"
                      : "No subfolders"
                }
                body={
                  categoryFilter !== null
                    ? "File a set here with the category menu on its card, or add a folder on the All sets tab."
                    : currentId === null
                      ? "Start with one folder per sample set — a footing detail, a column schedule, a site photograph set."
                      : "Add a subfolder when one set needs its own revision or phase."
                }
              />
            )}
          </Card>

          <Card title="Files" aside={<span className="a-label">{files.length} here</span>}>
            {files.length ? (
              <ul className="a-file-list">
                {files.map((file) => (
                  <FileRow key={file.id} file={file} folderId={currentId} />
                ))}
              </ul>
            ) : (
              <EmptyState
                title="Nothing uploaded here"
                body="Drop in a PDF, a drawing sheet export or a photograph. The first image in the folder can become its cover."
              />
            )}
          </Card>
        </div>

        <aside className="space-y-5">
          <div id="upload">
            <Card title="Upload files">
              <form action="/api/admin/upload" method="post" encType="multipart/form-data" className="space-y-3 p-4">
                <input type="hidden" name="folderId" value={currentId ?? ""} />
                <label className="block">
                  <span className="a-field-label">Files · up to {MAX_UPLOAD_LABEL} each</span>
                  <SizedFileInput
                    maxEach={MAX_UPLOAD_BYTES}
                    maxTotal={ONLINE ? ONLINE_MAX_BYTES : undefined}
                    name="files"
                    multiple
                    required
                    className="a-input mt-1 w-full file:mr-3 file:rounded file:border-0 file:bg-ink file:px-3 file:py-1.5 file:text-xs file:uppercase file:tracking-[0.14em] file:text-paper"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm text-ink-2">
                  <input type="checkbox" name="published" value="1" defaultChecked className="size-4" />
                  Show on the site
                </label>
                <p className="text-xs leading-relaxed text-muted">
                  PDF, PNG, JPG, WebP, SVG, DWG, DXF, XLSX, CSV or ZIP.
                </p>
                {currentId === null ? (
                  <p className="a-hint">
                    These files land at the library root with no folder, so no page can show them.
                    Open or create a folder first.
                  </p>
                ) : null}
                <PendingButton label="Upload" pendingLabel="Uploading…" />
              </form>
            </Card>
          </div>

          <Card title="New folder">
            <form
              action="/api/admin/folders"
              method="post"
              encType="multipart/form-data"
              className="space-y-3 p-4"
            >
              <input type="hidden" name="parentId" value={currentId ?? ""} />
              <label className="block">
                <span className="a-field-label">Folder name</span>
                <input
                  name="name"
                  required
                  maxLength={80}
                  placeholder={currentId === null ? "Continuous footing & slab on grade" : "Revision B"}
                  className="a-input mt-1 w-full"
                />
              </label>
              <label className="block">
                <span className="a-field-label">Category</span>
                <select
                  name="categoryId"
                  defaultValue={String(folder?.categoryId ?? 0)}
                  className="a-input mt-1 w-full"
                >
                  <option value="0">Unassigned</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="a-field-label">Cover image (optional)</span>
                <SizedFileInput
                  maxEach={MAX_UPLOAD_BYTES}
                  name="cover"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="a-input mt-1 w-full py-2"
                />
                <span className="mt-1 block text-[11px] text-faint">
                  Shows on the set card in the library and on the home page.
                </span>
              </label>
              <PendingButton
                label={currentId === null ? "Create folder" : "Create subfolder"}
                pendingLabel="Creating…"
                className="a-btn a-btn-ghost w-full"
              />
            </form>
          </Card>

          {currentId === null && folders.length ? (
            <Card title="New subfolder">
              <form
                action="/api/admin/folders"
                method="post"
                encType="multipart/form-data"
                className="space-y-3 p-4"
              >
                <label className="block">
                  <span className="a-field-label">Inside folder</span>
                  <select name="parentId" required defaultValue="" className="a-input mt-1 w-full py-2">
                    <option value="" disabled>
                      Choose a folder
                    </option>
                    {folders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="a-field-label">Subfolder name</span>
                  <input
                    name="name"
                    required
                    maxLength={80}
                    placeholder="Revision B"
                    className="a-input mt-1 w-full"
                  />
                </label>
                <label className="block">
                  <span className="a-field-label">Cover image (optional)</span>
                  <SizedFileInput
                    maxEach={MAX_UPLOAD_BYTES}
                    name="cover"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="a-input mt-1 w-full py-2"
                  />
                  <span className="mt-1 block text-[11px] text-faint">
                    Without a cover the set uses the first sheet it holds.
                  </span>
                </label>
                <button type="submit" className="a-btn a-btn-ghost w-full">
                  Create subfolder
                </button>
              </form>
            </Card>
          ) : null}

          {folder ? <FolderSettings folder={folder} categories={categories} /> : null}

          <CategoryManager categories={usage} unassigned={unassigned.length} active={activeCategory} />

          {folder ? null : <LibrarySummary folders={folders} />}
        </aside>
      </div>
    </>
  );
}

function FolderSettings({ folder, categories }: { folder: Folder; categories: SampleCategory[] }) {
  return (
    <Card title="Folder details">
      <form action={updateFolderAction} className="space-y-3 p-4">
        <input type="hidden" name="id" value={folder.id} />
        <label className="block">
          <span className="a-field-label">Name</span>
          <input name="name" defaultValue={folder.name} maxLength={80} className="a-input mt-1 w-full" />
        </label>
        <label className="block">
          <span className="a-field-label">Description for clients</span>
          <textarea
            name="description"
            defaultValue={folder.description}
            maxLength={600}
            rows={4}
            className="a-textarea mt-1 w-full"
            placeholder="What these sheets show, and what they were checked against."
          />
        </label>
        <label className="block">
          <span className="a-field-label">Link handle</span>
          <input
            name="slug"
            defaultValue={folder.slug}
            maxLength={60}
            className="a-input mt-1 w-full font-mono text-xs"
          />
          <span className="mt-1 block text-[11px] text-faint">
            Used by the sample room URL when that room is switched on.
          </span>
        </label>
        <label className="flex items-center gap-2 text-sm text-ink-2">
          <input
            type="checkbox"
            name="published"
            value="1"
            defaultChecked={folder.published}
            className="size-4"
          />
          Show this folder on the site
        </label>
        <label className="block">
          <span className="a-field-label">Sample category</span>
          <select
            name="categoryId"
            defaultValue={folder.categoryId || ""}
            className="a-input mt-1 w-full py-2"
          >
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-[11px] text-faint">
            {(() => {
              const category = categories.find((item) => item.id === folder.categoryId);
              const pages = category ? servicesForCategory(category.slug) : [];
              return pages.length
                ? `Shown on ${pages.map((page) => `/services/${page.slug}`).join(" and ")} once this folder and its files are published.`
                : "No page reads this category yet, so a published folder here still stays in the desk.";
            })()}
          </span>
        </label>
        <PendingButton label="Save folder" pendingLabel="Saving…" />
      </form>

      <form
        action="/api/admin/folders"
        method="post"
        encType="multipart/form-data"
        className="space-y-2 border-t border-line px-4 py-3"
      >
        <input type="hidden" name="folderId" value={folder.id} />
        <label className="block">
          <span className="a-field-label">Upload cover image</span>
          <SizedFileInput
            maxEach={MAX_UPLOAD_BYTES}
            name="cover"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            required
            className="a-input mt-1 w-full py-2"
          />
        </label>
        <button type="submit" className="a-btn a-btn-ghost w-full">
          Use as cover
        </button>
      </form>

      <form action={setCoverAction} className="space-y-2 border-t border-line px-4 py-3">
        <input type="hidden" name="folderId" value={folder.id} />
        <label className="block">
          <span className="a-field-label">Cover image path</span>
          <input
            name="path"
            defaultValue={folder.coverPath}
            placeholder="/uploads/2026-12/cover.webp"
            className="a-input mt-1 w-full font-mono text-xs"
          />
        </label>
        <button type="submit" className="a-btn a-btn-ghost w-full">
          Set cover
        </button>
      </form>

      <div className="space-y-2 border-t border-line px-4 py-3">
        <p className="a-field-label">Delete folder</p>
        <p className="text-xs leading-relaxed text-muted">
          Removes the folder, every subfolder and every file inside them. This cannot be undone.
        </p>
        <form action={deleteFolderAction}>
          <input type="hidden" name="id" value={folder.id} />
          <input type="hidden" name="parentId" value={folder.parentId ?? ""} />
          <button type="submit" className="a-btn a-btn-danger a-btn-wrap w-full">
            Delete “{folder.name}”
          </button>
        </form>
      </div>
    </Card>
  );
}

function LibrarySummary({ folders }: { folders: Folder[] }) {
  const published = folders.filter((folder) => folder.published).length;
  return (
    <Card title="Library">
      <div className="space-y-2 p-4 text-sm text-muted">
        <p>
          <span className="font-medium text-ink">{folders.length}</span> folders ·{" "}
          <span className="font-medium text-ink">{published}</span> shown on the site
        </p>
        <p className="text-xs leading-relaxed">
          Files live in <span className="font-mono">/public/uploads</span> and are served from there. A folder
          appears on a service page once the folder and its files are published and its category is one a
          service page reads.
        </p>
      </div>
    </Card>
  );
}

function FileRow({ file, folderId }: { file: MediaFile; folderId: number | null }) {
  const preview = previewFor(file);
  const kind = fileKind(file.mime, file.path);
  const original = isImage(file.mime) ? versioned(file.path, file.bytes) : undefined;

  return (
    <li className="a-file-row">
      <span className="a-thumb">
        {preview ? (
          <MediaThumb preview={preview} original={original} kind={kind} />
        ) : (
          <span className="a-thumb-kind">{kind}</span>
        )}
      </span>

      <div className="min-w-0 flex-1">
        <p className="a-label">
          {file.sheetNo ? `Sheet ${file.sheetNo}` : kind} · {formatBytes(file.bytes)} ·{" "}
          {formatDate(file.createdAt)}
        </p>
        <p className="mt-1 truncate text-[15px] font-medium text-ink">{file.title || file.name}</p>
        {file.description ? (
          <p className="mt-1 text-sm leading-relaxed text-muted">{file.description}</p>
        ) : null}
        <p className="mt-1 truncate font-mono text-[11px] text-faint">{file.path}</p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className={file.published ? "a-pill a-pill-won" : "a-pill a-pill-triage"}>
            {file.published ? "On the site" : "Hidden"}
          </span>
          <Link href={`/admin/files/file/${file.id}`} className="a-btn a-btn-primary">
            Edit details
          </Link>
          <a href={original ?? file.path} target="_blank" rel="noreferrer" className="a-btn a-btn-ghost">
            Open
          </a>
          <a href={file.path} download className="a-btn a-btn-ghost">
            Download
          </a>
          {file.mime.startsWith("image/") ? (
            <form action={setCoverAction}>
              <input type="hidden" name="folderId" value={folderId ?? ""} />
              <input type="hidden" name="path" value={file.path} />
              <button type="submit" className="a-btn a-btn-ghost" disabled={folderId === null}>
                Use as folder cover
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </li>
  );
}

async function FileEditor({ fileId }: { fileId: number }) {
  const file = await getMedia(fileId);
  if (!file) notFound();

  const [folders, siblings] = await Promise.all([listFolders(), listMedia(file.folderId)]);
  const folder = file.folderId ? folders.find((item) => item.id === file.folderId) ?? null : null;
  const images = siblings.filter((item) => item.mime.startsWith("image/") && item.path !== file.path);
  const preview = previewFor(file);
  const kind = fileKind(file.mime, file.path);
  const original = isImage(file.mime) ? versioned(file.path, file.bytes) : undefined;
  const flash = await readFlash();
  const backHref = folder ? `/admin/files/${folder.id}` : "/admin/files";

  return (
    <>
      <PageHead
        eyebrow={`File · ${kind} · ${formatBytes(file.bytes)}`}
        title={file.title || file.name}
        lead={file.description || "Add the title, sheet number and the note a client should read beside the download."}
        actions={
          <>
            <Link href={backHref} className="a-btn a-btn-ghost a-btn-wrap">
              {folder ? `Back to ${folder.name}` : "Back to the library"}
            </Link>
            <a href={original ?? file.path} target="_blank" rel="noreferrer" className="a-btn a-btn-primary">
              Open file
            </a>
          </>
        }
      />

      {flash ? (
        <div className={`a-flash a-flash-${flash.kind} mx-5 mt-5 sm:mx-8 lg:mx-10`} role="status">
          {flash.text}
        </div>
      ) : null}

      <div className="grid gap-5 px-5 py-6 sm:px-8 lg:px-10 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-5">
          <Card title="What clients see">
            <form action={updateMediaAction} className="space-y-3 p-4">
              <input type="hidden" name="id" value={file.id} />
              <input type="hidden" name="folder" value={file.folderId ?? ""} />

              <label className="block">
                <span className="a-field-label">Title shown to clients</span>
                <input name="title" defaultValue={file.title} maxLength={120} className="a-input mt-1 w-full" />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="a-field-label">Sheet no.</span>
                  <input
                    name="sheetNo"
                    defaultValue={file.sheetNo}
                    maxLength={24}
                    placeholder="01"
                    className="a-input mt-1 w-full"
                  />
                </label>
                <label className="block">
                  <span className="a-field-label">Sort order</span>
                  <input
                    name="sortOrder"
                    type="number"
                    step={10}
                    defaultValue={file.sortOrder}
                    className="a-input mt-1 w-full"
                  />
                </label>
              </div>

              <label className="block">
                <span className="a-field-label">Description</span>
                <textarea
                  name="description"
                  defaultValue={file.description}
                  maxLength={600}
                  rows={4}
                  className="a-textarea mt-1 w-full"
                  placeholder="What the sheet covers, the grid it is set out on, what was checked."
                />
              </label>

              <label className="block">
                <span className="a-field-label">Image description (alt text)</span>
                <input name="alt" defaultValue={file.alt} maxLength={200} className="a-input mt-1 w-full" />
              </label>

              <label className="block">
                <span className="a-field-label">Preview still</span>
                <select name="previewPath" defaultValue={file.previewPath} className="a-select mt-1 w-full">
                  <option value="">Automatic</option>
                  {file.previewPath ? <option value={file.previewPath}>{file.previewPath}</option> : null}
                  {images.map((image) => (
                    <option key={image.id} value={image.path}>
                      {image.title || image.name}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[11px] text-faint">
                  Used for PDFs and files the browser cannot draw on its own.
                </span>
              </label>

              <label className="block">
                <span className="a-field-label">File name</span>
                <input name="name" defaultValue={file.name} maxLength={120} className="a-input mt-1 w-full" />
              </label>

              <label className="flex items-center gap-2 text-sm text-ink-2">
                <input
                  type="checkbox"
                  name="published"
                  value="1"
                  defaultChecked={file.published}
                  className="size-4"
                />
                Show this file on the site
              </label>

              <button type="submit" className="a-btn a-btn-primary">
                Save details
              </button>
            </form>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card title="Preview">
            <div className="p-4">
              <span className="a-thumb h-40 w-full">
                {preview ? (
                  <MediaThumb
                    preview={preview}
                    original={original}
                    kind={kind}
                  />
                ) : (
                  <span className="a-thumb-kind">{kind}</span>
                )}
              </span>
              <p className="mt-3 break-all font-mono text-[11px] text-faint">{file.path}</p>
              <p className="mt-2 text-xs text-muted">
                Added {formatDate(file.createdAt)} · {formatBytes(file.bytes)} ·{" "}
                {folder ? folder.name : "Library root"}
              </p>
            </div>
          </Card>

          <Card title="Remove">
            <form action={deleteMediaAction} className="space-y-2 p-4">
              <input type="hidden" name="id" value={file.id} />
              <input type="hidden" name="folder" value={file.folderId ?? ""} />
              <p className="text-xs leading-relaxed text-muted">
                Deletes the file from the library and from disk. This cannot be undone.
              </p>
              <button type="submit" className="a-btn a-btn-danger w-full">
                Delete file
              </button>
            </form>
          </Card>
        </aside>
      </div>
    </>
  );
}

type CategoryUsage = SampleCategory & { sets: number; files: number };

function CategoryManager({
  categories,
  unassigned,
  active,
}: {
  categories: CategoryUsage[];
  unassigned: number;
  active: number | "unassigned" | null;
}) {
  return (
    <Card
      title="Categories"
      aside={<span className="a-label">{categories.length} groups</span>}
    >
      <div className="a-cat-manager">
        <p className="text-xs leading-relaxed text-muted">
          These are the families service pages read. Order sets the running order on the page; a hidden
          category is dropped from the site, and a category no service page reads keeps its sets in the desk.
        </p>

        {categories.length ? (
          <ul className="a-cat-list">
            {categories.map((category, index) => (
              <li
                key={category.id}
                className={`a-cat-row${active === category.id ? " is-active" : ""}`}
              >
                <div className="a-cat-head">
                  <Link href={`/admin/files/category/${category.id}`} className="a-cat-name">
                    {category.name}
                  </Link>
                  <span className="a-cat-meta">
                    {category.sets} {category.sets === 1 ? "set" : "sets"} · {category.files}{" "}
                    {category.files === 1 ? "file" : "files"}
                  </span>
                  {category.published ? null : <span className="a-pill a-pill-triage">Hidden</span>}
                </div>

                <div className="a-cat-actions">
                  <form action={moveCategoryAction}>
                    <input type="hidden" name="back" value="/admin/files" />
                    <input type="hidden" name="id" value={category.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button
                      type="submit"
                      className="a-icon-btn"
                      disabled={index === 0}
                      aria-label={`Move ${category.name} up`}
                      title="Move up"
                    >
                      <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                        <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                    </button>
                  </form>
                  <form action={moveCategoryAction}>
                    <input type="hidden" name="back" value="/admin/files" />
                    <input type="hidden" name="id" value={category.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button
                      type="submit"
                      className="a-icon-btn"
                      disabled={index === categories.length - 1}
                      aria-label={`Move ${category.name} down`}
                      title="Move down"
                    >
                      <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                        <path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                    </button>
                  </form>

                  <details className="a-cat-edit">
                    <summary className="a-btn a-btn-ghost a-btn-mini">Edit</summary>
                    <form action={saveCategoryAction} className="a-cat-form">
                      <input type="hidden" name="back" value="/admin/files" />
                      <input type="hidden" name="id" value={category.id} />
                      <label className="block">
                        <span className="a-field-label">Name</span>
                        <input
                          name="name"
                          required
                          maxLength={60}
                          defaultValue={category.name}
                          className="a-input mt-1 w-full"
                        />
                      </label>
                      <label className="block">
                        <span className="a-field-label">Description</span>
                        <input
                          name="description"
                          maxLength={160}
                          defaultValue={category.description}
                          className="a-input mt-1 w-full"
                        />
                      </label>
                      <div className="a-cat-form-row">
                        <label className="flex items-center gap-2 text-xs text-muted">
                          <input
                            type="checkbox"
                            name="published"
                            value="1"
                            defaultChecked={category.published}
                            className="size-4"
                          />
                          Published
                        </label>
                        <span className="text-[10px] uppercase tracking-[0.1em] text-faint">
                          Order: use the arrows
                        </span>
                      </div>
                      <button type="submit" className="a-btn a-btn-primary a-btn-mini w-full">
                        Save category
                      </button>
                    </form>
                  </details>

                  <form action={deleteCategoryAction}>
                    <input type="hidden" name="back" value="/admin/files" />
                    <input type="hidden" name="id" value={category.id} />
                    <button
                      type="submit"
                      className="a-btn a-btn-danger a-btn-mini"
                      disabled={category.sets > 0}
                      title={
                        category.sets > 0
                          ? "Move its sets to another category first"
                          : `Delete ${category.name}`
                      }
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs leading-relaxed text-muted">
            No categories yet. Add the first one below; the public filters follow this list.
          </p>
        )}

        {unassigned ? (
          <p className="text-xs leading-relaxed text-muted">
            {unassigned} {unassigned === 1 ? "set is" : "sets are"} not in a category and only shows
            under All sets.{" "}
            <Link href="/admin/files/category/unassigned" className="a-link">
              File them
            </Link>
            .
          </p>
        ) : null}

        <details className="a-cat-edit">
          <summary className="a-btn a-btn-ghost a-btn-mini w-full">New category</summary>
          <form action={createCategoryAction} className="a-cat-form">
            <input type="hidden" name="back" value="/admin/files" />
            <label className="block">
              <span className="a-field-label">Name</span>
              <input
                name="name"
                required
                maxLength={60}
                placeholder="Foundation detailing"
                className="a-input mt-1 w-full"
              />
            </label>
            <label className="block">
              <span className="a-field-label">Description</span>
              <input
                name="description"
                maxLength={160}
                placeholder="One line shown under the category"
                className="a-input mt-1 w-full"
              />
            </label>
            <button type="submit" className="a-btn a-btn-primary a-btn-mini w-full">
              Add category
            </button>
          </form>
        </details>
      </div>
    </Card>
  );
}
