// Copied over src/app/sitemap.ts by scripts/export-static.mjs for the static
// export only: sitemap.xml is written once at build time.
import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/lib/seo-routes";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries();
}
