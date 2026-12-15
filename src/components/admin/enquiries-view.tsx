import Link from "next/link";
import { Card, EmptyState, PageHead, StatusPill, formatStamp } from "@/components/admin/ui";
import {
  ENQUIRY_STATUSES,
  listEnquiries,
  statusCounts,
  STATUS_LABEL,
  unnotifiedCount,
  type Enquiry,
  type EnquiryStatus,
} from "@/lib/enquiries";
import { mailConfigured } from "@/lib/enquiry-notify";
import { bulkStatusAction, searchEnquiriesAction } from "@/app/admin/actions";
import { SelectAll } from "@/components/admin/select-all";

function followUpState(enquiry: Enquiry): { text: string; late: boolean } {
  if (!enquiry.followUpAt) return { text: "—", late: false };
  const due = new Date(`${enquiry.followUpAt}T23:59:59`);
  return { text: enquiry.followUpAt, late: due.getTime() < Date.now() };
}

function mailState(enquiry: Enquiry): { text: string; tone: string } {
  if (enquiry.notifiedAt) return { text: "Sent", tone: "text-[#2f6b4f]" };
  if (enquiry.notifyError) return { text: "Failed", tone: "text-accent" };
  return { text: "Pending", tone: "text-[#7a5a12]" };
}

export async function EnquiriesView({ status, query }: { status?: EnquiryStatus; query?: string }) {
  const [rows, counts, unsent, configured] = await Promise.all([
    listEnquiries({ status, q: query }),
    statusCounts(),
    unnotifiedCount(),
    mailConfigured(),
  ]);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  const filtering = Boolean(status || query);

  return (
    <>
      <PageHead
        eyebrow={`Enquiries · ${total} total`}
        title="Enquiries"
        lead="Every lead from the contact form, in the order it arrived. Open one to move it through triage, quote and close, log a follow-up, or send its notification email."
        actions={
          <a href="/api/admin/enquiries/export" className="a-btn a-btn-ghost">
            Export CSV
          </a>
        }
      />

      <div className="px-5 py-7 sm:px-8 lg:px-10">
        {unsent ? (
          <p
            className={`mb-4 border px-4 py-3 text-[12px] leading-relaxed ${
              configured
                ? "border-[rgba(180,138,58,0.4)] bg-[rgba(180,138,58,0.08)] text-[#7a5a18]"
                : "border-[rgba(176,47,22,0.3)] bg-[rgba(176,47,22,0.06)] text-[#b02f16]"
            }`}
          >
            {unsent} new {unsent === 1 ? "enquiry has" : "enquiries have"} no notification on record.{" "}
            {configured ? (
              "Open one and press “Send notification email”."
            ) : (
              <>
                No mail login is set, so none could be sent — add Resend or a Gmail app password on the{" "}
                <Link href="/admin/mail" className="underline underline-offset-2">
                  Mail screen
                </Link>
                .
              </>
            )}
          </p>
        ) : null}

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Link
            href="/admin/enquiries"
            className={`a-btn ${status ? "a-btn-ghost" : "a-btn-primary"} !px-3 !py-2 !text-[10px]`}
          >
            All {total}
          </Link>
          {ENQUIRY_STATUSES.map((item) => (
            <Link
              key={item}
              href={`/admin/enquiries/status/${item}`}
              className={`a-btn ${status === item ? "a-btn-primary" : "a-btn-ghost"} !px-3 !py-2 !text-[10px]`}
            >
              {STATUS_LABEL[item]} {counts[item]}
            </Link>
          ))}
        </div>

        <form action={searchEnquiriesAction} className="mb-4 flex flex-wrap gap-2">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <input
            name="q"
            defaultValue={query ?? ""}
            placeholder="Search name, company, email, reference"
            className="a-input !w-[260px] !py-2 !text-[12px]"
            aria-label="Search enquiries"
          />
          <button type="submit" className="a-btn a-btn-ghost !px-3">
            Search
          </button>
          {filtering ? (
            <Link href="/admin/enquiries" className="a-btn a-btn-ghost !px-3">
              Clear
            </Link>
          ) : null}
        </form>

        <Card
          title={
            query
              ? `${rows.length} shown for “${query}”`
              : status
                ? `${rows.length} ${STATUS_LABEL[status].toLowerCase()}`
                : `${rows.length} shown`
          }
        >
          {rows.length ? (
            <form action={bulkStatusAction}>
              <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">Bulk</span>
                <select
                  name="status"
                  aria-label="Status to set on the selected enquiries"
                  className="a-input !h-8 !w-[150px] !py-1 !text-[12px]"
                >
                  {ENQUIRY_STATUSES.map((item) => (
                    <option key={item} value={item}>
                      {STATUS_LABEL[item]}
                    </option>
                  ))}
                </select>
                <button type="submit" className="a-btn a-btn-ghost !px-3 !py-1.5 text-[12px]">
                  Set status on selected
                </button>
                <span className="text-[11px] text-faint">Tick rows below; nothing changes until you press it.</span>
              </div>
              <div className="a-scroll">
                <table className="a-table">
                  <thead>
                    <tr>
                      <th className="w-8">
                        <SelectAll />
                      </th>
                      <th>Reference</th>
                      <th>Contact</th>
                      <th>Scope</th>
                      <th>Received</th>
                      <th>Email</th>
                      <th>Follow up</th>
                      <th>Status</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((item) => {
                      const mail = mailState(item);
                      const follow = followUpState(item);
                      return (
                        <tr key={item.id}>
                          <td>
                            <input
                              type="checkbox"
                              name="ids"
                              value={item.id}
                              aria-label={`Select ${item.reference}`}
                              className="h-3.5 w-3.5 accent-[#8a4a17]"
                            />
                          </td>
                          <td className="whitespace-nowrap">
                            <Link href={`/admin/enquiries/${item.id}`}>{item.reference}</Link>
                            {item.priority === "high" ? (
                              <span className="ml-2 text-[10px] uppercase tracking-[0.1em] text-accent">High</span>
                            ) : null}
                          </td>
                          <td className="min-w-[180px]">
                            <span className="block font-medium text-ink">{item.name}</span>
                            <span className="text-[12px] text-faint">{item.company || item.email}</span>
                          </td>
                          <td className="min-w-[160px] text-muted">
                            {item.scope}
                            <span className="block text-[11px] text-faint">
                              {[item.tonnage, item.location].filter(Boolean).join(" · ") || "No tonnage given"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap text-faint">{formatStamp(item.createdAt)}</td>
                          <td className={`whitespace-nowrap text-[12px] ${mail.tone}`} title={item.notifyError || ""}>
                            {mail.text}
                          </td>
                          <td className={`whitespace-nowrap text-[12px] ${follow.late ? "text-accent" : "text-faint"}`}>
                            {follow.late ? `${follow.text} · late` : follow.text}
                          </td>
                          <td>
                            <StatusPill status={item.status} />
                          </td>
                          <td className="font-mono text-[12px] text-faint">{item.noteCount}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </form>
          ) : (
            <EmptyState
              title={filtering ? "No matching enquiries" : "No enquiries yet"}
              body={
                filtering
                  ? "Try a different status filter or clear the search."
                  : "Leads submitted on the contact form appear here with a reference number."
              }
              action={filtering ? { href: "/admin/enquiries", label: "Clear filters" } : undefined}
            />
          )}
        </Card>

        <p className="mt-3 text-[11px] leading-relaxed text-faint">
          “Pending” means the enquiry arrived but no notification email is on record for it.{" "}
          {configured ? (
            "Press Send notification email on the enquiry."
          ) : (
            <>
              Add a mail key on the{" "}
              <Link href="/admin/mail" className="underline underline-offset-2">
                Mail screen
              </Link>{" "}
              and set the address in Settings › Contact.
            </>
          )}
        </p>
      </div>
    </>
  );
}
