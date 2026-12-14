import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/site/ui";
import { BentBarLockup, MarkPlate } from "@/components/site/bent-bar-mark";
import { MarkInPlace } from "@/components/site/mark-in-place";
import { MarkWorkbench } from "@/components/site/mark-workbench";
import { MARK_BENDS, MARK_GEOMETRY, MARK_VERSIONS } from "@/lib/bent-bar";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mark 01 · The Bent Bar Monogram",
  description:
    "The BBS Rebar mark drawn as one bar path with 90°, 180° and 135° bends: its geometry, five versions, clear space and how it replaces the header lockup.",
  alternates: { canonical: `${siteUrl}/brand` },
  openGraph: {
    title: "Mark 01 · The Bent Bar Monogram",
    description:
      "One bar path, real bend radii, one weight. The BBS Rebar mark and how it goes live on the site.",
    url: `${siteUrl}/brand`,
    type: "article",
  },
};

const ITEMS = [
  "Continuous bar path, bend radii drawn to scale",
  "Single-colour and reversed versions built first, not traced later",
  "Wordmark locked beneath with fixed clear space",
];

const SPEC: [string, string][] = [
  ["Bar width", `${MARK_GEOMETRY.bar} u`],
  ["Bend radius", `${MARK_GEOMETRY.bendRadius} u · ${(MARK_GEOMETRY.bendRadius / MARK_GEOMETRY.bar).toFixed(2)} × bar`],
  ["Bowl pitch", `${MARK_GEOMETRY.bowlPitch} u`],
  ["Bar advance", `${MARK_GEOMETRY.advance} u`],
  ["Overall", `${MARK_GEOMETRY.box.w} × ${MARK_GEOMETRY.box.h} u`],
  ["Turns", MARK_BENDS.map((bend) => bend.angle).join(" · ")],
];

const ADOPTION = [
  {
    n: "01",
    title: "Take the file",
    body: "Copy the SVG at the size you need, or download the PNG lockup that carries the wordmark.",
  },
  {
    n: "02",
    title: "Upload it in the brand panel",
    body: "Header lockup, light-on-dark and mark-only are three slots. An upload in a slot replaces that slot on the next request.",
  },
  {
    n: "03",
    title: "Check the header and the tab",
    body: "The header, the footer and the browser tab read the same three slots, so one upload covers every page.",
  },
];

function SectionHead({ n, title, id }: { n: string; title: string; id?: string }) {
  return (
    <div id={id} className="scroll-mt-24">
      <p className="sheet-eyebrow text-[var(--sheet-accent)]">{n}</p>
      <h2 className="sheet-h2 mt-2">{title}</h2>
    </div>
  );
}

export default function BrandPage() {
  const primary = MARK_VERSIONS[0];
  return (
    <article className="sheet">
      <section className="shell pt-[104px] pb-14 md:pt-[132px] md:pb-20">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--sheet-muted)]">
          <Link href="/" className="hover:text-[var(--sheet-accent)]">
            Home
          </Link>
          <span aria-hidden>/</span>
          <span>Brand</span>
        </nav>

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)] lg:items-start lg:gap-16">
          <div>
            <p className="sheet-eyebrow text-[var(--sheet-accent)]">BBS Rebar · Mark 01</p>
            <h1 className="sheet-h1 mt-4">
              Three bends.
              <br />
              One mark.
            </h1>
            <p className="sheet-lede mt-6 max-w-[47ch]">
              The initials are set as a single bar path with 90° and 135° bends and a hook tail, drawn
              on the same geometry the detailing team cuts to. One weight, flat fill, no gradient — it
              prints at 1/2 in and still reads at 130 ft on a site board.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/admin/brand" className="sheet-btn sheet-btn-primary">
                Set as the primary mark
                <ArrowRight size={14} />
              </Link>
              <a href="#workbench" className="sheet-btn">
                Open the workbench
              </a>
            </div>
            <p className="mt-3 max-w-[54ch] sheet-note leading-relaxed text-[var(--sheet-muted)]">
              The first button opens the brand panel and asks for the owner sign-in. The live site
              keeps the approved copper lockup until a file is uploaded there.
            </p>

            <ol className="mt-10 border-t border-[var(--sheet-line)]">
              {ITEMS.map((item, index) => (
                <li
                  key={item}
                  className="flex gap-4 border-b border-[var(--sheet-line)] py-3.5 text-[13.5px] leading-snug"
                >
                  <span className="font-mono text-[11px] text-[var(--sheet-accent)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <MarkPlate />
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 sheet-note leading-relaxed text-[var(--sheet-muted)]">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.14em] text-[var(--sheet-ink)]">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--sheet-accent)]" />
                Alternate
              </span>
              <span>Not on the live site. The approved copper lockup is still in the header.</span>
            </p>
          </div>
        </div>
      </section>

      <section className="shell border-t border-[var(--sheet-line)] py-14 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            <SectionHead n="01 · Geometry" title="Drawn to the bar, not to a curve." />
            <p className="sheet-lede mt-5 max-w-[52ch]">
              Every leg is a whole number of bar widths and every turn is a real bend radius, so the
              mark can be re-cut at any size without redrawing it. The three callouts on the plate are
              the only turns in the path.
            </p>
            <p className="sheet-lede mt-4 max-w-[52ch]">
              On the 192 u plate 1 u reads as 1/192 of the plate: at print size the bar is 1/2 in wide and a bend
              radius 5/8 in, and the same path scales up to a hoarding without changing proportion.
            </p>
          </div>
          <dl className="self-start border-t border-[var(--sheet-line)]">
            {SPEC.map(([label, value]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-6 border-b border-[var(--sheet-line)] py-3"
              >
                <dt className="text-[11px] uppercase tracking-[0.14em] text-[var(--sheet-muted)]">{label}</dt>
                <dd className="font-mono text-[12.5px] text-[var(--sheet-ink)]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="shell border-t border-[var(--sheet-line)] py-14 md:py-20">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <SectionHead n="02 · Versions" title="Five ways to set the same path." />
            <p className="sheet-lede mt-4 max-w-[54ch]">
              Pick a version, then a size: 1/2 in for a title block, 120 px for a screen, 420 px for a
              site board. The lockup redraws at that width, and the copy button hands you the vector.
            </p>
          </div>
          <p className="sheet-note uppercase tracking-[0.14em] text-[var(--sheet-muted)]">
            Ember <span className="text-[var(--sheet-accent)]">#B02F16</span> · Ink{" "}
            <span className="text-[var(--sheet-ink)]">#171A1C</span> · Bone #F4F1EA
          </p>
        </div>
        <div className="mt-8">
          <MarkWorkbench />
        </div>
      </section>

      <section className="shell border-t border-[var(--sheet-line)] py-14 md:py-20">
        <SectionHead n="03 · In place" title="A drawing cell, a hoarding, a letter." />
        <p className="sheet-lede mt-4 max-w-[56ch]">
          Each layout below is drawn for this sheet; the lockup inside it is the exported PNG master,
          placed at the size that layout would use.
        </p>
        <div className="mt-8">
          <MarkInPlace />
        </div>
      </section>

      <section className="shell border-t border-[var(--sheet-line)] py-14 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16">
          <div>
            <SectionHead n="04 · Clear space" title="One bar of air on every side." />
            <div className="mt-7 inline-block border border-dashed border-[var(--sheet-line-strong)] p-[15px]">
              <BentBarLockup version={primary} width={240} title="BBS Rebar lockup with one bar width of clear space" />
            </div>
            <p className="mt-3 sheet-note uppercase tracking-[0.14em] text-[var(--sheet-muted)]">
              Dashed line = clear space, 12 u
            </p>
          </div>
          <ul className="self-start border-t border-[var(--sheet-line)]">
            {[
              ["Minimum size", "1/2 in wide for print, 96 px for screen; below that the hook closes up."],
              ["Clear space", "One bar width on all four sides, and the same gap between mark and wordmark."],
              ["Colour", "Ember, ink or bone only. No gradients, outlines or drop shadows on the bar."],
              ["Single colour first", "The knock-out version is built from the same path, not traced from the colour one."],
            ].map(([title, body]) => (
              <li key={title} className="border-b border-[var(--sheet-line)] py-3.5">
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--sheet-ink)]">
                  {title}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--sheet-muted)]">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="shell border-t border-[var(--sheet-line)] py-14 md:py-20">
        <SectionHead n="05 · Adoption" title="Three steps, and nothing moves before step two." />
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {ADOPTION.map((step) => (
            <div key={step.n} className="sheet-card p-5">
              <p className="font-mono text-[11px] text-[var(--sheet-accent)]">{step.n}</p>
              <p className="mt-2 text-[14px] font-semibold">{step.title}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--sheet-muted)]">{step.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/admin/brand" className="sheet-btn sheet-btn-primary">
            Set as the primary mark
            <ArrowRight size={14} />
          </Link>
          <a href="#workbench" className="sheet-btn">
            Back to the workbench
          </a>
        </div>
      </section>

      <div className="border-t border-[var(--sheet-line)]">
        <div className="shell flex flex-col gap-2 py-6 text-[11px] uppercase tracking-[0.14em] text-[var(--sheet-muted)] sm:flex-row sm:items-center sm:justify-between">
          <span>Mark 01 · Bent bar monogram · Revision A</span>
          <span>BBS Rebar · India</span>
        </div>
      </div>
    </article>
  );
}
