import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import { getFolder, saveUpload, makePreview, updateMedia } from "@/lib/media";
import { listCategories } from "@/lib/sample-categories";
import { servicesForCategory } from "@/lib/services";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Relative Location on purpose: behind the preview proxy `request.url` is the
 * server's own bind address (http://0.0.0.0:3000), and a browser told to go
 * there shows ERR_ADDRESS_INVALID right after an upload.
 */
function backTo(path: string): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}

function libraryPath(folderId: number | null): string {
  return folderId ? `/admin/files/${folderId}` : "/admin/files";
}

export async function POST(request: Request): Promise<Response> {
  const user = await currentUser();
  if (!user) return backTo("/admin/login");

  const form = await request.formData();
  const folderId = Number(form.get("folderId")) || null;
  const published = form.get("published") !== "0";

  const files = [...form.getAll("files"), ...form.getAll("file")].filter(
    (entry): entry is File => entry instanceof File && entry.size > 0
  );

  const back = libraryPath(folderId);

  if (!files.length) {
    const response = backTo(back);
    response.cookies.set("bbs_flash", JSON.stringify({ kind: "error", text: "Choose at least one file to upload.", at: Date.now() }), { path: "/", maxAge: 120 });
    return response;
  }

  let saved = 0;
  const failures: string[] = [];
  for (const file of files) {
    try {
      const record = saveUpload(
        {
          name: file.name,
          bytes: new Uint8Array(await file.arrayBuffer()),
          folderId,
          published,
        },
        user.email
      );
      const preview = await makePreview(record);
      if (preview) updateMedia(record.id, { previewPath: preview }, user.email);
      saved += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed.";
      failures.push(`${file.name}: ${message}`);
    }
  }

  revalidatePath("/admin/files");
  revalidatePath(back);
  revalidatePath("/samples");
  revalidatePath("/services", "layout");

  const folder = folderId ? getFolder(folderId) : null;
  const category = folder
    ? listCategories().find((item) => item.id === folder.categoryId)
    : undefined;
  const pages = category ? servicesForCategory(category.slug) : [];
  const where = !folder
    ? " They sit at the library root, so no page shows them — open a folder and upload again."
    : !category
      ? " This folder has no category, so no page shows it yet — file it on its card."
      : pages.length
        ? ` Published files show on ${pages.map((page) => `/services/${page.slug}`).join(" and ")}.`
        : ` No page reads “${category.name}” yet, so the files stay in the desk.`;

  const response = backTo(back);
  const flash = failures.length
    ? {
        kind: saved ? "note" : "error",
        text: `${saved ? `${saved} uploaded. ` : ""}${failures.join(" ")}`.slice(0, 300),
        at: Date.now(),
      }
    : {
        kind: "ok",
        text: `${saved} ${saved === 1 ? "file" : "files"} uploaded. Add a title and description, then publish.${where}`.slice(0, 300),
        at: Date.now(),
      };
  response.cookies.set("bbs_flash", JSON.stringify(flash), { path: "/", maxAge: 120 });
  return response;
}
