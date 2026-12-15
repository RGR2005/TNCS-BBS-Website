import { getDb, logAudit } from "@/lib/db";
import {
  checkContactEntry,
  checkSetting,
  CONTACT_EXTRAS_MAX,
  parseContactEntries,
  SETTING_DEFAULTS,
  SETTING_FIELDS,
  type ContactEntry,
  type SiteProfile,
  type SiteSettings,
  type SocialLink,
} from "@/lib/settings-shared";

export type {
  ContactEntry,
  SettingKind,
  SiteProfile,
  SiteSettings,
  SocialLink,
} from "@/lib/settings-shared";
export {
  checkContactEntry,
  checkSetting,
  CONTACT_EXTRAS_MAX,
  FALLBACK_PROFILE,
  parseContactEntries,
  SETTING_DEFAULTS,
  SETTING_FIELDS,
  SETTING_GROUPS,
  telHref,
} from "@/lib/settings-shared";

export async function getSettings(): Promise<SiteSettings> {
  const rows = (await getDb().prepare("SELECT key, value FROM settings").all()) as Array<{
    key: string;
    value: string;
  }>;
  const out = { ...SETTING_DEFAULTS };
  for (const row of rows) {
    // A stored empty value is a deliberate clear: honour it, or the field
    // springs back to the coded default and the edit looks reverted.
    if (row.key in out) out[row.key as keyof SiteSettings] = row.value;
  }
  return out;
}

/** When anything was last saved, so the form can be rebuilt after a save. */
export async function settingsStamp(): Promise<string> {
  const row = (await getDb()
    .prepare("SELECT MAX(updated_at) AS at FROM settings")
    .get()) as { at?: string } | undefined;
  return row?.at ?? "none";
}

export async function saveSettings(
  values: Partial<Record<keyof SiteSettings, string>>,
  actor: string
): Promise<{ errors: string[]; invalid?: string }> {
  const store = getDb();
  const now = new Date().toISOString();
  const errors: string[] = [];
  let invalid: string | undefined;

  for (const field of SETTING_FIELDS) {
    const raw = values[field.key];
    if (raw === undefined) continue;
    const value = raw.trim();
    const problem = checkSetting(field.key, value);
    if (problem) {
      errors.push(problem);
      invalid = invalid ?? field.key;
      continue;
    }
    await store
      .prepare(
        `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
      )
      .run(field.key, value, now);
  }

  await logAudit(actor, "settings.update", Object.keys(values).join(","));
  return { errors, invalid };
}

/**
 * Settings as the public site needs them: addresses turned into links, and
 * only the social profiles that were actually filled in.
 */
export async function siteProfile(): Promise<SiteProfile> {
  const settings = await getSettings();
  const socials: SocialLink[] = [];
  const pairs: Array<[SocialLink["id"], string, string]> = [
    ["instagram", "Instagram", settings.instagram],
    ["linkedin", "LinkedIn", settings.linkedin],
    ["facebook", "Facebook", settings.facebook],
    ["youtube", "YouTube", settings.youtube],
    ["x", "X", settings.x],
  ];
  for (const [id, label, href] of pairs) {
    if (href) socials.push({ id, label, href });
  }
  const digits = settings.whatsapp.replace(/\D/g, "");
  if (digits) {
    socials.push({ id: "whatsapp", label: "WhatsApp", href: `https://wa.me/${digits}` });
  }

  const phones: ContactEntry[] = [
    { label: "Main desk", value: settings.phone },
    ...parseContactEntries(settings.extraPhones),
  ].filter((entry) => entry.value.trim());
  const emails: ContactEntry[] = [
    { label: "Studio", value: settings.email },
    ...parseContactEntries(settings.extraEmails),
  ].filter((entry) => entry.value.trim());

  return {
    ...settings,
    phoneHref: `tel:${settings.phone.replace(/[^\d+]/g, "")}`,
    emailHref: `mailto:${settings.email}`,
    socials,
    phones,
    emails,
  };
}

/**
 * Extra numbers and addresses, one JSON list per kind, saved as a set: blanks
 * and duplicates of the primary are dropped, and one bad row refuses the whole
 * save so the form never half-applies a list.
 */
export async function saveExtraContacts(
  kind: "phone" | "email",
  entries: ContactEntry[],
  primary: string,
  actor: string
): Promise<string[]> {
  const errors: string[] = [];
  const seen = new Set<string>();
  if (primary.trim()) {
    seen.add(kind === "phone" ? primary.replace(/\D/g, "") : primary.trim().toLowerCase());
  }
  const clean: ContactEntry[] = [];
  for (const entry of entries.slice(0, CONTACT_EXTRAS_MAX)) {
    const value = entry.value.trim();
    if (!value) continue;
    const problem = checkContactEntry(kind, { label: entry.label, value });
    if (problem) {
      errors.push(`${kind === "phone" ? "Number" : "Address"} “${entry.label || value}”: ${problem}`);
      continue;
    }
    const key = kind === "phone" ? value.replace(/\D/g, "") : value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({ label: entry.label.trim().slice(0, 32), value });
  }
  if (errors.length) return errors;
  await getDb()
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    )
    .run(kind === "phone" ? "extraPhones" : "extraEmails", JSON.stringify(clean), new Date().toISOString());
  await logAudit(actor, "settings.contact-extras", `${kind}:${clean.length}`);
  return [];
}
