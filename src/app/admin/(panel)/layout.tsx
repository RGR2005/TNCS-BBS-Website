import Link from "next/link";
import { requireUser, isSuperAdmin } from "@/lib/auth";
import { statusCounts } from "@/lib/enquiries";
import { pendingChanges, CONTENT_PAGES } from "@/lib/content";
import { getControl } from "@/lib/control";
import { AdminNav } from "@/components/admin/nav";
import { ADMIN_NAV } from "@/lib/admin-nav";
import { AdminLock } from "@/components/admin/admin-lock";
import { CommandPalette, PaletteHint } from "@/components/admin/command-palette";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const control = await getControl();

  // A locked or frozen desk keeps super administrators inside so they can lift
  // the hold; every other admin lands on the notice screen.
  if (control.admin.mode !== "open" && !isSuperAdmin(user)) {
    return (
      <AdminLock
        mode={control.admin.mode}
        eyebrow={control.admin.notice.eyebrow}
        title={control.admin.notice.title}
        message={control.admin.notice.body}
      />
    );
  }

  const [counts, changes] = await Promise.all([statusCounts(), pendingChanges()]);
  const superUser = isSuperAdmin(user);
  const paletteItems = [
    ...ADMIN_NAV.filter((item) => !item.superOnly || superUser).map((item) => ({
      group: "Screen",
      label: item.label,
      hint: item.href,
      href: item.href,
    })),
    ...CONTENT_PAGES.map((entry) => ({
      group: "Page",
      label: entry.label,
      hint: entry.path,
      href: `/admin/editor/${entry.id}`,
    })),
    { group: "Site", label: "Open the public site", hint: "/", href: "/" },
  ];

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1500px] flex-col lg:flex-row">
      <aside className="shrink-0 border-b border-line bg-surface-2 px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[264px] lg:flex-col lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
        <div className="flex items-start justify-between gap-3 lg:block">
          <Link href="/admin" className="block">
            <span className="a-label">BBS Rebar</span>
            <span className="a-title mt-1 block text-[26px] leading-none text-ink">Admin desk</span>
          </Link>
          <span className="a-tag lg:mt-3 lg:inline-flex">
            {changes > 0 ? `${changes} draft${changes === 1 ? "" : "s"}` : "Live"}
          </span>
        </div>

        <div className="a-rule my-4 hidden lg:block" />
        <div className="mt-3 lg:mt-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
          <AdminNav newEnquiries={counts.new} isSuper={isSuperAdmin(user)} />
        </div>
        <div className="mt-3 hidden lg:mb-3 lg:block">
          <PaletteHint />
        </div>

        <div className="mt-5 hidden lg:block">
          <div className="a-rule mb-4" />
          <p className="truncate text-[13px] font-medium text-ink">{user.name}</p>
          <p className="truncate text-[11px] text-faint">{user.email}</p>
          {isSuperAdmin(user) && <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-accent">Super admin</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/" className="a-btn a-btn-ghost !px-3 !py-1.5 !text-[10px]">
              View site
            </Link>
            <form method="post" action="/api/admin/session">
              <input type="hidden" name="intent" value="logout" />
              <button type="submit" className="a-btn a-btn-ghost !px-3 !py-1.5 !text-[10px]">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 bg-[#f6f2e9]/70">
        {children}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-4 text-[11px] text-faint sm:px-8 lg:hidden">
          <span className="truncate">{user.email}</span>
          <div className="flex gap-2">
            <Link href="/" className="a-btn a-btn-ghost !px-3 !py-1.5 !text-[10px]">
              View site
            </Link>
            <form method="post" action="/api/admin/session">
              <input type="hidden" name="intent" value="logout" />
              <button type="submit" className="a-btn a-btn-ghost !px-3 !py-1.5 !text-[10px]">
                Sign out
              </button>
            </form>
          </div>
        </footer>
      </div>

      <CommandPalette items={paletteItems} />
    </div>
  );
}
