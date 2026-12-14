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
  const categoryId = listCategories().some((category) => category.id === requestedCategory)
    ? requestedCategory
    : 0;

  try {
    if (folderId) {
      const folder = getFolder(folderId);
      if (!folder) return flash(backTo("/admin/files"), "error", "That folder no longer exists.");
      if (!hasCover) {
        return flash(backTo(`/admin/files/${folderId}`), "error", "Choose a cover image first.");
      }
      const path = saveFolderCover(
        {
          name: (cover as File).name,
          bytes: new Uint8Array(await (cover as File).arrayBuffer()),
          mime: (cover as File).type,
        },
        user.email
      );
      const preview = await makePreview({ path, mime: (cover as File).type });
      setFolderCover(folderId, preview || path, user.email);
      revalidatePath("/", "layout");
      return flash(backTo(`/admin/files/${folderId}`), "ok", "Cover image updated.");
    }

    if (!name) return flash(backTo("/admin/files"), "error", "Give the folder a name first.");
    const id = createFolder(name, parentId, user.email, categoryId);
    if (hasCover) {
      const path = saveFolderCover(
        {
          name: (cover as File).name,
          bytes: new Uint8Array(await (cover as File).arrayBuffer()),
          mime: (cover as File).type,
        },
        user.email
      );
      const preview = await makePreview({ path, mime: (cover as File).type });
      setFolderCover(id, preview || path, user.email);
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
