import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/page-hero";
import { getEditContent } from "@/lib/content";
import { editFlag, perRequest } from "@/lib/per-request";
import { t } from "@/lib/copy";
import { Ed } from "@/components/site/editable";
import { ArrowRight, Cta, Eyebrow, SectionHead } from "@/components/site/ui";
import { quoteHref, standardsRefs } from "@/lib/site";

export const metadata: Metadata = {
  title: "Standards we draw to",
  description:
    "The references behind BBS Rebar drawings: ACI 315, CRSI, ASTM A615/A706 and CSA A23.3, with what each one governs on a rebar package and what it does not.",
  alternates: { canonical: "/standards" },
};


const LIMITS = [
  {
    title: "A reference is not a certification",
    body: "We do not hold, display or imply a certification from ACI, CRSI, ASTM or CSA. The codes below are the documents drawings are prepared against; the certificate is the engineer of record's.",
  },
  {
    title: "There is no universal hook or lap rule",
    body: "Hook geometry, lap lengths, cover and development follow the governing code and the project's specification — which can add to, or restrict, the code's defaults. Nothing is applied by habit.",
  },
  {
    title: "The project documents govern",
    body: "Where a general note, specification or engineer's response differs from a default, the project document wins. Queries are raised where the two cannot both be satisfied.",
  },
];

export default async function StandardsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await perRequest();
  const c = await getEditContent(await editFlag(searchParams));

  return (
    <>
      <PageHero
        eyebrow={<span data-field="standards.eyebrow">{t(c, "standards.eyebrow", "Standards")}</span>}
        title={
          <>
            <span data-field="standards.line1" className="display-line">
              {t(c, "standards.line1", "The references")}
            </span>
            <span data-field="standards.line2" className="display-line display-line-dot">
              {t(c, "standards.line2", "behind the sheet")}
            </span>
          </>
        }
        lead={
          <span data-field="standards.lead">
            {t(
              c,
              "standards.lead",
              "Four documents do most of the work on a US or Canadian rebar package. Each one governs a different part of it, and none of them replaces the project specification."
            )}
          </span>
        }
        trail={[{ label: "Home", href: "/" }, { label: "Standards" }]}
      />

      <section className="shell py-16 md:py-20">
        <div className="border-t border-line">
          {standardsRefs.map((ref, i) => (
            <article
              key={ref.code}
              className="grid gap-4 border-b border-line py-8 md:grid-cols-[220px_minmax(0,1fr)] md:gap-12 md:py-10"
            >
              <div>
                <p className="font-display text-xl uppercase tracking-wide text-ink" data-field={`standards.${i}.code`}>
                  {t(c, `standards.${i}.code`, ref.code)}
                </p>
                <p className="t-label mt-2 text-accent" data-field={`standards.${i}.scope`}>
                  {t(c, `standards.${i}.scope`, ref.scope)}
                </p>
              </div>
              <p className="max-w-[68ch] text-[15px] leading-[1.75] text-muted" data-field={`standards.${i}.body`}>
                {t(c, `standards.${i}.body`, ref.body)}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-bg-deep">
        <div className="shell py-16 md:py-24">
          <SectionHead
            fields={{
              eyebrow: { key: "standards.limits.eyebrow", text: t(c, "standards.limits.eyebrow", "What a reference does not do") },
              title: [
                { key: "standards.limits.line1", text: t(c, "standards.limits.line1", "Three things we will") },
                { key: "standards.limits.line2", text: t(c, "standards.limits.line2", "not claim.") },
              ],
              lead: {
                key: "standards.limits.lead",
                text: t(
                  c,
                  "standards.limits.lead",
                  "Standards pages on detailing sites often turn into badges. This one is written so a project engineer can tell exactly what is being applied."
                ),
              },
            }}
          />
          <div className="mt-10 grid gap-8 border-t border-line pt-8 md:grid-cols-3">
            {LIMITS.map((item, i) => (
              <div key={item.title}>
                <p className="font-display text-xl leading-none text-accent">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-sm font-semibold text-ink" data-field={`standards.limit.${i}.title`}>
                  {t(c, `standards.limit.${i}.title`, item.title)}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted" data-field={`standards.limit.${i}.body`}>
                  {t(c, `standards.limit.${i}.body`, item.body)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-16 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <Eyebrow>
              <Ed c={c} k="standards.check.eyebrow" d="On every sheet" />
            </Eyebrow>
            <h2 className="t-h2 mt-4 max-w-[18ch] text-ink">
              <Ed c={c} k="standards.check.title" d="How the references reach the drawing." />
            </h2>
          </div>
          <div className="space-y-4 text-[15px] leading-[1.75] text-muted">
            <p data-field="standards.check.body1">
              {t(
                c,
                "standards.check.body1",
                "The governing code and the project's amendments are recorded at the start of the package. Units, title block, layer naming and bar-mark convention come from the same brief."
              )}
            </p>
            <p data-field="standards.check.body2">
              {t(
                c,
                "standards.check.body2",
                "During detailing and checking, the sheet is read against those decisions: bar size and grade, hook and lap geometry, cover, bend deductions and the schedule totals. Where the project documents and the code's default disagree, the query is raised rather than resolved quietly."
              )}
            </p>
            <Link
              href="/services/rebar-shop-drawings"
              className="link-line t-label text-accent hover:text-ink"
            >
              <Ed c={c} k="standards.check.cta" d="See a demonstration sheet" />
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-bg-deep">
        <div className="shell flex flex-col items-start gap-6 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="t-h2 max-w-[26ch] text-ink">
              <Ed c={c} k="standards.close.title" d="Tell us the code your project is drawn to." />
            </h2>
            <p className="mt-3 max-w-[48ch] text-sm leading-relaxed text-muted">
              <Ed
                c={c}
                k="standards.close.body"
                d="Send the project standard with the drawing set and the first reply will confirm the presentation before detailing starts."
              />
            </p>
          </div>
          <Cta href={quoteHref}>
            <Ed c={c} k="standards.close.cta" d="Request a quote" />
          </Cta>
        </div>
      </section>
    </>
  );
}
