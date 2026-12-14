import type { Metadata } from "next";
import Link from "next/link";
import { getEditContent } from "@/lib/content";
import { editFlag, perRequest } from "@/lib/per-request";
import { t } from "@/lib/copy";
import { Ed } from "@/components/site/editable";
import { Band } from "@/components/site/band";
import { ArrowRight, Cta, Eyebrow } from "@/components/site/ui";
import { BuildSequence } from "@/components/site/build-sequence";
import { ShopDrawing } from "@/components/site/shop-drawing";
import { DetailAnatomy } from "@/components/site/detail-anatomy";
import { CustomSections } from "@/components/site/custom-sections";
import { company, quoteHref, standardsRefs } from "@/lib/site";

export const metadata: Metadata = {
  title: "BBS Rebar — Rebar detailing for US & Canadian projects",
  description:
    "Rebar shop drawings, placing drawings and bar information, detailed in India for projects across the United States and Canada. Demonstration drawings available to review.",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await perRequest();
  const c = await getEditContent(await editFlag(searchParams));

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div aria-hidden className="grid-veil pointer-events-none absolute inset-0" />
        <div className="shell relative grid gap-10 pb-14 pt-[92px] md:pb-20 md:pt-[112px] lg:grid-cols-[1.05fr_0.95fr] lg:items-end lg:gap-16 lg:pb-24">
          <div>
            <Eyebrow>
              <span data-field="home.hero.eyebrow">
                {t(c, "home.hero.eyebrow", "Rebar drawings · BBS · Take-off")}
              </span>
            </Eyebrow>
            <h1 className="t-display mt-5 text-[clamp(2.35rem,5vw,4.6rem)] text-ink sm:text-[clamp(2.35rem,7vw,4.6rem)] lg:text-[clamp(2.35rem,5.1vw,4.6rem)]">
              <span data-field="home.hero.line1" className="display-line">
                {t(c, "home.hero.line1", "Every bar validated.")}
              </span>
              <span data-field="home.hero.line2" className="display-line">
                {t(c, "home.hero.line2", "Every length")}
              </span>
              <span data-field="home.hero.line3" className="display-line display-line-dot">
                {t(c, "home.hero.line3", "checked")}
              </span>
            </h1>
            <p className="t-lead mt-6 max-w-[56ch] text-muted" data-field="home.hero.body">
              {t(
                c,
                "home.hero.body",
                "Rebar shop drawings, bar bending schedules and take-offs for construction teams in the US & Canada — detailed to ACI 315, CRSI and CSA A23.3, checked twice before they leave the studio."
              )}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Cta href={quoteHref}>
                <Ed c={c} k="home.hero.cta" d="Request a quote" />
              </Cta>
              <Cta href="/services/rebar-shop-drawings" variant="ghost">
                <Ed c={c} k="home.hero.cta2" d="Explore drawing samples" />
              </Cta>
            </div>
            <dl className="mt-10 grid max-w-[34rem] grid-cols-2 gap-x-8 border-t border-line pt-4 sm:grid-cols-3">
              <div>
                <dt className="t-label text-faint">
                  <Ed c={c} k="home.hero.fact.0.label" d="Studio" />
                </dt>
                <dd className="mt-1 text-sm text-ink-2">
                  <Ed c={c} k="home.hero.fact.0.value" d={company.location} />
                </dd>
              </div>
              <div>
                <dt className="t-label text-faint">
                  <Ed c={c} k="home.hero.fact.1.label" d="Markets" />
                </dt>
                <dd className="mt-1 text-sm text-ink-2">
                  <Ed c={c} k="home.hero.fact.1.value" d="United States, Canada" />
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="t-label text-faint">
                  <Ed c={c} k="home.hero.fact.2.label" d="Drawn to" />
                </dt>
                <dd className="mt-1 text-sm text-ink-2">
                  <Ed c={c} k="home.hero.fact.2.value" d="ACI 315 · CRSI · CSA A23.3" />
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative">
            <ShopDrawing className="mx-auto max-w-[30rem] lg:mx-0 lg:ml-auto" />
            <div className="mx-auto mt-3 flex max-w-[30rem] items-baseline justify-between gap-4 lg:mx-0 lg:ml-auto">
              <p className="t-label text-faint">
                <Ed c={c} k="home.hero.detail" d="Illustrative reinforcement detail." />
              </p>
              <Link
                href="/services/rebar-shop-drawings"
                className="link-line t-label inline-flex shrink-0 text-accent hover:text-ink"
              >
                <Ed c={c} k="home.hero.figure.link" d="Open a sample sheet" />
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-bg-deep">
        <div className="shell grid gap-10 py-16 md:py-24 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Eyebrow>
              <Ed c={c} k="home.intro.eyebrow" d="Who we are" />
            </Eyebrow>
            <h2 className="t-h2 mt-4 max-w-[22ch] text-ink">
              <Ed c={c} k="home.intro.title" d="A detailing studio built around the drawing." />
            </h2>
            <Link href="/about" className="link-line t-label mt-8 text-accent hover:text-ink">
              <Ed c={c} k="home.intro.cta" d="Read who we are" />
              <ArrowRight size={12} />
            </Link>
          </div>
          <div>
            <BuildSequence />
            <p className="t-label mt-3 text-faint">
              <Ed c={c} k="home.intro.detail" d="Drag the frame. Every bar in it is a schedule line." />
            </p>
            <div className="mt-7 space-y-5 text-[15px] leading-[1.7] text-muted md:text-base">
              <p data-field="home.intro.body1">
                {t(
                  c,
                  "home.intro.body1",
                  "BBS Rebar is a rebar detailing studio based in India. We work for rebar fabricators, structural engineers and concrete contractors on projects in the United States and Canada, where the placing drawing is the document the crew actually builds from."
                )}
              </p>
              <p data-field="home.intro.body2">
                {t(
                  c,
                  "home.intro.body2",
                  "The approach is deliberately plain: read the set, list what does not reconcile, detail it to the project's code and title block, check it with a second detailer, and issue it with a transmittal. Every revision is compared against the issue it replaces."
                )}
              </p>
              <p data-field="home.intro.body3">
                {t(
                  c,
                  "home.intro.body3",
                  "Files move between the studio and the project team on a fixed rhythm. You always know which package is current, and what changed since the last one."
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line">
        <div className="shell grid gap-10 py-16 md:py-24 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Eyebrow>
              <Ed c={c} k="home.anatomy.eyebrow" d="How a detail reads" />
            </Eyebrow>
            <h2 className="t-h2 mt-4 max-w-[20ch] text-ink">
              <Ed c={c} k="home.anatomy.title" d="Every bar is named before it is cut." />
            </h2>
            <p className="mt-5 max-w-[42ch] text-[15px] leading-[1.7] text-muted md:text-base">
              <Ed
                c={c}
                k="home.anatomy.body"
                d="The same five parts appear on every placing drawing — verticals, ties, top and bottom bars and stirrups. The sequence here is the order a detailer checks them before the sheet is issued."
              />
            </p>
            <Link href="/standards" className="link-line t-label mt-7 inline-flex text-accent hover:text-ink">
              <Ed c={c} k="home.anatomy.cta" d="The standards behind it" />
              <ArrowRight size={12} />
            </Link>
          </div>
          <DetailAnatomy />
        </div>
      </section>

      <section className="border-b border-line bg-bg-deep">
        <div className="shell grid gap-10 py-16 md:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <Eyebrow>
              <Ed c={c} k="home.quality.eyebrow" d="Quality & standards" />
            </Eyebrow>
            <h2 className="t-h2 mt-4 max-w-[20ch] text-ink">
              <Ed c={c} k="home.quality.title" d="Checked before it leaves, not after it lands." />
            </h2>
            <p className="mt-5 max-w-[46ch] text-[15px] leading-[1.7] text-muted">
              <Ed
                c={c}
                k="home.quality.body"
                d="Every sheet is checked by a second detailer against the structural drawings and the model. The codes below are read for what they actually govern on a rebar package."
              />
            </p>
            <Link href="/standards" className="link-line t-label mt-8 text-accent hover:text-ink">
              <Ed c={c} k="home.quality.cta" d="Standards we draw to" />
              <ArrowRight size={12} />
            </Link>
          </div>
          <dl className="grid border-t border-line sm:grid-cols-2">
            {standardsRefs.map((ref, i) => (
              <div
                key={ref.code}
                className="border-b border-line py-5 sm:odd:pr-6 sm:even:border-l sm:even:pl-6"
              >
                <dt
                  className="font-display text-base uppercase tracking-wide text-ink"
                  data-field={`home.quality.ref.${i}.code`}
                >
                  {t(c, `home.quality.ref.${i}.code`, ref.code)}
                </dt>
                <dd
                  className="mt-2 text-[12px] leading-snug text-muted"
                  data-field={`home.quality.ref.${i}.scope`}
                >
                  {t(c, `home.quality.ref.${i}.scope`, ref.scope)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Band className="border-t border-line bg-bg-deep">
        <div className="shell flex flex-col items-start gap-8 py-16 md:flex-row md:items-end md:justify-between md:py-20">
          <div>
            <p className="t-eyebrow text-accent">
              <Ed c={c} k="home.close.eyebrow" d="Next step" />
            </p>
            <h2 className="t-h2 mt-4 max-w-[25ch] text-ink">
              <Ed
                c={c}
                k="home.close.title"
                d="Let's discuss your rebar detailing requirements."
              />
            </h2>
            <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-muted">
              <Ed
                c={c}
                k="home.close.body"
                d="Tell us the project, the code and when you need the first package. The reply names what can be done and when it would start."
              />
            </p>
          </div>
          <Cta href={quoteHref} className="shrink-0">
            <Ed c={c} k="home.close.cta" d="Request a quote" />
          </Cta>
        </div>
      </Band>
      <CustomSections page="home" />
    </>
  );
}
