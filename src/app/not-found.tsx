import Link from "next/link";
import { Cta } from "@/components/site/ui";

export default function NotFound() {
  return (
    <section className="relative overflow-hidden border-b border-line pt-[92px] md:pt-[112px]">
      <div className="pointer-events-none absolute inset-0 opacity-60 blueprint" aria-hidden />
      <div className="relative shell py-20 md:py-28">
        <p className="t-eyebrow flex items-center gap-3 text-accent">
          <span className="inline-block h-1.5 w-1.5 bg-accent" aria-hidden />
          Error 404 — drawing not found
        </p>
        <h1 className="t-display mt-5 text-[clamp(3rem,9vw,7rem)] text-ink">
          Not on the
          <br />
          mark list<span className="text-accent">.</span>
        </h1>
        <p className="mt-6 max-w-[50ch] text-[15px] leading-relaxed text-muted md:text-base">
          That page is not in this revision. The links below cover everything currently
          issued — or send drawings and we will point you to the right drawing register.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Cta href="/">Back to the plant</Cta>
          <Cta href="/projects" variant="ghost">
            Drawing folder
          </Cta>
        </div>
        <nav aria-label="Site sections" className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6">
          {[
            ["Services", "/services"],
            ["Plant", "/plant"],
            ["About", "/about"],
            ["How we work", "/process"],
            ["Contact", "/contact"],
          ].map(([label, href]) => (
            <Link key={href} href={href} className="text-[13px] text-ink-2 hover:text-accent">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
