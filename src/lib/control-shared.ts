/** Control mode types, safe to import from browsers: no database in this file. */
export const SITE_MODES = ["live", "maintenance", "frozen"] as const;
export const ADMIN_MODES = ["open", "locked", "frozen"] as const;

export type SiteMode = (typeof SITE_MODES)[number];
export type AdminMode = (typeof ADMIN_MODES)[number];

/** Public switches a super admin can flip without taking the whole site down. */
export const FEATURE_KEYS = ["enquiries", "samples", "assistant", "index"] as const;
export type FeatureKey = (typeof FEATURE_KEYS)[number];

/** Everything the notice screen can be made to say. Empty fields fall back to defaults. */
export type NoticeFields = {
  eyebrow: string;
  title: string;
  body: string;
  note: string;
  ctaLabel: string;
  ctaHref: string;
  showContact: boolean;
  image: string;
};

export const EMPTY_NOTICE: NoticeFields = {
  eyebrow: "",
  title: "",
  body: "",
  note: "",
  ctaLabel: "",
  ctaHref: "",
  showContact: false,
  image: "",
};

/** Public routes a super admin can block one by one. */
export const BLOCKABLE_PAGES = [
  { path: "/about", label: "Who we are" },
  { path: "/services", label: "Services (all of them)" },
  { path: "/samples", label: "Drawing samples" },
  { path: "/contact", label: "Contact & quote form" },
  { path: "/download", label: "Download" },
  { path: "/coverage", label: "Coverage" },
  { path: "/standards", label: "Standards" },
  { path: "/process", label: "Process" },
  { path: "/drawings", label: "Drawings" },
  { path: "/plant", label: "Plant" },
] as const;

export const MAX_CONTROL_MESSAGE = 600;
