import type { ReactNode } from "react";
import { Breadcrumb } from "./ui";
import { ParallaxLayer } from "./parallax";

export function PageHero({
  eyebrow,
  title,
  lead,
  trail,
  aside,
  children,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  trail: { label: string; href?: string }[];
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line pt-[92px] md:pt-[112px]">
      <ParallaxLayer speed={0.12} className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 opacity-60 blueprint"
          style={{
            maskImage: "radial-gradient(100% 90% at 80% 0%, black 10%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(100% 90% at 80% 0%, black 10%, transparent 72%)",
          }}
          aria-hidden
        />
      </ParallaxLayer>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(50% 60% at 88% 10%, rgba(216,168,95,0.10), transparent 70%)",
        }}
        aria-hidden
      />
      <div className="relative shell pb-10 md:pb-14">
        <Breadcrumb trail={trail} />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-16">
          <div>
            <p className="t-eyebrow rise flex items-center gap-3 text-accent" style={{ animationDelay: "60ms" }}>
              <span className="inline-block h-1.5 w-1.5 bg-accent" aria-hidden />
              {eyebrow}
            </p>
            <h1
              className="t-display rise mt-6 text-[clamp(2.4rem,5.6vw,4.8rem)] text-ink"
              style={{ animationDelay: "140ms" }}
            >
              {title}
            </h1>
            <div className="relative mt-7 h-px w-full max-w-md bg-line">
              <div className="seam absolute inset-0 origin-left bg-gradient-to-r from-accent via-accent/50 to-transparent" aria-hidden />
            </div>
          </div>
          <div className="max-w-[52ch]">
            {lead ? (
              <p className="t-lead rise" style={{ animationDelay: "240ms" }}>
                {lead}
              </p>
            ) : null}
            {aside ? (
              <div className="rise mt-6" style={{ animationDelay: "320ms" }}>
                {aside}
              </div>
            ) : null}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
