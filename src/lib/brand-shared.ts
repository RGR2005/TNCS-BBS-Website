/**
 * Brand asset shapes and shipped defaults. Kept free of database and filesystem
 * imports so client components (header, footer, logo) can use them safely.
 */
export type BrandSlot = "primary" | "reversed" | "mark" | "extra";

export type BrandImages = { primary: string; reversed: string; mark: string };

export const BRAND_SLOTS: Array<{ id: Exclude<BrandSlot, "extra">; label: string; help: string }> = [
  {
    id: "primary",
    label: "Header lockup",
    help: "The full BBS REBAR / ENGINEERING SERVICES logo. This is the one on every page.",
  },
  {
    id: "reversed",
    label: "Light-on-dark",
    help: "The same lockup for dark panels, invoices and print.",
  },
  {
    id: "mark",
    label: "Mark only",
    help: "The copper bar on its own — square icon for tabs, social and stamps.",
  },
];

/** Shipped files. Used until an upload replaces a slot, so the site never goes bare. */
export const DEFAULT_BRAND: BrandImages = {
  primary: "/brand/bbs-logo-primary.png",
  reversed: "/brand/bbs-logo-reversed.png",
  mark: "/brand/bbs-mark.png",
};

export const MAX_BRAND_BYTES = 4 * 1024 * 1024;

export const BRAND_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
