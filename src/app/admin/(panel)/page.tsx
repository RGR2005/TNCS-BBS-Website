import Link from "next/link";
import { PageHead, Kpi, Card, StatusPill, formatStamp, EmptyState } from "@/components/admin/ui";
import { lastPublishedAt, pendingChanges } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { listEnquiries, overdueFollowUps, statusCounts } from "@/lib/enquiries";
import { LiveStamp } from "@/components/admin/live-stamp";
import { mediaTotals } from "@/lib/media";

export const metadata = { title: "Overview" };

export default async function OverviewPage() {
  const [counts, latest, due, drafts, files, published, settings] = await Promise.all([
    statusCounts(),
    listEnquiries({ limit: 6 }),
    overdueFollowUps(),
    pendingChanges(),
    mediaTotals(),
    lastPublishedAt(),
    getSettings(),
  ]);
  const open = counts.new + counts.triage + counts.quoted;

  return (
    <>
      <PageHead
        eyebrow="Overview · today"
        title="The desk"
        lead="What needs a decision now: new enquiries, content waiting to publish, and drawing packages on file."
        actions={
          <>
            <Link href="/admin/content" className="a-btn a-btn-primary">
              Edit homepage
            </Link>
            <Link href="/admin/files" className="a-btn a-btn-ghost">
              Upload files
            </Link>
          </>
        }
      />

      <div className="px-5 py-7 sm:px-8 lg:px-10">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            label="New enquiries"
            value={String(counts.new)}
            note={`${open} open · ${counts.won} won · ${counts.lost} lost`}
            href="/admin/enquiries/status/new"
          />
          <Kpi
            label="Content drafts"
            value={String(drafts)}
            note={drafts ? "Waiting for publish" : "Site copy is live"}
            href="/admin/content"
          />
          <Kpi
            label="Files on file"
            value={String(files.files)}
            note={`${files.folders} folders · ${files.bytes > 0 ? `${Math.round(files.bytes / 1024)} KB stored` : "empty"}`}
            href="/admin/files"
          />
          <Kpi
            label="Last publish"
            value={published ? formatStamp(published).split(",")[0] : "—"}
            note={published ? <LiveStamp iso={published} label={formatStamp(published)} /> : "No content published yet"}
            href="/admin/content"
          />
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          <Card
            title="Latest enquiries"
            aside={
              <Link href="/admin/enquiries" className="text-[11px] uppercase tracking-[0.14em] text-accent">
                All enquiries →
              </Link>
            }
          >
            {latest.length ? (
              <div className="a-scroll">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Contact</th>
                      <th>Scope</th>
                      <th>Received</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latest.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <Link href={`/admin/enquiries/${item.id}`}>{item.reference}</Link>
                        </td>
                        <td>
                          <span className="block font-medium text-ink">{item.name}</span>
                          <span className="text-[12px] text-faint">{item.company || item.email}</span>
                        </td>
                        <td className="text-muted">{item.scope}</td>
                        <td className="whitespace-nowrap text-faint">{formatStamp(item.createdAt)}</td>
                        <td>
                          <StatusPill status={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No enquiries yet"
                body="Leads from the contact form land here with a reference, then move through triage, quote and close."
                action={{ href: "/admin/content", label: "Check the site copy" }}
              />
            )}
          </Card>

          <div className="flex flex-col gap-5">
            <Card title="Needs attention">
              <ul className="divide-y divide-[rgba(20,19,18,0.09)]">
                <li className="flex items-start justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="text-[13px] font-medium text-ink">New enquiries</p>
                    <p className="text-[12px] text-muted">Not triaged yet</p>
                  </div>
                  <span className="a-tag">{counts.new}</span>
                </li>
                <li className="flex items-start justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="text-[13px] font-medium text-ink">Follow-ups due</p>
                    <p className="text-[12px] text-muted">
                      {due.length ? due.map((d) => d.reference).join(", ") : "Nothing overdue"}
                    </p>
                  </div>
                  <span className="a-tag">{due.length}</span>
                </li>
                <li className="flex items-start justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="text-[13px] font-medium text-ink">Content in draft</p>
                    <p className="text-[12px] text-muted">Not visible to visitors</p>
                  </div>
                  <span className="a-tag">{drafts}</span>
                </li>
              </ul>
            </Card>

            <Card title="Site details">
              <dl className="grid gap-3 px-5 py-4 text-[13px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-faint">Phone</dt>
                  <dd className="text-right text-ink">{settings.phone}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-faint">Email</dt>
                  <dd className="truncate text-right text-ink">{settings.email}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-faint">Enquiries</dt>
                  <dd className="text-right text-ink">{counts.new + counts.triage + counts.quoted + counts.won + counts.lost} total</dd>
                </div>
              </dl>
              <div className="border-t border-line px-5 py-3">
                <Link href="/admin/settings" className="text-[11px] uppercase tracking-[0.14em] text-accent">
                  Edit site details →
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
