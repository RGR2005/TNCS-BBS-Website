import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import { MAX_BRAND_BYTES, BRAND_MIME, saveBrandAsset, type BrandSlot } from "@/lib/brand";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function slotFrom(value: FormDataEntryValue | null): BrandSlot {
  return value === "primary" || value === "reversed" || value === "mark" ? value : "extra";
}

export async function POST(request: Request): Promise<Response> {
  const user = await currentUser();
  if (!user) {
    return new NextResponse(null, { status: 303, headers: { Location: "/admin/login" } });
  }

  const form = await request.formData();
  const slot = slotFrom(form.get("slot"));
  const name = String(form.get("name") ?? "").trim();
  const note = String(form.get("note") ?? "").trim();
  const file = form.get("file");

  const respond = (kind: "ok" | "error", text: string) => {
    const response = new NextResponse(null, {
      status: 303,
      headers: { Location: "/admin/brand" },
    });
    response.cookies.set("bbs_flash", JSON.stringify({ kind, text, at: Date.now() }), {
      path: "/",
      maxAge: 120,
    });
    return response;
  };

  if (!(file instanceof File) || file.size === 0) {
    return respond("error", "Choose an image file to upload.");
  }
  if (!BRAND_MIME[file.type]) {
    return respond("error", "Upload a PNG, JPEG or WebP image.");
  }
  if (file.size > MAX_BRAND_BYTES) {
    return respond("error", "Keep brand images under 4 MB.");
  }

  try {
    const asset = await saveBrandAsset({
      slot,
      name,
      note,
      mime: file.type,
      bytes: new Uint8Array(await file.arrayBuffer()),
      filename: file.name,
      visible: form.get("visible") !== "0",
      actor: user.email,
    });
    revalidatePath("/", "layout");
    return respond("ok", `${asset.name} uploaded and live.`);
  } catch (error) {
    return respond("error", error instanceof Error ? error.message : "Upload failed.");
  }
}
