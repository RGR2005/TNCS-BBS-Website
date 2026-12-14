import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { getFolder, getMedia, isImage, listFolders, publishedFolders } from "@/lib/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PUBLIC_ROOT = resolve("public");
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

function notFound(): NextResponse {
  return NextResponse.json({ error: "Sample sheet not found." }, { status: 404 });
}

function insidePublic(path: string): string | null {
  if (!path.startsWith("/")) return null;
  const full = resolve(PUBLIC_ROOT, `.${path}`);
  return full.startsWith(PUBLIC_ROOT + sep) ? full : null;
}

async function render(source: string, variant: "preview" | "full"): Promise<Buffer | null> {
  const key = `${source}|${variant}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.body;
  try {
    const input = await readFile(source);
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

function headers(name: string): HeadersInit {
  return {
    "Content-Type": "image/webp",
    "Content-Disposition": `inline; filename="${name}"`,
    "Cache-Control": "private, max-age=0, no-store",
    "X-Robots-Tag": "noindex, nofollow, noimageindex",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> }
): Promise<NextResponse> {
  const { key } = await params;
  const [first, second, third] = key;
  const variant = first === "cover" ? third : second;
  if (variant !== "preview" && variant !== "full") return notFound();

  if (first === "cover") {
    const folder = getFolder(Number(second));
    if (!folder || !publishedFolders(listFolders()).some((item) => item.id === folder.id)) return notFound();
    const source = insidePublic(folder.coverPath);
    if (!source) return notFound();
    const body = await render(source, variant);
    if (!body) return notFound();
    return new NextResponse(new Uint8Array(body), { headers: headers(`${folder.slug || "sample"}-cover.webp`) });
  }

  const file = getMedia(Number(first));
  const hasPreview = variant === "preview" && !!file?.previewPath;
  if (!file || !file.published || (!hasPreview && !isImage(file.mime))) return notFound();
  if (file.folderId !== null) {
    const folder = getFolder(file.folderId);
    if (!folder || !publishedFolders(listFolders()).some((item) => item.id === folder.id)) return notFound();
  }
  const path = variant === "preview" && file.previewPath ? file.previewPath : file.path;
  const source = insidePublic(path);
  if (!source) return notFound();
  const body = await render(source, variant);
  if (!body) return notFound();
  const stem = (file.sheetNo || file.name || "sample").replace(/[^a-zA-Z0-9._-]+/g, "-");
  return new NextResponse(new Uint8Array(body), { headers: headers(`${stem}-sample.webp`) });
}
