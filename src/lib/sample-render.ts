import sharp from "sharp";
import {
  getMedia,
  isImage,
  listFolders,
  listPublishedMedia,
  publishedFolders,
  type Folder,
  type MediaFile,
} from "@/lib/media";
import { readStoredFile } from "@/lib/storage";

/**
 * Watermarked sample images. The live server serves them from
 * /api/sample/...; the static export writes the same bytes to
 * /sample-files/....webp at build time. Both go through here.
 */

export type SampleVariant = "preview" | "full";

const CACHE_LIMIT = 48;
const CACHE_TTL = 10 * 60 * 1000;
const cache = new Map<string, { body: Buffer; at: number }>();

const TILE = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360">
  <g font-family="Helvetica, Arial, sans-serif" font-size="17" font-weight="600" letter-spacing="3">
    <text x="24" y="40" fill="rgba(23,26,28,0.13)" transform="rotate(-30 24 40)">BBS REBAR · SAMPLE</text>
    <text x="264" y="120" fill="rgba(23,26,28,0.13)" transform="rotate(-30 264 120)">BBS REBAR · SAMPLE</text>
    <text x="24" y="200" fill="rgba(23,26,28,0.13)" transform="rotate(-30 24 200)">BBS REBAR · SAMPLE</text>
    <text x="264" y="280" fill="rgba(23,26,28,0.13)" transform="rotate(-30 264 280)">BBS REBAR · SAMPLE</text>
    <text x="24" y="360" fill="rgba(23,26,28,0.13)" transform="rotate(-30 24 360)">BBS REBAR · SAMPLE</text>
  </g>
</svg>`;

const STAMP = `<svg xmlns="http://www.w3.org/2000/svg" width="352" height="64">
  <rect width="352" height="64" fill="#171A1C" opacity="0.9"/>
  <rect width="6" height="64" fill="#B02F16"/>
  <text x="22" y="27" fill="#F4F1EA" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="600" letter-spacing="2">BBS REBAR · SAMPLE</text>
  <text x="22" y="47" fill="#F4F1EA" opacity="0.7" font-family="Helvetica, Arial, sans-serif" font-size="10" letter-spacing="1.4">VIEW ONLY — NOT FOR CONSTRUCTION</text>
</svg>`;

/** A stored public path such as "/uploads/2026-12/sheet.png", or null if it is not one. */
function publicPath(path: string): string | null {
  const clean = path.split("?")[0];
  if (!clean.startsWith("/") || clean.includes("..") || clean.includes("\\")) return null;
  return clean;
}

/** `source` is the file's public path; the bytes come from local disk or online storage. */
export async function renderSample(source: string, variant: SampleVariant): Promise<Buffer | null> {
  const key = `${source}|${variant}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.body;
  try {
    const input = await readStoredFile(source);
    if (!input) return null;
    const width = variant === "preview" ? 1400 : 3000;
    const pipeline = sharp(input, { failOn: "none" })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: variant === "preview" ? 78 : 86 });
    const meta = await sharp(input, { failOn: "none" }).metadata();
    const composites: sharp.OverlayOptions[] = [];
    if ((meta.width ?? 0) >= 600) composites.push({ input: Buffer.from(TILE), tile: true, blend: "over" });
    composites.push({ input: Buffer.from(STAMP), gravity: "southeast", blend: "over" });
    const body = await pipeline.composite(composites).toBuffer();
    cache.set(key, { body, at: Date.now() });
    if (cache.size > CACHE_LIMIT) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
    return body;
  } catch {
    return null;
  }
}

async function publishedFolder(id: number): Promise<Folder | null> {
  return publishedFolders(await listFolders()).find((item) => item.id === id) ?? null;
}

/** A published library file, or null. */
async function mediaById(id: number): Promise<MediaFile | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const file = await getMedia(id);
  return file?.published ? file : null;
}

/**
 * Maps a request key (["cover", folderId, variant] or [fileId, variant]) to the
 * stored file, applying the same publish checks for both the API and the export.
 */
export async function resolveSample(
  key: string[]
): Promise<{ source: string; name: string; variant: SampleVariant } | null> {
  const [first, second, third] = key;
  const variant = first === "cover" ? third : second;
  if (variant !== "preview" && variant !== "full") return null;

  if (first === "cover") {
    const folder = await publishedFolder(Number(second));
    if (!folder) return null;
    const source = publicPath(folder.coverPath);
    if (!source) return null;
    return { source, name: `${folder.slug || "sample"}-cover.webp`, variant };
  }

  const file = await mediaById(Number(first));
  const hasPreview = variant === "preview" && !!file?.previewPath;
  if (!file || (!hasPreview && !isImage(file.mime))) return null;
  if (file.folderId !== null && !(await publishedFolder(file.folderId))) return null;
  const path = variant === "preview" && file.previewPath ? file.previewPath : file.path;
  const source = publicPath(path);
  if (!source) return null;
  const stem = (file.sheetNo || file.name || "sample").replace(/[^a-zA-Z0-9._-]+/g, "-");
  return { source, name: `${stem}-sample.webp`, variant };
}

/** Every key the public pages can link to, for the static export. */
export async function publishedSampleKeys(): Promise<string[][]> {
  const keys: string[][] = [];
  for (const folder of publishedFolders(await listFolders())) {
    if (folder.coverPath) keys.push(["cover", String(folder.id), "preview"]);
    for (const file of await listPublishedMedia(folder.id)) {
      if (file.previewPath || isImage(file.mime)) keys.push([String(file.id), "preview"]);
      if (isImage(file.mime) && file.mime !== "application/pdf") keys.push([String(file.id), "full"]);
    }
  }
  const checked = await Promise.all(keys.map(async (key) => ((await resolveSample(key)) ? key : null)));
  return checked.filter((key): key is string[] => key !== null);
}
