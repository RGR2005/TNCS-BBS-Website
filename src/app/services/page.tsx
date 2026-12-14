import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/page-hero";
import { getEditContent } from "@/lib/content";
import { editFlag, perRequest } from "@/lib/per-request";
import { t } from "@/lib/copy";
import { Ed } from "@/components/site/editable";
import { SectionHead, Cta, Eyebrow, ArrowRight, CheckMark } from "@/components/site/ui";
import { Figure } from "@/components/site/ui";
import { services } from "@/lib/services";
import { quoteHref, standardsRefs } from "@/lib/site";
import { CustomSections } from "@/components/site/custom-sections";

export const metadata: Metadata = {
  title: "Rebar detailing services",
  description:
    "Rebar shop drawings, placing drawings and bar information for US and Canadian projects, detailed in India and checked by a second detailer before issue.",
};


const REVISIONS = [
  {
    title: "Compared, not replaced",
    body: "A revised drawing is compared against the issue it supersedes. The change is noted before any sheet is touched, so nothing is missed and nothing is quietly re-drawn.",
  },
  {
    title: "Affected marks only",
    body: "Bar marks, sheets and schedule lines that the change affects are updated together. Untouched marks keep their revision, which keeps the paper trail readable.",
  },
  {
    title: "Rechecked, then reissued",
    body: "The revision package goes through the same second-detailer check as the original, and is issued with a change list naming what moved.",
  },
];

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await perRequest();
  const c = await getEditContent(await editFlag(searchParams));

  return (
    <>
      <PageHero
        eyebrow={
          <span data-field="services.eyebrow">{t(c, "services.eyebrow", "Services")}</span>
        }
        title={
          <>
            <span data-field="services.line1" className="display-line">
              {t(c, "services.line1", "Rebar drawings,")}
            </span>
            <span data-field="services.line2" className="display-line display-line-dot">
              {t(c, "services.line2", "bar information")}
            </span>
          </>
        }
        lead={
          <span data-field="services.lead">
            {t(
              c,
              "services.lead",
              "Three services, delivered as one chain: the placing drawing, the bar information that comes from it, and the revisions that keep both current. Drawn in India for US and Canadian projects."
            )}
          </span>
        }
        trail={[{ label: "Home", href: "/" }, { label: "Services" }]}
        aside={
          <dl className="grid grid-cols-3 gap-4 border-t border-line pt-4">
            {[
              ["01", "Placing drawings"],
              ["02", "Bar information"],
              ["03", "Revisions"],
            ].map(([v, l]) => (
              <div key={v}>
                <dd className="font-display text-xl leading-none text-ink">{v}</dd>
                <dt className="mt-1.5 text-[11px] leading-snug text-faint">{l}</dt>
              </div>
            ))}
          </dl>
        }
      />

      <section className="shell py-16 md:py-24">
        <div className="border-t border-line">
          {services.map((service, i) => (
            <article
              key={service.slug}
              id={service.slug}
              className="scroll-mt-24 border-b border-line py-10 md:py-14"
            >
              <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
                <div className="flex items-start gap-5">
                  <span className="font-display text-2xl leading-none text-accent">{service.no}</span>
                  <div>
                    <h2 className="t-h2 max-w-[18ch] text-ink">
                      <span data-field={`services.card.${i}.title`}>
                        {t(c, `services.card.${i}.title`, service.title)}
                      </span>
                    </h2>
                    <p className="mt-3 max-w-[34ch] text-sm text-muted">
                      <span data-field={`services.card.${i}.short`}>
                        {t(c, `services.card.${i}.short`, service.short)}
                      </span>
                    </p>
                    <Link
                      href={`/services/${service.slug}`}
                      className="link-line t-label mt-6 text-accent hover:text-ink"
                    >
                      <span data-field={`services.card.${i}.cta`}>
                        {t(c, `services.card.${i}.cta`, "Read the service")}
                      </span>
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
                <div>
                  <p className="max-w-[58ch] text-[15px] leading-[1.7] text-muted">
                    <span data-field={`services.card.${i}.body`}>
                      {t(c, `services.card.${i}.body`, service.lead)}
                    </span>
                  </p>
                  <ul className="mt-5 grid gap-0 border-t border-line sm:grid-cols-2 sm:gap-x-6">
                    {service.scope.slice(0, 4).map((item, j) => (
                      <li
                        key={item}
                        className="flex items-start gap-3 border-b border-line py-2.5 text-[13px] leading-snug text-ink-2"
                      >
                        <span className="mt-0.5 shrink-0 text-accent">
                          <CheckMark size={12} />
                        </span>
                        <span data-field={`services.card.${i}.point.${j}`}>
                          {t(c, `services.card.${i}.point.${j}`, item)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="revisions" className="scroll-mt-24 border-y border-line bg-bg-deep">
        <div className="shell py-16 md:py-24">
          <SectionHead
            fields={{
              eyebrow: { key: "services.revisions.eyebrow", text: t(c, "services.revisions.eyebrow", "Revisions") },
              title: [{ key: "services.revisions.title", text: t(c, "services.revisions.title", "A revision is a record, not a rerun.") }],
              lead: {
                key: "services.revisions.lead",
                text: t(
                  c,
                  "services.revisions.lead",
                  "Most disputes on a rebar package start at a revision: a sheet reissued without a mark, or a schedule that no longer matches its drawing. Revisions are handled as a package."
                ),
              },
            }}
          />
          <div className="mt-10 grid gap-8 border-t border-line pt-8 md:grid-cols-3">
            {REVISIONS.map((item, i) => (
              <div key={item.title}>
                <p className="font-display text-lg uppercase tracking-wide text-accent">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-2 text-sm font-semibold text-ink" data-field={`services.revisions.item.${i}.title`}>
                  {t(c, `services.revisions.item.${i}.title`, item.title)}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted" data-field={`services.revisions.item.${i}.body`}>
                  {t(c, `services.revisions.item.${i}.body`, item.body)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="shell grid gap-12 py-16 md:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div>
          <Eyebrow>
            <Ed c={c} k="services.boundary.eyebrow" d="What we are not" />
          </Eyebrow>
          <h2 className="t-h2 mt-4 max-w-[24ch] text-ink">
            <Ed c={c} k="services.boundary.title" d="Detailing and bar information, nothing borrowed." />
          </h2>
          <div className="mt-5 max-w-[58ch] space-y-4 text-[15px] leading-[1.7] text-muted">
            <p>
              <Ed
                c={c}
                k="services.boundary.body"
                d="We do not design the structure, and we do not certify it. The engineer of record's documents govern; our job is to detail them, flag what does not reconcile, and issue work that matches."
              />
            </p>
            <p>
              <Ed
                c={c}
                k="services.boundary.body2"
                d="Estimating and take-off, BIM coordination and structural steel detailing are not listed here. If that changes, they appear on this page with their scope stated — not before."
              />
            </p>
          </div>
          <Cta href={quoteHref} className="mt-8">
            <Ed c={c} k="services.boundary.cta" d="Request a quote" />
          </Cta>
        </div>
        <div>
          <Figure
            src="/drawings/continuous-footing/sheet-2-preview.webp"
            alt="Demonstration rebar drawing sheet showing a plan and bar-marked section"
            ratio="4/3"
            sizes="(max-width: 1024px) 100vw, 40vw"
            caption={t(c, "services.figure.caption", "Demonstration sheet — not issued for construction.")}
            captionField="services.figure.caption"
          />
          <dl className="mt-8 grid border-t border-line sm:grid-cols-2">
            {standardsRefs.map((ref, i) => (
              <div key={ref.code} className="border-b border-line py-4 sm:odd:pr-5 sm:even:border-l sm:even:pl-5">
                <dt className="text-[13px] font-semibold text-ink" data-field={`services.ref.${i}.code`}>
                  {t(c, `services.ref.${i}.code`, ref.code)}
                </dt>
                <dd className="mt-1 text-[12px] leading-snug text-faint" data-field={`services.ref.${i}.scope`}>
                  {t(c, `services.ref.${i}.scope`, ref.scope)}
                </dd>
              </div>
            ))}
          </dl>
          <Link href="/standards" className="link-line t-label mt-6 text-accent hover:text-ink">
            <span data-field="services.standards.link">{t(c, "services.standards.link", "Standards we draw to")}</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      </section>
      <CustomSections page="services" />
    </>
  );
}
