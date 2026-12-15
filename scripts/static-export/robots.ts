// Copied over src/app/robots.ts by scripts/export-static.mjs for the static
// export only: robots.txt is written once at build time.
import type { MetadataRoute } from "next";
import { robotsRules } from "@/lib/seo-routes";

export const dynamic = "force-static";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return robotsRules();
}
