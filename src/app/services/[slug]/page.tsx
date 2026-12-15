import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/page-hero";
import { Cta, Eyebrow, CheckMark } from "@/components/site/ui";
import { ServiceDocuments } from "@/components/site/service-documents";
import { QuickEstimator, EstimatorMethod } from "@/components/site/quick-estimator";
import { Ed } from "@/components/site/editable";
import { services, getService } from "@/lib/services";
import { documentsForCategories } from "@/lib/sample-docs";
import { getContent } from "@/lib/content";
import { perRequest } from "@/lib/per-request";
import { t } from "@/lib/copy";
import { quoteHref } from "@/lib/site";

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return { title: "Service not found" };
  const c = await getContent();
  return {
    title: t(c, `service.${slug}.title`, service.title),
    description: t(c, `service.${slug}.lead`, service.lead),
  };
}

export default async function ServicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await perRequest();
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  const c = await getContent();
  const k = `service.${slug}`;
  const next = services.filter((s) => s.slug !== slug);
  const library = await documentsForCategories(service.categories);

  const estimateCta = (
    <div>
      <p className="mb-4 max-w-[44ch] text-[12px] leading-relaxed text-muted">
        <Ed
          c={c}
          k={`${k}.estimate.request`}
          d="Send your structural drawings, specifications, addenda and bid deadline. Tell us which areas to include and whether you prefer US or metric units."
        />
      </p>
      <Cta href="/contact#quote">
        <Ed c={c} k={`${k}.estimate.cta`} d="Request a rebar estimate" />
      </Cta>
    </div>
  );

  return (
    <>
      <PageHero
        eyebrow={
          <span data-field={`${k}.hero.eyebrow`}>
            {t(c, `${k}.hero.eyebrow`, `Service ${service.no} — ${service.short}`)}
          </span>
        }
        title={<span data-field={`${k}.title`}>{t(c, `${k}.title`, service.title)}</span>}
        lead={<span data-field={`${k}.lead`}>{t(c, `${k}.lead`, service.lead)}</span>}
        trail={[
          { label: "Home", href: "/" },
          { label: "Services", href: "/services" },
          { label: t(c, `${k}.short`, service.short) },
        ]}
        aside={
          <dl className="grid grid-cols-3 gap-4 border-t border-line pt-4">
            {service.facts.map((m, i) => (
              <div key={m.label}>
                <dd
                  className="font-display text-lg leading-tight text-ink"
                  data-field={`${k}.fact.${i}.value`}
                >
                  {t(c, `${k}.fact.${i}.value`, m.value)}
                </dd>
                <dt
                  className="mt-1.5 text-[11px] leading-snug text-faint"
                  data-field={`${k}.fact.${i}.label`}
                >
                  {t(c, `${k}.fact.${i}.label`, m.label)}
                </dt>
              </div>
            ))}
          </dl>
        }
      />

      <section className="shell grid items-start gap-12 py-16 md:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="min-w-0 lg:sticky lg:top-24">
          <ServiceDocuments
            copy={c}
            groups={library.groups.map((group) => ({
              slug: group.category.slug,
              name: t(c, `service.category.${group.category.slug}.name`, group.category.name),
              sets: group.sets,
            }))}
            caption={t(c, `${k}.caption`, "Demonstration sheet — not issued for construction.")}
            captionField={`${k}.caption`}
          />
        </div>
        <div className="min-w-0">
          <Eyebrow>
            <Ed c={c} k={`${k}.work.eyebrow`} d="The work" />
          </Eyebrow>
          <div className="mt-5 space-y-5 text-[15px] leading-[1.7] text-muted md:text-base">
            {service.intro.map((para, i) => (
              <p key={i} data-field={`${k}.intro.${i}`}>
                {t(c, `${k}.intro.${i}`, para)}
              </p>
            ))}
          </div>

          <h2 className="t-h3 mt-10 text-ink">
            <Ed c={c} k={`${k}.scope.heading`} d="What you get" />
          </h2>
          <ul className="mt-4 grid gap-0 border-t border-line sm:grid-cols-2 sm:gap-x-8">
            {service.scope.map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-3 border-b border-line py-3.5 text-[13px] leading-snug text-ink-2"
              >
                <span className="mt-0.5 shrink-0 text-accent">
                  <CheckMark size={12} />
                </span>
                <span data-field={`${k}.scope.${i}`}>{t(c, `${k}.scope.${i}`, item)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="shell py-16 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <Eyebrow>
              <Ed c={c} k={`${k}.spec.eyebrow`} d="On the drawing" />
            </Eyebrow>
            <h2 className="t-h2 mt-4 max-w-[16ch] text-ink">
              <Ed c={c} k={`${k}.spec.heading`} d="What the deliverable carries." />
            </h2>
          </div>
          <dl className="border-t border-line">
            {service.specs.map(([label, value], i) => (
              <div
                key={label}
                className="grid gap-1 border-b border-line py-4 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-6"
              >
                <dt className="t-label pt-0.5 text-faint" data-field={`${k}.spec.${i}.label`}>
                  {t(c, `${k}.spec.${i}.label`, label)}
                </dt>
                <dd className="text-sm text-ink-2" data-field={`${k}.spec.${i}.value`}>
                  {t(c, `${k}.spec.${i}.value`, value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {service.slug === "bar-bending-schedules" ? (
        <section id="estimator" className="scroll-mt-24 border-t border-line bg-bg-deep">
          <div className="shell grid gap-10 py-14 md:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
            <div className="order-2 min-w-0 lg:order-1">
              <QuickEstimator copy={c} />
            </div>
            <div className="order-3 mt-1 lg:hidden">{estimateCta}</div>
            <div className="order-1 lg:order-2">
              <Eyebrow>
                <Ed c={c} k={`${k}.estimate.eyebrow`} d="Inside the estimate" />
              </Eyebrow>
              <h2 className="t-h2 mt-4 max-w-[17ch] text-ink">
                <Ed c={c} k={`${k}.estimate.heading`} d="The numbers before the sheet." />
              </h2>
              <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-muted">
                <Ed
                  c={c}
                  k={`${k}.estimate.lead`}
                  d="We measure rebar quantities from your structural drawings so you can price a bid, compare project areas and see what changed after an addendum."
                />
              </p>
              <div className="mt-8">
                <EstimatorMethod copy={c} />
              </div>
              <p className="mt-4 max-w-[46ch] text-[11px] leading-relaxed text-faint">
                <Ed
                  c={c}
                  k={`${k}.estimate.note`}
                  d="Demonstration figures only. Unit weights are ASTM A615 nominal; an issued estimate follows the project's bar list, grades and the engineer's hook and lap details."
                />
              </p>
              <div className="mt-6 hidden lg:block">{estimateCta}</div>
            </div>
          </div>

          <div className="shell border-t border-line py-12 md:py-16">
            <p className="t-label text-faint">
              <Ed c={c} k={`${k}.estimate.views.label`} d="What the take-off answers" />
            </p>
            <div className="mt-6 grid gap-8 sm:grid-cols-3 sm:gap-6">
              <div>
                <p className="tnum font-display text-[12px] tracking-[0.1em] text-accent">01</p>
                <h3 className="mt-2 font-display text-[1.05rem] uppercase leading-tight text-ink">
                  <Ed c={c} k={`${k}.estimate.view0.title`} d="By element" />
                </h3>
                <p className="mt-2 max-w-[32ch] text-[13px] leading-relaxed text-muted">
                  <Ed
                    c={c}
                    k={`${k}.estimate.view0.body`}
                    d="Foundations, walls and slabs"
                  />
                </p>
              </div>
              <div>
                <p className="tnum font-display text-[12px] tracking-[0.1em] text-accent">02</p>
                <h3 className="mt-2 font-display text-[1.05rem] uppercase leading-tight text-ink">
                  <Ed c={c} k={`${k}.estimate.view1.title`} d="By bar size" />
                </h3>
                <p className="mt-2 max-w-[32ch] text-[13px] leading-relaxed text-muted">
                  <Ed
                    c={c}
                    k={`${k}.estimate.view1.body`}
                    d="Estimated length and weight"
                  />
                </p>
              </div>
              <div>
                <p className="tnum font-display text-[12px] tracking-[0.1em] text-accent">03</p>
                <h3 className="mt-2 font-display text-[1.05rem] uppercase leading-tight text-ink">
                  <Ed c={c} k={`${k}.estimate.view2.title`} d="By revision" />
                </h3>
                <p className="mt-2 max-w-[32ch] text-[13px] leading-relaxed text-muted">
                  <Ed
                    c={c}
                    k={`${k}.estimate.view2.body`}
                    d="Changes in estimated quantities"
                  />
                </p>
              </div>
            </div>

            <div className="mt-12 grid gap-10 border-t border-line pt-10 md:grid-cols-2 md:gap-16">
              <div>
                <h3 className="t-h3 text-ink">
                  <Ed c={c} k={`${k}.estimate.how.title`} d="How we estimate" />
                </h3>
                <p className="mt-3 max-w-[46ch] text-[14px] leading-[1.75] text-muted">
                  <Ed
                    c={c}
                    k={`${k}.estimate.how.body`}
                    d="We review the bid drawings, specifications and addenda, then measure rebar by structural element and bar size. We flag missing details and record assumptions that affect the total."
                  />
                </p>
              </div>
              <div>
                <h3 className="t-h3 text-ink">
                  <Ed c={c} k={`${k}.estimate.get.title`} d="What you get" />
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {[
                    "Quantity takeoff by element and bar size",
                    "Weight summary in US or metric units",
                    "Scope notes, exclusions and open questions",
                    "Quantity changes for revised bid documents",
                  ].map((line, i) => (
                    <li key={line} className="flex gap-3 text-[13px] leading-relaxed text-muted">
                      <span className="mt-1 shrink-0 text-accent">
                        <CheckMark size={11} />
                      </span>
                      <Ed c={c} k={`${k}.estimate.get${i}`} d={line} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="border-t border-line">
        {next.length > 0 ? (
          <div className="shell flex flex-wrap gap-x-10 gap-y-3 border-t border-line py-6">
            <span className="t-label text-faint">
              <Ed c={c} k={`${k}.also`} d="Also" />
            </span>
            {next.map((s) => (
              <a key={s.slug} href={`/services/${s.slug}`} className="link-line t-label text-accent hover:text-ink">
                {s.title}
              </a>
            ))}
            <a href="/standards" className="link-line t-label text-muted hover:text-ink">
              Standards we draw to
            </a>
          </div>
        ) : null}
      </section>

      <section className="border-t border-line bg-bg-deep">
        <div className="shell flex flex-col items-start gap-6 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="t-h2 max-w-[24ch] text-ink">
              <Ed c={c} k={`${k}.close.heading`} d="Send a drawing set for this scope." />
            </h2>
            <p className="mt-3 max-w-[46ch] text-sm text-muted">
              <Ed
                c={c}
                k={`${k}.close.lead`}
                d="Tell us the project, the code and the deadline. The reply names what can be done, what is missing and when it would start."
              />
            </p>
          </div>
          <Cta href={quoteHref}>
            <Ed c={c} k={`${k}.close.cta`} d="Request a quote" />
          </Cta>
        </div>
      </section>
    </>
  );
}
