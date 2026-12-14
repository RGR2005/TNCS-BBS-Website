import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getControl } from "@/lib/control";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  // The super admin can pull the site out of search engines without closing it:
  // the whole tree becomes disallow, including the sitemap reference.
  if (!getControl().features.index) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
