import type { SiteMode } from "@/lib/control-shared";
import type { NoticeFields } from "@/lib/control-shared";
import type { BrandImages } from "@/lib/brand-shared";
import type { SiteProfile } from "@/lib/settings-shared";
import { LockCountdown } from "@/components/site/lock-countdown";

/**
 * Full-page notice shown to visitors when the public site is out of live mode
 * or when the page they asked for is blocked. Every line comes from the super
 * admin's composer; a field left empty falls back to the default below, so the
 * screen is never blank. The wording only ever says the page is unavailable —
 * it never names a role, an account or who placed the hold.
 */

const WORDS: Record<Exclude<SiteMode, "live">, string> = {
  maintenance: "Under maintenance",
  frozen: "Temporarily offline",
};

const EYEBROW: Record<Exclude<SiteMode, "live">, string> = {
  maintenance: "Scheduled work in progress",
  frozen: "Back shortly",
};

const DEFAULTS: Record<Exclude<SiteMode, "live">, string> = {
  maintenance:
    "We are carrying out scheduled work on the site. It will be back shortly — drawings, samples and the enquiry desk all return with it.",
  frozen:
    "The site is offline for a short while. Nothing is lost; every page, drawing and form returns as soon as it is back.",
};

export function SiteLock({
  mode,
  notice,
  until = "",
  brand,
  profile,
  inline = false,
  compact = false,
}: {
  mode: Exclude<SiteMode, "live">;
  notice: NoticeFields;
  until?: string;
  brand: BrandImages;
  profile: SiteProfile;
  /** Renders in place instead of covering the viewport: used by the admin preview. */
  inline?: boolean;
  compact?: boolean;
}) {
  const eyebrow = notice.eyebrow.trim() || EYEBROW[mode];
  const title = notice.title.trim() || WORDS[mode];
  const body = notice.body.trim() || DEFAULTS[mode];
  const ctaLabel = notice.ctaLabel.trim();
  const ctaHref = notice.ctaHref.trim();

  return (
    <div
      className={
        inline
          ? "relative flex min-h-[420px] w-full flex-col items-center justify-center overflow-hidden bg-bg px-6 py-12 text-center"
          : "fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-y-auto bg-bg px-6 py-16 text-center"
      }
    >
      {notice.image.trim() ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={notice.image.trim()}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-bg/85" />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            background:
              "repeating-linear-gradient(135deg, transparent 0 34px, var(--line) 34px 35px)",
          }}
        />
      )}

      <div className="relative flex w-full max-w-2xl flex-col items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={brand.reversed} alt="" width={132} height={44} className="mb-10 h-11 w-auto" />
        <p className="t-eyebrow mb-4 text-accent">{eyebrow}</p>
        <h1
          className={`t-display mb-6 text-balance uppercase leading-none tracking-tight ${
            compact ? "text-3xl" : "text-4xl sm:text-6xl"
          }`}
        >
          {title}
        </h1>
        {until ? <LockCountdown until={until} /> : null}
        <p className="t-body mb-4 max-w-xl text-balance text-muted">{body}</p>
        {notice.note.trim() ? (
          <p className="mb-8 max-w-lg text-[13px] leading-relaxed text-faint">{notice.note.trim()}</p>
        ) : null}

        {ctaLabel && ctaHref ? (
          <a href={ctaHref} className="mb-8 inline-flex items-center gap-2 border border-accent bg-accent px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-bg transition-opacity hover:opacity-90">
            {ctaLabel}
          </a>
        ) : null}

        {notice.showContact ? (
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-line pt-8 text-sm text-muted">
            {profile.email ? (
              <a href={profile.emailHref || `mailto:${profile.email}`} className="hover:text-ink">
                {profile.email}
              </a>
            ) : null}
            {profile.phone ? (
              <a href={profile.phoneHref || `tel:${profile.phone}`} className="hover:text-ink">
                {profile.phone}
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
