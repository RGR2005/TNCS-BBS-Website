"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { logAudit } from "@/lib/db";
import { clearVisits } from "@/lib/visits";

/** Wipes the visit history. Requires the word DELETE typed into the form. */
export async function clearVisitHistory(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "DELETE") return;
  const removed = await clearVisits(0);
  await logAudit(user.email, "visits.clear", `${removed} sessions removed`);
  revalidatePath("/admin/visitors");
}
