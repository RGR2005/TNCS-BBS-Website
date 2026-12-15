import Link from "next/link";
import {
  requireSuperAdmin,
  listUsers,
  listSessions,
  currentSessionToken,
} from "@/lib/auth";
import {
  getControl,
  effectiveSiteMode,
  ADMIN_MODES,
  FEATURE_KEYS,
} from "@/lib/control";
import type { AdminMode, FeatureKey } from "@/lib/control-shared";
import {
  setSiteMode,
  setAdminMode,
  setFeatures,
  createAccount,
  resetPassword,
  removeAccount,
  setUserRole,
  signOutUser,
  endSession,
  signOutEveryoneElse,
} from "@/app/admin/control-actions";
import { readFlash } from "@/lib/flash";
import { getBrand } from "@/lib/brand";
import { siteProfile } from "@/lib/settings";
import { PageHead, Card } from "@/components/admin/ui";
import { NoticeEditor } from "@/components/admin/notice-editor";

export const metadata = { title: "Control" };

const ADMIN_COPY: Record<AdminMode, { label: string; hint: string }> = {
  open: {
    label: "Open",
    hint: "Every admin account can sign in and work on the desk.",
  },
  locked: {
    label: "Locked",
    hint: "Only super admins get in. Other admins are pushed to a neutral notice; new sign-ins are refused.",
  },
  frozen: {
    label: "Frozen",
    hint: "Every non-super session is destroyed immediately and the desk is closed. Super admins keep access.",
  },
};

const FEATURE_COPY: Record<FeatureKey, { label: string; hint: string }> = {
  enquiries: {
    label: "Enquiry desk",
    hint: "The quote form accepts submissions and mail goes out. Off: the form answers \"closed\" and nobody is charged a mail.",
  },
  samples: {
    label: "Sample room",
    hint: "/samples opens the reading room. Off: the page replaces the library with a short notice and a contact button.",
  },
  assistant: {
    label: "BBS Assist",
    hint: "The site assistant bubble shows on every page. Off: it is removed from the public chrome everywhere.",
  },
  index: {
    label: "Search engine visibility",
    hint: "On: robots.txt and page metadata invite crawlers. Off: the whole tree is disallowed and every page is noindex.",
  },
};

function flashText(flash: Awaited<ReturnType<typeof readFlash>>): { kind: "ok" | "error"; text: string } | null {
  if (!flash) return null;
  return { kind: flash.kind === "error" ? "error" : "ok", text: flash.text };
}

function ModePicker({
  name,
  modes,
  copy,
  current,
}: {
  name: string;
  modes: readonly string[];
  copy: Record<string, { label: string; hint: string }>;
  current: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {modes.map((mode) => (
        <label
          key={mode}
          className="flex cursor-pointer items-start gap-3 border border-line bg-white/60 px-3.5 py-3 transition-colors hover:border-ink/30 has-checked:border-accent has-checked:bg-accent/[0.04]"
        >
          <input
            type="radio"
            name={name}
            value={mode}
            defaultChecked={current === mode}
            className="mt-1 h-4 w-4 shrink-0 accent-[#8a4a17]"
          />
          <span>
            <span className="block text-[13px] font-semibold text-ink">{copy[mode].label}</span>
            <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">{copy[mode].hint}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

function Stamp({ at, by }: { at: string; by: string }) {
  if (!at) return <p className="text-[11px] text-faint">Never changed.</p>;
  return (
    <p className="text-[11px] text-faint">
      Last changed {new Date(at).toLocaleString()} by <span className="text-muted">{by}</span>
    </p>
  );
}

/** ISO instant to the wall-clock string `datetime-local` expects. */
function localInput(iso: string): string {
  const at = iso ? new Date(iso) : null;
  if (!at || Number.isNaN(at.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}T${pad(at.getHours())}:${pad(at.getMinutes())}`;
}

function deviceLabel(agent: string): string {
  if (!agent) return "Unknown device";
  const os = /iPhone|iPad|iPod/.test(agent)
    ? "iOS"
    : /Android/.test(agent)
      ? "Android"
      : /Macintosh|Mac OS X/.test(agent)
        ? "macOS"
        : /Windows/.test(agent)
          ? "Windows"
          : /Linux/.test(agent)
            ? "Linux"
            : "Device";
  const browser = /Edg\//.test(agent)
    ? "Edge"
    : /OPR\//.test(agent)
      ? "Opera"
      : /Chrome\//.test(agent)
        ? "Chrome"
        : /Firefox\//.test(agent)
          ? "Firefox"
          : /Safari\//.test(agent)
            ? "Safari"
            : "Browser";
  return `${browser} · ${os}`;
}

const SECTIONS = [
  { id: "website", label: "Website" },
  { id: "desk", label: "Admin desk" },
  { id: "features", label: "Features" },
  { id: "accounts", label: "Accounts" },
  { id: "sessions", label: "Sessions" },
];

function Tile({ label, value, note, tone = "ink" }: { label: string; value: string; note?: string; tone?: "ink" | "accent" | "danger" }) {
  const color = tone === "danger" ? "text-[#8c2f22]" : tone === "accent" ? "text-accent" : "text-ink";
  return (
    <div className="border border-line bg-white/60 px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">{label}</p>
      <p className={`mt-1 text-[15px] font-semibold leading-tight ${color}`}>{value}</p>
      {note ? <p className="mt-1 text-[11px] leading-snug text-faint">{note}</p> : null}
    </div>
  );
}

export default async function ControlPage() {
  await requireSuperAdmin();
  const token = await currentSessionToken();
  const [control, { images: brand }, profile, users, sessions] = await Promise.all([
    getControl(),
    getBrand(),
    siteProfile(),
    listUsers(),
    listSessions(token),
  ]);
  const flash = flashText(await readFlash());
  const live = effectiveSiteMode(control);
  const restored = live === "live" && control.site.mode !== "live";
  const superAdmins = users.filter((row) => row.role === "super_admin").length;
  const enquiriesOn = control.features.enquiries;

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead
        eyebrow="Super admin"
        title="Control"
        lead="One screen over the whole site: take it down, close the desk, switch public features off and manage who gets in. Every change applies on the next page load and is written to the audit log."
        actions={
          <Link href="/admin/control/audit" className="a-btn a-btn-ghost">
            Audit log
          </Link>
        }
      />

      <div className="px-5 py-7 sm:px-8 lg:px-10">
        {flash ? (
          <p
            role="status"
            className={`mb-6 border px-3 py-2 text-[13px] ${
              flash.kind === "error"
                ? "border-[rgba(140,47,34,0.4)] bg-[rgba(140,47,34,0.08)] text-[#7c2b20]"
                : "border-line bg-ink/[0.03] text-ink"
            }`}
          >
            {flash.text}
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile
            label="Website"
            value={live === "live" ? "Live" : live === "maintenance" ? "Maintenance" : "Frozen"}
            note={restored ? "Hold auto-restored; visitors see the live site" : control.site.until && live !== "live" ? `Until ${new Date(control.site.until).toLocaleString()}` : undefined}
            tone={live === "live" ? "ink" : live === "maintenance" ? "accent" : "danger"}
          />
          <Tile
            label="Admin desk"
            value={control.admin.mode === "open" ? "Open" : control.admin.mode === "locked" ? "Locked" : "Frozen"}
            note={control.admin.message.trim() ? "Custom message set" : undefined}
            tone={control.admin.mode === "open" ? "ink" : "danger"}
          />
          <Tile
            label="Enquiries"
            value={enquiriesOn ? "Accepting" : "Closed"}
            note={control.features.samples ? "Sample room open" : "Sample room closed"}
            tone={enquiriesOn ? "ink" : "danger"}
          />
          <Tile
            label="Live sessions"
            value={String(sessions.length)}
            note={`${superAdmins} super admin${superAdmins === 1 ? "" : "s"} · ${users.length} account${users.length === 1 ? "" : "s"}`}
          />
        </div>

        <nav aria-label="Control sections" className="mt-6 flex flex-wrap gap-2 border-b border-line pb-4">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="border border-line bg-white/60 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted transition-colors hover:border-ink/30 hover:text-ink"
            >
              {section.label}
            </a>
          ))}
        </nav>

        <div id="website" className="mt-6 scroll-mt-6">
          <Card
            title="Website"
            aside={<span className="text-[11px] text-faint">Compose the notice, then hold the site or single pages</span>}
          >
            <NoticeEditor
              action={setSiteMode}
              brand={brand}
              profile={profile}
              initial={{
                mode: control.site.mode,
                until: localInput(control.site.until),
                notice: control.site.notice,
                pages: control.site.pages,
                updatedLabel: control.site.updated_at
                  ? `Last changed ${new Date(control.site.updated_at).toLocaleString()} by ${control.site.updated_by}`
                  : "Never changed.",
              }}
            />
          </Card>
        </div>

        <div id="desk" className="mt-6 scroll-mt-6">
          <Card title="Admin desk">
            <form action={setAdminMode} className="flex flex-col gap-4 p-4 sm:p-5">
              <ModePicker name="mode" modes={ADMIN_MODES} copy={ADMIN_COPY} current={control.admin.mode} />
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="a-field-label">Line above the title</span>
                  <input
                    name="eyebrow"
                    maxLength={120}
                    defaultValue={control.admin.notice.eyebrow}
                    placeholder="Desk closed"
                    className="a-input"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="a-field-label">Title</span>
                  <input
                    name="title"
                    maxLength={160}
                    defaultValue={control.admin.notice.title}
                    placeholder="Admin desk closed"
                    className="a-input"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="a-field-label">Message on the admin notice</span>
                <textarea
                  name="body"
                  rows={3}
                  maxLength={600}
                  defaultValue={control.admin.notice.body}
                  placeholder="Optional — what should admins see?"
                  className="a-input resize-y"
                />
                <span className="text-[11px] text-faint">Only admins ever see this screen.</span>
              </label>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <Stamp at={control.admin.updated_at} by={control.admin.updated_by} />
                <button type="submit" className="a-btn a-btn-primary">
                  Apply to desk
                </button>
              </div>
            </form>
          </Card>
        </div>

        <div id="features" className="mt-6 scroll-mt-6">
          <Card title="Public features" aside={<span className="text-[11px] text-faint">Switch off without taking the site down</span>}>
            <form action={setFeatures} className="flex flex-col">
              <ul className="flex flex-col divide-y divide-line">
                {FEATURE_KEYS.map((key) => {
                  const on = control.features[key];
                  return (
                    <li key={key} className="flex items-start justify-between gap-4 px-4 py-3.5 sm:px-5">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink">{FEATURE_COPY[key].label}</p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{FEATURE_COPY[key].hint}</p>
                      </div>
                      <label className="flex shrink-0 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          name={`feature.${key}`}
                          defaultChecked={on}
                          className="peer order-3 h-4 w-4 accent-[#8a4a17]"
                        />
                        <span className="order-1 hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-accent peer-checked:inline">
                          On
                        </span>
                        <span className="order-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint peer-checked:hidden">
                          Off
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
                <span className="text-[11px] text-faint">
                  {control.features_updated_at
                    ? `Last changed ${new Date(control.features_updated_at).toLocaleString()} by ${control.features_updated_by}`
                    : "Never changed."}
                </span>
                <button type="submit" className="a-btn a-btn-primary">
                  Save features
                </button>
              </div>
            </form>
          </Card>
        </div>

        <div id="accounts" className="mt-6 scroll-mt-6">
          <Card title="Accounts" aside={<span className="text-[11px] text-faint">{users.length} total</span>}>
            <ul className="flex flex-col divide-y divide-line">
              {users.map((account) => (
                <li key={account.id} className="px-4 py-3.5 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-ink">
                        {account.name}
                        <span
                          className={`border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] ${
                            account.role === "super_admin"
                              ? "border-accent/40 bg-accent/[0.07] text-accent"
                              : "border-line bg-ink/[0.03] text-muted"
                          }`}
                        >
                          {account.role === "super_admin" ? "Super admin" : "Admin"}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-faint">
                        {account.email} · {account.sessions} active {account.sessions === 1 ? "session" : "sessions"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <form action={setUserRole}>
                        <input type="hidden" name="id" value={account.id} />
                        <input
                          type="hidden"
                          name="role"
                          value={account.role === "super_admin" ? "owner" : "super_admin"}
                        />
                        <button type="submit" className="a-btn a-btn-ghost !px-2.5 !py-1.5 text-[12px]">
                          {account.role === "super_admin" ? "Make admin" : "Make super admin"}
                        </button>
                      </form>
                      <form action={signOutUser}>
                        <input type="hidden" name="id" value={account.id} />
                        <button type="submit" className="a-btn a-btn-ghost !px-2.5 !py-1.5 text-[12px]">
                          Sign out
                        </button>
                      </form>
                    </div>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.12em] text-muted hover:text-ink">
                      Password & removal
                    </summary>
                    <div className="mt-2 flex flex-wrap items-start gap-3">
                      <form action={resetPassword} className="flex items-center gap-2">
                        <input type="hidden" name="id" value={account.id} />
                        <input
                          type="password"
                          name="password"
                          minLength={8}
                          required
                          placeholder="New password (8+)"
                          className="a-input !h-8 !w-[190px] text-[12px]"
                        />
                        <button type="submit" className="a-btn a-btn-ghost !px-2.5 !py-1.5 text-[12px]">
                          Set password
                        </button>
                      </form>
                      <form action={removeAccount}>
                        <input type="hidden" name="id" value={account.id} />
                        <button type="submit" className="a-btn a-btn-danger !px-2.5 !py-1.5 text-[12px]">
                          Delete account
                        </button>
                      </form>
                    </div>
                  </details>
                </li>
              ))}
            </ul>

            <form action={createAccount} className="flex flex-col gap-3 border-t border-line px-4 py-4 sm:px-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2">Add an admin</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1.5">
                  <span className="a-field-label">Name</span>
                  <input name="name" required minLength={2} className="a-input" placeholder="Site engineer" />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="a-field-label">Email</span>
                  <input name="email" type="email" required className="a-input" placeholder="name@company.com" />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="a-field-label">Password</span>
                  <input name="password" type="password" required minLength={8} className="a-input" placeholder="8 characters or more" />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-faint">New accounts are regular admins; promote them above when needed.</span>
                <button type="submit" className="a-btn a-btn-primary">
                  Create account
                </button>
              </div>
            </form>

            <form action={signOutEveryoneElse} className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
              <p className="text-[12px] text-muted">Sign every other admin out of every device. Your own session stays open.</p>
              <button type="submit" className="a-btn a-btn-ghost">
                Sign out everyone else
              </button>
            </form>
          </Card>
        </div>

        <div id="sessions" className="mt-6 scroll-mt-6">
          <Card title="Live sessions" aside={<span className="text-[11px] text-faint">{sessions.length} open</span>}>
            {sessions.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-muted">No live sessions.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {sessions.map((session) => (
                  <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-ink">
                        {deviceLabel(session.user_agent)}
                        {session.current ? (
                          <span className="border border-accent/40 bg-accent/[0.07] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-accent">
                            This browser
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-faint">
                        {session.email} · started {new Date(session.created_at).toLocaleString()} · expires {new Date(session.expires_at).toLocaleString()}
                      </p>
                    </div>
                    {session.current ? (
                      <span className="text-[11px] text-faint">Current session</span>
                    ) : (
                      <form action={endSession}>
                        <input type="hidden" name="id" value={session.id} />
                        <button type="submit" className="a-btn a-btn-ghost !px-2.5 !py-1.5 text-[12px]">
                          End session
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <p className="mt-6 text-[12px] leading-relaxed text-faint">
          Every change here is written to the audit log with your email.{" "}
          <Link href="/admin/control/audit" className="underline underline-offset-4">
            Open the audit log
          </Link>{" "}
          or{" "}
          <Link href="/admin" className="underline underline-offset-4">
            back to the overview
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
