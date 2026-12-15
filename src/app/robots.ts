import type { MetadataRoute } from "next";
import { robotsRules } from "@/lib/seo-routes";

// Live server only; the static export swaps in scripts/static-export/robots.ts.
export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return robotsRules();
}
