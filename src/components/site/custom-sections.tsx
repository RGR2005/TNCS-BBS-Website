import { sectionsForPage } from "@/lib/custom-sections";
import { ImageSlider } from "@/components/site/image-slider";

/**
 * Sections built in the visual editor, rendered after the page's own content.
 * Text is split on blank lines into paragraphs; a slider renders its slides
 * through the client carousel. An empty body simply drops that element, so a
 * half-filled section still looks finished on the page.
 */
export async function CustomSections({ page }: { page: string }) {
  const sections = await sectionsForPage(page);
  if (sections.length === 0) return null;

  return (
    <>
      {sections.map((section) => {
        const { eyebrow, heading, body, ctaLabel, ctaHref, image, side, slides } = section.data;
        const paragraphs = body
          .split(/\n{2,}/)
          .map((part) => part.trim())
          .filter(Boolean);
        const cta =
          ctaLabel && ctaHref ? (
            <a href={ctaHref} className="btn btn-primary mt-7 inline-flex">
              {ctaLabel}
            </a>
          ) : null;

        if (section.kind === "slider") {
          return (
            <section key={section.id} id={`built-${section.id}`} className="shell py-16 md:py-20">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-8">
                <div className="max-w-2xl">
                  {eyebrow ? <p className="t-eyebrow mb-3 text-accent">{eyebrow}</p> : null}
                  {heading ? (
                    <h2 className="t-display text-3xl uppercase leading-none tracking-tight md:text-5xl">
                      {heading}
                    </h2>
                  ) : null}
                </div>
                {paragraphs.length ? (
                  <p className="max-w-md text-sm leading-relaxed text-muted">{paragraphs[0]}</p>
                ) : null}
              </div>
              <ImageSlider slides={slides} label={heading || eyebrow || "Image slider"} />
              {cta}
            </section>
          );
        }

        if (section.kind === "split") {
          return (
            <section key={section.id} id={`built-${section.id}`} className="shell py-16 md:py-20">
              <div className="grid items-center gap-10 border-t border-line pt-8 lg:grid-cols-2 lg:gap-16">
                {image ? (
                  <div
                    className={`relative aspect-[4/3] overflow-hidden border border-line bg-surface ${
                      side === "left" ? "lg:order-1" : "lg:order-2"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image} alt={heading || eyebrow || ""} className="h-full w-full object-cover" />
                  </div>
                ) : null}
                <div className={image && side === "left" ? "lg:order-2" : "lg:order-1"}>
                  {eyebrow ? <p className="t-eyebrow mb-3 text-accent">{eyebrow}</p> : null}
                  {heading ? (
                    <h2 className="t-display text-3xl uppercase leading-none tracking-tight md:text-4xl">
                      {heading}
                    </h2>
                  ) : null}
                  {paragraphs.length ? (
                    <div className="mt-5 space-y-4 text-base leading-relaxed text-muted">
                      {paragraphs.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                    </div>
                  ) : null}
                  {cta}
                </div>
              </div>
            </section>
          );
        }

        return (
          <section key={section.id} id={`built-${section.id}`} className="shell py-16 md:py-20">
            <div className="max-w-3xl border-t border-line pt-8">
              {eyebrow ? <p className="t-eyebrow mb-3 text-accent">{eyebrow}</p> : null}
              {heading ? (
                <h2 className="t-display text-3xl uppercase leading-none tracking-tight md:text-5xl">
                  {heading}
                </h2>
              ) : null}
              {paragraphs.length ? (
                <div className="mt-5 space-y-4 text-base leading-relaxed text-muted">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              ) : null}
              {cta}
            </div>
          </section>
        );
      })}
    </>
  );
}
