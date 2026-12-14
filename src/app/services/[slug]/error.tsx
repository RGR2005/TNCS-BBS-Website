"use client";

import { Cta } from "@/components/site/ui";

/**
 * The service page itself is fine; the library read behind it failed. Give the
 * reader the same band system as the page and a way back in, instead of a raw
 * Next error screen on a public URL.
 */
export default function ServiceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line pt-[92px] md:pt-[112px]">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60 blueprint" />
      <div className="shell relative py-20 md:py-28">
        <p className="t-eyebrow flex items-center gap-3 text-accent">
          <span aria-hidden className="inline-block h-1.5 w-1.5 bg-accent" />
          Library unreachable
        </p>
        <h1 className="t-display mt-5 text-[clamp(2.4rem,7vw,5rem)] text-ink">
          The set could not be
          <br />
          read<span className="text-accent">.</span>
        </h1>
        <p className="mt-6 max-w-[52ch] text-[15px] leading-relaxed text-muted md:text-base">
          The page loaded, but the drawing library behind it did not answer. Try again — if it
          stays down, ask the desk and the sheets are sent directly.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">
            Try again
          </button>
          <Cta href="/contact" variant="ghost">
            Ask the desk
          </Cta>
        </div>
        {error.digest ? (
          <p className="mt-8 text-[11px] uppercase tracking-[0.14em] text-faint">
            Reference {error.digest}
          </p>
        ) : null}
      </div>
    </section>
  );
}
