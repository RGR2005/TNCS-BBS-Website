import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { PageHead, Card } from "@/components/admin/ui";

export const metadata = { title: "Audit log" };

type AuditRow = { id: number; actor: string; action: string; detail: string; created_at: string };

const GROUP_LABEL: Record<string, string> = {
  control: "Control",
  user: "Accounts",
};

function group(action: string): string {
  const prefix = action.split(".")[0];
  return GROUP_LABEL[prefix] ?? prefix.charAt(0).toUpperCase() + prefix.slice(1);
}

export default async function AuditPage() {
  await requireSuperAdmin();
  const rows = (await getDb()
    .prepare("SELECT id, actor, action, detail, created_at FROM audit_log ORDER BY id DESC LIMIT 200")
    .all()) as AuditRow[];

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHead
        eyebrow="Super admin"
        title="Audit log"
        lead="The last 200 recorded actions across the desk, newest first: site and desk holds, feature switches, sessions, account changes and password resets. Older entries stay in the database."
        actions={
          <Link href="/admin/control" className="a-btn a-btn-ghost">
            Back to Control
          </Link>
        }
      />

      <div className="px-5 py-7 sm:px-8 lg:px-10">
        <Card title={`${rows.length} ${rows.length === 1 ? "entry" : "entries"}`}>
          {rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-muted">Nothing recorded yet.</p>
          ) : (
            <div className="a-scroll overflow-x-auto">
              <table className="a-table w-full text-left">
                <thead>
                  <tr>
                    <th scope="col" className="whitespace-nowrap">When</th>
                    <th scope="col" className="whitespace-nowrap">Area</th>
                    <th scope="col" className="whitespace-nowrap">Action</th>
                    <th scope="col" className="whitespace-nowrap">Actor</th>
                    <th scope="col">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap text-[12px] text-muted">
                        {new Date(row.created_at).toLocaleString()}
                      </td>
                      <td className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-2">
                        {group(row.action)}
                      </td>
                      <td className="whitespace-nowrap font-mono text-[12px] text-ink">{row.action}</td>
                      <td className="whitespace-nowrap text-[12px] text-muted">{row.actor}</td>
                      <td className="text-[12px] text-muted">{row.detail || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
