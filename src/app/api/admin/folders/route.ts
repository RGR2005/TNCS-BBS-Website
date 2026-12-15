import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import { createFolder, getFolder, makePreview, saveFolderCover, setFolderCover } from "@/lib/media";
import { listCategories } from "@/lib/sample-categories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Relative Location: behind the preview proxy `request.url` is the bind address. */
function backTo(path: string): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}

function flash(response: NextResponse, kind: "ok" | "error", text: string): NextResponse {
  response.cookies.set("bbs_flash", JSON.stringify({ kind, text, at: Date.now() }), {
    path: "/",
    maxAge: 120,
  });
  return response;
}

export async function POST(request: Request): Promise<Response> {
  const user = await currentUser();
  if (!user) return backTo("/admin/login");

  const form = await request.formData();
  const folderId = Number(form.get("folderId") ?? 0) || null;
  const parentId = Number(form.get("parentId") ?? 0) || null;
  const name = String(form.get("name") ?? "").trim();
  const cover = form.get("cover");
  const hasCover = cover instanceof File && cover.size > 0;
  const requestedCategory = Number(form.get("categoryId") ?? 0) || 0;
  const categoryId = (await listCategories()).some((category) => category.id === requestedCategory)
    ? requestedCategory
    : 0;

  /** Stores the uploaded cover and its 1400 px preview; returns the path to show. */
  const storeCover = async (file: File): Promise<string> => {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const path = await saveFolderCover({ name: file.name, bytes, mime: file.type }, user.email);
    const preview = await makePreview({ path, mime: file.type }, bytes);
    return preview || path;
  };

  try {
    if (folderId) {
      const folder = await getFolder(folderId);
      if (!folder) return flash(backTo("/admin/files"), "error", "That folder no longer exists.");
      if (!hasCover) {
        return flash(backTo(`/admin/files/${folderId}`), "error", "Choose a cover image first.");
      }
      await setFolderCover(folderId, await storeCover(cover as File), user.email);
      revalidatePath("/", "layout");
      return flash(backTo(`/admin/files/${folderId}`), "ok", "Cover image updated.");
    }

    if (!name) return flash(backTo("/admin/files"), "error", "Give the folder a name first.");
    const id = await createFolder(name, parentId, user.email, categoryId);
    if (hasCover) {
      await setFolderCover(id, await storeCover(cover as File), user.email);
    }
    revalidatePath("/", "layout");
    return flash(
      backTo(`/admin/files/${id}`),
      "ok",
      hasCover ? `Folder “${name}” created with its cover.` : `Folder “${name}” created.`
    );
  } catch (error) {
    return flash(
      backTo(folderId ? `/admin/files/${folderId}` : parentId ? `/admin/files/${parentId}` : "/admin/files"),
      "error",
      error instanceof Error ? error.message : "That did not save."
    );
  }
}
