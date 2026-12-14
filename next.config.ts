import type { NextConfig } from "next";

// `npm run export` builds a static site into out/ for plain web hosting.
const demo =
  process.env.npm_lifecycle_event === "export" || process.env.DEMO_EXPORT === "1";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "*.vercel.run",
    "*.p4.mlaiworld.com",
    "preview-check.vercel.run",
    "localhost",
    "127.0.0.1",
  ],
  output: demo ? "export" : undefined,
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
