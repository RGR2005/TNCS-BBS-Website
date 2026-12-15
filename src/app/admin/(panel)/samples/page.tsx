import Link from "next/link";
import { Card, EmptyState, PageHead } from "@/components/admin/ui";
import { readFlash } from "@/lib/flash";
import { libraryTotals, listFolders } from "@/lib/media";
import { listCategories } from "@/lib/sample-categories";
import {
  assignCategoryAction,
  createCategoryAction,
  deleteCategoryAction,
  saveCategoryAction,
} from "@/app/admin/sample-actions";

export const metadata = { title: "Samples" };

export default async function SamplesAdminPage() {
  const flash = await readFlash();
  const [categories, folders] = await Promise.all([listCategories(), listFolders()]);
  const totals = libraryTotals(folders);
  const publishedSets = folders.filter((folder) => folder.published).length;

  return (
    <>
      <PageHead
        eyebrow="Sample library"
        title="Categories"
        lead="The public /samples page is grouped by these categories. Rename one, rewrite its blurb, reorder it or hide it; then assign each sample set to the category a client would look in. Every sheet on the site is served read-only and watermarked."
        actions={
          <Link href="/admin/files" className="a-btn a-btn-ghost">
            Manage files
          </Link>
        }
      />

      {flash ? (
        <div
          role="status"
          className={`mx-5 mt-5 border px-4 py-3 text-sm sm:mx-8 lg:mx-10 ${
            flash.kind === "error"
              ? "border-[var(--alert)]/40 bg-[var(--alert)]/10 text-[var(--alert)]"
              : "border-line bg-surface-2 text-ink-2"
          }`}
        >
          {flash.text}
        </div>
      ) : null}

      <div className="grid gap-5 px-5 py-6 sm:px-8 lg:px-10 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <div className="p-4">
                <p className="a-label">Categories</p>
                <p className="mt-1 font-display text-3xl text-ink">{categories.length}</p>
                <p className="mt-1 text-[11px] text-faint">
                  {categories.filter((category) => category.published).length} live on /samples
                </p>
              </div>
            </Card>
            <Card>
              <div className="p-4">
                <p className="a-label">Sample sets</p>
                <p className="mt-1 font-display text-3xl text-ink">{folders.length}</p>
                <p className="mt-1 text-[11px] text-faint">{publishedSets} published</p>
              </div>
            </Card>
            <Card>
              <div className="p-4">
                <p className="a-label">Unassigned</p>
                <p className="mt-1 font-display text-3xl text-ink">
                  {folders.filter((folder) => !categories.some((category) => category.id === folder.categoryId)).length}
                </p>
                <p className="mt-1 text-[11px] text-faint">Sets with no category</p>
              </div>
            </Card>
          </div>

          {categories.length ? (
            categories.map((category) => {
              const sets = folders.filter((folder) => folder.categoryId === category.id);
              return (
                <Card
                  key={category.id}
                  title={category.name}
                  aside={
                    <span className="a-label">
                      {sets.length} {sets.length === 1 ? "set" : "sets"} ·{" "}
                      {category.published ? "live" : "hidden"}
                    </span>
                  }
                >
                  <form action={saveCategoryAction} className="space-y-3 p-4">
                    <input type="hidden" name="id" value={category.id} />
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_110px]">
                      <label className="block">
                        <span className="a-field-label">Name</span>
                        <input
                          name="name"
                          defaultValue={category.name}
                          maxLength={60}
                          required
                          className="a-input mt-1 w-full"
                        />
                      </label>
                      <label className="block">
                        <span className="a-field-label">Order</span>
                        <input
                          name="sortOrder"
                          type="number"
                          min={0}
                          max={999}
                          defaultValue={category.sortOrder}
                          className="a-input mt-1 w-full"
                        />
                      </label>
                    </div>
                    <label className="block">
                      <span className="a-field-label">Description shown on /samples</span>
                      <textarea
                        name="description"
                        defaultValue={category.description}
                        rows={3}
                        maxLength={400}
                        className="a-textarea mt-1 w-full"
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex items-center gap-2 text-sm text-ink-2">
                        <input
                          type="checkbox"
                          name="published"
                          value="1"
                          defaultChecked={category.published}
                          className="size-4"
                        />
                        Show this category on the site
                      </label>
                      <button type="submit" className="a-btn a-btn-primary">
                        Save category
                      </button>
                    </div>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
                    <p className="text-[11px] text-faint">
                      Filter chip on /samples · {sets.length} assigned
                    </p>
                    <form action={deleteCategoryAction}>
                      <input type="hidden" name="id" value={category.id} />
                      <button type="submit" className="a-btn a-btn-danger">
                        Delete category
                      </button>
                    </form>
                  </div>
                </Card>
              );
            })
          ) : (
            <Card title="No categories yet">
              <EmptyState
                title="No categories"
                body="Add the first category to start grouping the sample library. The page will fall back to an ungrouped list until one exists."
              />
            </Card>
          )}

          <Card title="Assign sets">
            {folders.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="a-label border-b border-line text-faint">
                      <th className="px-4 py-3 font-normal">Set</th>
                      <th className="px-4 py-3 font-normal">Files</th>
                      <th className="px-4 py-3 font-normal">Status</th>
                      <th className="px-4 py-3 font-normal">Category</th>
                      <th className="px-4 py-3 text-right font-normal">Save</th>
                    </tr>
                  </thead>
                  <tbody>
                    {folders.map((folder) => (
                      <tr key={folder.id} className="border-b border-line align-middle last:border-0">
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/files/${folder.id}`}
                            className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-accent"
                          >
                            {folder.name}
                          </Link>
                          <span className="mt-0.5 block font-mono text-[10px] text-faint">
                            /samples/{folder.slug}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-faint">
                          {totals.get(folder.id)?.files ?? folder.fileCount}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] ${
                              folder.published ? "text-ink-2" : "text-faint"
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${
                                folder.published ? "bg-accent" : "bg-faint"
                              }`}
                              aria-hidden
                            />
                            {folder.published ? "Live" : "Hidden"}
                          </span>
                        </td>
                        <td className="px-4 py-3" colSpan={2}>
                          <form action={assignCategoryAction} className="flex flex-wrap items-center gap-2">
                            <input type="hidden" name="folderId" value={folder.id} />
                            <select
                              name="categoryId"
                              defaultValue={folder.categoryId || ""}
                              className="a-input min-w-[180px] flex-1 py-2"
                              aria-label={`Category for ${folder.name}`}
                            >
                              <option value="">No category</option>
                              {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                  {category.name}
                                </option>
                              ))}
                            </select>
                            <button type="submit" className="a-btn a-btn-ghost">
                              Move
                            </button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No sample sets"
                body="Create a folder in Files, upload the sheets, then come back to give it a category."
                action={{ href: "/admin/files", label: "Open Files" }}
              />
            )}
          </Card>
        </div>

        <aside className="space-y-5">
          <Card title="New category">
            <form action={createCategoryAction} className="space-y-3 p-4">
              <label className="block">
                <span className="a-field-label">Name</span>
                <input
                  name="name"
                  required
                  maxLength={60}
                  placeholder="Bar bending schedules"
                  className="a-input mt-1 w-full"
                />
              </label>
              <label className="block">
                <span className="a-field-label">Description</span>
                <textarea
                  name="description"
                  rows={3}
                  maxLength={400}
                  placeholder="What a client finds in this category."
                  className="a-textarea mt-1 w-full"
                />
              </label>
              <button type="submit" className="a-btn a-btn-primary w-full">
                Add category
              </button>
              <p className="text-[11px] leading-relaxed text-faint">
                New categories start live. Assign sets after adding one; an empty category shows a
                request-a-sample panel, not a blank section.
              </p>
            </form>
          </Card>

          <Card title="How the public page reads">
            <div className="space-y-3 p-4 text-[12px] leading-relaxed text-muted">
              <p>
                Categories appear as filter buttons in the <span className="font-mono text-[11px] text-ink-2">/samples</span>{" "}
                header. Choosing one narrows both sections — sample sets and document views — without a
                reload.
              </p>
              <p>
                Sheets open in the sample room through a watermarked image route. Zoom follows the
                cursor, the crosshair reports sheet coordinates and the navigator shows the visible cut.
                There is no download button, no PDF viewer and no direct file path in the page.
              </p>
              <p className="text-faint">
                A set only appears when both the set and its category are live.
              </p>
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
