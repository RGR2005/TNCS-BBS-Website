// Builds the public site as plain files in out/ for Cloudflare Pages.
//
// The admin panel and the API need a running server, so they are moved out of
// src/app for the build and put back afterwards (even if the build fails).
// The watermarked sample images are written as .webp files instead.
//
//   npm run export
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const app = join(root, "src", "app");
const stash = join(root, ".export-stash");

// Server-only routes left out of the static copy. The old /projects/<slug>
// links are covered by public/_redirects instead.
// robots.ts and sitemap.ts are swapped for build-time versions, because route
// segment config has to be a literal ("force-dynamic" live, "force-static" here).
const SERVER_ONLY = ["admin", "api", "uploads", join("projects", "[slug]"), "robots.ts", "sitemap.ts"];
const templates = join(root, "scripts", "static-export");
const STATIC_ONLY = [
  { from: join(templates, "sample-files"), to: join(app, "sample-files") },
  { from: join(templates, "robots.ts"), to: join(app, "robots.ts") },
  { from: join(templates, "sitemap.ts"), to: join(app, "sitemap.ts") },
  // Cloudflare Pages redirects; kept out of public/ so Netlify never sees them.
  { from: join(templates, "_redirects"), to: join(root, "public", "_redirects") },
];

if (existsSync(stash)) {
  console.error(
    `.export-stash/ already exists, so an earlier export did not finish.\n` +
      `Move its contents back into src/app (admin, api, uploads, projects/[slug], robots.ts, sitemap.ts),\n` +
      `delete src/app/sample-files and .export-stash, then run again.`
  );
  process.exit(1);
}

const moved = [];
const copied = [];

function restore() {
  for (const path of copied.splice(0)) rmSync(path, { recursive: true, force: true });
  for (const { from, to } of moved.splice(0).reverse()) {
    mkdirSync(join(from, ".."), { recursive: true });
    renameSync(to, from);
  }
  rmSync(stash, { recursive: true, force: true });
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    restore();
    process.exit(130);
  });
}

// Route types left in .next by `next dev` or an earlier build describe a
// different route set and would fail the check. Next regenerates the folder.
rmSync(join(root, ".next"), { recursive: true, force: true });

// Type-check everything while the admin is still in place; the build itself
// skips the check (see next.config.ts) because the admin is moved out for it.
const tsc = spawnSync(process.execPath, [join(root, "node_modules", "typescript", "bin", "tsc"), "--noEmit"], {
  cwd: root,
  stdio: "inherit",
});
if (tsc.status !== 0) {
  console.error("Type check failed; fix the errors above before exporting.");
  process.exit(tsc.status ?? 1);
}

let status = 1;
try {
  mkdirSync(stash, { recursive: true });
  for (const rel of SERVER_ONLY) {
    const from = join(app, rel);
    if (!existsSync(from)) continue;
    const to = join(stash, rel);
    mkdirSync(join(to, ".."), { recursive: true });
    renameSync(from, to);
    moved.push({ from, to });
  }
  for (const { from, to } of STATIC_ONLY) {
    cpSync(from, to, { recursive: true });
    copied.push(to);
  }
  rmSync(join(root, "out"), { recursive: true, force: true });

  const next = join(root, "node_modules", "next", "dist", "bin", "next");
  const result = spawnSync(process.execPath, [next, "build"], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, DEMO_EXPORT: "1" },
  });
  status = result.status ?? 1;
} finally {
  restore();
}

if (status === 0) {
  console.log("\nStatic site written to out/. Upload that folder to Cloudflare Pages.");
}
process.exit(status);
