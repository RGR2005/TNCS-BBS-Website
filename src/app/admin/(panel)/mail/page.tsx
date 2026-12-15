import Link from "next/link";
import { PageHead, Card, EmptyState, formatStamp } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { readFlash } from "@/lib/flash";
import { listEnquiries, type Enquiry } from "@/lib/enquiries";
import { getMailSettings, readTestResult, resolveMail, getMailTemplate, templateBrand, TEMPLATE_LIMITS, type SendKind } from "@/lib/mail";
import { type TemplateEnquiry } from "@/lib/mail-template";
import { enquiryAdminLink, templateEnquiry } from "@/lib/enquiry-notify";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/site";
import { MailTemplateEditor } from "@/components/admin/mail-template-editor";
import { saveMailAction, sendTestMailAction } from "@/app/admin/actions";

export const metadata = { title: "Mail" };

const KIND_LABEL: Record<SendKind, string> = {
  "dns-temporary": "DNS lookup failed",
  "dns-unknown-host": "Unknown host",
  timeout: "Connection timed out",
  refused: "Port refused",
  unreachable: "No route to host",
  tls: "TLS handshake failed",
  auth: "Login rejected",
  rejected: "Message rejected",
  config: "Not configured",
  service: "Provider error",
};

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="a-field-label">
        <span>{label}</span>
        {hint ? (
          <span className="min-w-0 text-right text-[10px] font-normal normal-case leading-snug tracking-normal text-faint">
            {hint}
          </span>
        ) : null}
      </span>
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

function deliveryState(enquiry: Enquiry): { label: string; tone: string } {
  if (enquiry.notifiedAt) return { label: `Sent ${formatStamp(enquiry.notifiedAt)}`, tone: "text-[#2f6b4f]" };
  if (enquiry.notifyError) return { label: `Not sent — ${enquiry.notifyError}`, tone: "text-accent" };
  return { label: "Not sent yet", tone: "text-[#7a5a1e]" };
}

export default async function MailPage() {
  await requireUser();
  const flash = await readFlash();
  const [mail, config, test, site, enquiries, template, brand] = await Promise.all([
    getMailSettings(),
    resolveMail(),
    readTestResult(),
    getSettings(),
    listEnquiries({ limit: 40 }),
    getMailTemplate(),
    templateBrand(),
  ]);
  const recent = enquiries
    .filter((enquiry) => enquiry.notifiedAt || enquiry.notifyError)
    .slice(0, 8);

  const keyLine =
    config.keySource === "admin"
      ? `Saved here · ${config.keyHint}`
      : config.keySource === "environment"
        ? `From the server environment · ${config.keyHint}`
        : "None yet";

  const latest = enquiries[0];
  const sample: TemplateEnquiry = latest
    ? templateEnquiry(latest)
    : {
        reference: "IFQ-2026-TEST0",
        name: "Sample Client",
        company: "Sample Contractor",
        email: "client@example.com",
        phone: "+91 90000 00000",
        scope: "Bar bending schedules",
        tonnage: "45 tons",
        location: "India",
        neededBy: "Two weeks",
        message:
          "This is a sample enquiry, shown so the notification can be read exactly as it will arrive — including the sign-off at the end.",
        createdAt: new Date().toISOString(),
      };
  const previewLink = latest ? enquiryAdminLink(latest) : `${siteUrl}/admin/mail`;

  return (
    <>
      <PageHead
        eyebrow="09 · Mail"
        title="Notifications"
        lead="Where a new website enquiry is emailed, what it is sent from, and the login that sends it — Resend or a Gmail app password. Changes apply to the next enquiry, no redeploy."
        actions={
          <Link href="/admin/enquiries" className="a-btn a-btn-ghost">
            Enquiries desk
          </Link>
        }
      />

      <div className="px-5 py-6 sm:px-8 lg:px-10">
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

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <Card
            title="How it stands"
            aside={
              <span
                className={`a-tag ${config.ready ? "text-[#2f6b4f]" : "text-accent"}`}
                data-ready={config.ready}
              >
                {config.ready ? "Ready to send" : "Not ready"}
              </span>
            }
          >
            <div className="px-5 py-4">
            <dl className="grid gap-3 text-[13px]">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
                <dt className="text-faint">Notifications</dt>
                <dd className="font-medium text-ink">{config.enabled ? "On" : "Off"}</dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2">
                <dt className="text-faint">Goes to</dt>
                <dd className="min-w-0 break-all font-medium text-ink">
                  {config.to || "— not set —"}
                  {!mail.to && config.to ? (
                    <span className="ml-2 text-[11px] font-normal text-faint">{" "}(from Settings › Contact)</span>
                  ) : null}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2">
                <dt className="text-faint">Copy to (CC)</dt>
                <dd className="min-w-0 break-all text-ink">{config.cc.length ? config.cc.join(", ") : "—"}</dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2">
                <dt className="text-faint">Sent from</dt>
                <dd className="min-w-0 break-all text-ink">{config.from}</dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2">
                <dt className="text-faint">Provider</dt>
                <dd className="min-w-0 break-all font-medium text-ink">
                  {config.provider === "smtp" ? `SMTP · ${config.smtp.host}:${config.smtp.port}` : "Resend"}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <dt className="text-faint">{config.provider === "smtp" ? "SMTP login" : "Mail key"}</dt>
                <dd className="min-w-0 break-all text-ink">
                  {config.provider === "smtp"
                    ? config.smtp.user
                      ? `${config.smtp.user} · ${config.smtp.passHint || "no app password"}`
                      : "None yet"
                    : keyLine}
                </dd>
              </div>
            </dl>

            {config.problems.length ? (
              <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-[12.5px] leading-relaxed text-accent">
                {config.problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 border-t border-line pt-4 text-[12.5px] leading-relaxed text-muted">
                A new enquiry on the website is emailed here within a second of being saved. The
                enquiry is stored either way, so a mail failure never loses a lead.
              </p>
            )}
            </div>
          </Card>
        </div>

        <Card title="The email template" className="mt-5">
          <div className="px-5 py-5">
          <p className="mb-5 max-w-[72ch] text-[13px] leading-relaxed text-muted">
            Every enquiry email starts with the subject, opens with the paragraph and closes with the
            company sign-off below. Tokens fill themselves in per enquiry; the preview is the same
            renderer the server sends with.
          </p>
          <MailTemplateEditor
            template={template}
            sample={sample}
            brand={brand}
            adminLink={previewLink}
            limits={TEMPLATE_LIMITS}
          />
          </div>
        </Card>

        <Card title="Mail settings" className="mt-5">
          <div className="px-5 py-5">
          <form action={saveMailAction} className="space-y-4">
            <label className="flex items-start gap-3 border border-line bg-[#fffdf8] px-4 py-3">
              <input
                type="checkbox"
                name="enabled"
                value="1"
                defaultChecked={mail.enabled}
                className="mt-0.5 h-4 w-4 accent-[#b02f16]"
              />
              <span className="text-[13px] leading-relaxed text-ink-2">
                <span className="block font-medium text-ink">Email me when a new enquiry arrives</span>
                Switch off to keep enquiries in the admin only.
              </span>
            </label>

            <div className="border border-line bg-[#fffdf8] px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.16em] text-faint">Send through</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 border border-line bg-white px-3 py-2.5">
                  <input
                    type="radio"
                    name="provider"
                    value="resend"
                    defaultChecked={mail.provider === "resend"}
                    className="mt-0.5 h-4 w-4 accent-[#b02f16]"
                  />
                  <span className="text-[13px] leading-relaxed text-ink-2">
                    <span className="block font-medium text-ink">Resend</span>
                    <span className="text-faint">API key, verified domain</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 border border-line bg-white px-3 py-2.5">
                  <input
                    type="radio"
                    name="provider"
                    value="smtp"
                    defaultChecked={mail.provider === "smtp"}
                    className="mt-0.5 h-4 w-4 accent-[#b02f16]"
                  />
                  <span className="text-[13px] leading-relaxed text-ink-2">
                    <span className="block font-medium text-ink">Google / SMTP</span>
                    <span className="text-faint">Gmail address + app password</span>
                  </span>
                </label>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Notification address" hint="who gets the email">
                <input
                  className="a-input"
                  type="email"
                  name="to"
                  defaultValue={mail.to}
                  placeholder={site.notifyEmail || site.email || "enquiries@yourdomain.com"}
                  autoComplete="email"
                />
              </Field>
              <Field label="Copy to (CC)" hint="comma separated, optional">
                <input
                  className="a-input"
                  type="text"
                  name="cc"
                  defaultValue={mail.cc}
                  placeholder="owner@yourdomain.com, office@yourdomain.com"
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Sent from" hint="Gmail rewrites it to the account">
                <input
                  className="a-input"
                  type="text"
                  name="from"
                  defaultValue={mail.from}
                  placeholder="BBS Enquiries <enquiries@yourdomain.com>"
                />
              </Field>
              <Field
                label="Resend API key"
                hint={config.keySource === "admin" ? `saved · ${config.keyHint}` : config.keySource === "environment" ? "using the server key" : "not set"}
              >
                <input
                  className="a-input"
                  type="password"
                  name="apiKey"
                  placeholder="re_…"
                  autoComplete="off"
                  spellCheck={false}
                />
              </Field>
            </div>

            <div className="border border-line bg-[#fffdf8] px-4 py-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-faint">Google · app password</p>
              <p className="mt-1.5 max-w-[62ch] text-[12px] leading-relaxed text-muted">
                Google needs an <strong className="font-medium text-ink">App Password</strong>, never the
                normal Gmail password: turn on 2-Step Verification, then create one at{" "}
                <a
                  href="https://myaccount.google.com/apppasswords"
                  className="underline decoration-line underline-offset-2 hover:text-accent"
                  target="_blank"
                  rel="noreferrer"
                >
                  myaccount.google.com/apppasswords
                </a>{" "}
                and paste all 16 characters — the spaces Google shows are removed on save.
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field label="SMTP host" hint="Google's is smtp.gmail.com">
                  <input
                    className="a-input"
                    type="text"
                    name="smtpHost"
                    defaultValue={mail.smtpHost}
                    placeholder="smtp.gmail.com"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </Field>
                <Field label="Port" hint="465 SSL, or 587 STARTTLS">
                  <input
                    className="a-input"
                    type="text"
                    inputMode="numeric"
                    name="smtpPort"
                    defaultValue={mail.smtpPort}
                    placeholder="465"
                    autoComplete="off"
                  />
                </Field>
                <Field label="Gmail address" hint="the account that sends">
                  <input
                    className="a-input"
                    type="email"
                    name="smtpUser"
                    defaultValue={mail.smtpUser}
                    placeholder="you@gmail.com"
                    autoComplete="username"
                  />
                </Field>
                <Field
                  label="App password"
                  hint={config.smtp.passHint ? `saved · ${config.smtp.passHint}` : "not saved — paste 16 characters"}
                >
                  <input
                    className="a-input"
                    type="password"
                    name="smtpPass"
                    placeholder="abcd efgh ijkl mnop"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </Field>
              </div>
              <label className="mt-3 flex items-center gap-2 text-[12px] text-muted">
                <input type="checkbox" name="clearSmtpPass" value="1" className="h-3.5 w-3.5 accent-[#b02f16]" />
                Remove the saved app password
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div className="space-y-1.5 text-[12px] leading-relaxed text-muted">
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="clearKey" value="1" className="h-3.5 w-3.5 accent-[#b02f16]" />
                  Remove the key saved here
                </label>
                <p className="max-w-[52ch]">
                  Leave the key box empty to keep the one already saved. Keys come from{" "}
                  <a
                    href="https://resend.com/api-keys"
                    className="underline decoration-line underline-offset-2 hover:text-accent"
                    target="_blank"
                    rel="noreferrer"
                  >
                    resend.com
                  </a>
                  ; until your domain is verified there, the test sender only reaches the account owner.
                </p>
              </div>
              <button type="submit" className="a-btn a-btn-primary">
                Save mail settings
              </button>
            </div>

            <div className="border-t border-line pt-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-faint">Send a test</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <Field label="Send the test to" hint="defaults to the address above">
                  <input
                    className="a-input"
                    type="email"
                    name="testTo"
                    placeholder={config.to || "name@company.com"}
                    autoComplete="email"
                  />
                </Field>
                <button type="submit" formAction={sendTestMailAction} className="a-btn a-btn-primary justify-center">
                  Save &amp; send test
                </button>
              </div>
              <p className="mt-2 max-w-[62ch] text-[12px] leading-relaxed text-muted">
                This saves the settings above first, then sends — so the app password pasted in the
                form is the one Google is asked to verify.
              </p>
              {test ? (
                <p
                  className={`mt-3 border px-3 py-2 text-[12.5px] leading-relaxed ${
                    test.ok
                      ? "border-[rgba(47,107,79,0.35)] bg-[rgba(47,107,79,0.08)] text-[#2f6b4f]"
                      : "border-[rgba(176,47,22,0.35)] bg-[rgba(176,47,22,0.07)] text-[#b02f16]"
                  }`}
                >
                  <span className="block text-[10px] uppercase tracking-[0.16em] opacity-80">
                    Last test · {formatStamp(test.at)}
                    {test.kind ? ` · ${KIND_LABEL[test.kind]}` : ""}
                  </span>
                  {test.detail}
                </p>
              ) : (
                <p className="mt-3 text-[12px] text-faint">No test sent yet.</p>
              )}
            </div>
          </form>
          </div>
        </Card>

        <Card title="Recent deliveries" className="mt-5">
          <div className="px-5 py-2">
          {recent.length ? (
            <ul className="divide-y divide-line">
              {recent.map((enquiry) => {
                const state = deliveryState(enquiry);
                return (
                  <li key={enquiry.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                    <Link
                      href={`/admin/enquiries/${enquiry.id}`}
                      className="min-w-0 text-[13px] font-medium text-ink hover:text-accent"
                    >
                      {enquiry.reference}
                      <span className="ml-2 font-normal text-faint">{enquiry.name}</span>
                    </Link>
                    <span className={`min-w-0 break-words text-[12px] ${state.tone}`}>{state.label}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="No notifications yet" body="The first email shows here with the time it went out." />
          )}
          </div>
        </Card>
      </div>
    </>
  );
}
