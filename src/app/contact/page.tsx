import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-hero";
import { getEditContent } from "@/lib/content";
import { editFlag, perRequest } from "@/lib/per-request";
import { t } from "@/lib/copy";
import { QuoteForm } from "@/components/site/quote-form";
import { Eyebrow } from "@/components/site/ui";
import { Ed } from "@/components/site/editable";
import { FaqList } from "@/components/site/faq-list";
import { SocialLinks } from "@/components/site/social-links";
import { AssistantTrigger } from "@/components/site/assistant";
import { faqs } from "@/lib/site";
import { siteProfile } from "@/lib/settings";
import { CustomSections } from "@/components/site/custom-sections";

export const metadata: Metadata = {
  title: "Contact — request a quote",
  description:
    "Send a drawing set or a question to BBS Rebar, a rebar detailing studio in India. Tell us the project, the code and when you need the first package.",
  alternates: { canonical: "/contact" },
};

const DESK = [
  {
    title: "The set",
    body: "Structural drawings, plus the architectural sheets where cover or set-downs depend on them.",
  },
  {
    title: "The standard",
    body: "Code edition, title block, units and layer naming — what your team checks the sheets against.",
  },
  {
    title: "The dates",
    body: "When the first package is needed, and how revisions should be returned to your team.",
  },
];

const SEND = [
  "Structural drawing set (PDF or DWG)",
  "Project code and editions",
  "Title block, units and layers",
  "Dates for the first package",
];

const NEXT = [
  {
    when: "Your enquiry",
    what: "It is saved to the detailing desk with the project type, scope and any files you attached.",
  },
  {
    when: "The reply",
    what: "A person reads it and replies with what can be done, what is missing from the set, and the next question.",
  },
  {
    when: "The scope",
    what: "If it moves forward, the scope, schedule and drawing standard are written down before detailing starts.",
  },
  {
    when: "The first package",
    what: "Sheets are drawn, checked by a second detailer and issued with a transmittal naming the revision.",
  },
];

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await perRequest();
  const c = await getEditContent(await editFlag(searchParams));
  const profile = await siteProfile();

  return (
    <>
      <PageHero
        eyebrow={<span data-field="contact.eyebrow">{t(c, "contact.eyebrow", "Contact")}</span>}
        title={
          <>
            <span data-field="contact.line1" className="display-line">
              {t(c, "contact.line1", "Send the set,")}
            </span>
            <span data-field="contact.line2" className="display-line display-line-dot">
              {t(c, "contact.line2", "or the question")}
            </span>
          </>
        }
        lead={
          <span data-field="contact.lead">
            {t(
              c,
              "contact.lead",
              "Tell us the project, the code it is drawn to and when you need the first package. The enquiry reaches the detailing desk directly — and if the brief is not ready, BBS Assist can answer the site questions first."
            )}
          </span>
        }
        trail={[{ label: "Home", href: "/" }, { label: "Contact" }]}
        aside={
          <div className="grid gap-4 border-t border-line pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="t-label text-faint">
                  <Ed c={c} k="contact.studio.label" d="Studio" />
                </p>
                <p className="mt-1.5 text-sm text-ink-2">
                  <Ed c={c} k="contact.studio.value" d="India" />
                </p>
              </div>
              <div>
                <p className="t-label text-faint">
                  <Ed c={c} k="contact.desk.label" d="Working for" />
                </p>
                <p className="mt-1.5 text-sm text-ink-2">
                  <Ed c={c} k="contact.desk.value" d="US and Canadian projects" />
                </p>
              </div>
            </div>

            {profile.email || profile.phone ? (
              <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-3 text-[13px] text-ink-2">
                {profile.email ? (
                  <a
                    href={profile.emailHref || `mailto:${profile.email}`}
                    className="underline-offset-4 hover:text-accent hover:underline"
                  >
                    {profile.email}
                  </a>
                ) : null}
                {profile.phone ? (
                  <a
                    href={profile.phoneHref || `tel:${profile.phone.replace(/[^+\d]/g, "")}`}
                    className="underline-offset-4 hover:text-accent hover:underline"
                  >
                    {profile.phone}
                  </a>
                ) : null}
              </div>
            ) : (
              <p className="border-t border-line pt-3 text-[12px] leading-relaxed text-faint">
                <Ed
                  c={c}
                  k="contact.details.note"
                  d="Use the form for a written reply — it reaches the detailing desk."
                />
              </p>
            )}

            {profile.emails.length > 1 || profile.phones.length > 1 ? (
              <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-3 text-[12px] text-muted">
                {profile.emails.slice(1).map((entry) => (
                  <a
                    key={`email-${entry.value}`}
                    href={`mailto:${entry.value}`}
                    className="inline-flex items-baseline gap-2 underline-offset-4 hover:text-accent hover:underline"
                  >
                    {entry.label ? (
                      <span className="text-[10px] uppercase tracking-[0.14em] text-faint">
                        {entry.label}
                      </span>
                    ) : null}
                    {entry.value}
                  </a>
                ))}
                {profile.phones.slice(1).map((entry) => (
                  <a
                    key={`phone-${entry.value}`}
                    href={`tel:${entry.value.replace(/[^\d+]/g, "")}`}
                    className="inline-flex items-baseline gap-2 underline-offset-4 hover:text-accent hover:underline"
                  >
                    {entry.label ? (
                      <span className="text-[10px] uppercase tracking-[0.14em] text-faint">
                        {entry.label}
                      </span>
                    ) : null}
                    {entry.value}
                  </a>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              <AssistantTrigger className="btn btn-ghost h-9 px-3 text-[11px]" label="Ask BBS Assist" />
              <span className="text-[10px] uppercase tracking-[0.12em] text-faint">
                <Ed c={c} k="contact.assist.tag" d="Automated · site answers" />
              </span>
            </div>
          </div>
        }
      />

      <section className="contact-desk" aria-labelledby="contact-desk-title">
        <div className="shell">
          <div className="scope-sheet">
            <div className="scope-sheet-head">
              <div>
                <p className="scope-sheet-code">
                  <span data-field="contact.sheet.code">BBS REBAR · SCOPE DESK</span>
                  <span aria-hidden className="scope-sheet-line" />
                  <span data-field="contact.sheet.sheetNo">S-01</span>
                </p>
                <h2 id="contact-desk-title" className="scope-sheet-title">
                  <span data-field="contact.sheet.heading">
                    {t(c, "contact.sheet.heading", "A written scope before a sheet is drawn.")}
                  </span>
                </h2>
              </div>
              <p className="scope-sheet-lead">
                <span data-field="contact.sheet.lead">
                  {t(
                    c,
                    "contact.sheet.lead",
                    "Three things decide how a package is drawn and checked. Send them with the brief; if one is missing, the reply names it before work starts."
                  )}
                </span>
              </p>
            </div>

            <div className="scope-sheet-grid">
              {DESK.map((item, index) => (
                <article key={item.title} className="scope-cell">
                  <p className="scope-cell-num tnum">0{index + 1}</p>
                  <h3 className="scope-cell-title">
                    <span data-field={`contact.sheet.${index}.title`}>
                      {t(c, `contact.sheet.${index}.title`, item.title)}
                    </span>
                  </h3>
                  <p className="scope-cell-body">
                    <span data-field={`contact.sheet.${index}.body`}>
                      {t(c, `contact.sheet.${index}.body`, item.body)}
                    </span>
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="quote" className="shell scroll-mt-24 py-14 md:py-20">
        <span id="sample" aria-hidden className="block h-0 scroll-mt-24" />
        <div className="contact-brief-head">
          <div>
            <Eyebrow>
              <Ed c={c} k="contact.brief.eyebrow" d="01 · Project brief" />
            </Eyebrow>
            <h2 className="t-h2 mt-5 max-w-[20ch] text-ink">
              <Ed c={c} k="contact.brief.heading" d="Start with the set you have." />
            </h2>
          </div>
          <p className="max-w-[38ch] text-sm leading-relaxed text-muted">
            <Ed
              c={c}
              k="contact.brief.lead"
              d="A partial set is enough to begin the conversation. The desk replies with what is needed, not with a form letter."
            />
          </p>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.35fr_0.65fr] lg:gap-16">
          <div>
            <QuoteForm c={c} mailTo={profile.email} />
          </div>

          <aside className="space-y-8">
            <div className="send-card">
              <p className="t-label text-accent">
                <Ed c={c} k="contact.send.title" d="Send with the brief" />
              </p>
              <ul className="mt-4 space-y-3">
                {SEND.map((item, index) => (
                  <li key={item} className="flex items-start gap-3 text-[13px] leading-relaxed text-ink-2">
                    <span className="send-check" aria-hidden>
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                        <path d="m2 6.2 2.6 2.6L10 3.2" stroke="currentColor" strokeWidth="1.6" />
                      </svg>
                    </span>
                    <span data-field={`contact.send.${index}`}>
                      {t(c, `contact.send.${index}`, item)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="assist-invite">
              <p className="t-label text-accent">
                <Ed c={c} k="contact.invite.label" d="Not ready to write a brief?" />
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                <Ed
                  c={c}
                  k="contact.invite.body"
                  d="Ask BBS Assist about services, sample sheets, standards or what to send. It answers from this site; a person replies on the form."
                />
              </p>
              <AssistantTrigger
                className="btn btn-primary mt-4 h-10 w-full justify-between px-4 text-[11px]"
                label="Ask BBS Assist"
              />
            </div>

            <div className="border-t border-line pt-5">
              <Eyebrow>
                <Ed c={c} k="contact.next.eyebrow" d="What happens next" />
              </Eyebrow>
              <ol className="contact-timeline mt-4">
                {NEXT.map((item, i) => (
                  <li key={item.when}>
                    <span className="contact-timeline-num tnum">0{i + 1}</span>
                    <div>
                      <p
                        className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink"
                        data-field={`contact.next.${i}.when`}
                      >
                        {t(c, `contact.next.${i}.when`, item.when)}
                      </p>
                      <p
                        className="mt-1 text-[13px] leading-relaxed text-muted"
                        data-field={`contact.next.${i}.what`}
                      >
                        {t(c, `contact.next.${i}.what`, item.what)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="border border-line bg-surface/60 p-4">
              <p className="t-label text-accent">
                <Ed c={c} k="contact.live.label" d="Already a client?" />
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                <Ed
                  c={c}
                  k="contact.live.body"
                  d="Use the project channel and your named detailer — it is answered faster than the enquiry form."
                />
              </p>
            </div>

            {profile.socials.length ? (
              <div className="border-t border-line pt-4">
                <p className="t-label mb-3 text-faint">
                  <Ed c={c} k="contact.social.label" d="Follow the studio" />
                </p>
                <SocialLinks links={profile.socials} />
              </div>
            ) : null}
          </aside>
        </div>
      </section>

      <section className="border-t border-line bg-bg-deep">
        <div className="shell grid gap-10 py-16 md:py-20 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div>
            <Eyebrow>
              <Ed c={c} k="contact.faq.eyebrow" d="Before you write" />
            </Eyebrow>
            <h2 className="t-h2 mt-4 max-w-[16ch] text-ink">
              <Ed c={c} k="contact.faq.heading" d="Asked before the first package." />
            </h2>
            <p className="mt-4 max-w-[36ch] text-sm leading-relaxed text-muted">
              <Ed
                c={c}
                k="contact.faq.lead"
                d="If yours is not here, put it in the notes field — it reaches the detailer, not a queue."
              />
            </p>
          </div>
          <FaqList c={c} items={faqs} prefix="contact.faq" />
        </div>
      </section>
      <CustomSections page="contact" />
    </>
  );
}
