import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { services } from "@/lib/services";
import { listFolders, publishedFolders } from "@/lib/media";
import { getControl } from "@/lib/control";

/**
 * robots.txt and sitemap.xml. src/app/robots.ts and sitemap.ts serve them per
 * request on the live server; the static export writes them once at build
 * (scripts/static-export/).
 */

export async function robotsRules(): Promise<MetadataRoute.Robots> {
  // The super admin can pull the site out of search engines without closing it:
  // the whole tree becomes disallow, including the sitemap reference.
  if (!(await getControl()).features.index) {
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

const staticRoutes: {
  path: string;
  priority: number;
  changeFrequency: "weekly" | "monthly" | "yearly";
}[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/about", priority: 0.9, changeFrequency: "monthly" },
  { path: "/services", priority: 0.9, changeFrequency: "monthly" },
  { path: "/samples", priority: 0.9, changeFrequency: "weekly" },
  { path: "/standards", priority: 0.7, changeFrequency: "monthly" },
  { path: "/brand", priority: 0.4, changeFrequency: "yearly" },
  { path: "/contact", priority: 0.8, changeFrequency: "monthly" },
];

export async function sitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const samplesOn = (await getControl()).features.samples;
  const routes = staticRoutes
    .filter((route) => samplesOn || route.path !== "/samples")
    .map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const servicePages = services.map((service) => ({
    url: `${siteUrl}/services/${service.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  let folderPages: MetadataRoute.Sitemap = [];
  try {
    folderPages = samplesOn
      ? publishedFolders(await listFolders()).map((folder) => ({
          url: `${siteUrl}/samples/${folder.slug}`,
          lastModified: now,
          changeFrequency: "weekly" as const,
          priority: 0.7,
        }))
      : [];
  } catch {
    folderPages = [];
  }

  return [...routes, ...servicePages, ...folderPages];
}
