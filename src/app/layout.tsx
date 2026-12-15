import type { Metadata, Viewport } from "next";
import "@fontsource/anton/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "./globals.css";
import { PublicChrome } from "@/components/site/public-chrome";
import { getContent } from "@/lib/content";
import { getBrand } from "@/lib/brand";
import { siteProfile } from "@/lib/settings";
import { effectiveSiteMode, getControl, siteIsLive } from "@/lib/control";
import { getTheme, isCustomTheme } from "@/lib/theme";
import { themeCss } from "@/lib/theme-shared";
import { sectionCss } from "@/lib/sections";
import { company, siteUrl } from "@/lib/site";
import { structuredData } from "@/lib/seo";
import { perRequest } from "@/lib/per-request";

const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BBS Rebar — rebar detailing for US & Canadian projects",
    template: "%s — BBS Rebar",
  },
  description:
    "Rebar shop drawings, placing drawings and bar information for US and Canadian projects, detailed in India to ACI 315, CRSI, ASTM and CSA A23.3 and checked by a second detailer before issue.",
  keywords: [
    "rebar shop drawings",
    "rebar detailing services",
    "bar bending schedule",
    "bar information",
    "ACI 315 detailing",
    "CSA A23.3 detailing",
    "rebar placing drawings",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "BBS Rebar — rebar detailing for US & Canadian projects",
    description:
      "Placing drawings, bar information and revisions for US and Canadian projects, detailed in India and checked before issue.",
    type: "website",
    url: siteUrl,
    siteName: company.name,
    locale: "en_US",
    images: [
      {
        url: "/brand/og-image.png",
        width: 1200,
        height: 630,
        alt: "BBS Rebar — rebar detailing for US and Canadian projects",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BBS Rebar — rebar detailing for US & Canadian projects",
    description:
      "Placing drawings, bar information and revisions for US and Canadian projects, detailed in India and checked before issue.",
    images: ["/brand/og-image.png"],
  },
  robots: { index: true, follow: true },
  authors: [{ name: "TNCS Technologies" }],
  creator: "TNCS Technologies",
  publisher: "TNCS Technologies",
  other: {
    developer: "TNCS Technologies",
    "code-credit": "Designed and developed by TNCS Technologies",
  },
};

/** A site under maintenance or frozen must not be indexed while it is down. */
export async function generateMetadata(): Promise<Metadata> {
  const control = await getControl();
  const live = siteIsLive(control);
  const indexable = live && control.features.index;
  if (live && control.features.index) return metadata;
  return {
    ...metadata,
    // Neutral titles: a visitor or a crawler never learns why the site is down
    // or that a super admin placed the hold.
    title: live ? metadata.title : "BBS Rebar — back shortly",
    robots: { index: indexable, follow: indexable },
  };
}

export async function generateViewport(): Promise<Viewport> {
  return {
    themeColor: (await getTheme()).base,
    colorScheme: "dark",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // The header, footer, theme and maintenance hold come from the database, so
  // every page (including ones with no editable copy of their own) renders per
  // request. Otherwise those pages keep whatever was live at deploy time.
  await perRequest();
  // Independent reads, sent together: online each one is a network round trip.
  const [all, { images: brand }, profile, theme, control, sectionRules] = await Promise.all([
    getContent(),
    getBrand(),
    siteProfile(),
    getTheme(),
    getControl(),
    sectionCss(),
  ]);
  const chromeCopy = Object.fromEntries(
    Object.entries(all).filter(([key]) =>
      key.startsWith("footer.") || key.startsWith("header.") || key.startsWith("nav.")
    )
  );
  const customTheme = isCustomTheme(theme);

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="bg-bg text-ink antialiased"
        data-developer="TNCS Technologies"
        suppressHydrationWarning
      >
        <style
          id="site-theme"
          dangerouslySetInnerHTML={{ __html: customTheme ? themeCss(theme) : "" }}
        />
        <style id="site-sections" dangerouslySetInnerHTML={{ __html: sectionRules }} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-accent focus:px-4 focus:py-3 focus:text-xs focus:font-semibold focus:uppercase focus:tracking-widest focus:text-accent-ink"
        >
          Skip to content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()) }}
        />
        <PublicChrome
          copy={chromeCopy}
          brand={brand}
          profile={profile}
          siteMode={effectiveSiteMode(control)}
          notice={control.site.notice}
          until={control.site.until}
          blockedPages={control.site.pages}
          assistant={control.features.assistant}
          samples={control.features.samples}
        >
          {children}
        </PublicChrome>
        <span
          aria-hidden="true"
          data-watermark="TNCS Technologies"
          className="pointer-events-none absolute left-0 top-0 h-px w-px overflow-hidden opacity-0"
        >
          Designed and developed by TNCS Technologies
        </span>
      </body>
    </html>
  );
}
