"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  deleteBrandAsset,
  updateBrandAsset,
  type BrandSlot,
} from "@/lib/brand";

function slotFrom(value: FormDataEntryValue | null): BrandSlot | undefined {
  return value === "primary" || value === "reversed" || value === "mark" || value === "extra"
    ? value
    : undefined;
}

export async function updateBrandAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) redirect("/admin/brand");
  await updateBrandAsset(
    id,
    {
      name: String(formData.get("name") ?? ""),
      note: String(formData.get("note") ?? ""),
      slot: slotFrom(formData.get("slot")),
      visible: formData.get("visible") !== "0",
    },
    user.email
  );
  revalidatePath("/admin/brand");
  revalidatePath("/", "layout");
  redirect("/admin/brand");
}

export async function deleteBrandAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = Number(formData.get("id"));
  if (Number.isFinite(id)) await deleteBrandAsset(id, user.email);
  revalidatePath("/admin/brand");
  revalidatePath("/", "layout");
  redirect("/admin/brand");
}
