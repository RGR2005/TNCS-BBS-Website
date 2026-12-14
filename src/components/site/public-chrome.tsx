"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { MotionProvider } from "@/components/site/motion";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { VisitTracker } from "@/components/site/visit-tracker";
import { Cursor } from "@/components/site/cursor";
import { MobileCta } from "@/components/site/mobile-cta";
import { Assistant } from "@/components/site/assistant";
import { SiteLock } from "@/components/site/site-lock";
import type { Copy } from "@/lib/copy";
import type { SiteProfile } from "@/lib/settings";
import type { BrandImages } from "@/lib/brand-shared";
import type { SiteMode } from "@/lib/control-shared";
import { EMPTY_NOTICE, type NoticeFields } from "@/lib/control-shared";
import { STATIC_EXPORT } from "@/lib/static-mode";

/**
 * Public chrome around the marketing site. The admin panel runs its own shell,
 * so the header, footer and custom cursor are left out under /admin. When a
 * super administrator takes the site into maintenance or freezes it, the whole
 * public page is replaced by the lock notice; when the request lands on a page
 * that was blocked one by one, that page alone shows the same notice.
 */
export function PublicChrome({
  children,
  copy,
  brand,
  profile,
  siteMode = "live",
  notice = EMPTY_NOTICE,
  until = "",
  blockedPages = [],
  assistant = true,
  samples = false,
}: {
  children: React.ReactNode;
  copy?: Copy;
  brand?: BrandImages;
  profile?: SiteProfile;
  siteMode?: SiteMode;
  siteMessage?: string;
  notice?: NoticeFields;
  until?: string;
  blockedPages?: string[];
  assistant?: boolean;
  samples?: boolean;
}) {
  const pathname = usePathname() ?? "";
  const isAdmin = pathname.startsWith("/admin");

  // Tells the admin's visual editor that this page has finished hydrating, so
  // it can paint drafts into the frame without racing React.
  useEffect(() => {
    document.documentElement.dataset.hydrated = "1";
  }, []);

  if (isAdmin) {
    return <main id="main">{children}</main>;
  }

  const path = pathname.replace(/\/+$/, "") || "/";
  const blocked = blockedPages.some((entry) => {
    const target = entry.replace(/\/+$/, "") || "/";
    return path === target || path.startsWith(`${target}/`);
  });

  if (brand && profile && (siteMode !== "live" || blocked)) {
    const mode = siteMode === "frozen" ? "frozen" : "maintenance";
    return (
      <SiteLock
        mode={mode}
        notice={notice}
        until={siteMode !== "live" ? until : ""}
        brand={brand}
        profile={profile}
      />
    );
  }

  return (
    <MotionProvider>
      <SiteHeader copy={copy} brand={brand} samples={samples} />
      <main id="main" className="pb-16 md:pb-0">{children}</main>
      <SiteFooter copy={copy} brand={brand} profile={profile} samples={samples} />
      <MobileCta copy={copy} />
      {assistant ? (
        <Assistant contact={STATIC_EXPORT ? { email: profile?.email, phone: profile?.phone } : undefined} />
      ) : null}
      {/* Visit stats need the server; the static copy has none. */}
      {STATIC_EXPORT ? null : <VisitTracker />}
      <Cursor />
    </MotionProvider>
  );
}
