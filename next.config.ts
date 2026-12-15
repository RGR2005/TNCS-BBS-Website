import type { NextConfig } from "next";

// `npm run export` builds a static site into out/ for plain web hosting
// (scripts/export-static.mjs). redirects() and headers() below only apply to
// the Node server; the static copy uses public/_redirects instead.
const demo =
  process.env.npm_lifecycle_event === "export" || process.env.DEMO_EXPORT === "1";

const nextConfig: NextConfig = {
  // Inlined into the code at build time.
  // - NEXT_PUBLIC_STATIC_EXPORT: src/lib/static-mode.ts (the static copy).
  // - BBS_HOST / BBS_SITE_ORIGIN: src/lib/storage.ts. Netlify sets NETLIFY and
  //   URL while it builds, so the online build stores uploads in Netlify Blobs.
  env: {
    NEXT_PUBLIC_STATIC_EXPORT: demo ? "1" : "",
    BBS_HOST: process.env.NETLIFY ? "netlify" : "",
    BBS_SITE_ORIGIN: process.env.URL || "",
  },
  // A second package-lock.json in the parent folder otherwise makes Next pick
  // the wrong project root.
  turbopack: { root: process.cwd() },
  allowedDevOrigins: [
    "*.vercel.run",
    "*.p4.mlaiworld.com",
    "preview-check.vercel.run",
    "localhost",
    "127.0.0.1",
  ],
  output: demo ? "export" : undefined,
  // The export moves the admin out of src/app, which breaks imports in admin
  // components. scripts/export-static.mjs type-checks the full project first.
  typescript: { ignoreBuildErrors: demo },
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  images: { unoptimized: true },
  async redirects() {
    return [
      { source: "/process", destination: "/about#how-we-work", permanent: true },
      { source: "/coverage", destination: "/about#markets", permanent: true },
      { source: "/who-we-are", destination: "/about", permanent: true },
      { source: "/projects", destination: "/samples", permanent: true },
      { source: "/projects/:slug", destination: "/samples", permanent: true },
      { source: "/drawings", destination: "/samples/continuous-footing", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
