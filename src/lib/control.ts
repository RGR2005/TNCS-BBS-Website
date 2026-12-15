import "server-only";
import { cache } from "react";
import { getDb, logAudit } from "@/lib/db";
import { revokeNonSuperSessions } from "@/lib/auth";
import {
  ADMIN_MODES,
  FEATURE_KEYS,
  MAX_CONTROL_MESSAGE,
  SITE_MODES,
  type AdminMode,
  type FeatureKey,
  type NoticeFields,
  type SiteMode,
} from "@/lib/control-shared";

export type { AdminMode, FeatureKey, SiteMode };
export { ADMIN_MODES, FEATURE_KEYS, SITE_MODES };

export type ControlState = {
  site: {
    mode: SiteMode;
    message: string;
    /** ISO time at which a hold lifts on its own; empty means no auto-restore. */
    until: string;
    notice: NoticeFields;
    /** Paths that show the notice on their own, whatever the site mode is. */
    pages: string[];
    updated_at: string;
    updated_by: string;
  };
  admin: {
    mode: AdminMode;
    message: string;
    notice: Pick<NoticeFields, "eyebrow" | "title" | "body">;
    updated_at: string;
    updated_by: string;
  };
  features: Record<FeatureKey, boolean>;
  features_updated_at: string;
  features_updated_by: string;
};

const NOTICE: NoticeFields = {
  eyebrow: "",
  title: "",
  body: "",
  note: "",
  ctaLabel: "",
  ctaHref: "",
  showContact: false,
  image: "",
};

const CONTROL_DEFAULTS: ControlState = {
  site: {
    mode: "live",
    message: "",
    until: "",
    notice: { ...NOTICE },
    pages: [],
    updated_at: "",
    updated_by: "",
  },
  admin: {
    mode: "open",
    message: "",
    notice: { eyebrow: "", title: "", body: "" },
    updated_at: "",
    updated_by: "",
  },
  features: { enquiries: true, samples: false, assistant: true, index: true },
  features_updated_at: "",
  features_updated_by: "",
};

type ControlRow = { key: string; value: string; updated_at: string; updated_by: string };

const NOTICE_FIELDS = ["eyebrow", "title", "body", "note", "ctaLabel", "ctaHref", "image"] as const;

function readPages(value: string): string[] {
  return value
    .split(/[\n,]+/)
    .map((part) => part.trim())
    .filter((part) => part.startsWith("/"))
    .slice(0, 40);
}

async function read(): Promise<ControlState> {
  const rows = (await getDb()
    .prepare("SELECT key, value, updated_at, updated_by FROM site_control")
    .all()) as ControlRow[];
  const state: ControlState = {
    site: { ...CONTROL_DEFAULTS.site, notice: { ...NOTICE }, pages: [] },
    admin: { ...CONTROL_DEFAULTS.admin, notice: { eyebrow: "", title: "", body: "" } },
    features: { ...CONTROL_DEFAULTS.features },
    features_updated_at: "",
    features_updated_by: "",
  };
  for (const row of rows) {
    const [which, field] = row.key.split(".");
    if (which === "feature") {
      if ((FEATURE_KEYS as readonly string[]).includes(field)) {
        state.features[field as FeatureKey] = row.value !== "off";
      }
      continue;
    }
    if (which === "features" && field === "updated") {
      state.features_updated_at = row.value;
      state.features_updated_by = row.updated_by;
      continue;
    }
    const bucket = which === "admin" ? state.admin : which === "site" ? state.site : null;
    if (!bucket) continue;
    if (field === "mode") {
      if (which === "admin" && (ADMIN_MODES as readonly string[]).includes(row.value)) {
        bucket.mode = row.value as AdminMode;
      } else if (which === "site" && (SITE_MODES as readonly string[]).includes(row.value)) {
        bucket.mode = row.value as SiteMode;
      }
    } else if (field === "updated") {
      bucket.updated_at = row.value;
      bucket.updated_by = row.updated_by;
    } else if (field === "contact") {
      state.site.notice.showContact = row.value === "on";
    } else if (field === "pages") {
      state.site.pages = readPages(row.value);
    } else if (field === "until") {
      state.site.until = row.value;
    } else if (field === "message") {
      // Older rows stored the whole notice in one message: it is still the body.
      bucket.message = row.value;
      if (!bucket.notice.body) bucket.notice.body = row.value;
    } else if (which === "site" && (NOTICE_FIELDS as readonly string[]).includes(field)) {
      state.site.notice[field as (typeof NOTICE_FIELDS)[number]] = row.value;
    } else if (which === "admin" && (field === "eyebrow" || field === "title" || field === "body")) {
      state.admin.notice[field] = row.value;
    }
  }
  return state;
}

/** Cache for one request: the layout, the page and the API all read the same state. */
export const getControl = cache(read);

/**
 * The mode visitors actually get. A hold with an auto-restore time lifts by
 * itself once that time passes, without waiting for someone to open the panel;
 * the stored row is left alone so the Control page can still show the hold and
 * the time it ended.
 */
export function effectiveSiteMode(state: ControlState): SiteMode {
  if (state.site.mode === "live") return "live";
  const until = Date.parse(state.site.until);
  if (Number.isFinite(until) && until <= Date.now()) return "live";
  return state.site.mode;
}

export function siteIsLive(state: ControlState): boolean {
  return effectiveSiteMode(state) === "live";
}

/** A request path is blocked by its own entry or by any parent section. */
export function pageIsBlocked(state: ControlState, pathname: string): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return state.site.pages.some((blocked) => {
    const target = blocked.replace(/\/+$/, "") || "/";
    return path === target || path.startsWith(`${target}/`);
  });
}

async function writeKey(key: string, value: string, actor: string): Promise<void> {
  const now = new Date().toISOString();
  await getDb()
    .prepare(
      `INSERT INTO site_control (key, value, updated_at, updated_by)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value,
         updated_at = excluded.updated_at, updated_by = excluded.updated_by`
    )
    .run(key, value, now, actor);
}

async function stamp(bucket: "site" | "admin", actor: string): Promise<void> {
  await writeKey(`${bucket}.updated`, new Date().toISOString(), actor);
}

function clean(value: string, max = MAX_CONTROL_MESSAGE): string {
  return value.trim().slice(0, max);
}

export async function saveSiteControl(
  input: { mode: SiteMode; until: string; notice: NoticeFields; pages: string[] },
  actor: string
): Promise<void> {
  const notice = input.notice;
  await writeKey("site.mode", input.mode, actor);
  await writeKey("site.until", input.mode === "live" ? "" : input.until, actor);
  await writeKey("site.eyebrow", clean(notice.eyebrow, 120), actor);
  await writeKey("site.title", clean(notice.title, 160), actor);
  await writeKey("site.body", clean(notice.body), actor);
  await writeKey("site.note", clean(notice.note, 240), actor);
  await writeKey("site.ctaLabel", clean(notice.ctaLabel, 60), actor);
  await writeKey("site.ctaHref", clean(notice.ctaHref, 300), actor);
  await writeKey("site.contact", notice.showContact ? "on" : "off", actor);
  await writeKey("site.image", clean(notice.image, 300), actor);
  await writeKey("site.pages", input.pages.join("\n"), actor);
  await stamp("site", actor);
  await logAudit(
    actor,
    "control.site",
    `mode=${input.mode}${input.until && input.mode !== "live" ? ` until=${input.until}` : ""}${
      input.pages.length ? ` pages=${input.pages.join("|")}` : ""
    }`
  );
}

export async function saveAdminControl(
  input: { mode: AdminMode; notice: Pick<NoticeFields, "eyebrow" | "title" | "body"> },
  actor: string
): Promise<void> {
  const previous = (await getControl()).admin.mode;
  await writeKey("admin.mode", input.mode, actor);
  await writeKey("admin.message", clean(input.notice.body), actor);
  await writeKey("admin.eyebrow", clean(input.notice.eyebrow, 120), actor);
  await writeKey("admin.title", clean(input.notice.title, 160), actor);
  await stamp("admin", actor);
  await logAudit(actor, "control.admin", `${previous} -> ${input.mode}`);
  // A frozen desk ends every non-super session on the spot: a signed-in admin
  // must land on the lock screen, not keep working through the freeze.
  if (input.mode === "frozen" && previous !== "frozen") await revokeNonSuperSessions();
}

export async function saveFeatures(
  next: Partial<Record<FeatureKey, boolean>>,
  actor: string
): Promise<void> {
  const state = await getControl();
  const changed: string[] = [];
  for (const key of FEATURE_KEYS) {
    const wanted = next[key];
    if (typeof wanted !== "boolean" || wanted === state.features[key]) continue;
    await writeKey(`feature.${key}`, wanted ? "on" : "off", actor);
    changed.push(`${key}=${wanted ? "on" : "off"}`);
  }
  if (changed.length === 0) return;
  await writeKey("features.updated", new Date().toISOString(), actor);
  await logAudit(actor, "control.features", changed.join(" "));
}
