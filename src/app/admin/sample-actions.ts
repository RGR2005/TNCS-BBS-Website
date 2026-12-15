"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { setFlash } from "@/lib/flash";
import { listFolders } from "@/lib/media";
import {
  createCategory,
  deleteCategory,
  listCategories,
  moveCategory,
  setFolderCategory,
  updateCategory,
  type CategoryPatch,
} from "@/lib/sample-categories";
import { servicesForCategory } from "@/lib/services";

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function num(form: FormData, key: string): number {
  return Number(text(form, key)) || 0;
}

/** The same category forms run in the sample manager and in the file library. */
function back(form: FormData): string {
  return text(form, "back") === "/admin/files" ? "/admin/files" : "/admin/samples";
}

function refresh(): void {
  revalidatePath("/admin/samples");
  revalidatePath("/admin/files");
  revalidatePath("/samples");
  revalidatePath("/services", "layout");
  revalidatePath("/");
}

export async function saveCategoryAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const to = back(form);
  const id = num(form, "id");
  if (!id) {
    await setFlash({ kind: "error", text: "That category no longer exists." });
    redirect(to);
  }
  const patch: CategoryPatch = {
    name: text(form, "name"),
    description: text(form, "description"),
    published: form.get("published") === "1",
  };
  if (form.has("sortOrder")) patch.sortOrder = Math.max(0, Math.min(999, num(form, "sortOrder")));
  await updateCategory(id, patch, user.email);
  refresh();
  await setFlash({ kind: "ok", text: "Category saved." });
  redirect(to);
}

export async function createCategoryAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const to = back(form);
  const name = text(form, "name").trim();
  if (!name) {
    await setFlash({ kind: "error", text: "Give the category a name first." });
    redirect(to);
  }
  await createCategory({ name, description: text(form, "description") }, user.email);
  refresh();
  await setFlash({ kind: "ok", text: `“${name}” added. Assign sets to it in the library.` });
  redirect(to);
}

export async function deleteCategoryAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const to = back(form);
  const id = num(form, "id");
  if (!id) {
    await setFlash({ kind: "error", text: "That category no longer exists." });
    redirect(to);
  }
  const inUse = (await listFolders()).filter((folder) => folder.categoryId === id).length;
  if (inUse) {
    await setFlash({
      kind: "error",
      text: `Move its ${inUse === 1 ? "set" : `${inUse} sets`} to another category before deleting it.`,
    });
    redirect(to);
  }
  await deleteCategory(id, user.email);
  refresh();
  await setFlash({ kind: "note", text: "Category deleted. Its sets are now unassigned." });
  redirect(to);
}

export async function moveCategoryAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const to = back(form);
  const id = num(form, "id");
  const direction = text(form, "direction") === "up" ? -1 : 1;
  if (!id) {
    await setFlash({ kind: "error", text: "That category no longer exists." });
    redirect(to);
  }
  await moveCategory(id, direction, user.email);
  refresh();
  redirect(to);
}

export async function assignCategoryAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const to = back(form);
  const folderId = num(form, "folderId");
  const folder = folderId ? (await listFolders()).find((item) => item.id === folderId) : undefined;
  if (!folder) {
    await setFlash({ kind: "error", text: "That set no longer exists." });
    redirect(to);
  }
  const categoryId = num(form, "categoryId");
  await setFolderCategory(folderId, categoryId, user.email);
  refresh();
  const category = categoryId ? (await listCategories()).find((item) => item.id === categoryId) : undefined;
  const pages = category ? servicesForCategory(category.slug) : [];
  const where = !category
    ? " — unassigned, so no page shows it."
    : pages.length
      ? ` — on ${pages.map((page) => `/services/${page.slug}`).join(" and ")} once published.`
      : ` — no service page reads “${category.name}” yet, so the set stays in the desk.`;
  await setFlash({ kind: "ok", text: `“${folder.name}” filed under ${category?.name ?? "no category"}${where}` });
  redirect(to);
}
