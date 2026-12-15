import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead, Card, StatusPill, formatStamp } from "@/components/admin/ui";
import {
  ENQUIRY_STATUSES,
  getEnquiry,
  listEnquiryEvents,
  listNotes,
  STATUS_LABEL,
  type EnquiryStatus,
} from "@/lib/enquiries";
import { mailConfigured, notificationRecipient } from "@/lib/enquiry-notify";
import { readFlash } from "@/lib/flash";
import { addNoteAction, notifyEnquiryAction, updateEnquiryAction } from "@/app/admin/actions";

export const metadata = { title: "Enquiry" };

const EVENT_LABEL: Record<string, string> = {
  "enquiry.create": "Received",
  "enquiry.status": "Status moved",
  "enquiry.meta": "Details changed",
  "enquiry.note": "Note",
  "enquiry.notify": "Notification email",
};

function waNumber(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const enquiry = await getEnquiry(Number(id));
  if (!enquiry) notFound();

  const [notes, events, configured, recipient] = await Promise.all([
    listNotes(enquiry.id),
    listEnquiryEvents(enquiry.id),
    mailConfigured(),
    notificationRecipient(),
  ]);
  const flash = await readFlash();
  const subject = encodeURIComponent(`Re: ${enquiry.reference} — ${enquiry.scope}`);
  const replyBody = encodeURIComponent(
    `Hi ${enquiry.name.split(" ")[0]},\n\nThank you for the enquiry (${enquiry.reference}).\n\n`
  );
  const wa = waNumber(enquiry.phone);
  const notifyState = enquiry.notifiedAt
    ? `Sent ${formatStamp(enquiry.notifiedAt)}`
    : enquiry.notifyError
      ? `Not sent — ${enquiry.notifyError}`
      : "Not sent yet";

  return (
    <>
      <PageHead
        eyebrow={`Enquiry · ${enquiry.reference}`}
        title={enquiry.name}
        lead={`${enquiry.scope}${enquiry.tonnage ? ` · ${enquiry.tonnage}` : ""} · received ${formatStamp(enquiry.createdAt)}`}
        actions={
          <>
            <Link href="/admin/enquiries" className="a-btn a-btn-ghost">
              All enquiries
            </Link>
            <StatusPill status={enquiry.status} />
          </>
        }
      />

      <div className="px-5 py-7 sm:px-8 lg:px-10">
        {flash ? (
          <p
            role="status"
            className={`mb-5 border px-4 py-3 text-[13px] ${
              flash.kind === "error"
                ? "border-[rgba(176,47,22,0.35)] bg-[rgba(176,47,22,0.07)] text-[#b02f16]"
                : "border-[rgba(47,107,79,0.35)] bg-[rgba(47,107,79,0.08)] text-[#2f6b4f]"
            }`}
          >
            {flash.text}
          </p>
        ) : null}

        <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
          <div className="flex flex-col gap-5">
            <Card title="The message">
              <div className="px-5 py-4">
                <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-ink-2">
                  {enquiry.message || "No message left — the enquiry came from the quick form."}
                </p>
                <dl className="mt-5 grid gap-2 border-t border-line pt-4 text-[13px] sm:grid-cols-2">
                  <div className="flex justify-between gap-4">
                    <dt className="text-faint">Company</dt>
                    <dd className="text-right text-ink">{enquiry.company || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-faint">Email</dt>
                    <dd className="truncate text-right text-ink">{enquiry.email}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-faint">Phone</dt>
                    <dd className="text-right text-ink">{enquiry.phone || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-faint">Tonnage</dt>
                    <dd className="text-right text-ink">{enquiry.tonnage || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-faint">Project location</dt>
                    <dd className="text-right text-ink">{enquiry.location || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-faint">Needed by</dt>
                    <dd className="text-right text-ink">{enquiry.neededBy || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-faint">Came from</dt>
                    <dd className="text-right text-ink">{enquiry.source || "website"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-faint">Reference</dt>
                    <dd className="tnum text-right text-ink">{enquiry.reference}</dd>
                  </div>
                </dl>
              </div>
            </Card>

            <Card title={`Timeline · ${notes.length} note${notes.length === 1 ? "" : "s"}`}>
              <ol className="flex flex-col gap-0 px-5 py-4">
                <li className="relative border-l border-line pb-4 pl-5">
                  <span className="absolute -left-[3px] top-1.5 h-1.5 w-1.5 rounded-full bg-accent" />
                  <p className="text-[12px] uppercase tracking-[0.12em] text-faint">
                    {formatStamp(enquiry.createdAt)}
                  </p>
                  <p className="mt-1 text-[13px] text-ink">Enquiry received from the website form.</p>
                </li>
                {notes.map((note) => (
                  <li key={note.id} className="relative border-l border-line pb-4 pl-5">
                    <span className="absolute -left-[3px] top-1.5 h-1.5 w-1.5 rounded-full bg-ink-2" />
                    <p className="text-[12px] uppercase tracking-[0.12em] text-faint">
                      {formatStamp(note.createdAt)} · {note.author}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-[13px] text-ink-2">{note.body}</p>
                  </li>
                ))}
              </ol>
              <form action={addNoteAction} className="border-t border-line px-5 py-4">
                <input type="hidden" name="id" value={enquiry.id} />
                <label className="flex flex-col gap-1.5">
                  <span className="a-field-label">Add a follow-up note</span>
                  <textarea
                    name="body"
                    className="a-textarea"
                    rows={3}
                    maxLength={2000}
                    placeholder="Called the QS, drawings promised by Friday…"
                    required
                  />
                </label>
                <button type="submit" className="a-btn a-btn-primary mt-3">
                  Add to timeline
                </button>
              </form>
            </Card>

            {events.length ? (
              <Card title="Activity">
                <ul className="divide-y divide-line px-5">
                  {events.map((event) => {
                    const prefix = `${enquiry.id} `;
                    const raw = event.detail.startsWith(prefix)
                      ? event.detail.slice(prefix.length)
                      : event.detail.replace(`${enquiry.id} →`, "→");
                    const detail = raw.startsWith("failed:") ? `Not sent — ${raw.slice(8).trim()}` : raw;
                    return (
                      <li key={event.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5 text-[12px]">
                        <span className="w-[110px] shrink-0 uppercase tracking-[0.1em] text-faint">
                          {EVENT_LABEL[event.action] ?? event.action.replace("enquiry.", "")}
                        </span>
                        <span className="min-w-0 flex-1 break-words text-ink-2">{detail}</span>
                        <span className="text-faint">{formatStamp(event.createdAt)}</span>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            ) : null}
          </div>

          <div className="flex flex-col gap-5">
            <Card title="Move the enquiry">
              <form action={updateEnquiryAction} className="flex flex-col gap-3 px-5 py-4">
                <input type="hidden" name="id" value={enquiry.id} />
                <div className="grid grid-cols-2 gap-2">
                  {ENQUIRY_STATUSES.map((item) => (
                    <button
                      key={item}
                      type="submit"
                      name="status"
                      value={item}
                      className={`a-btn !justify-start !px-3 !py-2 !text-[10px] ${
                        enquiry.status === item ? "a-btn-primary" : "a-btn-ghost"
                      }`}
                    >
                      {STATUS_LABEL[item as EnquiryStatus]}
                    </button>
                  ))}
                </div>
                <div className="a-rule my-1" />
                <label className="flex flex-col gap-1.5">
                  <span className="a-field-label">Priority</span>
                  <select name="priority" defaultValue={enquiry.priority} className="a-select !py-2 !text-[13px]">
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="a-field-label">Assigned to</span>
                  <input
                    name="assignee"
                    defaultValue={enquiry.assignee}
                    className="a-input !py-2 !text-[13px]"
                    maxLength={80}
                    placeholder="Detailer or estimator"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="a-field-label">Follow up on</span>
                  <input
                    type="date"
                    name="followUpAt"
                    defaultValue={enquiry.followUpAt}
                    className="a-input !py-2 !text-[13px]"
                  />
                </label>
                <button type="submit" className="a-btn a-btn-primary">
                  Save enquiry
                </button>
                <p className="text-[11px] leading-relaxed text-faint">
                  Either button saves the whole form — status, priority, owner and date together.
                </p>
              </form>
            </Card>

            <Card title="Email notification">
              <div className="flex flex-col gap-3 px-5 py-4 text-[13px]">
                <p className="flex items-start gap-2">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      enquiry.notifiedAt ? "bg-[#2f6b4f]" : enquiry.notifyError ? "bg-accent" : "bg-[#b48a3a]"
                    }`}
                  />
                  <span className={enquiry.notifyError ? "text-accent" : "text-ink-2"}>{notifyState}</span>
                </p>
                <p className="text-[11px] leading-relaxed text-faint">
                  {configured ? (
                    <>
                      Goes to {recipient || "no address set"}. Change it on the{" "}
                      <Link href="/admin/mail" className="underline underline-offset-2">
                        Mail screen
                      </Link>
                      .
                    </>
                  ) : (
                    <>
                      No mail login yet, so nothing is delivered automatically. Set Resend or a Gmail
                      app password on the{" "}
                      <Link href="/admin/mail" className="underline underline-offset-2">
                        Mail screen
                      </Link>{" "}
                      and this button sends it.
                    </>
                  )}
                </p>
                <form action={notifyEnquiryAction}>
                  <input type="hidden" name="id" value={enquiry.id} />
                  <button type="submit" className="a-btn a-btn-ghost !justify-start">
                    {enquiry.notifiedAt ? "Send it again" : "Send notification email"}
                  </button>
                </form>
              </div>
            </Card>

            <Card title="Reply">
              <div className="flex flex-col gap-2 px-5 py-4">
                <a
                  href={`mailto:${enquiry.email}?subject=${subject}&body=${replyBody}`}
                  className="a-btn a-btn-ghost !justify-start"
                >
                  Email {enquiry.email}
                </a>
                {enquiry.phone ? (
                  <>
                    <a href={`tel:${wa}`} className="a-btn a-btn-ghost !justify-start">
                      Call {enquiry.phone}
                    </a>
                    <a
                      href={`https://wa.me/${wa}`}
                      target="_blank"
                      rel="noreferrer"
                      className="a-btn a-btn-ghost !justify-start"
                    >
                      WhatsApp {enquiry.phone}
                    </a>
                  </>
                ) : null}
              </div>
              <p className="border-t border-line px-5 py-3 text-[11px] leading-relaxed text-faint">
                Opens your own mail or WhatsApp app with the reference filled in. Paste a note in
                the timeline to record that you replied.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
