"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { resetTheme, saveTheme } from "@/lib/theme";
import { THEME_FIELDS } from "@/lib/theme-shared";

export async function saveThemeAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const values: Record<string, string> = {};
  for (const field of THEME_FIELDS) {
    values[field.key] = String(formData.get(field.key) ?? "");
  }
  const { errors } = await saveTheme(values, user.email);
  revalidatePath("/", "layout");
  revalidatePath("/admin/colour");
  redirect(errors.length > 0 ? "/admin/colour/error" : "/admin/colour/saved");
}

export async function resetThemeAction(): Promise<void> {
  const user = await requireUser();
  await resetTheme(user.email);
  revalidatePath("/", "layout");
  revalidatePath("/admin/colour");
  redirect("/admin/colour/reset");
}
