import type { Metadata } from "next";
import Link from "next/link";
import { getEditContent } from "@/lib/content";
import { editFlag, perRequest } from "@/lib/per-request";
import { t } from "@/lib/copy";
import { Ed } from "@/components/site/editable";
import { Band } from "@/components/site/band";
import { ArrowRight, CheckMark, Cta, Eyebrow, SectionHead } from "@/components/site/ui";
import { Roadmap } from "@/components/site/roadmap";
import { DrawingBuildup } from "@/components/site/drawing-buildup";
import { AboutMap } from "@/components/site/about-map";
import { AboutServices } from "@/components/site/about-services";
import { AboutAudience } from "@/components/site/about-audience";
import { company, markets, quoteHref, roadmap, standardsRefs } from "@/lib/site";
import { CustomSections } from "@/components/site/custom-sections";

export const metadata: Metadata = {
  title: "Who we are — rebar detailing for US & Canadian projects",
  description:
    "BBS Rebar is a rebar detailing studio preparing placing drawings and bar information for rebar fabricators, structural engineers and concrete contractors in the United States and Canada.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await perRequest();
  const c = await getEditContent(await editFlag(searchParams));

  return (
    <>
      <section className="shell pt-[92px] pb-14 md:pt-[112px] md:pb-20">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] text-faint">
          <Link href="/" className="transition-colors hover:text-ink">
            Home
          </Link>
          <span aria-hidden>/</span>
          <span aria-current="page" className="text-ink-2">
            Who we are
          </span>
        </nav>

        <div className="mt-8 grid gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:items-start lg:gap-16">
          <div>
            <Eyebrow>
              <Ed c={c} k="about.eyebrow" d="Who we are" />
            </Eyebrow>
            <h1 className="t-display mt-5 text-[clamp(2.4rem,6.4vw,4.2rem)] leading-[0.94] text-ink">
              <span className="block" data-field="about.title.1">
                {t(c, "about.title.1", "Based in India.")}
              </span>
              <span className="block text-accent" data-field="about.title.2">
                {t(c, "about.title.2", "Detailing for US & Canadian projects.")}
              </span>
            </h1>
            <p className="mt-6 max-w-[56ch] text-base leading-[1.7] text-muted" data-field="about.lead">
              {t(
                c,
                "about.lead",
                "BBS Rebar prepares rebar shop drawings, placing drawings and bar information. The studio is in India; the projects are in the United States and Canada; the work is the drawing."
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="#how-we-work" className="btn btn-ghost">
                <Ed c={c} k="about.intro.cta1" d="See how we work" />
                <ArrowRight size={15} />
              </Link>
              <Cta href={quoteHref}>
                <Ed c={c} k="about.intro.cta2" d="Discuss your project" />
              </Cta>
            </div>
            <dl className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-3">
              {[
                ["Studio", "India"],
                ["Markets", "United States · Canada"],
                ["Process", "Six stages"],
              ].map(([k, v]) => (
                <div key={k} className="bg-bg px-4 py-3">
                  <dt className="t-label text-faint">{k}</dt>
                  <dd className="mt-1 text-base text-ink-2">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <DrawingBuildup
            className="lg:pt-2"
            caption={<Ed c={c} k="about.figure.caption" d="Illustrative reinforcement detail — not for construction." />}
          />
        </div>
      </section>

      <section id="markets" className="scroll-mt-24 border-y border-line bg-bg-deep">
        <div className="shell py-16 md:py-24">
          <SectionHead
            fields={{
              eyebrow: { key: "about.markets.eyebrow", text: t(c, "about.markets.eyebrow", "Location and markets") },
              title: [
                { key: "about.markets.line1", text: t(c, "about.markets.line1", "One studio in India.") },
                { key: "about.markets.line2", text: t(c, "about.markets.line2", "Projects in two markets.") },
              ],
              lead: {
                key: "about.markets.lead",
                text: t(
                  c,
                  "about.markets.lead",
                  "US and Canadian projects do not share a detailing convention. Units, hook geometry, lap provisions and the reference documents differ, so each package is drawn to its own."
                ),
              },
            }}
          />

          <AboutMap className="mt-10" />

          <div className="mt-10 grid gap-px border border-line bg-line md:grid-cols-2">
            {markets.map((market, i) => (
              <article key={market.code} className="bg-bg p-5 md:p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="t-h3 text-ink" data-field={`about.market.${i}.title`}>
                    {t(c, `about.market.${i}.title`, market.title)}
                  </h3>
                  <span className="t-label text-accent" data-field={`about.market.${i}.code`}>
                    {t(c, `about.market.${i}.code`, market.code)}
                  </span>
                </div>
                <p className="mt-3 text-base leading-[1.65] text-muted" data-field={`about.market.${i}.body`}>
                  {t(c, `about.market.${i}.body`, market.body)}
                </p>
                <ul className="mt-4 border-t border-line">
                  {market.notes.map((note, j) => (
                    <li key={note} className="flex items-start gap-3 border-b border-line py-2.5 text-base text-ink-2">
                      <span className="mt-1 text-accent">
                        <CheckMark size={11} />
                      </span>
                      <span data-field={`about.market.${i}.note.${j}`}>
                        {t(c, `about.market.${i}.note.${j}`, note)}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="services" className="scroll-mt-24 shell py-16 md:py-24">
        <SectionHead
          fields={{
            eyebrow: { key: "about.services.eyebrow", text: t(c, "about.services.eyebrow", "What we do") },
            title: [
              { key: "about.services.line1", text: t(c, "about.services.line1", "Information in,") },
              { key: "about.services.line2", text: t(c, "about.services.line2", "drawings out.") },
            ],
            lead: {
              key: "about.services.lead",
              text: t(
                c,
                "about.services.lead",
                "Rebar detailing is one job that reads as three: the project information that comes in, the reinforcement details worked out from it, and the drawing package that goes out."
              ),
            },
          }}
        />
        <AboutServices className="mt-10" />
      </section>

      <section id="audience" className="scroll-mt-24 border-y border-line bg-bg-deep">
        <div className="shell py-16 md:py-24">
          <SectionHead
            fields={{
              eyebrow: { key: "about.audience.eyebrow", text: t(c, "about.audience.eyebrow", "Who it is for") },
              title: [
                { key: "about.audience.line1", text: t(c, "about.audience.line1", "Three readers,") },
                { key: "about.audience.line2", text: t(c, "about.audience.line2", "one drawing.") },
              ],
              lead: {
                key: "about.audience.lead",
                text: t(
                  c,
                  "about.audience.lead",
                  "The same package reaches three desks: the engineer's check, the yard's schedule, the contractor's take-off."
                ),
              },
            }}
          />
          <AboutAudience copy={c} className="mt-10" />
        </div>
      </section>

      <Band tone="bone">
        <div id="how-we-work" className="shell scroll-mt-24 py-16 md:py-24">
          <SectionHead
            tone="dark"
            fields={{
              eyebrow: { key: "about.process.eyebrow", text: t(c, "about.process.eyebrow", "How we work") },
              title: [
                { key: "about.process.line1", text: t(c, "about.process.line1", "Six stages,") },
                { key: "about.process.line2", text: t(c, "about.process.line2", "one package at a time.") },
              ],
              lead: {
                key: "about.process.lead",
                text: t(
                  c,
                  "about.process.lead",
                  "Every project moves through the same six stages, in the same order. Each stage ends with something you hold: a scope, a query log, a drawing set, a check record."
                ),
              },
            }}
          />
          <Roadmap stages={roadmap} copy={c} />
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link href="/services" className="btn btn-primary">
              <Ed c={c} k="about.process.cta" d="See the services" />
              <ArrowRight size={14} />
            </Link>
            <Link href="/services/rebar-shop-drawings" className="btn btn-ghost">
              <Ed c={c} k="about.process.cta2" d="Review a drawing sample" />
            </Link>
          </div>
        </div>
      </Band>

      <section id="references" className="scroll-mt-24 shell py-16 md:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <Eyebrow>
              <Ed c={c} k="about.references.eyebrow" d="References" />
            </Eyebrow>
            <h2 className="t-h2 mt-4 max-w-[20ch] text-ink">
              <Ed c={c} k="about.references.title" d="The documents we draw to." />
            </h2>
            <p className="mt-4 max-w-[46ch] text-base leading-[1.65] text-muted">
              <Ed
                c={c}
                k="about.references.lead"
                d="Each of these governs a part of the work. They are references, not certifications: no badge, no accreditation and no accreditation body."
              />
            </p>
          </div>
          <ul className="grid gap-px border border-line bg-line sm:grid-cols-2">
            {standardsRefs.map((ref) => (
              <li key={ref.code} className="bg-bg p-5">
                <p className="font-mono text-[13px] tracking-[0.1em] text-accent">{ref.code}</p>
                <p className="mt-2 text-base font-medium text-ink">{ref.scope}</p>
                <p className="mt-1.5 text-base leading-[1.6] text-muted">{ref.body}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-12 grid gap-8 border-t border-line pt-8 md:grid-cols-3">
          <div>
            <p className="t-label text-faint">Not engineers</p>
            <p className="mt-2 text-base leading-[1.65] text-muted">
              We do not design the structure and we do not certify it. The engineer of record&rsquo;s documents govern;
              our job is to read them carefully, flag what does not reconcile, and issue work that matches.
            </p>
          </div>
          <div>
            <p className="t-label text-faint">The check</p>
            <p className="mt-2 text-base leading-[1.65] text-muted">
              Every sheet is checked against the structural drawings and the model by someone other than the detailer
              who drew it. A sheet that has not been checked is not issued.
            </p>
          </div>
          <div>
            <p className="t-label text-faint">The studio</p>
            <p className="mt-2 text-base leading-[1.65] text-muted">
              The studio is in {company.location}. Drawn sets, revisions and queries are exchanged as files; there is no
              overseas office to claim.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-bg-deep">
        <div className="shell flex flex-col items-start gap-6 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="t-h2 max-w-[24ch] text-ink">
              <Ed c={c} k="about.close.title" d="Let's discuss your project." />
            </h2>
            <p className="mt-3 max-w-[52ch] text-base leading-[1.65] text-muted">
              <Ed
                c={c}
                k="about.close.body"
                d="Send the drawing set or start with a question. The reply names what can be done, what is missing and when it would start."
              />
            </p>
          </div>
          <Cta href={quoteHref}>
            <Ed c={c} k="about.close.cta" d="Request a quote" />
          </Cta>
        </div>
      </section>
      <CustomSections page="about" />
    </>
  );
}
