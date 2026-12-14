import Link from "next/link";
import { t, type Copy } from "@/lib/copy";
import { FALLBACK_PROFILE, type SiteProfile } from "@/lib/settings-shared";
import { SocialLinks } from "./social-links";
import type { BrandImages } from "@/lib/brand-shared";
import { LogoLockup } from "./logo";
import { quoteHref } from "@/lib/site";
import { AssistantTrigger } from "./assistant";

const COLUMNS = [
  {
    title: "Services",
    key: "services",
    links: [
      { label: "Rebar shop drawings", href: "/services/rebar-shop-drawings" },
      { label: "Bar information & schedules", href: "/services/bar-bending-schedules" },
      { label: "Revisions & updates", href: "/services#revisions" },
      { label: "All services", href: "/services" },
    ],
  },
  {
    title: "Samples",
    key: "work",
    links: [
      { label: "Drawing samples", href: "/samples" },
      { label: "Standards we draw to", href: "/standards" },
    ],
  },
  {
    title: "Company",
    key: "company",
    links: [
      { label: "Who we are", href: "/about" },
      { label: "How we work", href: "/about#how-we-work" },
      { label: "Contact", href: "/contact" },
      { label: "Request a quote", href: quoteHref },
    ],
  },
];

function linkKey(href: string): string {
  return `footer.link.${href.replace(/^\//, "").replace(/#.*$/, "").replace(/\//g, "-")}`;
}

export function SiteFooter({
  copy,
  brand,
  profile,
  samples = false,
}: {
  copy?: Copy;
  brand?: BrandImages;
  profile?: SiteProfile;
  samples?: boolean;
}) {
  const site = profile ?? FALLBACK_PROFILE;
  return (
    <footer className="relative overflow-hidden border-t border-line bg-bg-deep pb-16 md:pb-0">
      <div className="shell grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.15fr_1fr_1fr_1fr]">
        <div>
          <LogoLockup
            className="w-fit"
            imgClassName="h-11 w-auto sm:h-12"
            brand={brand}
          />
          <p className="mt-5 max-w-[32ch] text-sm leading-relaxed text-muted">
            <span data-field="footer.brand">
              {t(
                copy,
                "footer.brand",
                "Rebar shop drawings, placing drawings and bar information for rebar fabricators, structural engineers and concrete contractors in the United States and Canada."
              )}
            </span>
          </p>
          <address className="mt-5 not-italic text-[13px] leading-relaxed text-faint">
            <span data-field="footer.address">
              {t(copy, "footer.address", site.address || "India")}
            </span>
            {site.email ? (
              <>
                <br />
                <a
                  href={site.emailHref || `mailto:${site.email}`}
                  className="text-ink-2 underline-offset-4 hover:text-accent hover:underline"
                >
                  <span data-field="footer.email">{t(copy, "footer.email", site.email)}</span>
                </a>
              </>
            ) : null}
            {site.emails.slice(1).map((entry) => (
              <span key={`email-${entry.value}`} className="block">
                <a
                  href={`mailto:${entry.value}`}
                  className="text-ink-2 underline-offset-4 hover:text-accent hover:underline"
                >
                  {entry.value}
                </a>
                {entry.label ? (
                  <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-faint">
                    {entry.label}
                  </span>
                ) : null}
              </span>
            ))}
            {site.phone ? (
              <>
                <br />
                <a
                  href={site.phoneHref || `tel:${site.phone.replace(/[^+\d]/g, "")}`}
                  className="text-ink-2 underline-offset-4 hover:text-accent hover:underline"
                >
                  <span data-field="footer.phone">{t(copy, "footer.phone", site.phone)}</span>
                </a>
              </>
            ) : null}
            {site.phones.slice(1).map((entry) => (
              <span key={`phone-${entry.value}`} className="block">
                <a
                  href={`tel:${entry.value.replace(/[^\d+]/g, "")}`}
                  className="text-ink-2 underline-offset-4 hover:text-accent hover:underline"
                >
                  {entry.value}
                </a>
                {entry.label ? (
                  <span className="ml-2 text-[10px] uppercase tracking-[0.14em] text-faint">
                    {entry.label}
                  </span>
                ) : null}
              </span>
            ))}
          </address>
          <div className="footer-desk mt-6">
            <p className="t-label text-faint">
              <span data-field="footer.assist.label">
                {t(copy, "footer.assist.label", "Ask before you send")}
              </span>
            </p>
            <p className="mt-2 max-w-[30ch] text-[12px] leading-relaxed text-muted">
              <span data-field="footer.assist.body">
                {t(
                  copy,
                  "footer.assist.body",
                  "Site answers on services, samples, standards and what to send. Automated, no account."
                )}
              </span>
            </p>
            <AssistantTrigger className="footer-assist mt-3" />
          </div>
          <SocialLinks links={site.socials} className="mt-5" />
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="t-label text-faint">
              <span data-field={`footer.col.${col.key}`}>
                {t(copy, `footer.col.${col.key}`, col.title)}
              </span>
            </p>
            <ul className="mt-4">
              {col.links
                .filter((link) => samples || link.href !== "/samples")
                .map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex min-h-9 items-center text-[13px] text-ink-2 transition-colors hover:text-accent"
                  >
                    <span data-field={linkKey(link.href)}>
                      {t(copy, linkKey(link.href), link.label)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="relative shell overflow-hidden">
        <div
          aria-hidden
          className="ghost-wordmark pointer-events-none select-none whitespace-nowrap font-display text-[16.5vw] leading-[0.78] tracking-[-0.01em] text-ink/[0.05]"
        />
      </div>

      <div className="shell flex flex-col gap-3 border-t border-line py-5 text-[11px] text-faint sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()}{" "}
          <span data-field="footer.legal">{t(copy, "footer.legal", site.name)}</span>.{" "}
          <span data-field="footer.place" className="ml-1">
            {t(copy, "footer.place", "Studio in India.")}
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/brand" className="hover:text-accent">
            Brand · Mark 01
          </Link>
          <span data-field="footer.codes">
            {t(copy, "footer.codes", "ACI 315 · CRSI · ASTM · CSA A23.3")}
          </span>
          <a href="#top" className="flex items-center gap-1.5 hover:text-accent">
            <span data-field="footer.top">{t(copy, "footer.top", "Top")}</span>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
              <path d="M5 9V1M1 5l4-4 4 4" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
