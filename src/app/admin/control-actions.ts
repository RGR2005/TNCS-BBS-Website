"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  requireSuperAdmin,
  revokeOtherSessions,
  revokeUserSessions,
  revokeSessionRow,
  setRole,
  setPassword,
  countSuperAdmins,
  createUser,
  deleteUser,
  listUsers,
} from "@/lib/auth";
import { saveAdminControl, saveFeatures, saveSiteControl } from "@/lib/control";
import {
  FEATURE_KEYS,
  type AdminMode,
  type FeatureKey,
  type NoticeFields,
  type SiteMode,
} from "@/lib/control-shared";
import { setFlash } from "@/lib/flash";

function text(form: FormData, key: string): string {
  const raw = form.get(key);
  return typeof raw === "string" ? raw : "";
}

function done(message: string, kind: "ok" | "error" = "ok"): never {
  setFlash({ kind, text: message });
  revalidatePath("/", "layout");
  redirect("/admin/control");
}

/** `datetime-local` arrives as local wall time: store the equivalent instant. */
function untilFrom(form: FormData): string {
  const raw = text(form, "until").trim();
  if (!raw) return "";
  const at = new Date(raw);
  if (Number.isNaN(at.getTime())) return "";
  return at.toISOString();
}

export async function setSiteMode(form: FormData): Promise<void> {
  const user = await requireSuperAdmin();
  const mode = text(form, "mode") as SiteMode;
  if (mode !== "live" && mode !== "maintenance" && mode !== "frozen") return;
  const until = mode === "live" ? "" : untilFrom(form);
  const notice: NoticeFields = {
    eyebrow: text(form, "eyebrow"),
    title: text(form, "title"),
    body: text(form, "body"),
    note: text(form, "note"),
    ctaLabel: text(form, "ctaLabel"),
    ctaHref: text(form, "ctaHref"),
    showContact: form.get("contact") === "on",
    image: text(form, "image"),
  };
  const pages = form
    .getAll("page")
    .filter((entry): entry is string => typeof entry === "string" && entry.startsWith("/"));
  await saveSiteControl({ mode, until, notice, pages }, user.email);
  done(
    mode === "live"
      ? pages.length
        ? `Website is live; ${pages.length} page${pages.length === 1 ? "" : "s"} still show${pages.length === 1 ? "s" : ""} the notice.`
        : "Website is back live."
      : mode === "maintenance"
        ? `Website moved to maintenance mode — visitors now see the maintenance notice${
            until ? ` until ${new Date(until).toLocaleString()}` : ""
          }.`
        : `Website frozen — visitors now see the offline notice${
            until ? ` until ${new Date(until).toLocaleString()}` : ""
          }.`
  );
}

export async function setAdminMode(form: FormData): Promise<void> {
  const user = await requireSuperAdmin();
  const mode = text(form, "mode") as AdminMode;
  if (mode !== "open" && mode !== "locked" && mode !== "frozen") return;
  await saveAdminControl(
    {
      mode,
      notice: {
        eyebrow: text(form, "eyebrow"),
        title: text(form, "title"),
        body: text(form, "body"),
      },
    },
    user.email
  );
  done(
    mode === "open"
      ? "Admin desk reopened."
      : mode === "locked"
        ? "Admin desk locked — only super admins can work or sign in."
        : "Admin desk frozen — all other sessions were signed out on the spot."
  );
}

export async function setFeatures(form: FormData): Promise<void> {
  const user = await requireSuperAdmin();
  const next: Partial<Record<FeatureKey, boolean>> = {};
  for (const key of FEATURE_KEYS) next[key] = text(form, `feature.${key}`) === "on";
  await saveFeatures(next, user.email);
  const on = FEATURE_KEYS.filter((key) => next[key]);
  done(
    on.length === FEATURE_KEYS.length
      ? "Every public feature is on."
      : `Saved. On: ${on.length ? on.join(", ") : "nothing switched on"}.`
  );
}

export async function createAccount(form: FormData): Promise<void> {
  await requireSuperAdmin();
  const name = text(form, "name").trim();
  const email = text(form, "email").trim().toLowerCase();
  const password = text(form, "password");
  if (name.length < 2) done("Add a name for the new account.", "error");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) done("That email does not look right.", "error");
  if (password.length < 8) done("Use a password of at least 8 characters.", "error");
  if ((await listUsers()).some((row) => row.email.toLowerCase() === email)) {
    done("An account with that email already exists.", "error");
  }
  await createUser({ name, email, password, role: "owner" });
  revalidatePath("/admin/control");
  done(`${name} can now sign in at /admin/login.`);
}

export async function resetPassword(form: FormData): Promise<void> {
  const user = await requireSuperAdmin();
  const id = Number(text(form, "id"));
  const password = text(form, "password");
  const target = (await listUsers()).find((row) => row.id === id);
  if (!target) done("That account no longer exists.", "error");
  if (password.length < 8) done("Use a password of at least 8 characters.", "error");
  await setPassword(id, password, user.email);
  revalidatePath("/admin/control");
  done(`New password set for ${target.email}. Their other sessions were signed out.`);
}

export async function removeAccount(form: FormData): Promise<void> {
  const user = await requireSuperAdmin();
  const id = Number(text(form, "id"));
  const target = (await listUsers()).find((row) => row.id === id);
  if (!target) done("That account no longer exists.", "error");
  if (target.id === user.id) done("You cannot delete the account you are signed in with.", "error");
  if (target.role === "super_admin" && (await countSuperAdmins()) <= 1) {
    done("That is the only super admin — promote someone else first.", "error");
  }
  await deleteUser(id, user.email);
  revalidatePath("/admin/control");
  done(`${target.email} was deleted and signed out everywhere.`);
}

export async function setUserRole(form: FormData): Promise<void> {
  const user = await requireSuperAdmin();
  const id = Number(text(form, "id"));
  const role = text(form, "role");
  if (!Number.isInteger(id) || (role !== "super_admin" && role !== "owner")) return;
  // The last super admin cannot demote themselves: the desk would lose its key.
  if (role === "owner" && user.id === id && (await countSuperAdmins()) <= 1) {
    done("You are the only super admin — promote someone else before stepping down.", "error");
  }
  await setRole(id, role, user.email);
  revalidatePath("/admin/control");
  done(
    role === "super_admin"
      ? "That account can now open Control and hold the site and the desk."
      : "That account is back to a regular admin."
  );
}

export async function signOutUser(form: FormData): Promise<void> {
  const user = await requireSuperAdmin();
  const id = Number(text(form, "id"));
  if (!Number.isInteger(id)) return;
  await revokeUserSessions(id, user.email);
  revalidatePath("/admin/control");
  done("That account was signed out of every device.");
}

export async function endSession(form: FormData): Promise<void> {
  const user = await requireSuperAdmin();
  const id = Number(text(form, "id"));
  if (!Number.isInteger(id)) return;
  await revokeSessionRow(id, user.email);
  revalidatePath("/admin/control");
  done("That session was ended.");
}

export async function signOutEveryoneElse(): Promise<void> {
  const user = await requireSuperAdmin();
  // Every other admin is signed out; the acting super admin keeps their session
  // so they can see the confirmation and keep working.
  await revokeOtherSessions(user.id, user.email);
  revalidatePath("/admin/control");
  done("Every other admin was signed out of every device. Your session stays open.");
}
