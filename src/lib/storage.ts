import { join, normalize, sep } from "node:path";

/**
 * Where uploaded files live. Every stored file is addressed by its public path,
 * "/uploads/2026-12/sheet-1a2b3c4d.png", which is also what the database keeps.
 *
 * - On this machine the file is written under public/uploads, and Next serves
 *   it as a static file.
 * - Online (Netlify) the server has no lasting disk, so the file goes to
 *   Netlify Blobs and src/app/uploads/[...path]/route.ts serves it. Files that
 *   were already in public/uploads when the site was deployed are part of the
 *   deploy and are served as static files before that route is reached.
 *
 * BBS_HOST is filled in at build time by next.config.ts.
 */

export const ONLINE = process.env.BBS_HOST === "netlify";

/**
 * Netlify functions accept about 6 MB per request, and binary uploads are
 * base64-encoded on the way in, so one file must stay near 4 MB online.
 */
export const ONLINE_MAX_BYTES = 4 * 1024 * 1024;

const STORE_NAME = "uploads";

/** The public path checked and reduced to a store key ("2026-12/sheet.png"). */
export function uploadKey(publicPath: string): string | null {
  const path = publicPath.split("?")[0];
  if (!path.startsWith("/uploads/")) return null;
  const key = path.slice("/uploads/".length);
  if (!key || key.includes("..") || key.includes("\\") || key.startsWith("/")) return null;
  return key;
}

function localRoot(): string {
  return join(/*turbopackIgnore: true*/ process.cwd(), "public");
}

/** Absolute path under public/ for a public path, or null if it would escape. */
function localFile(publicPath: string): string | null {
  const path = publicPath.split("?")[0];
  if (!path.startsWith("/") || path.includes("..")) return null;
  const root = localRoot();
  const full = normalize(join(/*turbopackIgnore: true*/ root, path));
  return full.startsWith(root + sep) ? full : null;
}

async function blobStore() {
  const { getStore } = await import("@netlify/blobs");
  return getStore({ name: STORE_NAME, consistency: "strong" });
}

const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  dwg: "application/acad",
  dxf: "image/vnd.dxf",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  zip: "application/zip",
  txt: "text/plain",
};

export function contentTypeFor(publicPath: string): string {
  const ext = publicPath.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  return TYPES[ext] ?? "application/octet-stream";
}

export async function saveFile(publicPath: string, bytes: Uint8Array): Promise<void> {
  if (ONLINE) {
    const key = uploadKey(publicPath);
    if (!key) throw new Error("Files can only be stored under /uploads/.");
    const store = await blobStore();
    const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    await store.set(key, body, { metadata: { type: contentTypeFor(publicPath) } });
    return;
  }
  const target = localFile(publicPath);
  if (!target) throw new Error("That file path is not allowed.");
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { dirname } = await import("node:path");
  await mkdir(/*turbopackIgnore: true*/ dirname(target), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ target, bytes);
}

/**
 * An uploaded file exactly where it was stored (Blobs online, public/ here),
 * with no other fallback. The /uploads route uses this: a fallback fetch to the
 * site would land on that same route again.
 */
export async function readUpload(publicPath: string): Promise<Uint8Array | null> {
  const key = uploadKey(publicPath);
  if (!key) return null;
  if (ONLINE) {
    const store = await blobStore();
    const found = await store.get(key, { type: "arrayBuffer" });
    return found ? new Uint8Array(found) : null;
  }
  const source = localFile(publicPath);
  if (!source) return null;
  try {
    const { readFile } = await import("node:fs/promises");
    return new Uint8Array(await readFile(/*turbopackIgnore: true*/ source));
  } catch {
    return null;
  }
}

/**
 * The bytes behind a public path. Online, an upload is read from Blobs; a file
 * that shipped with the deploy (brand images, older uploads) is fetched from
 * the site itself, because the server cannot read the deploy's public folder.
 */
export async function readStoredFile(publicPath: string): Promise<Uint8Array | null> {
  if (ONLINE) {
    const key = uploadKey(publicPath);
    if (key) {
      const store = await blobStore();
      const found = await store.get(key, { type: "arrayBuffer" });
      if (found) return new Uint8Array(found);
    }
    const origin = process.env.BBS_SITE_ORIGIN;
    if (!origin || !publicPath.startsWith("/") || publicPath.includes("..")) return null;
    try {
      const response = await fetch(new URL(publicPath.split("?")[0], origin), {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return null;
      return new Uint8Array(await response.arrayBuffer());
    } catch {
      return null;
    }
  }
  const source = localFile(publicPath);
  if (!source) return null;
  try {
    const { readFile } = await import("node:fs/promises");
    return new Uint8Array(await readFile(/*turbopackIgnore: true*/ source));
  } catch {
    return null;
  }
}

/** Removes an uploaded file. Paths outside /uploads/ are left alone; a missing file is fine. */
export async function deleteFile(publicPath: string): Promise<void> {
  const key = uploadKey(publicPath);
  if (!key) return;
  try {
    if (ONLINE) {
      const store = await blobStore();
      await store.delete(key);
      return;
    }
    const target = localFile(publicPath);
    if (!target) return;
    const { rm } = await import("node:fs/promises");
    await rm(/*turbopackIgnore: true*/ target, { force: true });
  } catch {
    // Already gone; the database row is what matters.
  }
}
