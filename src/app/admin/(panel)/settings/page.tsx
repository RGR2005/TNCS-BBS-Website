import { SettingsView } from "@/components/admin/settings-view";
import { requireUser } from "@/lib/auth";
import { Card } from "@/components/admin/ui";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireUser();
  return (
    <>
      <SettingsView />
      <div className="mx-auto max-w-[1180px] px-5 pb-12 sm:px-8 lg:px-10">
        <Card title="Backup & export">
          <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
            <div className="border border-line bg-white/60 p-4">
              <p className="text-[13px] font-semibold text-ink">Database backup</p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                A consistent copy of everything — enquiries, notes, copy, settings, accounts and the
                saved mail credentials. Restore it by replacing <span className="font-mono text-[11px]">data/quotes.db</span>{" "}
                while the site is stopped.
              </p>
              <a href="/api/admin/backup" className="a-btn a-btn-ghost mt-3 inline-flex" download>
                Download .db backup
              </a>
            </div>
            <div className="border border-line bg-white/60 p-4">
              <p className="text-[13px] font-semibold text-ink">Content export</p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                The editable parts as readable JSON: copy lines, section layout, built sections,
                sample catalogue, media rows and settings. No passwords and no mail credentials, so
                it is safe to keep or move between machines.
              </p>
              <a href="/api/admin/export" className="a-btn a-btn-ghost mt-3 inline-flex" download>
                Download .json export
              </a>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
