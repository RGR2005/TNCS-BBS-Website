import type { MetadataRoute } from "next";
import { sitemapEntries } from "@/lib/seo-routes";

// Live server only; the static export swaps in scripts/static-export/sitemap.ts.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return sitemapEntries();
}
