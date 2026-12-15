"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentSessionToken, requireUser, setPassword, signIn } from "@/lib/auth";
import { discardDraft, publishDraft, removeLines, saveDraft } from "@/lib/content";
import { getSettings, saveExtraContacts, saveSettings, SETTING_FIELDS } from "@/lib/settings";
import type { ContactEntry, SiteSettings } from "@/lib/settings-shared";
import {
  addNote,
  ENQUIRY_STATUSES,
  getEnquiry,
  setEnquiryMeta,
  setEnquiryStatus,
  type EnquiryStatus,
} from "@/lib/enquiries";
import { notifyEnquiry } from "@/lib/enquiry-notify";
import {
  resolveMail,
  saveMailSettings,
  saveMailTemplate,
  sendTestMail,
  type SaveMailInput,
} from "@/lib/mail";
import {
  createFolder,
  deleteFolder,
  deleteMedia,
  setFolderCover,
  updateFolder,
  updateMedia,
} from "@/lib/media";
import { setFlash } from "@/lib/flash";

/** Settings that are also printed from the copy store, and the lines they feed. */
const CONTACT_MIRROR: Array<[keyof SiteSettings, string]> = [
  ["address", "footer.address"],
  ["address", "contact.studio.address"],
  ["usDesk", "contact.studio.desk"],
  ["usDesk", "coverage.desk"],
  ["phone", "contact.inPhone"],
  ["email", "contact.email"],
];

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function num(form: FormData, key: string): number {
  return Number(text(form, key)) || 0;
}

/** Admin file screens are path-based: the preview host 404s any URL with a query string. */
function filesUrl(folderId: number | null): string {
  return folderId ? `/admin/files/${folderId}` : "/admin/files";
}

export async function changePasswordAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const current = text(form, "current");
  const password = text(form, "password");
  const confirm = text(form, "confirm");

  if (!(await signIn(user.email, current))) redirect("/admin/settings/status/password-current");
  if (password.length < 10) redirect("/admin/settings/status/password-short");
  if (password !== confirm) redirect("/admin/settings/status/password-match");
  if (password === current) redirect("/admin/settings/status/password-same");

  await setPassword(user.id, password, user.email, await currentSessionToken());
  redirect("/admin/settings/status/password-changed");
}

export async function saveContentAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const intent = text(form, "intent");
  const values: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value !== "string" || !/^[a-z0-9][a-z0-9.\-]{1,120}$/.test(key)) continue;
    values[key] = value;
  }

  const { errors } = await saveDraft(values, user.email);

  if (intent === "publish") {
    await publishDraft(user.email);
    revalidatePath("/");
    redirect("/admin/content?published=1");
  }
  if (intent === "discard") {
    await discardDraft(user.email);
    redirect("/admin/content?discarded=1");
  }
  if (errors.length) {
    redirect(`/admin/content?error=${encodeURIComponent(errors[0])}`);
  }
  redirect("/admin/content?saved=1");
}

export async function saveSettingsAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const values: Record<string, string> = {};
  // Only the boxes this submission actually carried. A stale or partial form
  // must never wipe a stored value by sending nothing for it.
  for (const field of SETTING_FIELDS) {
    if (!form.has(field.key)) continue;
    values[field.key] = text(form, field.key);
  }

  const result = await saveSettings(values, user.email);
  if (result.invalid) redirect(`/admin/settings/status/invalid-${result.invalid}`);

  // Contact details also live in the visual editor's copy store, where an older
  // saved line would otherwise outrank what was just typed here.
  const lines: Record<string, string> = {};
  const cleared: string[] = [];
  for (const [field, key] of CONTACT_MIRROR) {
    const value = values[field];
    if (value === undefined) continue;
    if (value) lines[key] = value;
    else cleared.push(key);
  }
  const keys = Object.keys(lines);
  if (keys.length) {
    await saveDraft(lines, user.email);
    await publishDraft(user.email, keys);
  }
  if (cleared.length) await removeLines(cleared);

  // Extra numbers and addresses post as parallel arrays (label / value), so the
  // desk can add or remove a row in the browser and still save in one form.
  const extras = (kind: "phone" | "email"): ContactEntry[] => {
    const labels = form.getAll(`${kind}Label`).map((value) => String(value));
    const numbers = form.getAll(`${kind}Value`).map((value) => String(value));
    return numbers.map((value, index) => ({ label: labels[index] ?? "", value }));
  };
  const stored = await getSettings();
  const contactErrors = [
    ...(await saveExtraContacts("phone", extras("phone"), values.phone ?? stored.phone, user.email)),
    ...(await saveExtraContacts("email", extras("email"), values.email ?? stored.email, user.email)),
  ];
  if (contactErrors.length) redirect("/admin/settings/status/invalid-extras");

  revalidatePath("/", "layout");
  redirect("/admin/settings/status/saved");
}

/** Move several enquiries to one status at once, from the list's checkboxes. */
export async function bulkStatusAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const status = text(form, "status");
  if (!(ENQUIRY_STATUSES as readonly string[]).includes(status)) {
    revalidatePath("/admin/enquiries");
    return;
  }
  const ids = form
    .getAll("ids")
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0)
    .slice(0, 200);
  for (const id of ids) {
    await setEnquiryStatus(id, status as EnquiryStatus, user.email);
  }
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
  redirect(`/admin/enquiries${ids.length ? `/status/${status}` : ""}`);
}

export async function updateEnquiryAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = num(form, "id");
  if (!id) redirect("/admin/enquiries");

  const status = text(form, "status");
  if ((ENQUIRY_STATUSES as readonly string[]).includes(status)) {
    await setEnquiryStatus(id, status as EnquiryStatus, user.email);
  }

  const priority = text(form, "priority");
  const assignee = text(form, "assignee");
  const followUp = text(form, "followUpAt");
  if (priority || assignee !== "" || followUp !== "") {
    await setEnquiryMeta(
      id,
      {
        ...(priority ? { priority } : {}),
        ...(assignee !== "" ? { assignee } : {}),
        ...(followUp !== "" ? { followUpAt: followUp } : {}),
      },
      user.email
    );
  }

  revalidatePath("/admin/enquiries");
  revalidatePath(`/admin/enquiries/${id}`);
  await setFlash({ kind: "ok", text: "Enquiry updated." });
  redirect(`/admin/enquiries/${id}`);
}

export async function addNoteAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = num(form, "id");
  const body = text(form, "body").trim();
  if (!id) redirect("/admin/enquiries");
  if (!body) {
    await setFlash({ kind: "error", text: "Write the note before adding it." });
    redirect(`/admin/enquiries/${id}`);
  }
  await addNote(id, body, user.email);
  revalidatePath(`/admin/enquiries/${id}`);
  await setFlash({ kind: "ok", text: "Note added to the thread." });
  redirect(`/admin/enquiries/${id}`);
}

export async function notifyEnquiryAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = num(form, "id");
  if (!id) redirect("/admin/enquiries");
  const enquiry = await getEnquiry(id);
  if (!enquiry) redirect("/admin/enquiries");

  const result = await notifyEnquiry(enquiry, user.email);
  revalidatePath(`/admin/enquiries/${id}`);
  revalidatePath("/admin/enquiries");
  await setFlash({
    kind: result.ok ? "ok" : "error",
    text: result.ok ? `Notification ${result.detail}` : result.detail,
  });
  redirect(`/admin/enquiries/${id}`);
}

/** One reader for the mail form: the save and the test both post the same fields. */
function readMailForm(form: FormData): SaveMailInput {
  return {
    enabled: form.get("enabled") === "1",
    provider: text(form, "provider") === "smtp" ? "smtp" : "resend",
    to: text(form, "to"),
    cc: text(form, "cc"),
    from: text(form, "from"),
    apiKey: text(form, "apiKey"),
    clearKey: form.get("clearKey") === "1",
    smtpHost: text(form, "smtpHost"),
    smtpPort: text(form, "smtpPort"),
    smtpUser: text(form, "smtpUser"),
    smtpPass: text(form, "smtpPass"),
    clearSmtpPass: form.get("clearSmtpPass") === "1",
  };
}

export async function saveMailAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const { error } = await saveMailSettings(readMailForm(form), user.email);
  revalidatePath("/admin/mail");
  if (error) {
    await setFlash({ kind: "error", text: error });
    redirect("/admin/mail");
  }
  const config = await resolveMail();
  await setFlash({
    kind: "ok",
    text: !config.enabled
      ? "Mail settings saved. Enquiry notifications are switched off."
      : config.ready
        ? `Mail settings saved. New enquiries will be emailed to ${config.to}.`
        : `Mail settings saved, but they are not ready yet: ${config.problems[0]}`,
  });
  redirect("/admin/mail");
}

export async function saveMailTemplateAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const { error } = await saveMailTemplate(
    {
      subject: text(form, "subject"),
      intro: text(form, "intro"),
      footer: text(form, "footer"),
    },
    user.email
  );
  revalidatePath("/admin/mail");
  await setFlash({
    kind: error ? "error" : "ok",
    text: error ?? "Email template saved. The next enquiry is written with it.",
  });
  redirect("/admin/mail");
}

export async function sendTestMailAction(form: FormData): Promise<void> {
  const user = await requireUser();

  // The test button posts the settings form, so what was just typed is saved first:
  // a typed app password can never be ignored by the test that follows it.
  if (form.has("provider")) {
    const { error } = await saveMailSettings(readMailForm(form), user.email);
    if (error) {
      await setFlash({ kind: "error", text: error });
      redirect("/admin/mail");
    }
  }

  const result = await sendTestMail(user.email, text(form, "testTo").trim());
  revalidatePath("/admin/mail");
  await setFlash({
    kind: result.ok ? "ok" : "error",
    text: result.ok ? `Test email: ${result.detail}` : `Test email failed — ${result.detail}`,
  });
  redirect("/admin/mail");
}

/** The search box posts here: admin URLs carry no query strings. */
export async function searchEnquiriesAction(form: FormData): Promise<void> {
  await requireUser();
  const query = text(form, "q").trim().slice(0, 80);
  const status = text(form, "status");
  const base = (ENQUIRY_STATUSES as readonly string[]).includes(status)
    ? `/admin/enquiries/status/${status}`
    : "/admin/enquiries";
  if (!query) redirect(base);
  redirect(`${base}/search/${encodeURIComponent(query)}`);
}

export async function createFolderAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const name = text(form, "name");
  const parent = num(form, "parentId") || null;
  if (!name.trim()) {
    await setFlash({ kind: "error", text: "Give the folder a name first." });
    redirect(filesUrl(parent));
  }
  const id = await createFolder(name, parent, user.email);
  revalidatePath("/admin/files");
  await setFlash({ kind: "ok", text: `Folder “${name.trim()}” created. Add a description, then upload files.` });
  redirect(filesUrl(id));
}

export async function updateFolderAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = num(form, "id");
  if (!id) redirect("/admin/files");
  await updateFolder(
    id,
    {
      name: text(form, "name"),
      slug: text(form, "slug"),
      description: text(form, "description"),
      published: form.get("published") === "1",
      categoryId: num(form, "categoryId"),
    },
    user.email
  );
  revalidatePath("/admin/files");
  revalidatePath("/samples");
  await setFlash({ kind: "ok", text: "Folder details saved." });
  redirect(filesUrl(id));
}

export async function deleteFolderAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = num(form, "id");
  const parent = num(form, "parentId") || null;
  if (!id) redirect("/admin/files");
  await deleteFolder(id, user.email);
  revalidatePath("/admin/files");
  revalidatePath("/samples");
  await setFlash({ kind: "ok", text: "Folder and its files deleted." });
  redirect(filesUrl(parent));
}

export async function updateMediaAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = num(form, "id");
  const folder = num(form, "folder") || null;
  if (!id) redirect("/admin/files");
  await updateMedia(
    id,
    {
      name: text(form, "name"),
      title: text(form, "title"),
      sheetNo: text(form, "sheetNo"),
      description: text(form, "description"),
      alt: text(form, "alt"),
      previewPath: text(form, "previewPath"),
      sortOrder: num(form, "sortOrder"),
      published: form.get("published") === "1",
    },
    user.email
  );
  revalidatePath("/admin/files");
  revalidatePath("/samples");
  await setFlash({ kind: "ok", text: "File details saved." });
  redirect(filesUrl(folder));
}

export async function deleteMediaAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = num(form, "id");
  const folder = num(form, "folder") || null;
  if (!id) redirect("/admin/files");
  await deleteMedia(id, user.email);
  revalidatePath("/admin/files");
  revalidatePath("/samples");
  await setFlash({ kind: "ok", text: "File removed." });
  redirect(filesUrl(folder));
}

export async function setCoverAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const folderId = num(form, "folderId");
  const path = text(form, "path");
  if (!folderId) redirect("/admin/files");
  await setFolderCover(folderId, path, user.email);
  revalidatePath("/admin/files");
  revalidatePath("/samples");
  await setFlash({ kind: "ok", text: path ? "Folder cover set." : "Folder cover cleared." });
  redirect(filesUrl(folderId));
}
