import { company } from "@/lib/site";

/** Settings data, safe to import from browsers: no database in this file. */
export type SiteSettings = {
  name: string;
  tagline: string;
  legal: string;
  gst: string;
  phone: string;
  whatsapp: string;
  email: string;
  /** Extra numbers and addresses, JSON arrays of {label, value}. */
  extraPhones: string;
  extraEmails: string;
  notifyEmail: string;
  address: string;
  usDesk: string;
  instagram: string;
  linkedin: string;
  facebook: string;
  youtube: string;
  x: string;
};

export const SETTING_DEFAULTS: SiteSettings = {
  name: company.name,
  tagline: company.tagline,
  legal: "",
  gst: "",
  phone: "",
  whatsapp: "",
  email: "",
  extraPhones: "[]",
  extraEmails: "[]",
  notifyEmail: "",
  address: company.location,
  usDesk: "",
  instagram: "",
  linkedin: "",
  facebook: "",
  youtube: "",
  x: "",
};

export type SettingKind = "text" | "tel" | "email" | "url";

export const SETTING_FIELDS: Array<{
  key: keyof SiteSettings;
  label: string;
  hint: string;
  max: number;
  kind: SettingKind;
  group: "business" | "contact" | "social";
}> = [
  {
    key: "name",
    label: "Company name",
    hint: "The trading name. Appears in the footer and page titles.",
    max: 60,
    kind: "text",
    group: "business",
  },
  {
    key: "tagline",
    label: "Tagline",
    hint: "One line under the wordmark.",
    max: 80,
    kind: "text",
    group: "business",
  },
  {
    key: "legal",
    label: "Registered name",
    hint: "The legal entity in the copyright line.",
    max: 90,
    kind: "text",
    group: "business",
  },
  {
    key: "gst",
    label: "Registration",
    hint: "GSTIN or company registration line.",
    max: 60,
    kind: "text",
    group: "business",
  },
  {
    key: "phone",
    label: "Phone",
    hint: "Shown in the header and footer, with its dial link.",
    max: 40,
    kind: "tel",
    group: "contact",
  },
  {
    key: "whatsapp",
    label: "WhatsApp number",
    hint: "Digits with country code, e.g. 919876543210. Adds a chat link to the footer.",
    max: 20,
    kind: "tel",
    group: "contact",
  },
  {
    key: "email",
    label: "Email",
    hint: "Where enquiries and replies are addressed.",
    max: 80,
    kind: "email",
    group: "contact",
  },
  {
    key: "notifyEmail",
    label: "Enquiry notifications",
    hint: "Where a new enquiry email is sent. Leave empty to use the Email above.",
    max: 120,
    kind: "email",
    group: "contact",
  },
  {
    key: "address",
    label: "Studio address",
    hint: "Full postal address for the footer and contact page.",
    max: 160,
    kind: "text",
    group: "contact",
  },
  {
    key: "usDesk",
    label: "Second desk",
    hint: "Optional second office, e.g. the US desk.",
    max: 160,
    kind: "text",
    group: "contact",
  },
  {
    key: "instagram",
    label: "Instagram",
    hint: "Full profile address, https://instagram.com/yourname",
    max: 160,
    kind: "url",
    group: "social",
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    hint: "Company page, https://linkedin.com/company/yourname",
    max: 160,
    kind: "url",
    group: "social",
  },
  {
    key: "facebook",
    label: "Facebook",
    hint: "Page address, https://facebook.com/yourname",
    max: 160,
    kind: "url",
    group: "social",
  },
  {
    key: "youtube",
    label: "YouTube",
    hint: "Channel address, https://youtube.com/@yourname",
    max: 160,
    kind: "url",
    group: "social",
  },
  {
    key: "x",
    label: "X (Twitter)",
    hint: "Profile address, https://x.com/yourname",
    max: 160,
    kind: "url",
    group: "social",
  },
];

export const SETTING_GROUPS: Array<{
  id: "business" | "contact" | "social";
  title: string;
  lead: string;
}> = [
  {
    id: "business",
    title: "Business identity",
    lead: "The name and registration lines used across the site and its metadata.",
  },
  {
    id: "contact",
    title: "Contact",
    lead: "Read by the header, the footer, the contact page and enquiry replies. Leaving a box empty clears that detail from the site.",
  },
  {
    id: "social",
    title: "Social media",
    lead: "Paste a full address for each profile you keep. Links with an empty box are left off the site entirely.",
  },
];

/** Checks one value; returns a message for the author or an empty string. */
export function checkSetting(key: keyof SiteSettings, value: string): string {
  const field = SETTING_FIELDS.find((entry) => entry.key === key);
  if (!field) return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.length > field.max) return `${field.label}: keep it under ${field.max} characters.`;
  if (field.kind === "url" && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(trimmed)) {
    return `${field.label}: use a full address starting with https://`;
  }
  if (field.kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return `${field.label}: that address does not look complete.`;
  }
  if (field.kind === "tel" && key === "whatsapp") {
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
      return "WhatsApp number: use 8 to 15 digits, country code first.";
    }
  }
  return "";
}

export type SocialLink = {
  id: "instagram" | "linkedin" | "facebook" | "youtube" | "x" | "whatsapp";
  label: string;
  href: string;
};

/** One extra number or address: a short label and the value itself. */
export type ContactEntry = { label: string; value: string };

export const CONTACT_EXTRAS_MAX = 5;

/** Reads the stored JSON list; anything malformed counts as no extras. */
export function parseContactEntries(raw: string): ContactEntry[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        const row = item as Partial<ContactEntry>;
        return {
          label: typeof row.label === "string" ? row.label.trim().slice(0, 32) : "",
          value: typeof row.value === "string" ? row.value.trim().slice(0, 80) : "",
        };
      })
      .filter((item) => item.value)
      .slice(0, CONTACT_EXTRAS_MAX);
  } catch {
    return [];
  }
}

/** Why an extra number or address was refused; empty when it is fine. */
export function checkContactEntry(kind: "phone" | "email", entry: ContactEntry): string {
  const value = entry.value.trim();
  if (!value) return "";
  if (value.length > 80) return "keep it under 80 characters.";
  if (kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return "that address does not look complete.";
  }
  if (kind === "phone") {
    const digits = value.replace(/\D/g, "");
    if (digits.length < 6 || digits.length > 20) return "use 6 to 20 digits, country code first.";
  }
  return "";
}

export function telHref(value: string): string {
  return `tel:${value.replace(/[^\d+]/g, "")}`;
}

export type SiteProfile = SiteSettings & {
  phoneHref: string;
  emailHref: string;
  socials: SocialLink[];
  /** Every number and address, primary first, each already checked. */
  phones: ContactEntry[];
  emails: ContactEntry[];
};

/** What the site shows before anything has been saved in Settings. */
export const FALLBACK_PROFILE: SiteProfile = {
  ...SETTING_DEFAULTS,
  phoneHref: "",
  emailHref: "",
  socials: [],
  phones: [],
  emails: [],
};
